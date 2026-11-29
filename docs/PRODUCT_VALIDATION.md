# TrialGuard Product Validation

## Conclusion

The problem is supported by a visible market of trackers that focus on missed trials, recurring charges, reminders, discovery, and cancellation guidance. TrialGuard should compete on a coherent, privacy-first decision workflow rather than claiming to be the first or only product with any individual feature. See [competitor analysis](COMPETITOR_ANALYSIS.md) for sources, access date, and limitations.

## Positioning to validate through implementation and user feedback

TrialGuard aims to help people prevent unwanted charges before they occur through:

- Cross-platform access and V0.2 cross-device synchronization.
- Minimal manual entry first, with privacy-reviewed capture methods deferred to V0.3.
- Explicit user intent before renewal, clear deadlines, cancellation links, and a lifecycle that does not mistake intent for an outcome.
- Free personal usage wherever feasible, with no mandatory paid AI API and no collection of bank or payment-card credentials.
- Separate original-currency views, unknown-price review states, and truthful money-at-risk messaging.

These are product decisions and hypotheses, not claims of market uniqueness or validated user outcomes.

## Confirmed V0.1 subscription-intent requirement

Each subscription has an intent chosen by the user:

| Stored value | User meaning | Reminder emphasis |
| --- | --- | --- |
| `cancel_before_renewal` | The user intends to cancel before the next renewal. | Escalate before the independently calculated cancellation deadline. |
| `decide_before_renewal` | The user needs to make a decision before the next renewal. | Prompt for a decision before the independently calculated safety buffer. |
| `continue_subscription` | The user accepts the recurring commitment for now. | Retain a non-urgent renewal notice. |

When no explicit selection has been made, the default is `decide_before_renewal`.

## Required conceptual separation

Subscription intent is not:

- Actual subscription lifecycle status.
- Cancellation confirmation status.
- Reminder delivery or acknowledgement status.

An intent to cancel never confirms cancellation. A provider’s stated cancellation deadline and the configured safety buffer remain independent of intent. The detailed state machine, persistence representation, cancellation evidence, and reminder-delivery model are deferred to high-level system design.

## Money-at-risk treatment

Money at risk must distinguish unplanned potential charges (records with cancel or decide intent) from intentionally accepted commitments (continue intent). Unknown prices remain unresolved and must never become zero. Totals remain separated by original currency; conversion or cross-currency aggregation is not implied.

## Scope impact

This requirement belongs in V0.1 because it improves manual-entry value without requiring an external integration. It does not introduce automatic cancellation, banking access, paid AI, OCR, email scanning, browser permissions, or cross-device synchronization. Those remain scoped as already described in the PRD and roadmap.

## Remaining validation questions

- What wording and reminder timing help users make decisions without causing alert fatigue?
- Which lifecycle and acknowledgement states are necessary for a trustworthy V0.1 interface versus later releases?
- How should manually confirmed cancellation evidence be represented without treating it as provider verification?
- What accessibility patterns make intent and urgency comprehensible without color alone?
