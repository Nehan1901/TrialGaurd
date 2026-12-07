import { Temporal } from "@js-temporal/polyfill";
import type { Deadline } from "./deadlines";
import { occurrenceHistory, type HistoryEvent } from "./history";
import type { CurrentRecord } from "./subscriptions";
import { active, compare, revision, utc, type Id, type Instant, type Revision, type SlotName } from "./values";
import { validate } from "./errors";

type Purpose = "decide" | "cancel" | "renewal_notice";
export interface Reminder {
  id: Id; occurrenceId: Id; slot: SlotName; desired: "present" | "absent"; purpose: Purpose;
  plannedAt: Instant | null; snoozeUntil: Instant | null; planRevision: Revision; atCutoff: boolean;
}
type Desired = Pick<Reminder, "slot" | "purpose" | "plannedAt" | "snoozeUntil" | "atCutoff">;
type Attention = "inactive" | "needs_review" | "upcoming" | "action_due" | "acknowledged" | "deadline_changed" | "overdue";
interface Plan { slots: Desired[]; attention: Attention; reserveImmediateAt: Instant | null }

function midpoint(start: Instant, end: Instant) {
  const a = Temporal.Instant.from(start).epochNanoseconds, b = Temporal.Instant.from(end).epochNanoseconds;
  return utc(Temporal.Instant.fromEpochNanoseconds(a + (b - a) / 2n).round({ smallestUnit: "minute", roundingMode: "floor" }));
}

export function planReminders(record: CurrentRecord, history: readonly HistoryEvent[], deadline: Deadline, now: Instant): Plan {
  const { current, subscription } = record;
  const plan: Plan = { slots: [], attention: "inactive", reserveImmediateAt: null };
  if (current.disposition !== "current" || subscription.archivedAt || !active(subscription.lifecycle)) {
    if (!subscription.archivedAt && subscription.lifecycle === "unknown") plan.attention = "needs_review";
    return plan;
  }
  const { actionAt, windowEnd } = deadline;
  if (windowEnd && compare(now, windowEnd) >= 0) return { ...plan, attention: "overdue" };
  if (deadline.withheld || !actionAt || !windowEnd) return { ...plan, attention: "needs_review" };

  const events = occurrenceHistory(history, current.id);
  const acknowledgements = events.filter(e => e.action === "acknowledged");
  const lastAck = acknowledgements.at(-1);
  const tightened = events.filter(e => e.action === "date_corrected" && e.tightened).at(-1)?.revision ?? 0;
  const changed = !!lastAck && tightened > lastAck.revision;
  const due = compare(actionAt, now) <= 0;
  plan.attention = changed ? "deadline_changed" : lastAck ? "acknowledged" : due ? "action_due" : "upcoming";
  const purpose: Purpose = subscription.intent === "continue_subscription" ? "renewal_notice"
    : subscription.intent === "cancel_before_renewal" ? "cancel" : "decide";
  function acknowledged(slot: SlotName) {
    return acknowledgements.some(e => e.slot === slot && e.revision >= tightened);
  }
  function snoozed(slot: SlotName) {
    const last = events.filter(e => e.action === "snoozed" && e.slot === slot).at(-1);
    if (last?.action !== "snoozed" || compare(last.until, windowEnd!) >= 0) return null;
    const invalidated = events.some(e => e.action === "date_corrected" && e.revision > last.revision &&
      ((e.cutoffAt && compare(last.until, e.cutoffAt) >= 0) ||
       (e.windowEnd && compare(last.until, e.windowEnd) >= 0) ||
       (e.tightened && e.actionAt && e.previousActionAt && compare(e.actionAt, e.previousActionAt) < 0 &&
        compare(last.until, e.actionAt) > 0)));
    return invalidated ? null : last.until;
  }
  function add(slot: SlotName, base: Instant, keepPast = false) {
    if (acknowledged(slot)) return;
    const snoozeUntil = snoozed(slot);
    const plannedAt = snoozeUntil ?? base;
    if (!keepPast && compare(plannedAt, now) < 0) return;
    if (compare(plannedAt, windowEnd!) > 0) return;
    plan.slots.push({ slot, purpose, plannedAt, snoozeUntil, atCutoff: plannedAt === deadline.cutoff.at });
  }
  if (purpose !== "renewal_notice") add("early", utc(Temporal.Instant.from(actionAt).subtract({ hours: 24 })));
  const reserved = events.find(e => e.action === "immediate_prompt");
  let primary = actionAt;
  if (due && !snoozed("primary")) {
    primary = reserved?.at ?? now;
    if (!reserved && !acknowledged("primary")) plan.reserveImmediateAt = now;
  }
  const superseded = reserved && tightened > reserved.revision && compare(reserved.at, now) < 0;
  if (!(superseded && due)) add("primary", primary, due);
  if (purpose !== "renewal_notice") {
    // The midpoint needs a fixed primary, even on later reads after acknowledgement.
    const effective = snoozed("primary") ?? (due && !reserved && acknowledged("primary") ? actionAt : primary);
    const start = lastAck && compare(lastAck.at, effective) > 0 ? lastAck.at : effective;
    if (compare(start, windowEnd) < 0) {
      const follow = midpoint(start, windowEnd);
      const actual = snoozed("follow_up") ?? follow;
      if (compare(follow, start) > 0 && compare(actual, now) > 0 && compare(actual, windowEnd) < 0)
        add("follow_up", follow);
    }
  }
  return plan;
}

// Called during a write. Keep withdrawn rows so reintroduced slots reuse their UUIDs.
export function reconcileSlots(previous: readonly Reminder[], currentId: Id, plan: Plan, nextId: () => Id): Reminder[] {
  const desired = new Map(plan.slots.map(s => [s.slot, s]));
  const result = previous.map(old => {
    const target = old.occurrenceId === currentId ? desired.get(old.slot) : undefined;
    if (target) desired.delete(old.slot);
    const next: Reminder = target ? { ...old, ...target, desired: "present" }
      : { ...old, desired: "absent", plannedAt: null, snoozeUntil: null, atCutoff: false };
    const changed = next.desired !== old.desired || next.plannedAt !== old.plannedAt || next.purpose !== old.purpose;
    if (changed) return { ...next, planRevision: validate(revision, old.planRevision + 1) };
    return old.snoozeUntil === next.snoozeUntil && old.atCutoff === next.atCutoff ? old : next;
  });
  for (const target of desired.values())
    result.push({ ...target, occurrenceId: currentId, desired: "present", id: nextId(), planRevision: revision.parse(1) });
  return result;
}
