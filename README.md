# TrialGuard

TrialGuard is a proposed free-first, privacy-first, cross-platform subscription-management web application. It is intended to help people avoid unwanted charges by tracking free trials and recurring subscriptions before renewal or billing deadlines.

## Current status

Project initialization is complete. This repository currently contains planning and evidence documentation only; application code, dependencies, external services, integrations, deployments, and commits have not been created.

## Product vision

TrialGuard should work well on laptops, phones, and tablets through a responsive Progressive Web Application (PWA). The long-term product may support manual entry, Gmail-assisted detection, pasted-detail extraction, screenshot OCR, browser capture, reminders, calendar integration, cancellation links, duplicate prevention, and privacy-conscious data management.

The initial product will focus on a reliable, manually managed trial and renewal tracker before adding sensitive or operationally complex integrations.

## Guiding constraints

- Target zero operating cost for personal usage.
- No mandatory paid AI APIs.
- No bank-account access or payment-card storage.
- Prefer open-source technologies.
- Start with a modular monolith.
- Treat external email and webpage content as untrusted.

## Documentation

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Product requirements document](docs/PRD.md)
- [Roadmap](docs/ROADMAP.md)
- [Challenge requirements tracker](evidence/CHALLENGE_REQUIREMENTS.md)
- [Codex work log](evidence/CODEX_LOG.md)
- [Model-selection record](evidence/MODEL_SELECTION.md)
- [Evidence Pack template](evidence/EVIDENCE_PACK.md)

## Next recommended task

Resolve MVP decisions around data storage, cross-device synchronization, and reminder delivery; then create an approved technical architecture and implementation plan.
