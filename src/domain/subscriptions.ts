import { z } from "zod";
import { validate } from "./errors";
import { occurrenceFields, type Occurrence } from "./occurrences";
import type { Settings } from "./preferences";
import { anchor, bufferHours, cadence, cancellationUrl, intent, price, revision, withSource, type Id, type Instant, type Life, type Source, type civilDate } from "./values";

export function normalizedName(value: string) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
}
// Free-text tracking fields can accidentally contain payment details. Reject
// recognizable card numbers and explicitly labelled credentials before storage.
function trackingText(value: string) {
  if (/\b(?:cvv2?|cvc2?|card security code|(?:bank(?:ing)?|atm|card)[ _-]+(?:pin|pass(?:word|code)|login|user(?:name)?))[ \t]*[:=][ \t]*\S/i.test(value)) return false;
  const candidates = value.match(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g) ?? [];
  return !candidates.some(candidate => {
    const digits = candidate.replace(/[ -]/g, "");
    if (/^(\d)\1+$/.test(digits)) return false;
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      let digit = Number(digits[digits.length - 1 - i]);
      if (i % 2) { digit *= 2; if (digit > 9) digit -= 9; }
      sum += digit;
    }
    return sum % 10 === 0;
  });
}
const editable = {
  name: z.string().max(160).trim().min(1).refine(value => normalizedName(value).length <= 320).refine(trackingText),
  intent, price: price.nullable(), bufferHours, cancellationUrl: cancellationUrl.nullable(), notes: z.string().max(2000).refine(trackingText).nullable(),
};
export const draftSchema = z.strictObject({
  ...editable, ...occurrenceFields, originType: z.enum(["trial", "paid", "unknown"]),
  lifecycle: z.enum(["active_trial", "active_paid", "unknown"]).default("unknown"),
  intent: intent.default("decide_before_renewal"), price: price.nullish(), bufferHours: bufferHours.optional(),
  cancellationUrl: cancellationUrl.nullish(), notes: editable.notes.optional(), cadence: cadence.nullish(), anchor: anchor.nullish(),
});
export type Draft = z.input<typeof draftSchema>;
export function validateDraft(input: unknown) { return validate(draftSchema, input, "draft"); }
const series = z.strictObject({ cadence: cadence.nullable(), anchor: anchor.nullable() });
export const patchSchema = z.strictObject(editable).partial().extend({ series: series.optional() })
  .refine(value => Object.values(value).some(v => v !== undefined));
export interface Subscription {
  id: Id; revision: z.output<typeof revision>; schemaVersion: 1; source: Source;
  name: string; nameKey: string; originType: Draft["originType"]; lifecycle: Life; intent: z.output<typeof intent>;
  price: z.output<typeof price>; cadence: z.output<typeof cadence> | null; anchor: z.output<typeof anchor> | null;
  bufferHours: number; cancellationUrl: string | null; notes: string | null;
  accessEndDate: z.output<typeof civilDate> | null; archivedAt: Instant | null;
}
export interface CurrentRecord { subscription: Subscription; current: Occurrence }
const unknownPrice = Object.freeze({ amount: null, currency: null });
export function createRecord(data: z.output<typeof draftSchema>, id: Id, occurrenceId: Id, settings: Settings, source: Source) {
  const subscription: Subscription = { id, revision: revision.parse(1), schemaVersion: 1, source,
    name: data.name, nameKey: normalizedName(data.name), originType: data.originType, lifecycle: data.lifecycle,
    intent: data.intent, price: data.price ?? unknownPrice, cadence: data.cadence ?? null, anchor: data.anchor ?? null,
    bufferHours: data.bufferHours ?? settings.defaultBufferHours, cancellationUrl: data.cancellationUrl ?? null,
    notes: data.notes ?? null, accessEndDate: null, archivedAt: null };
  const current: Occurrence = { id: occurrenceId, subscriptionId: id, sequence: revision.parse(1), disposition: "current",
    acknowledgedAt: null, acknowledgedRevision: null, kind: data.kind ?? "unresolved", billing: withSource(data.billing, source), providerCutoff: withSource(data.providerCutoff, source) };
  return { subscription, current };
}
export function applyPatch(record: Subscription, patch: z.output<typeof patchSchema>): Subscription {
  return { ...record, ...patch.series, name: patch.name ?? record.name, nameKey: normalizedName(patch.name ?? record.name),
    price: patch.price === undefined ? record.price : patch.price ?? unknownPrice,
    intent: patch.intent ?? record.intent, bufferHours: patch.bufferHours ?? record.bufferHours,
    cancellationUrl: patch.cancellationUrl === undefined ? record.cancellationUrl : patch.cancellationUrl,
    notes: patch.notes === undefined ? record.notes : patch.notes };
}
