import { expect, it } from "vitest";
import { day, fixture, timestamp, uuid } from "../application/fixtures.test-support";
import { findMatches } from "./duplicates";
import type { Command } from "../application/contracts";

const monthly = { count: 1, unit: "month" } as const;
it("warns on an inclusive three-day difference, explains weaker evidence and lets the user save separately", () => {
  const f = fixture();
  const original = f.create({ name: "Ｆｉｌｅ   Studio", cadence: monthly, billing: day("2026-07-01") });
  const duplicate: Command = { type: "createSubscription", id: uuid(2), occurrenceId: uuid(52), commandId: uuid(800),
    draft: { name: " file STUDIO ", originType: "paid", cadence: monthly, billing: day("2026-07-04") } };
  expect(() => f.run(duplicate)).toThrow(expect.objectContaining({ code: "duplicate_warning",
    matches: [{ id: original.subscription.id, matched: ["name", "cadence", "billing"], missing: ["providerCutoff"] }] }));
  expect(f.snapshot().records).toHaveLength(1);
  f.run({ ...duplicate, duplicateDecision: "save_separately" });
  const other = f.snapshot().records[1];
  expect(findMatches(other, [original, other], "UTC", 2)).toEqual([]);
  expect(findMatches({ ...other, subscription: { ...other.subscription, cadence: null } }, [original], "UTC"))
    .toMatchObject([{ missing: ["cadence", "providerCutoff"], matched: ["name", "billing"] }]);
  expect(findMatches({ ...other, subscription: { ...other.subscription, cadence: { unit: "year", count: 1 } } }, [original], "UTC")).toEqual([]);
  expect(() => f.run({ type: "updateSubscription", id: uuid(2), commandId: uuid(801), expectedRevision: 1,
    correction: { currentOccurrenceId: uuid(52), facts: { billing: day("2026-07-05") } } })).not.toThrow();
});
it("compares instants in the selected common zone and only compares like-for-like date evidence", () => {
  const f = fixture();
  const base = f.create({ billing: null, providerCutoff: day("2026-07-01") });
  const other = f.create({ billing: day("2026-07-01"), providerCutoff: timestamp("2026-07-05T01:00Z") }, 2);
  const candidate = { ...other, subscription: { ...other.subscription, nameKey: base.subscription.nameKey } };
  expect(findMatches(candidate, [base], "UTC")).toEqual([]);
  expect(findMatches(candidate, [base], "America/Los_Angeles")).toMatchObject([{ matched: ["name", "providerCutoff"] }]);
  const noDates = { ...candidate, current: { ...candidate.current, providerCutoff: { precision: "unknown" } as const } };
  expect(findMatches(noDates, [base], "UTC")).toEqual([]);
});

it("recognizes equivalent calendar intervals without treating thirty days as one month", () => {
  const f = fixture();
  const first = f.create({ cadence: { count: 12, unit: "month" } });
  const other = f.create({ cadence: { count: 1, unit: "year" } }, 2);
  const candidate = { ...other, subscription: { ...other.subscription, nameKey: first.subscription.nameKey } };
  expect(findMatches(candidate, [first], "UTC")).toMatchObject([{ matched: ["name", "cadence", "billing"] }]);
  const days = { ...candidate, subscription: { ...candidate.subscription, cadence: { count: 360, unit: "day" } as const } };
  expect(findMatches(days, [first], "UTC")).toEqual([]);
});
