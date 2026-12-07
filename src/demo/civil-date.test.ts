import { expect, it } from "vitest";
import { calendarWeeks, civilDay, parseCivilDate, shiftDay, shiftMonth } from "./civil-date";

it("rejects impossible and out-of-range dates", () => {
  for (const value of ["2025-02-29", "2026-04-31", "2026-13-05", "1899-12-31", "10000-01-01", "2026-4-1"]) {
    expect(parseCivilDate(value), value).toBeNull();
  }
  expect(parseCivilDate("2024-02-29")).not.toBeNull();
});

it("preserves civil dates when moving across a month or year", () => {
  const january = new Date("2024-01-31T00:00:00Z");
  expect(civilDay(shiftMonth(january, 1))).toBe("2024-02-29");
  expect(civilDay(shiftDay(january, 1))).toBe("2024-02-01");
  expect(civilDay(shiftMonth(january, 12))).toBe("2025-01-31");
});

it("lays out days without selecting adjacent-month placeholders", () => {
  const weeks = calendarWeeks(new Date("2026-12-05T00:00:00Z"));
  expect(weeks[0].slice(0, 2)).toEqual([null, null]);
  expect(weeks.flat().filter(Boolean)).toHaveLength(31);
});
