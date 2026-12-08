# Codex Work Log

Record factual project work here as it occurs. Do not add planned work as completed work.

| Date | Work performed | Artifacts changed | Verification | Model / reasoning notes |
| --- | --- | --- | --- | --- |
| 2026-11-29 | Inspected empty initialized Git workspace; analyzed product scope, ambiguity, risks, MVP boundary, and documentation plan. After user approval, created initial repository documentation and evidence templates. | `AGENTS.md`, `README.md`, `docs/`, `evidence/`, `.gitignore` | Repository inspection only; no application tests exist or were run. | Primary engineering agent used; exact model and reasoning-effort metadata not independently recorded here. |
| 2026-11-29 | Product owner approved an incremental release strategy and clarified V0.1, V0.2, V0.3, and V1.0 scope; confirmed cross-device sync and closed-site reminders for V0.2 plus domain, currency, privacy, and migration rules. Updated existing planning and evidence documents without application implementation. | `README.md`, `docs/PRODUCT_BRIEF.md`, `docs/PRD.md`, `docs/ROADMAP.md`, `evidence/CHALLENGE_REQUIREMENTS.md`, `evidence/CODEX_LOG.md`, `evidence/EVIDENCE_PACK.md` | Documentation consistency review; no application tests, dependencies, services, or deployments were created or run. | Primary engineering agent used; exact model and reasoning-effort metadata not independently recorded here. |
| 2026-11-29 | Completed approved TG-002, TG-003, and TG-004 documentation updates: repository/instruction review, competitor research, product validation, and V0.1 subscription-intent clarification. | `AGENTS.md`, `docs/`, `evidence/` | Read-only Git chronology, status, remote, tracked-file, secret-pattern, documentation-consistency, and diff checks; web research against named competitor sites and public repositories. No application tests, dependencies, services, or deployments were created or run. | Primary engineering agent used; exact model and reasoning-effort metadata not independently recorded here. |
| 2026-11-29 | Reviewed repository planning and official provider sources, presented TG-005 alternatives, and documented the approved architecture, product clarifications and retention decisions. | [TG-005 evidence and file index](TG-005_SYSTEM_DESIGN.md), design documents and ADRs, PRD, roadmap, README, model record | Documentation verification is recorded in the TG-005 evidence. No application tests ran. | GPT-6.2 Astra, High reasoning effort (developer-provided). |
| 2026-11-29 | Inspected the TG-005 baseline, presented the TG-006 model, and documented the owner-approved design and clarifications for local storage, cloud ownership, reminder planning and import/deletion races. | [TG-006 evidence and file index](TG-006_DATA_MODEL_DESIGN.md), model record | Read-only artifact checks are recorded in the TG-006 evidence. SQL is review-only. | Actual model and reasoning effort unconfirmed. |
| 2026-11-29 | Documented the approved TG-007 API, local commands, domain algorithms, verified-identity transaction design and V0.1 implementation sequence. | [TG-007 evidence and file index](TG-007_API_AND_LOW_LEVEL_DESIGN.md), model record | Reviewed contracts and ran standalone date and decimal examples. Database and application acceptance remain pending. | Actual model and reasoning effort unconfirmed. |
| 2026-11-29 | Completed read-only TG-008A design-tool research. The owner later accepted the toolkit and approved preserving the findings. | [TG-008A research and approval](TG-008A_DESIGN_TOOLKIT.md) | Inspected upstream revisions, manifests, permissions, licenses and hashes. No install during TG-008A. | Intended Astra / High, actual variant and effort unconfirmed. |
| 2026-12-02 | Completed the TG-008B decision package after the approved project-local skill install. Created three static concepts with shared synthetic fixtures and preserved actual browser previews. | [TG-008B evidence](TG-008B_VISUAL_EXPLORATION.md), [comparison](../prototypes/tg-008b/index.html) | Codex repo-scope discovery, two matching skill hashes, 80 Chrome assertions, 21 PNG dimensions, 10 font hashes/licenses and local links checked. | Exact variant and reasoning effort unconfirmed. Owner selection pending. |

| 2026-12-02 | Recorded the product owner’s final Index approval, specified the design, and built the synthetic Next.js application shell after the approved dependency install. Installed and applied the separately approved pinned Vercel review skill. | [TG-008C](TG-008C_INDEX_DESIGN.md), [TG-009](TG-009_APPLICATION_SHELL.md), root specification, local skills, app and CI files | Commands, rendered checks, browser evidence and limitations are recorded in TG-009. | Exact model variant and reasoning effort unconfirmed. |

| 2026-12-02 | Refined the Index overview after owner feedback and added themed calendar and dropdown controls with expanded time zone and currency options. | [TG-009 follow-up](TG-009_APPLICATION_SHELL.md#december-2-follow-up--overview-and-form-controls), design specification, UI and tests | Lint, strict type check, production build, 10 unit tests and 13 Chromium tests passed. Inspected new desktop and mobile renders. | Exact model variant and reasoning effort unconfirmed. |

## TG-010 readiness check · December 2, 2026

Inspected the TG-009 working tree on `main` at `beb5604`. The application shell, lockfile and tests were present as uncommitted work. Read the approved domain, database, application and design contracts. Proposed making the already locked `zod@4.6.7` a direct dependency and adding `@js-temporal/polyfill@0.5.1` for explicit source-zone arithmetic. Requested approval before installation. This check changed only this log.

`pnpm lint`, `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck` and `NEXT_TELEMETRY_DISABLED=1 pnpm build` passed. `pnpm test` passed all 10 existing tests. The sandbox denied the initial Playwright server bind on loopback port 3100. With loopback access, `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` passed all 13 Chromium tests. These results establish the pre-implementation baseline.

## TG-010 implementation · December 2, 2026

After dependency approval, implemented the deterministic domain functions, application commands, read queries and typed repository contract. Added 93 tests. The full 103-test suite passed under two host timezones. Lint, strict type checking, the production build and 13 Chromium regressions passed. [Files, commands, decisions and TG-011 handoff](TG-010_DOMAIN_ENGINE.md).

## TG-011 implementation · December 6, 2026

Implemented version 1 of the IndexedDB repository for the existing application commands. Verified the TG-010 baseline, reload, atomic rollback, two-tab conflicts, blocked upgrades and dataset isolation. Lint, strict type checking, 107 unit tests, the production build and 25 Chromium tests passed. Quota recovery was fault-injected. [Files, commands, limitations and TG-012 handoff](TG-011_INDEXEDDB.md).

## TG-012 implementation · December 7, 2026

Connected the Index screens to domain commands and the isolated personal and demo IndexedDB repositories. Verified the personal filing and management workflows, conflict and storage recovery, reminder timing, and keyboard interaction on a narrow screen. Lint, strict type checking, 110 unit tests, the production build and 35 Chromium tests passed. [Changed files, test commands, privacy considerations and TG-013 handoff](TG-012_FUNCTIONAL_UI.md).

## TG-012A · December 7, 2026

Refined the Index navigation, forms, dossier, reminder plan and activity history. Reviewed rendered desktop and mobile screens in both themes. Lint, strict types, production build, 110 unit tests and 38 Chromium tests passed. [Implementation evidence and screenshots](TG-012A_INDEX_POLISH.md).

## TG-012B · December 7, 2026

Verified unsaved-edit protection, occurrence review, field-specific validation and responsive interactions. Lint, strict types, 110 unit tests, the production build and 43 Chromium tests passed. [Evidence, screenshots and browser limits](TG-012B_INTERACTION_QUALITY.md).

## TG-013 · December 8, 2026

Added build-verified offline shells, versioned personal backups, selective restore and confirmed personal-data deletion. Exercised interrupted writes, stale approvals, offline mutation and worker replacement against the production build. Lint, strict types, 113 unit tests, build and 47 Chromium tests passed. [Files, test scope, rendered preview and release limits](TG-013_LOCAL_FOUNDATION.md).

## Logging rules

- Use the date in the project owner’s local timezone when known.
- State what was actually done, not what was intended.
- Link or name artifacts that can be inspected.
- Record verification commands and outcomes accurately.
- Record model and reasoning details only when they are known from the working context.
