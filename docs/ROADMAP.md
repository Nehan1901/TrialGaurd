# TrialGuard Roadmap

## Status

This approved release sequence has no delivery dates yet. Official challenge lifecycle-stage names remain unknown and are intentionally not invented here.

## Phase 0 — Foundation

- Maintain product, requirements, risk, repository, and evidence documentation.
- Create architecture decisions and an implementation plan for V0.1 and V0.2.
- Use the [approved TG-005 design](ARCHITECTURE.md) for identity, secure storage, sync, deadlines and Calendar reminders.

## V0.1 — Functional Prototype

- Build responsive PWA foundations and local subscription editing.
- Implement monthly, annual, and custom renewal tracking; provider deadlines; 48-hour configurable buffers; cancellation URLs; urgency views; duplicate warnings; and the three subscription-intent choices.
- Implement separate original-currency money-at-risk views with unknown-price review states and a distinction between unplanned potential charges and intentionally accepted commitments.
- Test core date and reminder calculations.
- Use IndexedDB behind a persistence adapter. Optional user-initiated `.ics` export can follow core date tests if time permits.

### Product gaps and release order

| Priority | Journey and acceptance |
| --- | --- |
| Essential for local release · TG-013 | A first-time visitor can start with an empty personal workspace or try the labeled demo. Returning users can reopen and edit offline after setup. Test backups, preview collisions, confirm restore/deletion and recover from interrupted writes. Keep unknown dates, overdue decisions and delivery limitations visible. Verify keyboard navigation, narrow layouts and recovery on supported browsers. |
| Essential for public release · TG-013A, next | Deliver the Index landing page, features/how it works, About, help/FAQs, changelog, privacy, terms and contact/support. Link to the working account-free app and demo. Exercise the existing 404 and add user-facing error recovery. Owner must approve legal copy and designate a monitored destination for support (proposed: GitHub Issues in `Nehan1901/TrialGaurd` for public, non-sensitive reports, subject to confirming it is enabled and monitored; private contact still needs an owner-supplied channel). Validate every link before publication. |
| Intelligent capture · directly after TG-013A | Offer screenshot, pasted-text and manual entry. Prefer local OCR, share a bounded structured parser, minimize raw retention and require editable review, duplicate checks and explicit save. Test uncertain fields and abandoned capture. |
| Connected product · separate milestone | Keep account-free use. Deliver genuine Supabase account creation/login with Google identity-only OAuth and verified passwordless mail delivery. Exercise callback errors, expiry, rate limits, sign-out and server-enforced account isolation. Introduce account settings, optional previewed local import, cross-device reads, export and account deletion. Verify two-account isolation and removal before release. |
| Connected integrations | Introduce a review inbox and separately consented Calendar/Gmail access via account settings. Verify grant revocation, delivery state and reminder failure recovery before advertising connected reminders. |
| Optional later | Evaluate standalone calendar-file export, calendar views and subscription insights against demonstrated user needs. A downloaded file cannot establish reminder delivery. |

## V0.2 — Usable MVP

- Add Google identity-only authentication, authoritative PostgreSQL/Supabase storage and validated, user-approved import. Require online signed-in writes with revision-based conflict detection.
- Add cross-device reads and a separately authorized dedicated Google Calendar with visible scheduling health. Include a user-initiated test reminder if feasible.
- Add cancellation reminders that work while the website is closed, with verified platform limitations.
- Add basic export/deletion, offline shell and connectivity feedback, and accessibility refinement.

## V0.3 — Intelligent MVP

- Add authorized Gmail detection through a review inbox.
- Reuse the reviewed-text extraction pipeline for bounded Gmail polling, with its own untrusted-input boundary.
- Add duplicate merging and cancellation-confirmation detection.
- Add browser-based capture only if timeline, permission, and security review allow it.

## V1.0 — Challenge Release

- Stabilize and test supported functionality.
- Provide a public deployment or runnable release and isolated synthetic demo mode with fake providers, reset and fake-clock controls.
- Complete privacy/security review, CI/CD, public documentation, and authentic evidence pack.

## Decision gates

| Gate | Required decision | Why it matters |
| --- | --- | --- |
| V0.1 architecture | Detail record identity, schema versions and the IndexedDB adapter | Enables a controlled V0.2 import. |
| V0.2 architecture | Validate tenant isolation, revision conflicts and import recovery | Provides evidence for the approved cloud-authoritative design. |
| V0.2 reminders | Verify closed-site delivery on claimed Calendar clients | Device settings and platform behavior affect delivery. |
| Data rules | Detail custom cadence, state representation, currencies, export and deletion recovery | Preserves the approved date, intent and retention policies. |
| Release path | Hosting/runnable release and CI/CD approach | Determines cost, privacy, and challenge evidence. |
