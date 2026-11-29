# TrialGuard Product Requirements Document

## Status

Draft for MVP scoping. Items marked **confirmed** originate from the project brief; items marked **proposed** require validation or approval.

## 1. Goal

Help an individual prevent unwanted subscription charges by making upcoming free-trial and renewal cancellation deadlines visible and actionable.

## 2. MVP scope

### In scope (proposed)

1. Responsive PWA shell suitable for laptop, phone, and tablet screens.
2. Manual create, view, edit, and archive/delete workflow for a subscription record.
3. Record name, price, currency, billing cadence, trial end or next renewal, cancellation buffer, cancellation URL, and notes.
4. Calculate and display a cancellation deadline from the renewal/trial date and user-selected safety buffer.
5. Display subscriptions ordered by urgency, including expired/overdue states.
6. Provide a clearly defined dashboard estimate of money at risk.
7. Warn before likely duplicate records are created.
8. Store data privately by default; exact persistence approach is unresolved.
9. Automated tests for calculation and duplicate-detection domain logic.

### Explicitly out of scope for the MVP

- Gmail account connection and automatic email detection.
- Pasted-text AI extraction, screenshot OCR, or a browser extension.
- Google Calendar integration.
- Email, SMS, or push reminder delivery guarantees.
- Cancellation confirmation detection.
- Bank connections, card data, or automatic cancellation actions.
- Mandatory paid services or AI APIs.

## 3. Functional requirements

| ID | Requirement | Status |
| --- | --- | --- |
| FR-1 | Users can manually add a subscription or trial. | Confirmed intent |
| FR-2 | A record supports a name, monetary amount, currency, cadence, next billing/trial date, cancellation buffer, cancellation reference, and optional notes. | Proposed detail |
| FR-3 | The product calculates a cancellation deadline using the stored date and configured buffer. | Confirmed intent / proposed formula |
| FR-4 | Users can edit or remove/archived records. | Proposed |
| FR-5 | The dashboard highlights approaching and overdue cancellation deadlines. | Proposed |
| FR-6 | The product warns about likely duplicates before saving. | Confirmed intent |
| FR-7 | The product provides a money-at-risk view. | Confirmed intent |
| FR-8 | User data can be retained without payment or banking details. | Confirmed constraint |

## 4. Non-functional requirements

| ID | Requirement | Status |
| --- | --- | --- |
| NFR-1 | The interface is responsive across laptop, phone, and tablet viewport sizes. | Confirmed intent |
| NFR-2 | The application is structured as a modular monolith initially. | Confirmed |
| NFR-3 | The implementation has no mandatory paid AI API. | Confirmed |
| NFR-4 | Date and timezone behavior is deterministic and tested. | Proposed quality requirement |
| NFR-5 | Accessible interaction and readable urgency states are supported. | Proposed quality requirement |
| NFR-6 | All external content is treated as untrusted. | Confirmed |

## 5. Proposed domain rules requiring approval

- A cancellation deadline equals `next billing or trial end date − safety buffer` in the subscription’s selected timezone.
- A missing price excludes a record from money-at-risk totals and is visibly identified as incomplete.
- Money at risk initially means the next known charge amount for active records with a future billing or trial-end event; it excludes taxes, price changes, and unknown fees.
- A likely duplicate has normalized matching names plus matching or near-matching billing dates/cadences. The user always makes the final save decision.
- Records are never automatically cancelled; cancellation links are user-initiated navigation only.

## 6. Security and privacy requirements

- Never store payment-card data or bank credentials.
- Minimize collection, storage, and permissions.
- Encode or safely render user-provided and future external text; do not render arbitrary HTML.
- Do not follow untrusted links automatically.
- Document consent, scopes, retention, and deletion behavior before adding integrations.
- Avoid logging personal subscription data in production diagnostics.

## 7. Acceptance criteria for an implementation-ready MVP

- A user can add, edit, and remove/archive a manually entered free trial or recurring subscription.
- The displayed cancellation deadline changes correctly when the event date or buffer changes.
- Urgent and overdue records are visually distinguishable without relying only on color.
- A likely duplicate warning appears for defined duplicate conditions.
- The money-at-risk definition is visible in the product and matches its calculation.
- Automated tests cover core calculations, edge dates, and duplicate rules.
- No application workflow requests financial-account access or card details.

## 8. Open decisions

1. Local-only persistence versus optional account-backed synchronization.
2. Supported currencies, locale behavior, and exchange-rate treatment.
3. Required reminder mechanism and reliability expectations.
4. Exact timezone model: user profile timezone, per-record timezone, or both.
5. Archive versus permanent deletion behavior and data export/import needs.
6. Initial deployment choice and its privacy implications.
