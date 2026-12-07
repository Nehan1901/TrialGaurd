import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { resolveBoundary } from "./deadlines";
import { validate, type DuplicateMatch } from "./errors";
import type { CurrentRecord } from "./subscriptions";
import { zone, type Boundary, type Cadence, type Zone } from "./values";

function comparableDate(value: Boundary, commonZone: Zone) {
  if (value.precision === "civil_date") return Temporal.PlainDate.from(value.date);
  const at = resolveBoundary(value).at;
  return at ? Temporal.Instant.from(at).toZonedDateTimeISO(commonZone).toPlainDate() : null;
}
// Years and months share one calendar scale, weeks and days another.
function cadenceKey(cadence: Cadence) {
  switch (cadence.unit) {
    case "year": return (cadence.count * 12) + "m";
    case "month": return cadence.count + "m";
    case "week": return (cadence.count * 7) + "d";
    case "day": return cadence.count + "d";
  }
}
export function findMatches(record: CurrentRecord, others: readonly CurrentRecord[], commonZone: string, proximityDays = 3) {
  const tz = validate(zone, commonZone);
  validate(z.int().nonnegative(), proximityDays, "proximityDays");
  const matches: DuplicateMatch[] = [];
  for (const other of others) {
    const a = record.subscription, b = other.subscription;
    if (a.id === b.id || a.nameKey !== b.nameKey) continue;
    const match: DuplicateMatch = { id: b.id, matched: ["name"], missing: [] };
    if (!a.cadence || !b.cadence) match.missing.push("cadence");
    else if (cadenceKey(a.cadence) !== cadenceKey(b.cadence)) continue;
    else match.matched.push("cadence");
    for (const key of ["billing", "providerCutoff"] as const) {
      const left = comparableDate(record.current[key], tz), right = comparableDate(other.current[key], tz);
      if (!left || !right) match.missing.push(key);
      else if (Math.abs(left.until(right).days) <= proximityDays) match.matched.push(key);
    }
    if (match.matched.includes("billing") || match.matched.includes("providerCutoff")) matches.push(match);
  }
  return matches;
}
