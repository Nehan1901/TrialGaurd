# ADR 0003 · Billing, provider cutoffs and recommended action time

**Accepted 2026-11-29.** A provider deadline is a fact about the cancellation window. The action time tells a person when to act. The app needs both to explain an early prompt.

**Decision.** Preserve original date values, precision, exact instants when supplied, source timezone and provenance. Resolve a date-only input to the beginning of its civil date in the relevant IANA zone for planning. Label that boundary as estimated and display the original date. An exact instant with an explicit offset stays exact. Do not invent a source zone for future recurrence.

| Usable inputs | Recommended action time | What the person sees |
| --- | --- | --- |
| Billing or trial-end boundary and provider cutoff | Earlier of the provider cutoff and billing boundary minus the configured buffer | Billing value and precision, actual provider cutoff and recommended action time |
| Billing boundary only | Billing boundary minus the buffer | Estimated action deadline and its basis |
| Provider cutoff only | Provider cutoff | Stated cutoff with its precision. Billing time stays unknown. |
| Neither resolves safely | Unscheduled, needs review | Original inputs and the unresolved date or zone |

The configurable default is **48 elapsed hours**. Apply it once to the billing boundary. For example, with Friday 12:00 UTC billing, Wednesday 12:00 UTC is the buffered action time. A Thursday 09:00 provider cutoff leaves the Wednesday recommendation in place. A Tuesday 18:00 cutoff moves the recommendation to Tuesday 18:00. With only that Tuesday cutoff, the recommendation stays Tuesday 18:00. Intent changes reminder emphasis only.

**Calendar arithmetic.** Advance monthly and annual renewals in the record's zone from the original anchor, clamping to the last valid day when needed. January 31 → February 28 → March 31 in a non-leap year. A February 29 anchor returns on the next applicable leap year. Proposed custom intervals use a positive bounded integer and a calendar unit. Keep interval validation and supported units explicit in the data model. Subtract elapsed hours after resolving an occurrence to an instant. A DST transition can therefore change the local clock hour of the prompt.

**Uncertainty and past times.** Ask for the applicable zone when a civil date or wall time lacks one. For an ambiguous or nonexistent entered wall time, ask for clarification. For a date-only value use the first valid instant on the specified civil day. Flag a skipped civil day for review. Use any independently resolved boundary as a provisional warning, visibly identify the outstanding uncertainty, and withhold a precise managed reminder if that uncertainty could move the action earlier. A passed action time prompts once immediately if the cutoff or billing boundary still leaves time. A passed cutoff is overdue and calls for a status check. Keep the unresolved occurrence visible until the person reviews it.

**Alternatives and consequences.** Device-local midnight would change a deadline during travel. End-of-day could put the prompt after a morning charge. Subtracting another buffer from a provider cutoff could escalate a short trial days too early. Test both orders of the minimum, exact/date-only inputs, non-hour offsets, DST gaps/overlaps, month-end, leap years, unknown inputs and past-due trials with a fake clock. [Product requirements](../PRD.md)
