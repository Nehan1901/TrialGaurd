import { Temporal } from "@js-temporal/polyfill";
import type { Aggregate, Command } from "../application/contracts";
import { calculateDeadline } from "../domain/deadlines";
import { validateDraft, type Draft } from "../domain/subscriptions";
import { withSource, type Boundary } from "../domain/values";
import { newId } from "./workspace";

export type InputBoundary = NonNullable<Draft["billing"]>;
export function boundaryInput(original: string, zone: string | null): InputBoundary {
  if (!original) return { precision: "unknown" };
  if (/^\d{4}-\d\d-\d\d$/.test(original)) return { precision: "civil_date", date: original, original, zone };
  if (/T.*(?:Z|[+-]\d\d:\d\d)$/.test(original)) return { precision: "instant", instant: original, original, zone };
  const [date, time] = original.split("T");
  return { precision: "wall_time", original, date, time, zone };
}
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
export function entryReview(form: FormData, buffer: number, existing?: Aggregate) {
  const s = existing?.subscription;
  const kind = text(form, "kind") || (s?.originType === "trial" ? "Free trial" : "Subscription");
  const trial = kind === "Free trial";
  const interval = text(form, "cadence");
  const cadence = interval === "Monthly" ? { count: 1, unit: "month" } : interval === "Annual" ? { count: 1, unit: "year" }
    : interval === "Custom" ? { count: Number(text(form, "count")), unit: text(form, "unit") } : null;
  const timezone = text(form, "timezone") || null;
  const cutoffZone = text(form, "cutoffZone");
  const boundary = (name: string, zone: string | null) => boundaryInput(text(form, name + "Exact") || text(form, name), zone);
  const input = { name: text(form, "name"), originType: s?.originType ?? (trial ? "trial" : "paid"),
    lifecycle: trial ? "active_trial" : "active_paid", kind: trial ? "trial_end" : "renewal",
    price: { currency: text(form, "currency") || null, amount: text(form, "amount") || null },
    intent: text(form, "intent"), bufferHours: text(form, "buffer") ? Number(text(form, "buffer")) : undefined,
    cancellationUrl: text(form, "url") || null, notes: text(form, "notes") || null, cadence,
    billing: boundary("renewal", timezone), providerCutoff: boundary("cutoff", cutoffZone === "same" ? timezone : cutoffZone || null) };
  const draft = validateDraft(input);
  const facts = { billing: withSource(draft.billing, "manual"), providerCutoff: withSource(draft.providerCutoff, "manual") };
  const deadline = calculateDeadline(facts, draft.bufferHours ?? buffer);
  const bill = facts.billing;
  if (draft.cadence && bill.precision !== "unknown" && bill.zone) {
    const civil = bill.precision === "instant" ? Temporal.Instant.from(bill.instant).toZonedDateTimeISO(bill.zone) : null;
    draft.anchor = validateDraft({ ...draft, anchor: { date: civil?.toPlainDate().toString() ?? ("date" in bill ? bill.date : null),
      time: civil?.toPlainTime().toString() ?? (bill.precision === "wall_time" ? bill.time : null), zone: bill.zone,
      sequence: existing?.current.sequence ?? 1 } }).anchor;
  }
  const commandId = newId();
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  let command: Command;
  if (existing && s) {
    type Update = Extract<Command, { type: "updateSubscription" }>;
    const patch: NonNullable<Update["patch"]> = {};
    if (s.name !== draft.name) patch.name = draft.name;
    if (!same(s.price, draft.price)) patch.price = draft.price;
    if (s.intent !== draft.intent) patch.intent = draft.intent;
    if (s.notes !== draft.notes) patch.notes = draft.notes;
    if (s.cancellationUrl !== draft.cancellationUrl) patch.cancellationUrl = draft.cancellationUrl;
    if (s.bufferHours !== (draft.bufferHours ?? buffer)) patch.bufferHours = draft.bufferHours ?? buffer;
    if (!same(s.cadence, draft.cadence)) patch.series = { cadence: draft.cadence ?? null, anchor: draft.anchor ?? null };
    const changed = (a: Boundary, b: Boundary) => a.precision !== b.precision || (a.precision !== "unknown" && b.precision !== "unknown" && (a.original !== b.original || a.zone !== b.zone));
    const correction: NonNullable<Update["correction"]>["facts"] = {};
    if (changed(existing.current.billing, facts.billing)) correction.billing = draft.billing;
    if (changed(existing.current.providerCutoff, facts.providerCutoff)) correction.providerCutoff = draft.providerCutoff;
    command = { type: "updateSubscription", id: s.id, commandId, expectedRevision: s.revision,
      patch: Object.keys(patch).length ? patch : undefined,
      correction: Object.keys(correction).length ? { currentOccurrenceId: existing.current.id, facts: correction } : undefined };
  } else command = { type: "createSubscription", commandId, id: newId(), occurrenceId: newId(), draft };
  return { command, deadline, draft, kind, timezone, reviewedDefaultBufferHours: draft.bufferHours === undefined ? buffer : undefined };
}
