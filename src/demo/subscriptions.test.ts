import { describe, expect, it } from "vitest";
import { decisionRecords, displayDate, searchSubscriptions, subscriptions } from "./subscriptions";

describe("sample subscription views", () => {
  it("finds an untruncated name with mixed case and repeated spaces", () => {
    const results = searchSubscriptions(subscriptions, " DOCUMENTARY   archive ");
    expect(results.map((record) => record.id)).toEqual(["northstar"]);
  });

  it("searches by category or record type and preserves the original order", () => {
    expect(searchSubscriptions(subscriptions, "free trial").map((record) => record.id)).toEqual(["fieldnotes", "orbit"]);
    expect(searchSubscriptions(subscriptions, "LEARNING")).toHaveLength(3);
    expect(searchSubscriptions(subscriptions, "no such file")).toEqual([]);
    expect(searchSubscriptions(subscriptions, "  ")).toEqual(subscriptions);
  });

  it("shows every dated decision in ascending order and omits continuing and unknown decisions", () => {
    expect(decisionRecords([...subscriptions].reverse()).map((record) => record.id))
      .toEqual(["fieldnotes", "northstar", "orbit"]);
  });

  it("formats dates in the sample zone across a UTC date boundary", () => {
    expect(displayDate("2026-12-04T01:00:00Z")).toEqual({
      day: "Thu, Dec 3",
      time: "5:00 PM PST",
    });
  });
});
