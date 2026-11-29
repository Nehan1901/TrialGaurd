# TrialGuard

TrialGuard is a free-first, privacy-first, cross-platform subscription-management web application. It helps people avoid unwanted charges by tracking free trials and recurring subscriptions before renewal or billing deadlines.

## Current status

Project initialization and release scoping are complete. This repository currently contains planning and evidence documentation only; no application code, dependencies, external services, integrations, or deployment have been created.

## Release strategy

- **V0.1 — Functional Prototype:** local manual tracking, calculations, cancellation links, duplicate warnings, and a money-at-risk dashboard.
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

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Product requirements document](docs/PRD.md)
- [Roadmap](docs/ROADMAP.md)
- [Challenge requirements tracker](evidence/CHALLENGE_REQUIREMENTS.md)
- [Codex work log](evidence/CODEX_LOG.md)
- [Model-selection record](evidence/MODEL_SELECTION.md)
- [Evidence Pack template](evidence/EVIDENCE_PACK.md)

## Next recommended task

Create a technical architecture decision record and implementation plan for V0.1 and V0.2, prioritizing migration-safe persistence and reliable closed-site reminder delivery.
