# TrialGuard Codex Evidence Pack — Initial Template

## Status

This is an initial internal template. The official challenge Evidence Pack format and lifecycle stage names are not yet available. Replace or map this structure only after official guidance is verified.

## Project identification

- Project: TrialGuard
- Repository URL: `https://github.com/Nehan1901/TrialGaurd.git` (push to `origin/main` succeeded; public visibility not independently verified)
- Live URL or runnable release: Pending
- Challenge submission URL: Pending
- Last updated: 2026-11-29

## Repository chronology context

- At the start of the TG-001 documentation activity, the working tree was observed as an initialized repository without the TrialGuard planning artifacts. That was a factual observation of the workspace at that time, not a claim about all Git history.
- The initial commit (`56e882d`, 2026-11-29) contained only `LICENSE`. The documentation foundation was added in `57743bf`, then the release scope was refined in `8720744` after a merge commit (`e6ceed2`).
- TG-002 later verified four commits on `main`, with the local `origin/main` reference at `8720744`. This is the current repository observation as of 2026-11-29; it does not invalidate the initial TG-001 workspace observation.

## Problem and intended outcome

TrialGuard aims to help people avoid unwanted free-trial and subscription charges by giving them a privacy-conscious, cross-platform place to track deadlines and cancellation buffers.

## Lifecycle evidence index

| Official stage name | Work completed | Codex capability/model record | Artifacts | Verification | Status |
| --- | --- | --- | --- | --- | --- |
| Pending official guidance | Project initialization, product scoping, and product-owner approval of incremental release scope | See `MODEL_SELECTION.md` and `CODEX_LOG.md` | `README.md`, `docs/`, `AGENTS.md`, `evidence/` | Documentation consistency reviewed; no app tests exist. | In progress |

## Decisions and tradeoffs

| Decision | Rationale | Alternatives considered | Status |
| --- | --- | --- | --- |
| Begin with manual tracking rather than automatic detection. | Keeps the MVP useful while avoiding sensitive OAuth, extraction, and operational complexity. | Gmail detection, OCR, browser extension, AI extraction. | Proposed MVP boundary |
| Release V0.1 before V0.2 synchronization and closed-site reminders. | Enables a focused functional prototype while retaining synchronization and reminders as required usable-MVP capabilities. | Attempt all capabilities in one release. | Confirmed product-owner decision |
| Keep original currencies separate and show unknown prices as unresolved. | Prevents misleading money-at-risk totals. | Treat unknown as zero or silently convert/sum currencies. | Confirmed product-owner decision |
| Provider deadlines override estimated deadlines; default buffer is 48 hours. | Preserves explicit provider information while maintaining a practical default. | Estimate-only deadlines; another default buffer. | Confirmed product-owner decision |
| Keep initial architecture modular monolith. | Aligns with the stated constraint and avoids premature distributed-system complexity. | Separate services. | Confirmed constraint |
| Avoid bank and card data. | Required privacy and scope constraint. | Financial aggregation. | Confirmed constraint |

## Verification evidence

| Date | Item | Command or method | Result |
| --- | --- | --- | --- |
| 2026-11-29 | Workspace inspection | Read-only Git status and file listing | Original work-log observation: an initialized workspace without TrialGuard planning artifacts was inspected. TG-002 chronology verification later established that a LICENSE-only initial commit already existed. |
| 2026-11-29 | TG-002 chronology verification | Read-only `git show`, `git ls-tree`, branch, remote, and log inspection | Initial commit contained `LICENSE`; later commits added and refined documentation; four commits were present at TG-002 review. |

## Risks and mitigations

| Risk | Planned mitigation | Status |
| --- | --- | --- |
| Missed deadline from timezone/date errors | Define timezone policy and test date calculations before implementation. | Open |
| Sensitive integration permissions | Defer Gmail/calendar work; document scopes and consent before implementation. | Open |
| Untrusted external content | Validate and safely render all external inputs; use review inboxes for future integrations. | Open |
| Reminder delivery reliability | Define platform expectations before promising notifications. | Open |
| Cloud synchronization and authentication | Select a privacy-conscious, affordable design with a migration-safe boundary from local persistence. | Open |

## Outstanding official-guidance mapping

- [ ] Verify official lifecycle stage names.
- [ ] Verify mandatory Evidence Pack fields and format.
- [ ] Map repository artifacts to official stages.
- [ ] Add public repository, release/live URL, and factual commit evidence when they exist.
