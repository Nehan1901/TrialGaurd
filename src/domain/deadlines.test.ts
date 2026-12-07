import { describe, expect, it } from "vitest";
import { calculateDeadline, resolveBoundary } from "./deadlines";
import { projectCycle } from "./occurrences";
import { anchor, boundaryInput, instant, revision, withSource, type Boundary, type Cadence } from "./values";

const unknown: Boundary = { precision: "unknown" };
const exact = (original: string) => withSource(boundaryInput.parse({ precision: "instant", original, instant: original, zone: null }), "manual");
const civil = (date: string, zone: string | null) => withSource(boundaryInput.parse({ precision: "civil_date", original: date, date, zone }), "manual");
const wall = (date: string, time: string, zone: string | null) =>
  withSource(boundaryInput.parse({ precision: "wall_time", date, time, original: date + "T" + time, zone }), "manual");

describe("deadline evidence and elapsed hours", () => {
  const billing = exact("2026-07-10T12:00:00Z");
  it.each([
    [billing, exact("2026-07-09T09:00Z"), "2026-07-08T12:00:00Z", "buffered_billing"],
    [billing, exact("2026-07-07T18:00Z"), "2026-07-07T18:00:00Z", "provider_cutoff"],
    [unknown, exact("2026-07-07T18:00Z"), "2026-07-07T18:00:00Z", "provider_cutoff"],
    [billing, unknown, "2026-07-08T12:00:00Z", "buffered_billing"],
    [unknown, unknown, null, "unresolved"],
  ] as const)("takes the minimum of the available operands (%#)", (billing, providerCutoff, actionAt, basis) => {
    const result = calculateDeadline({ billing, providerCutoff }, 48);
    expect(result).toMatchObject({ actionAt, basis, billing: { boundary: billing }, cutoff: { boundary: providerCutoff } });
  });
  it("subtracts exactly 48 elapsed hours across spring DST", () => {
    const result = calculateDeadline({ billing: wall("2026-03-09", "12:00", "America/New_York"), providerCutoff: unknown }, 48);
    expect(result.actionAt).toBe("2026-03-07T16:00:00Z");
  });
  it.each([
    [civil("2026-07-10", "Asia/Kolkata"), "2026-07-09T18:30:00Z", null, true],
    [civil("2018-11-04", "America/Sao_Paulo"), "2018-11-04T03:00:00Z", null, true],
    [civil("2011-12-30", "Pacific/Apia"), null, "skipped_date", false],
    [civil("2026-07-10", null), null, "missing_zone", false],
    [wall("2026-03-08", "02:30", "America/New_York"), null, "nonexistent_wall_time", false],
    [wall("2026-11-01", "01:30", "America/New_York"), null, "ambiguous_wall_time", false],
    [exact("2026-11-01T01:30:00-05:00"), "2026-11-01T06:30:00Z", null, false],
  ] as const)("preserves precision and source (%#)", (fact, at, uncertainty, estimated) => {
    expect(resolveBoundary(fact)).toMatchObject({ boundary: fact, at, uncertainty, estimated });
  });
  it("reports the known operand provisionally if the other was supplied without a zone", () => {
    expect(calculateDeadline({ billing, providerCutoff: civil("2026-07-06", null) }, 48))
      .toMatchObject({ actionAt: "2026-07-08T12:00:00Z", withheld: true, cutoff: { uncertainty: "missing_zone" } });
  });
});

describe("anchor-based projections", () => {
  function project(date: string, cadence: Cadence, sequence: number, time: string | null = null) {
    return projectCycle(anchor.parse({ date, sequence: 1, zone: "America/New_York", time }), cadence, revision.parse(sequence));
  }
  it.each([[2, "2026-02-28"], [3, "2026-03-31"]])("clamps January 31 independently at sequence %i", (seq, date) => {
    expect(project("2026-01-31", { unit: "month", count: 1 }, Number(seq))).toMatchObject({ precision: "civil_date", date });
  });
  it.each([[2, "2025-02-28"], [5, "2028-02-29"]])("restores leap day at sequence %i", (seq, date) => {
    expect(project("2024-02-29", { unit: "year", count: 1 }, Number(seq))).toMatchObject({ date });
  });
  it.each([["week", 2, "2026-03-16"], ["day", 10, "2026-03-12"]] as const)("advances %s in the source zone", (unit, count, date) => {
    const projected = project("2026-03-02", { unit, count }, 2, "12:00");
    expect(projected).toMatchObject({ precision: "wall_time", date, time: "12:00", source: "recurrence" });
    expect(resolveBoundary(projected).at).toBe(instant.parse(date + "T16:00Z"));
  });
  it("withholds unknown cadence, missing anchor/zone and a projected DST overlap", () => {
    const data = anchor.parse({ date: "2026-01-31", sequence: 1, time: null, zone: null });
    for (const [a, c] of [[data, null], [null, { unit: "month", count: 1 }], [data, { unit: "month", count: 1 }]] as const)
      expect(() => projectCycle(a, c, revision.parse(2))).toThrow("date_needs_review");
    expect(() => project("2026-10-25", { unit: "week", count: 1 }, 2, "01:30")).toThrow("date_needs_review");
  });
});

it("rejects unsupported custom interval counts even when invoked directly by a TypeScript caller", () => {
  const start = anchor.parse({ date: "2026-01-31", zone: "UTC", time: null, sequence: 1 });
  expect(() => projectCycle(start, { count: -1, unit: "month" }, revision.parse(2))).toThrow("invalid_input");
});
