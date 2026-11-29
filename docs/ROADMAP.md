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

## V0.2 — Usable MVP

- Add Google identity-only authentication, authoritative PostgreSQL/Supabase storage and validated, user-approved import. Require online signed-in writes with revision-based conflict detection.
- Add cross-device reads and a separately authorized dedicated Google Calendar with visible scheduling health. Include a user-initiated test reminder if feasible.
- Add cancellation reminders that work while the website is closed, with verified platform limitations.
- Add basic export/deletion, offline shell and connectivity feedback, and accessibility refinement.

## V0.3 — Intelligent MVP

- Add authorized Gmail detection through a review inbox.
- Add rule-based extraction for bounded Gmail polling and independent pasted confirmation text, with untrusted-input boundaries. OCR is deferred beyond the challenge baseline.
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
