# TrialGuard

TrialGuard is a free-first, privacy-first, cross-platform subscription-management web application. It helps people avoid unwanted charges by tracking free trials and recurring subscriptions before renewal or billing deadlines.

## Current status

TrialGuard stores personal subscription files locally in IndexedDB. Settings provides versioned backup, previewed restore and confirmed local deletion. Personal tracking starts empty. File a trial or subscription, review its deadline, and save it to this browser profile. The dashboard groups potential charges and accepted commitments by currency. The demo workspace has 24 sample files and a fixed clock.

## Run locally

Use Node.js 24 and pnpm 12.23.0.

```sh
pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies
NEXT_TELEMETRY_DISABLED=1 pnpm dev --hostname 127.0.0.1
```

Open http://127.0.0.1:3000 for personal files or http://127.0.0.1:3000/demo for the isolated sample workspace. Preferences follow the workspace. Appearance follows the browser. Clearing site data or browser eviction can remove saved records.

```sh
pnpm lint
pnpm typecheck
pnpm test
NEXT_TELEMETRY_DISABLED=1 pnpm build
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm exec playwright install chromium
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e
```

Playwright launches the production build on loopback port 3100. To try installation and offline use yourself, run `pnpm build` followed by `pnpm start --hostname 127.0.0.1`. Open Settings online once and wait for the offline-ready message. Keep the generated `public/sw.js` alongside the matching production build.

## Release strategy

- **V0.1 — Functional Prototype:** local manual tracking, subscription intent, calculations, cancellation links, duplicate warnings, and a money-at-risk dashboard.
- **V0.2 — Usable MVP:** authentication, secure cloud storage, cross-device synchronization, Google Calendar integration, reminders that work while the site is closed, export, and deletion.
- **V0.3 — Intelligent MVP:** authorized Gmail detection, reuse of the local extraction engine, inbox review workflows, duplicate merging, and feasible browser capture.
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
- [TG-012 functional UI and verification](evidence/TG-012_FUNCTIONAL_UI.md)

## Next implementation slice

[TG-013 implementation and verification](evidence/TG-013_LOCAL_FOUNDATION.md). TG-013A covers the public website, support and owner-reviewed legal content. Reviewed local screenshot and text capture follows.
