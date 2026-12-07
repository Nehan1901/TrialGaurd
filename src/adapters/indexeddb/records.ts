import { z } from "zod";
import type { Aggregate, LocalSnapshot } from "../../application/contracts";
import { DomainError, validate } from "../../domain/errors";
import { occurrenceKind } from "../../domain/occurrences";
import { settingsSchema } from "../../domain/preferences";
import { draftSchema, normalizedName } from "../../domain/subscriptions";
import {
  active, anchor, boundaryInput, bufferHours, cadence, cancellationUrl, civilDate, id as uuid, instant, intent, life,
  price, revision, slotName, source, withSource, type Boundary, type Id,
} from "../../domain/values";
import { StorageError, type Store } from "./database";

// IndexedDB keys are case-sensitive. Normalizing a stored key on read could
// make a later update insert a second row under a different primary key.
const id = z.string().refine(value => value === value.toLowerCase()).pipe(uuid);

// Keep the command codec's token, source-zone and precision checks on stored facts.
// Provenance is stored beside the fact, although commands supply it separately.
const boundary = z.unknown().transform((raw, ctx): Boundary => {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const { source: provenance, ...fields } = raw as Record<string, unknown>;
    const fact = boundaryInput.safeParse(fields);
    if (fact.success) {
      if (fact.data.precision === "unknown" && !("source" in raw)) return fact.data;
      const origin = source.safeParse(provenance);
      if (origin.success && fact.data.precision !== "unknown") return withSource(fact.data, origin.data);
    }
  }
  ctx.addIssue({ code: "custom", message: "Invalid boundary" });
  return z.NEVER;
});
const subscription = z.strictObject({
  id, revision, schemaVersion: z.literal(1), source, name: draftSchema.shape.name, nameKey: z.string().max(320),
  originType: draftSchema.shape.originType, lifecycle: life, intent, price, cadence: cadence.nullable(), anchor: anchor.nullable(),
  bufferHours, cancellationUrl: cancellationUrl.nullable(), notes: draftSchema.shape.notes.unwrap(),
  accessEndDate: civilDate.nullable(), archivedAt: instant.nullable(),
}).refine(s => s.nameKey === normalizedName(s.name));
const occurrence = z.strictObject({
  id, subscriptionId: id, sequence: revision, kind: occurrenceKind, disposition: z.enum(["current", "closed"]),
  billing: boundary, providerCutoff: boundary, acknowledgedAt: instant.nullable(), acknowledgedRevision: revision.nullable(),
}).refine(o => (o.acknowledgedAt === null) === (o.acknowledgedRevision === null));
const event = { id, subscriptionId: id, occurrenceId: id, revision, at: instant, source };
const nullableTime = instant.nullable();
const states = { previousLife: life, resultingLife: life };
const history = z.discriminatedUnion("action", [
  z.strictObject({ ...event, action: z.enum(["created", "edited", "archived", "restored"]) }),
  z.strictObject({ ...event, action: z.literal("advanced"), ...states, previousOccurrenceId: id }),
  z.strictObject({ ...event, action: z.literal("lifecycle"), ...states }),
  z.strictObject({ ...event, action: z.literal("cancel_confirmed"), previousLife: life, resultingLife: z.literal("cancelled"), accessEndDate: civilDate.nullable() }),
  z.strictObject({ ...event, action: z.literal("date_corrected"), tightened: z.boolean(), windowEnd: nullableTime,
    previousCutoffAt: nullableTime, cutoffAt: nullableTime, previousActionAt: nullableTime, actionAt: nullableTime }),
  z.strictObject({ ...event, action: z.literal("acknowledged"), slot: slotName, seenRevision: revision, actionAt: instant, cutoffAt: nullableTime }),
  z.strictObject({ ...event, action: z.literal("snoozed"), slot: slotName, until: instant }),
  z.strictObject({ ...event, action: z.literal("immediate_prompt"), slot: z.literal("primary") }),
]);
const reminder = z.strictObject({
  id, occurrenceId: id, slot: slotName, desired: z.enum(["present", "absent"]),
  purpose: z.enum(["decide", "cancel", "renewal_notice"]), plannedAt: nullableTime,
  snoozeUntil: nullableTime, planRevision: revision, atCutoff: z.boolean(),
}).refine(r => (r.desired === "present") === (r.plannedAt !== null) && (!r.snoozeUntil || r.snoozeUntil === r.plannedAt));

const aggregate = z.strictObject({ subscription, current: occurrence, closed: z.array(occurrence), events: z.array(history), reminders: z.array(reminder) });
function requireFact(ok: unknown): asserts ok {
  if (!ok) throw new DomainError("invalid_input", "record");
}
function unique(values: readonly (string | number)[]) { return new Set(values).size === values.length; }

export function validateRecord(raw: unknown): Aggregate {
  const record = validate(aggregate, raw);
  const { subscription: sub, current, closed, events, reminders } = record;
  const cycles = [...closed, current];
  const byId = new Map(cycles.map(o => [o.id, o]));
  requireFact(current.disposition === "current" && current.sequence === cycles.length && byId.size === cycles.length);
  requireFact(closed.every(o => o.disposition === "closed" && o.sequence < current.sequence));
  requireFact(unique(cycles.map(o => o.sequence)) && cycles.every(o => o.subscriptionId === sub.id));
  requireFact(unique(events.map(e => e.id)) && events[0]?.action === "created" && events[0].revision === 1);
  const immediate = new Set<Id>();
  const seen = new Map<Id, Extract<typeof events[number], { action: "acknowledged" }>>();
  const advanced = new Set<Id>();
  let lastLife;
  let archivedAt = null;
  let accessEndDate = null;
  let previousRevision = 0;
  for (const e of events) {
    requireFact(e.subscriptionId === sub.id && byId.has(e.occurrenceId) && e.revision >= previousRevision && e.revision <= sub.revision);
    if (e.action === "created") requireFact(previousRevision === 0 && byId.get(e.occurrenceId)!.sequence === 1);
    previousRevision = e.revision;
    if (e.action === "advanced") {
      requireFact(!advanced.has(e.occurrenceId) && byId.get(e.previousOccurrenceId)?.sequence === byId.get(e.occurrenceId)!.sequence - 1);
      advanced.add(e.occurrenceId);
    }
    if ("resultingLife" in e) {
      requireFact(lastLife === undefined || e.previousLife === lastLife);
      requireFact(e.resultingLife !== "cancelled" || e.action === "cancel_confirmed");
      lastLife = e.resultingLife;
      accessEndDate = e.action === "cancel_confirmed" ? e.accessEndDate : null;
    }
    if (e.action === "archived") archivedAt = e.at;
    if (e.action === "restored") archivedAt = null;
    if (e.action === "acknowledged") {
      requireFact(e.seenRevision < e.revision);
      seen.set(e.occurrenceId, e);
    }
    if (e.action === "immediate_prompt") {
      requireFact(!immediate.has(e.occurrenceId));
      immediate.add(e.occurrenceId);
    }
  }
  requireFact(advanced.size === closed.length && sub.archivedAt === archivedAt && sub.accessEndDate === accessEndDate);
  requireFact(lastLife === undefined ? sub.lifecycle !== "cancelled" && sub.lifecycle !== "expired" : sub.lifecycle === lastLife);
  for (const o of cycles) {
    const ack = seen.get(o.id);
    requireFact(o.acknowledgedAt === (ack?.at ?? null) && o.acknowledgedRevision === (ack?.seenRevision ?? null));
  }
  requireFact(unique(reminders.map(r => r.id)) && unique(reminders.map(r => r.occurrenceId + "/" + r.slot)));
  requireFact(reminders.every(r => byId.has(r.occurrenceId) && (r.desired === "absent" || (r.occurrenceId === current.id && !sub.archivedAt && active(sub.lifecycle)))));
  return record;
}

export type Rows = Record<Store, unknown[]>;
function row(value: unknown): Record<string, unknown> {
  requireFact(value && typeof value === "object" && !Array.isArray(value));
  return value as Record<string, unknown>;
}

export function decodeSnapshot(rows: Rows): LocalSnapshot {
  try {
    requireFact(rows.meta.length === 1 && rows.userPreferences.length === 1);
    const { datasetId } = validate(z.strictObject({ datasetId: id }), rows.meta[0]);
    const settings = validate(settingsSchema, rows.userPreferences[0]);
    const records = new Map<unknown, { subscription: unknown; current?: unknown; closed: unknown[];
      events: { position: number; value: unknown }[]; reminders: unknown[] }>();
    const owners = new Map<unknown, unknown>();
    for (const value of rows.subscriptions) {
      const sub = row(value);
      if (typeof sub.schemaVersion === "number" && sub.schemaVersion > 1) throw new StorageError("update_app");
      records.set(sub.id, { subscription: sub, closed: [], events: [], reminders: [] });
    }
    for (const value of rows.renewalOccurrences) {
      const { sequenceNo, ...o } = row(value);
      requireFact(!("sequence" in o));
      const parent = records.get(o.subscriptionId);
      requireFact(parent);
      owners.set(o.id, o.subscriptionId);
      const cycle = { ...o, sequence: sequenceNo };
      if (o.disposition === "current") { requireFact(!parent.current); parent.current = cycle; }
      else parent.closed.push(cycle);
    }
    for (const value of rows.subscriptionEvents) {
      const { atRevision, position, ...e } = row(value);
      requireFact(!("revision" in e) && typeof position === "number" && Number.isSafeInteger(position));
      const parent = records.get(e.subscriptionId);
      requireFact(parent);
      parent.events.push({ position, value: { ...e, revision: atRevision } });
    }
    for (const value of rows.reminders) {
      const parent = records.get(owners.get(row(value).occurrenceId));
      requireFact(parent);
      parent.reminders.push(value);
    }
    return { datasetId, settings, records: [...records.values()].map(group => {
      group.events.sort((a, b) => a.position - b.position);
      requireFact(group.events.every((e, i) => e.position === i));
      const record = validateRecord({ ...group, events: group.events.map(e => e.value) });
      return { ...record, closed: [...record.closed].sort((a, b) => a.sequence - b.sequence) };
    }) };
  } catch (error) {
    if (error instanceof StorageError) throw error;
    throw new StorageError("review_local_data");
  }
}
