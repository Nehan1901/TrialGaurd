# TrialGuard

TrialGuard is a free-first, privacy-first, cross-platform subscription-management web application. It helps people avoid unwanted charges by tracking free trials and recurring subscriptions before renewal or billing deadlines.

## Current status

TG-009 provides a runnable Index preview with 24 synthetic subscriptions, an overview, searchable directory, dossier pages, a local form preview and appearance settings. TG-010 adds a tested TypeScript domain engine for deadlines, recurrence, lifecycle, reminders and exact money summaries. TG-011 adds a browser-tested IndexedDB repository with separate personal and demo datasets. The Index preview still uses synthetic records.

## Run locally

Use Node.js 24 and pnpm 12.23.0.

```sh
pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
NEXT_TELEMETRY_DISABLED=1 pnpm dev --hostname 127.0.0.1
```

Open http://127.0.0.1:3000. Use sample details in the form. Nothing entered there is saved.

```sh
pnpm lint
pnpm typecheck
pnpm test
NEXT_TELEMETRY_DISABLED=1 pnpm build
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm exec playwright install chromium
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e
```

Playwright launches the production build on loopback port 3100.

## Release strategy

- **V0.1 — Functional Prototype:** local manual tracking, subscription intent, calculations, cancellation links, duplicate warnings, and a money-at-risk dashboard.
- **V0.2 — Usable MVP:** authentication, secure cloud storage, cross-device synchronization, Google Calendar integration, reminders that work while the site is closed, export, and deletion.
- **V0.3 — Intelligent MVP:** authorized Gmail detection, rule-based and pasted-text capture, review workflows, duplicate merging, and feasible browser capture.
- **V1.0 — Challenge Release:** stable and tested release, synthetic-data demo mode, security/privacy review, CI/CD, public documentation, and authentic challenge evidence.

## Guiding constraints

- Target zero operating cost for personal usage wherever feasible.
- No mandatory paid AI APIs, bank-account access, or payment-card storage.
- Prefer open-source technologies and a modular monolith initially.
- Treat external email and webpage content as untrusted.
- Preserve a migration path from local V0.1 persistence to cloud-backed V0.2 persistence.

## Documentation

- [Index design specification](DESIGN.md)
- [Product brief](docs/PRODUCT_BRIEF.md)
- [Product requirements document](docs/PRD.md)
- [Roadmap](docs/ROADMAP.md)
- [System architecture and decision records](docs/ARCHITECTURE.md)
- [Integration design](docs/INTEGRATION_DESIGN.md), [threat model](docs/THREAT_MODEL.md), and [deployment strategy](docs/DEPLOYMENT_STRATEGY.md)
- [Competitor analysis](docs/COMPETITOR_ANALYSIS.md)
- [Product validation](docs/PRODUCT_VALIDATION.md)
- [Challenge requirements tracker](evidence/CHALLENGE_REQUIREMENTS.md)
- [Codex work log](evidence/CODEX_LOG.md)
- [Model-selection record](evidence/MODEL_SELECTION.md)
- [Evidence Pack template](evidence/EVIDENCE_PACK.md)
- [TG-002 repository validation evidence](evidence/TG-002_REPOSITORY_VALIDATION.md)
- [TG-003 agent-instructions review evidence](evidence/TG-003_AGENT_INSTRUCTIONS_REVIEW.md)
- [TG-004 competitor-analysis evidence](evidence/TG-004_COMPETITOR_ANALYSIS.md)
- [TG-005 system-design evidence](evidence/TG-005_SYSTEM_DESIGN.md)
- [TG-008C design approval](evidence/TG-008C_INDEX_DESIGN.md)
- [TG-009 scaffold and verification](evidence/TG-009_APPLICATION_SHELL.md)
- [TG-010 domain engine and verification](evidence/TG-010_DOMAIN_ENGINE.md)
- [TG-011 local persistence and verification](evidence/TG-011_INDEXEDDB.md)

## Next implementation slice

TG-012 connects the Index form, dossier and dashboard to the [local repository](src/adapters/indexeddb/repository.ts). Its first flow is entering a short trial, reviewing the deadline, saving and reopening the same occurrence after reload.
