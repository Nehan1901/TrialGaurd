import { expect, it } from "vitest";
import { fixture, timestamp } from "../application/fixtures.test-support";
import { reportingWindow, summarizeRisk } from "./money";
import { instant } from "./values";

it("sums exact millionths, counts unknown separately, groups currency and intent, and deduplicates the same record", () => {
  const f = fixture();
  f.time("2026-07-05T12:00Z");
  const prices = [
    { amount: "0.10", currency: "USD" }, { amount: "0.20", currency: "USD" },
    { amount: "1.234567", currency: "EUR" }, { amount: "0", currency: "GBP" },
    { amount: null, currency: "USD" }, { amount: null, currency: null },
    { amount: "2", currency: "USD" },
  ];
  const records = prices.map((price, i) => f.create({ price, intent: i >= 5 ? "continue_subscription" : "decide_before_renewal" }, i + 1));
  const summary = summarizeRisk([...records, records[0]], f.env.now(), "UTC");
  expect(JSON.parse(JSON.stringify(summary))).toMatchObject({
    risk: { amounts: [{ currency: "EUR", amount: "1.234567" }, { currency: "GBP", amount: "0.00" }, { currency: "USD", amount: "0.30" }], unknownPriceCount: 1 },
    commitment: { amounts: [{ currency: "USD", amount: "2.00" }], unknownPriceCount: 1 },
  });
});
it("handles totals wider than an individual quote", () => {
  const f = fixture();
  const records = [1, 2].map(n => f.create({ price: { amount: "99999999999999.999999", currency: "USD" } }, n));
  expect(summarizeRisk(records, instant.parse("2026-07-05T00:00Z"), "UTC").risk.amounts[0].amount).toBe("199999999999999.999998");
});
it("uses the half-open billing window and sends past or unknown charges and uncertain lifecycle to review", () => {
  const f = fixture();
  const quote = { amount: "1", currency: "USD" };
  const records = [
    f.create({ billing: timestamp("2026-07-01T12:00Z"), price: quote }, 1),
    f.create({ billing: timestamp("2026-07-08T12:00Z"), price: quote }, 2),
    f.create({ billing: null, providerCutoff: timestamp("2026-07-02T12:00Z") }, 3),
    f.create({ billing: timestamp("2026-07-01T11:59Z") }, 4),
    f.create({ lifecycle: "unknown", price: quote }, 5),
  ];
  const summary = summarizeRisk(records, f.env.now(), "UTC");
  expect(summary.risk.amounts).toEqual([{ currency: "USD", amount: "1.00" }]);
  expect(summary.review.map(row => row.reason)).toEqual(["unresolved_billing", "past_billing", "unknown_lifecycle"]);
});
it.each([
  ["2026-03-01T07:30Z", 7, "2026-03-08T07:30:00Z"],
  ["2026-10-25T05:30Z", 7, "2026-11-01T05:30:00Z"],
  ["2026-03-01T17:00Z", 30, "2026-03-31T16:00:00Z"],
  ["2026-03-01T17:00Z", 90, "2026-05-30T16:00:00Z"],
] as const)("resolves a %s reporting start across offset changes", (at, days, end) => {
  expect(reportingWindow(instant.parse(at), "America/New_York", days).end).toBe(end);
});
