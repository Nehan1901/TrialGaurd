import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";

export const id = z.uuid().transform(value => value.toLowerCase()).brand<"UUID">();
export type Id = z.output<typeof id>;
export const revision = z.int().min(1).max(2_147_483_647).brand<"Revision">();
export type Revision = z.output<typeof revision>;
export const bufferHours = z.int().min(0).max(8760);
export const intent = z.enum(["decide_before_renewal", "cancel_before_renewal", "continue_subscription"]);
export const life = z.enum(["unknown", "active_trial", "active_paid", "cancelled", "expired"]);
export type Life = z.output<typeof life>;
export const active = (state: Life) => state === "active_trial" || state === "active_paid";
export const source = z.enum(["manual", "reviewed_paste", "reviewed_gmail", "reviewed_selection", "recurrence"]);
export type Source = z.output<typeof source>;
export const cadence = z.strictObject({ count: z.int().min(1).max(1000), unit: z.enum(["day", "week", "month", "year"]) });
export type Cadence = z.output<typeof cadence>;
export const slotName = z.enum(["early", "primary", "follow_up"]);
export type SlotName = z.output<typeof slotName>;

function accepts(parse: () => unknown) {
  try { parse(); return true; } catch { return false; }
}

export const zone = z.string().min(1).max(128).refine(value =>
  /^[A-Za-z][A-Za-z0-9_+./-]*$/.test(value) &&
  accepts(() => new Intl.DateTimeFormat("en", { timeZone: value })),
).brand<"IanaZone">();
export type Zone = z.output<typeof zone>;
export const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(value => accepts(() => Temporal.PlainDate.from(value))).brand<"CivilDate">();
export const wallTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?$/).brand<"WallTime">();
const offsetTimestamp = z.string().max(80).regex(/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,9})?)?(?:Z|[+-]\d\d:\d\d)$/)
  .refine(value => accepts(() => Temporal.Instant.from(value)));
export const instant = offsetTimestamp.transform(value => Temporal.Instant.from(value).toString()).brand<"Instant">();
export type Instant = z.output<typeof instant>;
export function utc(value: Temporal.Instant) { return value.toString() as Instant; }
export const compare = (a: Instant, b: Instant) => Temporal.Instant.compare(a, b);
export const earlier = (a: Instant | null, b: Instant | null) =>
  a === null ? b : b === null || compare(a, b) <= 0 ? a : b;

export const amount = z.string().max(21).regex(/^(?:0|[1-9]\d{0,13})(?:\.\d{1,6})?$/)
  .transform(value => value.includes(".") ? value.replace(/0+$/, "").replace(/\.$/, "") : value).brand<"DecimalAmount">();
const currencies = new Set<string>(Intl.supportedValuesOf("currency"));
export const currency = z.string().regex(/^[A-Z]{3}$/).refine(value => currencies.has(value)).brand<"Currency">();
export const price = z.union([
  z.strictObject({ amount, currency }),
  z.strictObject({ amount: z.null(), currency: currency.nullable() }),
]);
export type Price = z.output<typeof price>;
export const cancellationUrl = z.string().max(2048).refine(value => {
  if (!value.startsWith("https://") || /[\s\\\p{Cc}]/u.test(value)) return false;
  try {
    const url = new URL(value);
    return !!url.hostname && !url.username && !url.password && !value.slice(8).split(/[/?#]/)[0].includes("@");
  } catch { return false; }
});

export const anchor = z.strictObject({ date: civilDate, time: wallTime.nullable(), zone: zone.nullable(), sequence: revision });
export type Anchor = z.output<typeof anchor>;
const fact = { original: z.string().min(1).max(80), zone: zone.nullable() };
export const boundaryInput = z.discriminatedUnion("precision", [
  z.strictObject({ precision: z.literal("unknown") }),
  z.strictObject({ precision: z.literal("civil_date"), ...fact, date: civilDate }),
  z.strictObject({ precision: z.literal("wall_time"), ...fact, date: civilDate, time: wallTime }),
  z.strictObject({ precision: z.literal("instant"), ...fact, instant }),
]).refine(value => {
  switch (value.precision) {
    case "unknown": return true;
    case "civil_date": return value.original === value.date;
    case "wall_time": return value.original === value.date + "T" + value.time;
    case "instant": {
      const parsed = instant.safeParse(value.original);
      if (!parsed.success || parsed.data !== value.instant) return false;
      // An explicit source zone and a numeric offset must describe the same wall clock.
      return !value.zone || accepts(() => Temporal.ZonedDateTime.from(value.original + "[" + value.zone + "]", { offset: "reject" }));
    }
  }
});
type SuppliedBoundary = z.output<typeof boundaryInput>;
export type Boundary = { precision: "unknown" } | (Exclude<SuppliedBoundary, { precision: "unknown" }> & { source: Source });
export function withSource(value: SuppliedBoundary | null | undefined, provenance: Source): Boundary {
  return !value || value.precision === "unknown" ? { precision: "unknown" } : { ...value, source: provenance };
}
