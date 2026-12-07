import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
import { resolveBoundary } from "./deadlines";
import { DomainError, validate } from "./errors";
import { boundaryInput, cadence as cadenceSchema, civilDate, revision, withSource, type Anchor, type Boundary, type Cadence, type Id, type Instant, type Revision, type Source } from "./values";

export const occurrenceKind = z.enum(["trial_end", "renewal", "unresolved"]);
export const occurrenceFields = {
  kind: occurrenceKind.optional(), billing: boundaryInput.nullable().optional(), providerCutoff: boundaryInput.nullable().optional(),
};
export const reviewedFacts = z.strictObject(occurrenceFields).refine(value => Object.keys(value).length > 0);
type Facts = z.output<typeof reviewedFacts>;
export interface Occurrence {
  id: Id; subscriptionId: Id; sequence: Revision; kind: z.output<typeof occurrenceKind>;
  acknowledgedAt: Instant | null; acknowledgedRevision: Revision | null;
  disposition: "current" | "closed"; billing: Boundary; providerCutoff: Boundary;
}

export function projectCycle(anchor: Anchor | null, cadence: Cadence | null, sequence: Revision, resolve = resolveBoundary): Boundary {
  if (!anchor?.zone || !cadence || sequence < anchor.sequence) throw new DomainError("date_needs_review", "anchor");
  validate(revision, sequence, "sequence");
  validate(cadenceSchema, cadence, "cadence");
  const step = (sequence - anchor.sequence) * cadence.count;
  let projected;
  try {
    projected = Temporal.PlainDate.from(anchor.date).add({ [cadence.unit + "s"]: step }, { overflow: "constrain" }).toString();
  } catch { throw new DomainError("date_needs_review", "anchor"); }
  const parsed = civilDate.safeParse(projected);
  if (!parsed.success) throw new DomainError("date_needs_review", "anchor");
  const date = parsed.data;
  const common = { date, zone: anchor.zone, source: "recurrence" } as const;
  const fact: Boundary = anchor.time
    ? { ...common, precision: "wall_time", time: anchor.time, original: date + "T" + anchor.time }
    : { ...common, precision: "civil_date", original: date };
  if (!resolve(fact).at) throw new DomainError("date_needs_review", "billing");
  return fact;
}

export function correctCurrent(current: Occurrence, currentId: Id, changes: Facts, source: Source): Occurrence {
  if (current.id !== currentId || current.disposition !== "current") throw new DomainError("invalid_transition", "currentOccurrenceId");
  return { ...current, kind: changes.kind ?? current.kind,
    billing: changes.billing === undefined ? current.billing : withSource(changes.billing, source),
    providerCutoff: changes.providerCutoff === undefined ? current.providerCutoff : withSource(changes.providerCutoff, source) };
}

export function advance(current: Occurrence, currentId: Id, nextId: Id, next: Facts | "confirmed_projection",
  anchor: Anchor | null, cadence: Cadence | null, source: Source) {
  if (current.id !== currentId || current.disposition !== "current" || current.id === nextId)
    throw new DomainError("invalid_transition", "currentOccurrenceId");
  const sequence = validate(revision, current.sequence + 1, "sequence");
  const facts = next === "confirmed_projection" ? {} : next;
  const successor: Occurrence = { id: nextId, subscriptionId: current.subscriptionId, sequence, disposition: "current",
    acknowledgedAt: null, acknowledgedRevision: null, kind: facts.kind ?? "renewal", providerCutoff: withSource(facts.providerCutoff, source),
    billing: next === "confirmed_projection" ? projectCycle(anchor, cadence, sequence) : withSource(facts.billing, source) };
  return { previous: { ...current, disposition: "closed" } as const, current: successor };
}
