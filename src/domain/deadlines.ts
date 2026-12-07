import { Temporal } from "@js-temporal/polyfill";
import { validate } from "./errors";
import { bufferHours, compare, earlier, utc, type Boundary, type Instant } from "./values";

export type Resolution = {
  boundary: Boundary;
  at: Instant | null;
  estimated: boolean;
  uncertainty: "missing_zone" | "skipped_date" | "ambiguous_wall_time" | "nonexistent_wall_time" | null;
};

export function resolveBoundary(boundary: Boundary): Resolution {
  const result: Resolution = { boundary, at: null, estimated: false, uncertainty: null };
  if (boundary.precision === "unknown") return result;
  if (boundary.precision === "instant") return { ...result, at: boundary.instant };
  if (!boundary.zone) return { ...result, uncertainty: "missing_zone" };
  const day = Temporal.PlainDate.from(boundary.date);
  if (boundary.precision === "civil_date") {
    const start = day.toZonedDateTime(boundary.zone);
    return day.equals(start.toPlainDate())
      ? { ...result, at: utc(start.toInstant()), estimated: true }
      : { ...result, uncertainty: "skipped_date" };
  }
  const wall = day.toPlainDateTime(boundary.time);
  const first = wall.toZonedDateTime(boundary.zone, { disambiguation: "earlier" });
  const last = wall.toZonedDateTime(boundary.zone, { disambiguation: "later" });
  if (!first.equals(last)) {
    return { ...result, uncertainty: wall.equals(first.toPlainDateTime()) ? "ambiguous_wall_time" : "nonexistent_wall_time" };
  }
  return { ...result, at: utc(first.toInstant()) };
}

export function calculateDeadline(facts: { billing: Boundary; providerCutoff: Boundary }, hours: number, resolve = resolveBoundary) {
  validate(bufferHours, hours, "bufferHours");
  const billing = resolve(facts.billing);
  const cutoff = resolve(facts.providerCutoff);
  const buffered = billing.at && utc(Temporal.Instant.from(billing.at).subtract({ hours }));
  const actionAt = earlier(cutoff.at, buffered);
  const basis = !actionAt ? "unresolved" : cutoff.at && compare(cutoff.at, actionAt) === 0 ? "provider_cutoff" : "buffered_billing";
  return { billing, cutoff, actionAt, basis, windowEnd: earlier(cutoff.at, billing.at),
    withheld: !actionAt || !!billing.uncertainty || !!cutoff.uncertainty } as const;
}
export type Deadline = ReturnType<typeof calculateDeadline>;
