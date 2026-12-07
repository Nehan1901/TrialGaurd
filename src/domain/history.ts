import type { Id, Instant, Life, Revision, SlotName, Source } from "./values";

export type HistoryChange =
  | { action: "created" | "edited" | "archived" | "restored" }
  | { action: "date_corrected"; tightened: boolean; windowEnd: Instant | null; previousCutoffAt: Instant | null; cutoffAt: Instant | null; previousActionAt: Instant | null; actionAt: Instant | null }
  | { action: "advanced"; previousOccurrenceId: Id; previousLife: Life; resultingLife: Life }
  | { action: "cancel_confirmed"; accessEndDate: string | null; previousLife: Life; resultingLife: "cancelled" }
  | { action: "lifecycle"; previousLife: Life; resultingLife: Life }
  | { action: "acknowledged"; slot: SlotName; seenRevision: Revision; actionAt: Instant; cutoffAt: Instant | null }
  | { action: "snoozed"; slot: SlotName; until: Instant }
  | { action: "immediate_prompt"; slot: "primary" };
export type HistoryEvent = HistoryChange & {
  id: Id; subscriptionId: Id; occurrenceId: Id; revision: Revision; at: Instant; source: Source;
};

export function occurrenceHistory(history: readonly HistoryEvent[], occurrenceId: Id) {
  return history.filter(event => event.occurrenceId === occurrenceId).sort((a, b) => a.revision - b.revision);
}
