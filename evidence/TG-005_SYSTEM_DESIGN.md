# TG-005 · High-level system design evidence

**2026-11-29 · TrialGuard project-owner local date.** The developer reviewed the architectural alternatives, approved the design and supplied the final deadline and retention policies before documentation edits. The starting working tree was clean on `main` at `a7a21e0`, matching the local `origin/main` reference. This observation is separate from the earlier TG-002 observation. Remote visibility was outside this review.

## Work and artifacts

Read repository instructions, README, product brief, PRD, roadmap, competitor analysis, product validation and existing evidence. Compared monolith alternatives and three persistence paths, researched the candidate stack and official provider constraints, presented the recommendation, and incorporated the developer's approval and clarifications.

| Created | Record |
| --- | --- |
| [Architecture](../docs/ARCHITECTURE.md) | Module contracts, release and test boundaries, stack assessment, core sequences, independent paste and reproducible synthetic demo |
| [Integration design](../docs/INTEGRATION_DESIGN.md) | Identity and separate grants, Calendar event lifecycle and test reminders, review inbox, Gmail checkpointing, retries and failure recovery |
| [Threat model](../docs/THREAT_MODEL.md) | Data sources, trust boundaries, retention, abuse cases, controls, verification obligations and residual risks |
| [Deployment strategy](../docs/DEPLOYMENT_STRATEGY.md) | Cited provider constraints, workload estimate, zero-cost assumptions, local operation and restore gates |
| [ADR 0001](../docs/decisions/0001-modular-monolith.md), [ADR 0002](../docs/decisions/0002-persistence-and-sync.md), [ADR 0003](../docs/decisions/0003-deadline-policy.md), [ADR 0004](../docs/decisions/0004-reminder-channel.md) | Accepted architecture, persistence transition, deadline policy and reminder channel |
| This evidence record | Review scope, decisions, validation outcomes and limitations |

**Amendments.** The [PRD](../docs/PRD.md) now distinguishes provider deadlines from recommended action times, documents conservative date-only handling, and records signed-in write/import, Calendar health, independent paste and retention decisions. The [roadmap](../docs/ROADMAP.md) preserves the four approved releases and clarifies optional export, real-device reminder testing, OCR deferral and demo controls. The [README](../README.md) indexes the designs and updates the next task. The [work log](CODEX_LOG.md) and [model selection record](MODEL_SELECTION.md) capture this review. Session metadata is **GPT-6.2 Astra with High reasoning effort**, developer-provided.

## Research and approval boundaries

The design files link the official sources beside each technology or service limitation. The documented quota figures are provider findings. The five-minute dispatcher and 8,640 calls per 30 days are an illustrative cadence and arithmetic estimate. The 48-hour buffer, minimum-of-two action rule and retention periods are product decisions. Exact dependency versions, deployed quotas, recovery times, assessment eligibility and reminder delivery on real devices require later verification.

No dependency installation, application implementation, external service configuration, cloud provisioning, deployment, commit or push was performed. No application tests were executed. Official challenge lifecycle terminology and Evidence Pack format remain unverified.

## Validation performed

| Check | Actual method and result |
| --- | --- |
| Scope and release consistency | Read the PRD, roadmap, module table, release gates and ADRs together. Checked the two orderings of provider cutoff vs buffered billing, single-boundary cases, uncertain zones, online-only writes, import consent, independent paste, retention and demo isolation. The V0.1 → V0.2 → V0.3 → V1.0 sequence is preserved. |
| Diagram syntax | Used Node and the locally installed Mermaid sequence-diagram parser. Extracted the fenced blocks, cleared parser state and parsed each independently. All seven parsed successfully (two architecture, five integration). Visual rendering and live workflow execution were outside this check. |
| Git diff and scope | Reviewed tracked changes with `git diff --no-ext-diff HEAD` and each new file via `git diff --no-index -- /dev/null <path>`. Checked new-file diff contents against the complete on-disk files. `git status --short --branch --untracked-files=all` showed five modified and nine new Markdown files. No application code, manifest, lockfile or workflow was introduced. |
| Markdown and whitespace | `git diff --check HEAD` passed. A Python read-only check also covered new files for trailing whitespace, final newlines and table column consistency. All 57 local Markdown link occurrences resolved to repository paths. |
| Privacy and sensitive information | Reviewed ownership, grant revocation, raw input disposal, candidate expiry, deletion and backup residuals against the threat model. A Python pattern scan of all 25 tracked and non-ignored new files found no matches for common key/token formats, credential URLs, quoted secret assignments, personal email, card-like numbers or local user paths. This is a scoped content check. Live isolation, redaction and deletion still require tests. |

**Handoff.** TG-005 documentation is complete. TG-006 can use these contracts to decide data representation, cardinality, ownership, constraints, import identity and revision semantics. That task has not started. Runtime compatibility, device delivery, deployed provider limits, public OAuth eligibility and backup retention remain unverified in operation.
