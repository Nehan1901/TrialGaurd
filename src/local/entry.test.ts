import { expect, it } from "vitest";
import { fixture } from "../application/fixtures.test-support";
import { entryReview } from "./entry";

function fields(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const values = { name: "Studio", kind: "Free trial", intent: "decide_before_renewal",
    cadence: "Monthly", renewal: "2026-01-31", timezone: "America/New_York",
    cutoffZone: "same", currency: "USD", ...overrides };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

it("records the reviewed default for a transactional recheck and pins a month-end anchor in the source zone", () => {
  const { draft, deadline, reviewedDefaultBufferHours } = entryReview(fields(), 24);
  expect(reviewedDefaultBufferHours).toBe(24);
  expect(draft.bufferHours).toBeUndefined();
  expect(draft).toMatchObject({ price: { amount: null, currency: "USD" },
    anchor: { date: "2026-01-31", time: null, sequence: 1, zone: "America/New_York" } });
  expect(deadline.actionAt).toBe("2026-01-30T05:00:00Z");
  expect(deadline.billing.estimated).toBe(true);
});

it("retains an unresolved wall time alongside an exact provider cutoff in a different zone", () => {
  const { draft, deadline } = entryReview(fields({ renewalExact: "2026-11-01T01:30", cutoffZone: "UTC",
    cutoffExact: "2026-10-31T12:15:00Z", amount: "1.000001" }), 48);
  expect(deadline).toMatchObject({ basis: "provider_cutoff", actionAt: "2026-10-31T12:15:00Z",
    withheld: true, billing: { uncertainty: "ambiguous_wall_time" } });
  expect(draft.price?.amount).toBe("1.000001");
});

it("edits only the intended fields and corrects the existing occurrence without replacing its anchor", () => {
  const f = fixture();
  f.create(entryReview(fields(), 48).draft);
  const record = f.record();
  const { command } = entryReview(fields({ renewal: "2026-02-01", amount:"0" }), 48, record);
  expect(command).toMatchObject({ type:"updateSubscription", expectedRevision: record.subscription.revision, id: record.subscription.id,
    patch: { price: { amount: "0", currency:"USD" } }, correction: {currentOccurrenceId: record.current.id} });
  if (command.type !== "updateSubscription") throw new Error("Expected edit");
  expect(Object.keys(command.patch!)).toEqual(["price"]);
  expect(Object.keys(command.correction!.facts)).toEqual(["billing"]);
});
