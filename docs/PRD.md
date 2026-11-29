# TrialGuard Product Requirements Document

## Status

**Confirmed** items are product-owner decisions. The [TG-005 architecture](ARCHITECTURE.md) records approved design choices and identifies remaining implementation decisions.

## Goal

Help an individual prevent unwanted subscription charges by making cancellation deadlines and upcoming charges visible and actionable.

## V0.1 — Functional Prototype

### Confirmed scope

1. Responsive PWA for laptop, phone, and tablet viewports.
2. Local manual subscription registration and editing.
3. Free-trial and recurring renewal tracking for monthly, annual, and custom intervals.
4. Configurable cancellation safety buffer with a 48-hour default.
5. Cancellation URL and basic duplicate warnings.
6. Money-at-risk dashboard.
7. Tested date and reminder calculations.
8. Persistence boundaries that allow migration to V0.2 cloud storage without unnecessary domain/UI rewriting.
9. Subscription intent with independent lifecycle, confirmation, and reminder-status concepts.

### Functional requirements

| ID | Requirement | Status |
| --- | --- | --- |
| FR-1 | Users can manually create and edit subscription or trial records. | Confirmed |
| FR-2 | A record includes name, known price, original currency, cadence, next event date, cancellation buffer, provider deadline when known, cancellation URL, notes, and subscription intent. | Confirmed core fields; detailed model open |
| FR-3 | Monthly, annual, and custom renewal intervals are supported. | Confirmed |
| FR-4 | The default safety buffer is 48 hours and users can configure it. | Confirmed |
| FR-5 | An explicit provider cutoff is the authoritative cancellation deadline. The recommended action time can be earlier. | Confirmed |
| FR-6 | Recommend action at the earlier of the provider cutoff and billing time minus the configured buffer when both are known. With only billing, use the buffered estimate. With only a cutoff, use that cutoff. | Confirmed |
| FR-7 | The dashboard shows approaching and overdue cancellation deadlines. | Proposed detail |
| FR-8 | The product gives a likely-duplicate warning before save. | Confirmed intent |
| FR-9 | Money at risk represents potential upcoming charges requiring a user decision. | Confirmed |
| FR-10 | Unknown prices are visible as unresolved and are never treated as zero. | Confirmed |
| FR-11 | Original currencies are retained and not silently combined. | Confirmed |
| FR-12 | A user selects `cancel_before_renewal`, `decide_before_renewal`, or `continue_subscription` for each record. When no explicit selection exists, the product uses `decide_before_renewal`. | Confirmed |
| FR-13 | Subscription intent, actual lifecycle status, cancellation-confirmation status, and reminder-delivery/acknowledgement status remain separate concepts. | Confirmed |
| FR-14 | Intent to cancel is never treated as confirmed cancellation. Provider cancellation deadlines and safety buffers are independent of intent. | Confirmed |

### Deadline policy

Preserve original date values, precision, exact instants and source timezone. For a date-only value, plan conservatively from the beginning of the specified civil date in the relevant IANA zone and label it estimated. The default buffer is 48 elapsed hours before billing. Apply it once. Show billing time or its estimate, the provider cutoff and recommended action time distinctly. Uncertain zones need review, and a passed cutoff remains visible. [Deadline decision and examples](decisions/0003-deadline-policy.md)

### Other domain rules and proposed details

- Known monetary risks are grouped by original currency; records with unknown prices are shown separately as needing review.
- Likely duplicates use normalized names plus matching or near-matching dates/cadences; the user makes the final decision.
- Cancellation links only support user-initiated navigation; TrialGuard never cancels a subscription automatically.
- Intent changes reminder emphasis. Cancel intent prompts cancellation action, decide intent asks for a decision by the recommended action time, and continue intent retains a non-urgent renewal notice.
- Money at risk distinguishes unplanned potential charges (cancel or decide intent) from intentionally accepted recurring commitments (continue intent). Unknown prices remain unresolved rather than zero, and currencies remain separate.

V0.1 may optionally export an `.ics` file for manual import. A file download establishes export only.

## V0.2 — Usable MVP

### Confirmed scope

- Google identity-only authentication, authoritative PostgreSQL/Supabase storage and cross-device synchronization. Signed-in writes require connectivity and expected revisions. Import local records only after validation, preview and user approval.
- Separately authorized integration with a dedicated TrialGuard Google Calendar.
- Cancellation reminders that work while the website is closed.
- Basic data export and deletion.

Show save, pending scheduling, provider-confirmed scheduling, connection failures, overdue work and user acknowledgement separately. A user-initiated test reminder can record actual device observation. [Reminder design](INTEGRATION_DESIGN.md)

## V0.3 — Intelligent MVP

### Confirmed scope

- Separately authorized Gmail detection through bounded polling, rule-based extraction and independently usable pasted confirmation text. Manual tracking and paste remain available during Gmail failures.
- Subscription review inbox, duplicate merging, and cancellation-confirmation detection.
- Browser-based capture if feasible within the timeline.

Show candidate expiry and prioritize review of imminent deadlines before cleanup. Raw input is transient, unreviewed candidates expire after 30 days, sanitized job diagnostics after 14 days, and tokens are retained while connected. Confirmed subscriptions and cancellation history are retained until user deletion. Backup retention depends on verified operational policy. [Retention and deletion](THREAT_MODEL.md)

## Non-functional and security requirements

- Modular monolith initially; local storage must be replaceable by V0.2 cloud storage without unnecessary rewrites.
- Remain free for personal usage wherever feasible; no mandatory paid AI API.
- Never collect bank credentials or payment-card data.
- Treat external content as untrusted: validate, constrain, and safely render it; never automatically follow untrusted links.
- Document consent, scopes, retention, deletion, and revocation before account integrations.
- Date/timezone behavior must be deterministic and tested; urgency cannot rely on color alone.

## Acceptance criteria for an implementation-ready V0.1

- A user can create and edit locally stored trial and recurring-subscription records.
- The 48-hour default buffer is applied and can be changed.
- A provider cutoff is labeled as the authoritative deadline even when the recommended action time is earlier.
- Calculations work for supported cadences and tested date edge cases.
- Known monetary risk is grouped by original currency and unknown prices are not zero.
- Likely duplicates are warned about, but users retain the save decision.
- Records without an explicit intent use `decide_before_renewal`; the user can revise intent without asserting that a cancellation has occurred.
- Automated tests cover date/reminder, money-at-risk, and duplicate rules.

## Open decisions

1. Detailed schema, constraints, revision and import representations.
2. Verified device/platform support for closed-site Calendar reminders.
3. Final OAuth configuration, scope review, revocation boundaries and public-release eligibility.
4. Custom-interval units and representation of ambiguous source dates.
5. Currency display/locales and whether optional conversion is ever allowed.
6. Archive semantics, export schema, deletion recovery, deployment eligibility and verified backup retention.
7. Detailed lifecycle states, cancellation-confirmation evidence, reminder-delivery/acknowledgement states, and the database representation of intent.
