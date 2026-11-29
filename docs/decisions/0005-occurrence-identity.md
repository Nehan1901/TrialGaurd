# ADR 0005 · Stable identity for a renewal occurrence

**Accepted 2026-11-29, TG-006.** A provider can change a trial date after a user has acknowledged a reminder. A new paid cycle can also arrive with the same provider and plan. These actions have different consequences for user history and external events.

**Decision.** Give each confirmed or unresolved tracked occurrence a UUID and a sequence within its subscription. Permit at most one current occurrence. A correction keeps the UUID and re-evaluates existing reminder slots. Explicit advancement closes the current occurrence, withdraws its work and creates the next UUID atomically. Keep acknowledgements and cancellation evidence independent. Unknown cadence leaves a known cutoff available for scheduling.

**Alternatives.** A timestamp-derived ID turns a correction into a second Calendar event and loses the acknowledgement context. Keeping only the next date on the subscription requires reconstructing past user actions during import and retry. Pre-generating the entire series adds unverified renewals and cleanup work.

**Consequence.** One small occurrence store/table supports date corrections, scoped history, repeatable import and worker reconciliation. Test earlier deadlines after acknowledgement, same-cycle edits during a provider call and concurrent attempts to advance. [Domain rules](../DOMAIN_MODEL.md) · [Schema and verification plan](../DATABASE_DESIGN.md)
