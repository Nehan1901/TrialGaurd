# TrialGuard Codex Evidence Pack — Initial Template

## Status

This is an initial internal template. The official challenge Evidence Pack format and lifecycle stage names are not yet available. Replace or map this structure only after official guidance is verified.

## Project identification

- Project: TrialGuard
- Repository URL: Pending
- Live URL or runnable release: Pending
- Challenge submission URL: Pending
- Last updated: 2026-11-29

## Problem and intended outcome

TrialGuard aims to help people avoid unwanted free-trial and subscription charges by giving them a privacy-conscious, cross-platform place to track deadlines and cancellation buffers.

## Lifecycle evidence index

| Official stage name | Work completed | Codex capability/model record | Artifacts | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| Pending official guidance | Project initialization and product scoping | See `MODEL_SELECTION.md` and `CODEX_LOG.md` | `README.md`, `docs/`, `AGENTS.md` | Documentation reviewed during creation; no app tests exist. | In progress |

## Decisions and tradeoffs

| Decision | Rationale | Alternatives considered | Status |
| --- | --- | --- | --- |
| Begin with manual tracking rather than automatic detection. | Keeps the MVP useful while avoiding sensitive OAuth, extraction, and operational complexity. | Gmail detection, OCR, browser extension, AI extraction. | Proposed MVP boundary |
| Keep initial architecture modular monolith. | Aligns with the stated constraint and avoids premature distributed-system complexity. | Separate services. | Confirmed constraint |
| Avoid bank and card data. | Required privacy and scope constraint. | Financial aggregation. | Confirmed constraint |

## Verification evidence

| Date | Item | Command or method | Result |
| --- | --- | --- | --- |
| 2026-11-29 | Workspace inspection | Read-only Git status and file listing | Empty initialized Git repository observed; no commits. |

## Risks and mitigations

| Risk | Planned mitigation | Status |
| --- | --- | --- |
| Missed deadline from timezone/date errors | Define timezone policy and test date calculations before implementation. | Open |
| Sensitive integration permissions | Defer Gmail/calendar work; document scopes and consent before implementation. | Open |
| Untrusted external content | Validate and safely render all external inputs; use review inboxes for future integrations. | Open |
| Reminder delivery reliability | Define platform expectations before promising notifications. | Open |

## Outstanding official-guidance mapping

- [ ] Verify official lifecycle stage names.
- [ ] Verify mandatory Evidence Pack fields and format.
- [ ] Map repository artifacts to official stages.
- [ ] Add public repository, release/live URL, and factual commit evidence when they exist.
