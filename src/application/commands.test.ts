import { describe, expect, it } from "vitest";
import { execute, reconcileDue } from "./commands";
import { commandSchema, type Aggregate, type Command, type Repository } from "./contracts";
import { getDashboard, getReminderPlan, getSubscription, listSubscriptions } from "./queries";
import { day, fixture, timestamp, uuid } from "./fixtures.test-support";
import { validateDraft } from "../domain/subscriptions";
import { DomainError } from "../domain/errors";
import type { Draft } from "../domain/subscriptions";

const present = (record: Aggregate) => record.reminders.filter(s => s.desired === "present");
const primary = (record: Aggregate) => present(record).find(s => s.slot === "primary")!;
function setup(draft: Partial<Draft> = {}, now?: string) {
  const f = fixture();
  if (now) f.time(now);
  f.create(draft);
  const action = (action: Extract<Command, { type: "subscriptionAction" }>["action"]) =>
    f.run({ ...f.envelope(), type: "subscriptionAction", action });
  const occurrence = (action: Extract<Command, { type: "occurrenceAction" }>["action"]) =>
    f.run({ ...f.envelope(), occurrenceId: f.record().current.id, type: "occurrenceAction", action });
  const update = (patch: Extract<Command, { type: "updateSubscription" }>["patch"]) =>
    f.run({ ...f.envelope(), type: "updateSubscription", patch });
  const correct = (facts: NonNullable<Extract<Command, { type: "updateSubscription" }>["correction"]>["facts"]) =>
    f.run({ ...f.envelope(), type: "updateSubscription", correction: { currentOccurrenceId: f.record().current.id, facts } });
  return { ...f, action, occurrence, update, correct, plan: () => getReminderPlan(f.record(), f.env.now()) };
}

describe("local command and reminder behavior", () => {
  it("plans three stable slots with distinct purposes, effective times and local scheduling state", () => {
    const f = setup();
    const slots = present(f.record());
    expect(slots.map(s => [s.slot, s.plannedAt, s.purpose, s.planRevision])).toEqual([
      ["early", "2026-07-07T12:00:00Z", "decide", 1], ["primary", "2026-07-08T12:00:00Z", "decide", 1],
      ["follow_up", "2026-07-09T12:00:00Z", "decide", 1],
    ]);
    f.update({ notes: "Reviewed" });
    expect(present(f.record())).toEqual(slots);
    f.update({ intent: "continue_subscription" });
    expect(present(f.record())).toEqual([{ ...slots[1], purpose: "renewal_notice", planRevision: 2 }]);
    f.update({ intent: "cancel_before_renewal" });
    expect(primary(f.record())).toMatchObject({ id: slots[1].id, purpose: "cancel", planRevision: 3 });
    expect(f.record().subscription.lifecycle).toBe("active_trial");
    expect(f.plan().scheduling).toBe("local_plan_only");
  });
  it("reserves one immediate prompt for a short trial and retains the dashboard status check at billing", () => {
    const f = setup({}, "2026-07-09T00:00Z");
    expect(present(f.record()).map(s => [s.slot, s.plannedAt])).toEqual([
      ["primary", "2026-07-09T00:00:00Z"], ["follow_up", "2026-07-09T18:00:00Z"],
    ]);
    f.time("2026-07-09T02:00Z");
    f.update({ notes: "Still reviewing" });
    expect(primary(f.record()).plannedAt).toBe("2026-07-09T00:00:00Z");
    expect(f.record().events.filter(e => e.action === "immediate_prompt")).toHaveLength(1);
    f.time("2026-07-10T12:00Z");
    expect(f.plan()).toMatchObject({ attention: "overdue", proposedSlots: [] });
    expect(f.record().current.sequence).toBe(1);
    expect(f.record().subscription.lifecycle).toBe("active_trial");
  });
  it("withholds precise reminders for unresolved supplied facts and labels a cutoff-only primary", () => {
    const f = setup({ billing: day("2026-07-10", null), providerCutoff: timestamp("2026-07-06T12:00Z") });
    expect(f.plan()).toMatchObject({ proposedSlots: [], attention: "needs_review", deadline: { actionAt: "2026-07-06T12:00:00Z" } });
    f.correct({ billing: null });
    expect(primary(f.record())).toMatchObject({ atCutoff: true, plannedAt: "2026-07-06T12:00:00Z" });
    f.time("2026-07-06T12:00Z");
    expect(f.plan()).toMatchObject({ proposedSlots: [], attention: "overdue" });
  });
  it("reopens an acknowledged slot when cutoff moves earlier even with the same buffered action", () => {
    const f = setup({ providerCutoff: timestamp("2026-07-10T11:00Z") });
    f.occurrence({ kind: "acknowledge", slot: "primary", seenRevision: 1 });
    expect(f.plan().attention).toBe("acknowledged");
    expect(present(f.record()).map(s => s.slot)).toContain("follow_up");
    f.occurrence({ kind: "snooze", slot: "follow_up", until: "2026-07-10T10:00Z" });
    f.correct({ providerCutoff: timestamp("2026-07-09T09:00Z") });
    expect(f.plan()).toMatchObject({ attention: "deadline_changed", deadline: { actionAt: "2026-07-08T12:00:00Z" } });
    expect(primary(f.record()).plannedAt).toBe("2026-07-08T12:00:00Z");
    expect(present(f.record()).every(s => !s.snoozeUntil)).toBe(true);
    expect(f.record().events.filter(e => e.action === "acknowledged")).toHaveLength(1);
    expect(f.record().subscription.lifecycle).toBe("active_trial");
  });
  it("reopens immediate attention after an earlier action without issuing a second immediate event", () => {
    const f = setup({}, "2026-07-09T00:00Z");
    f.occurrence({ kind: "acknowledge", slot: "primary", seenRevision: 1 });
    f.time("2026-07-09T01:00Z");
    f.correct({ billing: timestamp("2026-07-10T06:00Z") });
    expect(f.plan().attention).toBe("deadline_changed");
    expect(present(f.record()).map(s => s.slot)).toEqual(["follow_up"]);
    expect(f.record().events.filter(e => e.action === "immediate_prompt")).toHaveLength(1);
  });
  it("revises only the snoozed slot and rejects invalid future windows, stale reviews and foreign slots", () => {
    const f = setup({ intent: "continue_subscription" });
    f.occurrence({ kind: "snooze", slot: "primary", until: "2026-07-09T12:00Z" });
    expect(primary(f.record())).toMatchObject({ snoozeUntil: "2026-07-09T12:00:00Z", planRevision: 2 });
    for (const until of ["2026-07-01T11:00Z", "2026-07-01T12:00Z", "2026-07-10T12:00Z", "2026-07-11T12:00Z"])
      expect(() => f.occurrence({ kind: "snooze", slot: "primary", until })).toThrow("invalid_input");
    expect(() => f.occurrence({ kind: "acknowledge", seenRevision: 2, slot: "early" })).toThrow("invalid_transition");
    expect(() => f.occurrence({ kind: "acknowledge", seenRevision: 1, slot: "primary" })).toThrow("revision_conflict");
    expect(f.record().subscription.revision).toBe(2);
  });
  it("records explicit cancellation separately from access end and intent, retains history on correction", () => {
    const f = setup({ intent: "continue_subscription" });
    f.action({ kind: "recordCancellation", confirmed: true, accessEndDate: "2026-07-31" });
    expect(f.record().subscription).toMatchObject({ lifecycle: "cancelled", intent: "continue_subscription", accessEndDate: "2026-07-31" });
    expect(f.record().events.at(-1)).toMatchObject({ action: "cancel_confirmed", at: "2026-07-01T12:00:00Z", source: "manual",
      previousLife: "active_trial", resultingLife: "cancelled" });
    expect(present(f.record())).toHaveLength(0);
    expect(() => f.action({ kind: "setLifecycle", targetLife: "active_paid", reason: "reactivate" })).toThrow("invalid_transition");
    f.action({ kind: "setLifecycle", targetLife: "active_paid", reason: "reactivate",
      reviewedOccurrence: { currentOccurrenceId: uuid(51), facts: { kind: "renewal", billing: timestamp("2026-08-01T00:00Z") } } });
    expect(f.record().events.some(e => e.action === "cancel_confirmed")).toBe(true);
    expect(primary(f.record()).purpose).toBe("renewal_notice");
  });
  it("enforces explicit resolve, expire, correction and archive/restore", () => {
    const f = setup({ lifecycle: "unknown" });
    expect(present(f.record())).toHaveLength(0);
    expect(() => f.action({ kind: "setLifecycle", reason: "expire", targetLife: "expired" })).toThrow("invalid_transition");
    f.action({ kind: "setLifecycle", reason: "resolve", targetLife: "active_trial" });
    expect(() => f.action({ kind: "archive" })).toThrow("invalid_transition");
    f.action({ kind: "archive", disclosureAccepted: true });
    expect(present(f.record())).toHaveLength(0);
    expect(listSubscriptions(f.snapshot()).records).toHaveLength(0);
    expect(listSubscriptions(f.snapshot(), { archive: "archived" }).records).toHaveLength(1);
    f.action({ kind: "restore" });
    expect(primary(f.record()).purpose).toBe("decide");
    f.action({ kind: "setLifecycle", reason: "expire", targetLife: "expired" });
    f.action({ kind: "setLifecycle", reason: "correct", targetLife: "unknown" });
    expect(f.record().subscription.lifecycle).toBe("unknown");
  });
  it("keeps corrections on one occurrence, changes the series only explicitly and advances just once", () => {
    const f = setup({ cadence: { count: 1, unit: "month" }, anchor: { date: "2026-07-31", time: null, zone: "UTC", sequence: 1 },
      providerCutoff: timestamp("2026-07-09T12:00Z") });
    const original = f.record();
    f.correct({ billing: day("2026-07-30") });
    expect(f.record().current.id).toBe(original.current.id);
    expect(f.record().subscription.anchor).toEqual(original.subscription.anchor);
    const advance = { kind: "advance", currentOccurrenceId: uuid(51), nextOccurrenceId: uuid(52), next: "confirmed_projection" } as const;
    expect(() => f.action(advance)).toThrow("invalid_transition");
    const cmd = { ...f.envelope(), type: "subscriptionAction", action: { ...advance, confirmPaid: true } } as const;
    f.run(cmd);
    expect(f.record().current).toMatchObject({ id: uuid(52), sequence: 2, billing: { date: "2026-08-31" }, providerCutoff: { precision: "unknown" } });
    expect(f.record().closed).toMatchObject([{ id: uuid(51), disposition: "closed" }]);
    expect(present(f.record()).every(s => s.occurrenceId === uuid(52))).toBe(true);
    expect(() => f.run({ ...cmd, commandId: uuid(800) })).toThrow("revision_conflict");
    expect(() => f.action({ ...advance, nextOccurrenceId: uuid(53) })).toThrow("invalid_transition");
    f.update({ series: { cadence: { count: 3, unit: "month" }, anchor: { date: "2026-08-25", time: null, zone: "UTC", sequence: 2 } } });
    f.action({ ...advance, currentOccurrenceId: uuid(52), nextOccurrenceId: uuid(53) });
    expect(f.record().current.billing).toMatchObject({ date: "2026-11-25", source: "recurrence" });
  });
  it("allows a reviewed successor without inferring a recurring charge", () => {
    const f = setup({ lifecycle: "active_paid" });
    const a = { kind: "advance", currentOccurrenceId: uuid(51), nextOccurrenceId: uuid(52) } as const;
    expect(() => f.action({ ...a, next: "confirmed_projection" })).toThrow("date_needs_review");
    f.action({ ...a, next: { billing: day("2026-08-12") } });
    expect(f.record().current.billing).toMatchObject({ date: "2026-08-12", source: "manual" });
  });
  it("copies settings only at creation and uses the display zone only for reporting", () => {
    const f = setup();
    f.run({ type: "updatePreferences", expectedRevision: 1, patch: { defaultBufferHours: 24, displayZone: "Asia/Kolkata" } });
    expect(f.record().subscription.bufferHours).toBe(48);
    expect(f.create({}, 2).subscription.bufferHours).toBe(24);
    expect(getDashboard(f.snapshot(), f.env.now()).window.zone).toBe("Asia/Kolkata");
    expect(() => f.run({ type: "updatePreferences", expectedRevision: 1, patch: { defaultBufferHours: 0 } })).toThrow("revision_conflict");
  });
  it("answers repeated queries without reserving events, altering revisions or allocating IDs", () => {
    const f = setup();
    const initial = structuredClone(f.snapshot());
    f.time("2026-07-09T00:00Z");
    for (let i = 0; i < 2; i++) {
      expect(getDashboard(f.snapshot(), f.env.now(), { zone: "UTC" }).urgency[0].attention).toBe("action_due");
      expect(getSubscription(f.snapshot(), uuid(1)).events).toHaveLength(1);
    }
    expect(f.snapshot()).toEqual(initial);
  });
  it("recognizes exact occurrence retries even after another write and rejects a reused key for a different action", () => {
    const f = setup();
    const cmd = { ...f.envelope(), occurrenceId: uuid(51), type: "occurrenceAction",
      action: { kind: "acknowledge", seenRevision: 1, slot: "primary" } } as const;
    const accepted = f.run(cmd);
    f.update({ notes: "later" });
    expect(f.run(cmd)).toEqual(accepted);
    expect(() => f.run({ ...cmd, action: { ...cmd.action, slot: "early" } })).toThrow("command_conflict");
    expect(f.record().subscription.revision).toBe(3);
  });
});

describe("input and application boundaries", () => {
  it.each(["00", "+1", "-1", "01.0", " 1", "1.", ".5", "1e3", "1,000", "1.0000000", "100000000000000", 0])(
    "rejects invalid quote %j before normalization", amount => {
      expect(() => validateDraft({ name: "Test", originType: "paid", price: { currency: "USD", amount } })).toThrow(DomainError);
    });
  it.each([
    { name: "  " }, { name: "x".repeat(161) }, { notes: "x".repeat(2001) }, { lifecycle: "cancelled" },
    { intent: "cancelled" }, { price: { amount: "0", currency: null } }, { price: { amount: "2", currency: "$" } },
    { price: { amount: "2", currency: "ZZZ" } }, { cadence: { count: 0, unit: "week" } },
    { cadence: { count: 1001, unit: "day" } }, { cadence: { count: 2.5, unit: "month" } },
    { cadence: { count: 1, unit: "hour" } }, { bufferHours: 8761 }, { bufferHours: -1 },
    { billing: day("2025-02-29") }, { billing: day("2026-01-01", "+02:00") },
    { billing: day("2026-01-01", "Unknown/Place") },
    { billing: { ...timestamp("2026-01-01T00:00Z"), original: "2026-01-01T12:00Z" } },
    { billing: timestamp("2026-01-01T12:00") }, { billing: { ...day("2026-01-01"), source: "reviewed_gmail" } },
    { cancellationUrl: "javascript:alert(1)" }, { cancellationUrl: "http://example.org" },
    { cancellationUrl: "https://user:password@example.org" }, { cancellationUrl: "https://example.org/" + "x".repeat(2048) },
    { ownerId: uuid(99) }, { revision: 12 }, { source: "recurrence" },
  ])("rejects malformed or forged draft %#", patch => {
    expect(() => validateDraft({ originType: "paid", name: "Test", ...patch })).toThrow("invalid_input");
  });
  it("rejects forbidden patches, unsafe action fields and bad preconditions before entering a transaction", async () => {
    const f = setup();
    const repository: Repository = { read: async () => f.snapshot(), transact: async () => { throw new Error("unexpected write"); } };
    const cmd = { type: "updateSubscription", ...f.envelope() };
    const invalid = [{ ...cmd, patch: {} }, { ...cmd, patch: { lifecycle: "cancelled" } }, { ...cmd, id: "bad", patch: { notes: null } },
      { ...cmd, expectedRevision: 0, patch: { notes: null } }, { ...cmd, type: "subscriptionAction", action: { kind: "recordCancellation", confirmed: false } },
      { ...cmd, type: "subscriptionAction", action: { kind: "setLifecycle", targetLife: "cancelled", reason: "correct" } }];
    for (const raw of invalid) {
      expect(commandSchema.safeParse(raw).success).toBe(false);
      expect(await execute(repository, raw as Command, f.env)).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    }
  });
});

it("commits through the dataset transaction and reconciles the same due prompt once", async () => {
  const f = fixture();
  let snapshot = f.snapshot();
  let commits = 0;
  const repo: Repository = {
    read: async () => snapshot,
    transact: async decide => {
      const result = decide(snapshot);
      if (result.change.kind === "put") {
        snapshot = { ...snapshot, records: [result.change.record] };
        commits++;
      }
      return result.outcome;
    },
  };
  const created = await execute(repo, { type: "createSubscription", commandId: uuid(90), id: uuid(1), occurrenceId: uuid(51),
    draft: { name: "Trial", originType: "trial", lifecycle: "active_trial", billing: timestamp("2026-07-10T12:00Z") } }, f.env);
  expect(created).toMatchObject({ ok: true, value: { revision: 1, scheduling: "local_plan_only" } });
  f.time("2026-07-09T12:05Z");
  for (const time of ["2026-07-09T12:05Z", "2026-07-09T13:30Z"]) {
    f.time(time);
    await repo.transact(view => reconcileDue(view, uuid(1), f.env));
  }
  expect(commits).toBe(2);
  expect(snapshot.records[0].events.filter(e => e.action === "immediate_prompt")).toHaveLength(1);
  expect(primary(snapshot.records[0]).plannedAt).toBe("2026-07-09T12:05:00Z");
  f.time("2026-07-10T12:00Z");
  await repo.transact(view => reconcileDue(view, uuid(1), f.env));
  expect(present(snapshot.records[0])).toEqual([]);
  expect(snapshot.records[0].subscription.lifecycle).toBe("active_trial");
});
it("retains a safe snooze after an earlier cutoff and rejects an out-of-window snooze after closure", () => {
  const f = setup({ providerCutoff: timestamp("2026-07-10T11:00Z") });
  f.occurrence({ kind: "snooze", slot: "primary", until: "2026-07-08T15:00Z" });
  f.correct({ providerCutoff: timestamp("2026-07-09T09:00Z") });
  expect(primary(f.record()).snoozeUntil).toBe("2026-07-08T15:00:00Z");
  f.time("2026-07-09T10:00Z");
  expect(() => f.occurrence({ kind: "snooze", slot: "primary", until: "2026-07-09T11:00Z" })).toThrow("invalid_input");
});
it("replays a confirmed cancellation after later changes and refuses an incompatible access-end date", () => {
  const f = setup();
  const command = { type: "subscriptionAction", ...f.envelope(), action: {
    kind: "recordCancellation", confirmed: true, accessEndDate: "2026-08-01" } } as const;
  const first = f.run(command);
  f.action({ kind: "archive" });
  expect(f.run(command)).toEqual(first);
  expect(() => f.run({ ...command, action: { ...command.action, accessEndDate: "2026-08-02" } })).toThrow("command_conflict");
  expect(f.record().events.filter(e => e.action === "cancel_confirmed")).toHaveLength(1);
});
it("excludes archived and terminal records from dashboard totals, and deletes only after matching revision", () => {
  const f = setup({ price: { amount: "0.25", currency: "USD" } });
  f.time("2026-07-05T12:00Z");
  expect(getDashboard(f.snapshot(), f.env.now(), { zone: "UTC" }).risk).toEqual([{ currency: "USD", amount: "0.25" }]);
  f.action({ kind: "archive", disclosureAccepted: true });
  expect(getDashboard(f.snapshot(), f.env.now(), { zone: "UTC" }).risk).toEqual([]);
  f.action({ kind: "restore" });
  f.action({ kind: "setLifecycle", reason: "expire", targetLife: "expired" });
  expect(getDashboard(f.snapshot(), f.env.now(), { zone: "UTC" }).urgency).toEqual([]);
  const cmd = { ...f.envelope(), type: "deleteSubscription", confirmed: true } as const;
  expect(() => f.run({ ...cmd, expectedRevision: 1 })).toThrow("revision_conflict");
  expect(f.run(cmd)).toEqual({ outcome: "deleted", cleanup: "none" });
  expect(f.run(cmd)).toEqual({ outcome: "absent", cleanup: "unknown" });
});

it("reopens review after a previously acknowledged date becomes unknown and is then resolved earlier", () => {
  const f = setup();
  f.occurrence({ kind: "acknowledge", slot: "primary", seenRevision: 1 });
  expect(f.record().current).toMatchObject({ acknowledgedRevision: 1, acknowledgedAt: f.env.now() });
  f.correct({ billing: null });
  expect(f.plan().attention).toBe("needs_review");
  f.correct({ billing: timestamp("2026-07-08T12:00Z") });
  expect(f.plan().attention).toBe("deadline_changed");
  expect(primary(f.record()).plannedAt).toBe("2026-07-06T12:00:00Z");
});
it("rounds the follow-up down to a strictly interior minute and omits it when none remains", () => {
  const f = setup({ billing: timestamp("2026-07-09T00:06:03Z") }, "2026-07-09T00:02:00Z");
  expect(present(f.record()).find(s => s.slot === "follow_up")?.plannedAt).toBe("2026-07-09T00:04:00Z");
  f.correct({ billing: timestamp("2026-07-09T00:02:55Z") });
  expect(present(f.record()).some(s => s.slot === "follow_up")).toBe(false);
});
it("retains exact source offsets and rejects a conflicting numeric offset and source zone", () => {
  const original = "2026-11-01T01:30:00-04:00";
  const facts = { ...timestamp(original), zone: "America/New_York" };
  const f = setup({ billing: facts });
  expect(f.record().current.billing).toMatchObject({ original, instant: "2026-11-01T05:30:00Z", zone: "America/New_York" });
  expect(() => validateDraft({ name: "Trial", originType: "trial", billing: { ...timestamp("2026-11-01T01:30:00+02:00"), zone: facts.zone } }))
    .toThrow("invalid_input");
});

it("derives reminder history by aggregate revision when a repository reads events in UUID order", () => {
  const f = setup();
  f.occurrence({ kind: "snooze", slot: "primary", until: "2026-07-08T16:00Z" });
  f.occurrence({ kind: "snooze", slot: "primary", until: "2026-07-09T13:00Z" });
  const unordered = { ...f.record(), events: [...f.record().events].reverse() };
  expect(getReminderPlan(unordered, f.env.now()).proposedSlots).toEqual(f.plan().proposedSlots);
});
