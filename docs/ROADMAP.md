# TrialGuard Roadmap

## Roadmap status

This is a proposed sequence, not a delivery commitment. Dates and official challenge lifecycle stages are intentionally omitted until confirmed.

## Phase 0 — Discovery and project foundation

- Establish product brief, PRD, risk register, repository rules, and evidence templates.
- Resolve MVP decisions for storage, sync, reminders, money-at-risk, and timezone behavior.
- Define technical architecture and a tested implementation plan.

## Phase 1 — Manual tracking MVP

- Build the responsive PWA foundation.
- Implement local/private subscription record management.
- Implement trial/renewal calculations, safety buffers, urgency views, and duplicate warnings.
- Implement and test money-at-risk calculation after its definition is approved.
- Add data export/import only if accepted during architecture planning.

## Phase 2 — Reliability and user experience

- Improve offline behavior and accessibility.
- Evaluate platform-appropriate reminder mechanisms.
- Add integration-health and data-quality indicators only where applicable.
- Establish a runnable release or live deployment path consistent with cost and privacy constraints.

## Phase 3 — Assisted capture (separately approved)

- Evaluate pasted-detail extraction using optional, non-mandatory tooling.
- Evaluate client-side or open-source OCR with privacy and device-performance review.
- Prototype a browser extension only after defining its permission and trust boundary.

## Phase 4 — Account integrations (separately approved)

- Threat-model Gmail access, consent, OAuth scopes, storage, and revocation.
- Build a review inbox rather than directly importing external findings as trusted records.
- Evaluate calendar integration and cancellation-confirmation detection.

## Decision gates

| Gate | Required decision | Why it matters |
| --- | --- | --- |
| MVP architecture | Local-only versus synchronized data | Affects identity, storage, privacy, and cross-device claims. |
| Reminder design | In-app only versus background notifications/calendar | Determines reliability and platform scope. |
| Data rules | Money-at-risk, timezones, cadence, deletion | Determines user-visible correctness. |
| Release path | Static/local distribution versus hosted deployment | Determines operating cost and challenge runnable-release evidence. |
| Integration expansion | Gmail/OCR/extension approval | Introduces sensitive permissions and untrusted-input risks. |
