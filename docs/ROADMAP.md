# TrialGuard Roadmap

## Status

This approved release sequence has no delivery dates yet. Official challenge lifecycle-stage names remain unknown and are intentionally not invented here.

## Phase 0 — Foundation

- Maintain product, requirements, risk, repository, and evidence documentation.
- Create architecture decisions and an implementation plan for V0.1 and V0.2.
- Resolve V0.2 identity, secure storage, sync, closed-site reminders, timezone, and calendar decisions.

## V0.1 — Functional Prototype

- Build responsive PWA foundations and local subscription editing.
- Implement monthly, annual, and custom renewal tracking; provider deadlines; 48-hour configurable buffers; cancellation URLs; urgency views; duplicate warnings; and the three subscription-intent choices.
- Implement separate original-currency money-at-risk views with unknown-price review states and a distinction between unplanned potential charges and intentionally accepted commitments.
- Test core date and reminder calculations.
- Preserve a persistence adapter boundary for V0.2 migration.

## V0.2 — Usable MVP

- Add authentication, secure cloud storage, and cross-device synchronization.
- Add Google Calendar integration with documented consent, scopes, revocation, and event behavior.
- Add cancellation reminders that work while the website is closed, with verified platform limitations.
- Add basic export/deletion, offline improvements, and accessibility refinement.

## V0.3 — Intelligent MVP

- Add authorized Gmail detection through a review inbox.
- Add rule-based extraction and smart pasted-text capture with untrusted-input boundaries.
- Add duplicate merging and cancellation-confirmation detection.
- Add browser-based capture only if timeline, permission, and security review allow it.

## V1.0 — Challenge Release

- Stabilize and test supported functionality.
- Provide a public deployment or runnable release and synthetic-data demo mode.
- Complete privacy/security review, CI/CD, public documentation, and authentic evidence pack.

## Decision gates

| Gate | Required decision | Why it matters |
| --- | --- | --- |
| V0.1 architecture | Local data model and persistence adapter | Enables a controlled V0.2 migration. |
| V0.2 architecture | Authentication, cloud storage, and synchronization design | Synchronization is required, but provider/privacy design is open. |
| V0.2 reminders | Closed-site delivery mechanism and platform scope | Required capability with platform-specific constraints. |
| Data rules | Timezones, custom cadence, currencies, subscription-intent lifecycle separation, export, deletion | Determines user-visible correctness. |
| Release path | Hosting/runnable release and CI/CD approach | Determines cost, privacy, and challenge evidence. |
