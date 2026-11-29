# TG-003 — Agent Instructions Review Evidence

## Scope and date

Reviewed `AGENTS.md` on 2026-11-29.

## Confirmed coverage

The instructions cover the product posture, modular-monolith direction, free-first and browser-native preferences, accessibility, responsive design, timezone-aware behavior, untrusted-input handling, data minimization, bank/card-data prohibition, testing priorities, Git hygiene, and factual evidence collection.

## Approved improvements applied

- Added a concise definition of done.
- Added explicit approval boundaries for product requirements, dependencies, integrations, OAuth, migrations, deployment, external communications, and Git actions.
- Required threat-model notes to identify data flows, trust boundaries, abuse cases, mitigations, and residual risks.
- Required preservation of historical observations when current repository state later changes.

## Review conclusion

No substantive contradiction was identified. The pre-existing security and integration restrictions are proportionate to the planned privacy-sensitive product; they were retained.
