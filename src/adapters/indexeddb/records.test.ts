import { expect, it } from "vitest";
import { fixture, uuid } from "../../application/fixtures.test-support";
import { validateDraft } from "../../domain/subscriptions";
import { validateRecord } from "./records";

it("validates the domain's actual active, acknowledged and advanced aggregates", () => {
  const f = fixture();
  f.create();
  f.run({ ...f.envelope(), type: "occurrenceAction", occurrenceId: uuid(51), action: { kind: "acknowledge", seenRevision: 1, slot: "primary" } });
  f.run({ ...f.envelope(), type: "subscriptionAction", action: { kind: "advance", currentOccurrenceId: uuid(51), nextOccurrenceId: uuid(52), confirmPaid: true, next: { kind: "renewal" } } });
  expect(validateRecord(f.record())).toEqual(f.record());
});
it("rejects invalid relationships, history, lifecycle, desired slots and provenance", () => {
  const record = fixture().create();
  const { current, subscription, events, reminders } = record;
  for (const patch of [
    { current: { ...current, subscriptionId: uuid(999) } }, { closed: [current] },
    { current: { ...current, billing: { ...current.billing, source: "unverified" } } },
    { current: { ...current, sequence: 2 } }, { current: { ...current, acknowledgedRevision: 1 } },
    { events: [] }, { events: [...events, { ...events[0], id: uuid(888) }] },
    { events: [{ ...events[0], occurrenceId: uuid(999) }] }, { events: [{ ...events[0], revision: 2 }] },
    { subscription: { ...subscription, lifecycle: "cancelled" } },
    { subscription: { ...subscription, nameKey: "different" } },
    { subscription: { ...subscription, id: "AAAAAAAA-AAAA-4000-8000-000000000001" } },
    { reminders: [...reminders, { ...reminders[0], id: uuid(777) }] },
    { reminders: [{ ...reminders[0], plannedAt: null }] },
    { reminders: [{ ...reminders[0], occurrenceId: uuid(777) }] },
  ]) expect(() => validateRecord({ ...record, ...patch })).toThrow("invalid_input");
});
it("rejects a second immediate reservation for the same cycle and slot", () => {
  const f = fixture();
  f.time("2026-07-09T12:00Z");
  const record = f.create();
  const immediate = record.events.find(e => e.action === "immediate_prompt")!;
  expect(immediate).toBeDefined();
  expect(() => validateRecord({ ...record, events: [...record.events, { ...immediate, id: uuid(777) }] })).toThrow("invalid_input");
});
it("rejects recognizable sensitive text on draft entry and stored-record validation", () => {
  const record = fixture().create();
  for (const notes of ["4111 1111 1111 1111", "Bank password: synthetic-test", "CVV: 123"]) {
    expect(() => validateDraft({ originType: "paid", name: "Example", notes })).toThrow("invalid_input");
    expect(() => validateRecord({ ...record, subscription: { ...record.subscription, notes } })).toThrow("invalid_input");
  }
});
