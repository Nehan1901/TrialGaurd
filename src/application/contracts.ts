import { z } from "zod";
import { archive, cancellation, lifecycleChange, restore } from "../domain/lifecycle";
import type { CurrentRecord } from "../domain/subscriptions";
import { reviewedFacts, type Occurrence } from "../domain/occurrences";
import type { HistoryEvent } from "../domain/history";
import type { Reminder } from "../domain/reminders";
import { draftSchema, patchSchema } from "../domain/subscriptions";
import { preferencesCommand, type Settings } from "../domain/preferences";
import { id, instant, revision, slotName, type Id, type Instant, type Revision, type Zone } from "../domain/values";
import type { DuplicateMatch, ErrorCode, Recovery } from "../domain/errors";

const envelope = { commandId: id, id };
const existing = { ...envelope, expectedRevision: revision };
const duplicateDecision = z.literal("save_separately").optional();
const correction = z.strictObject({ currentOccurrenceId: id, facts: reviewedFacts });
const nextCycle = z.strictObject({ kind: z.literal("advance"), currentOccurrenceId: id, nextOccurrenceId: id,
  next: z.union([reviewedFacts, z.literal("confirmed_projection")]), confirmPaid: z.literal(true).optional() });
export const subscriptionAction = z.discriminatedUnion("kind", [cancellation, lifecycleChange, archive, restore, nextCycle]);
const occurrenceAction = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("acknowledge"), seenRevision: revision, slot: slotName }),
  z.strictObject({ kind: z.literal("snooze"), slot: slotName, until: instant }),
]);
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("createSubscription"), ...envelope, occurrenceId: id, draft: draftSchema, duplicateDecision }),
  z.strictObject({ type: z.literal("updateSubscription"), ...existing, patch: patchSchema.optional(), correction: correction.optional(), duplicateDecision })
    .refine(value => !!value.patch || !!value.correction),
  z.strictObject({ type: z.literal("subscriptionAction"), ...existing, action: subscriptionAction }),
  z.strictObject({ type: z.literal("occurrenceAction"), ...existing, occurrenceId: id, action: occurrenceAction }),
  z.strictObject({ type: z.literal("deleteSubscription"), ...existing, confirmed: z.literal(true) }),
  preferencesCommand.extend({ type: z.literal("updatePreferences") }),
]);
export type Command = z.input<typeof commandSchema>;
export type ValidCommand = z.output<typeof commandSchema>;

export interface Aggregate extends CurrentRecord {
  closed: readonly Occurrence[];
  events: readonly HistoryEvent[];
  reminders: readonly Reminder[];
}
export interface Snapshot { records: readonly Aggregate[]; settings: Settings }
export type Saved = { id: Id; revision: Revision; currentOccurrenceId: Id; scheduling: "local_plan_only" };
export type Outcome = Saved | Settings | { outcome: "deleted" | "absent"; cleanup: "none" | "unknown" };
export type Change =
  | { kind: "put"; record: Aggregate; expectedRevision: Revision | null }
  | { kind: "settings"; settings: Settings; expectedRevision: Revision }
  | { kind: "delete"; id: Id; expectedRevision: Revision }
  | { kind: "none" };
export interface Decision { change: Change; outcome: Outcome }
export interface Repository {
  read(): Promise<Snapshot>;
  // Bind one dataset. Read, decide, check uniqueness/revisions and persist the whole
  // change inside one transaction. Resolve the result only after commit.
  transact(decide: (snapshot: Snapshot) => Decision): Promise<Outcome>;
}
// The dataset identity and the records are read from one consistent snapshot.
export interface LocalSnapshot extends Snapshot { datasetId: Id }
export interface LocalRepository extends Repository {
  read(): Promise<LocalSnapshot>;
  close(): void;
}
export interface Environment { now(): Instant; nextId(): Id; comparisonZone: Zone }
export type Result<T> = { ok: true; value: T } | { ok: false; error: {
  code: ErrorCode; field?: string; recovery: Recovery; currentRevision?: Revision; matches?: DuplicateMatch[];
} };
