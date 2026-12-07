import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { resolveBoundary } from "./deadlines";
import { validate } from "./errors";
import type { CurrentRecord } from "./subscriptions";
import { active, compare, utc, zone, type Id, type Instant, type Price } from "./values";

export const windowDays = z.union([z.literal(7), z.literal(30), z.literal(90)]);
export function reportingWindow(now: Instant, reportingZone: string, days: 7 | 30 | 90 = 7) {
  const tz = validate(zone, reportingZone, "zone");
  const local = Temporal.Instant.from(now).toZonedDateTimeISO(tz).toPlainDateTime();
  const end = local.add({ days: validate(windowDays, days) }).toZonedDateTime(tz, { disambiguation: "compatible" });
  return { start: now, end: utc(end.toInstant()), zone: tz, days };
}

function accumulator() { return { totals: new Map<string, bigint>(), unknownPriceCount: 0 }; }
function addQuote(group: ReturnType<typeof accumulator>, price: Price) {
  if (price.amount === null) { group.unknownPriceCount++; return; }
  const [whole, fraction = ""] = price.amount.split(".");
  const millionths = BigInt(whole + fraction.padEnd(6, "0"));
  group.totals.set(price.currency, (group.totals.get(price.currency) ?? 0n) + millionths);
}
function format(group: ReturnType<typeof accumulator>) {
  return { amounts: [...group.totals.keys()].sort().map(currency => {
    const digits = group.totals.get(currency)!.toString().padStart(7, "0");
    const fraction = digits.slice(-6).replace(/0+$/, "").padEnd(2, "0");
    return { currency, amount: digits.slice(0, -6) + "." + fraction };
  }), unknownPriceCount: group.unknownPriceCount };
}

export function summarizeRisk(records: readonly CurrentRecord[], now: Instant, reportingZone: string, days?: 7 | 30 | 90) {
  const window = reportingWindow(now, reportingZone, days);
  const risk = accumulator(), commitment = accumulator();
  const seen = new Set<Id>();
  const review: { id: Id; reason: "unknown_lifecycle" | "unresolved_billing" | "past_billing" }[] = [];
  for (const { subscription: sub, current } of records) {
    if (current.disposition !== "current" || sub.archivedAt || seen.has(sub.id)) continue;
    seen.add(sub.id);
    if (sub.lifecycle === "unknown") { review.push({ id: sub.id, reason: "unknown_lifecycle" }); continue; }
    if (!active(sub.lifecycle)) continue;
    const at = resolveBoundary(current.billing).at;
    if (!at || compare(at, now) < 0) {
      review.push({ id: sub.id, reason: at ? "past_billing" : "unresolved_billing" }); continue;
    }
    if (compare(at, window.end) < 0) addQuote(sub.intent === "continue_subscription" ? commitment : risk, sub.price);
  }
  const reviewCounts = { unknown_lifecycle: 0, unresolved_billing: 0, past_billing: 0 };
  for (const item of review) reviewCounts[item.reason]++;
  return { scope: "active_unarchived" as const, window, risk: format(risk), commitment: format(commitment), review, reviewCounts };
}
