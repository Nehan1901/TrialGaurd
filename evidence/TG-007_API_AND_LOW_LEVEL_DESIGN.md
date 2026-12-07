# TG-007 · API and low-level design evidence

**2026-11-29 · Project-owner local date.** The starting tree was clean on main at `beb5604`. Read-only inventory found the nine tracked TG-006 design and evidence artifacts. The owner approved the recommendation and authorized five new Markdown files and two evidence-log updates. Official challenge lifecycle names and the Evidence Pack format remain unverified.

## Decisions and artifacts

| Artifact | Decision |
| --- | --- |
| [Application and REST contracts](../docs/API_SPECIFICATION.md) | V0.1 calls local commands directly. Versioned cloud routes use closed action unions, scoped reads, revision checks, typed recovery and separate integration consent. Portable units commit independently. |
| [Low-level design](../docs/LOW_LEVEL_DESIGN.md) | Shared TypeScript rules, stable occurrence/slot identity, 48-hour buffer, seven-day risk window with 30/90-day options, three-calendar-day advisory duplicate threshold and exact decimal string boundaries. Early reminder 24 hours before action, primary at action, follow-up only within the actionable window. |
| [ADR 0006](../docs/decisions/0006-authenticated-database-commands.md) | A restricted server transaction binds the verified subject locally and checks auth.uid() before accessing rows. The ADR evaluates user-scoped Data API requests and transactional RPC, isolates grant/worker operations and defines the cloud verification gate. |
| [Implementation plan](../docs/IMPLEMENTATION_PLAN.md) | Ordered V0.1 implementation and acceptance criteria, starting with responsive manual tracking and an offline reload. Later releases carry security, provider and capture tests. |
| [Codex log](CODEX_LOG.md) and [model selection](MODEL_SELECTION.md) | Dated work record and the distinction between intended selection and confirmed metadata. |

The owner approved the dashboard horizon, duplicate proximity, safety buffer, reminder direction and exact JSON representation. The half-open reporting window, follow-up midpoint, name normalization and retry constants are engineering proposals for fixture review. The architecture decision is approved conceptually, with runtime assurance outstanding.

## Validation performed

| Check | Actual method and result |
| --- | --- |
| Baseline and consistency | Used git status --short --branch, git rev-parse --short HEAD, git ls-files and document reads. Compared the contracts with the PRD, ADRs 0001–0005, domain, persistence, integration, migration and threat designs, schema/policy specimens and TG-006 evidence. Checked stable IDs, separate lifecycle and acknowledgement, export fields, epoch/lock ordering, retention and release placement. |
| Date, recurrence and reminder examples | Ran a standalone python3 calculation using datetime, zoneinfo and calendar. Assertions passed for both cutoff orderings, cutoff alone, July early/primary/follow-up times, no immediate catch-up at cutoff, the New York spring change, clamped monthly/leap anchors, three/four-day duplicate comparison and 7/30/90-day window boundaries. |
| Decimal and JSON examples | Ran standalone node assertions for USD 0.10 + 0.20, known zero, fractional-scale rejection before normalization, two maximum quotes summed exactly, a separate EUR amount, null and exact string JSON round-trip. All assertions passed. These checks exercise illustrative calculations only. |
| API and security review | Traced local/HTTP create, correction, advance, acknowledgement, deletion, import replay, candidate review and account deletion through the transaction boundaries. Reviewed the distinction between body revision conflicts and HTTP If-Match failure. Compared the identity decision with provider documentation for verified getUser, RLS, transaction-local settings and PostgREST request transactions, linked in ADR 0006. |
| Catalogue and file review | Checked the route table against the method/path inventory. The first count-only assertion expected 22 and found 24. Rechecked against the explicit catalogue. Reviewed git diff for the two tracked logs and git diff --no-index against /dev/null for all five new files. |
| Markdown and sensitive-data checks | git diff --check passed for tracked edits. A read-only Python check covered all seven changed Markdown files for local links, table widths, balanced fences, trailing whitespace and final newlines. A scoped scan found no matches for eight common credential or personal-data pattern classes. |

## Handoff

TG-008/TG-009 can proceed together with the short-trial flow and authorized local scaffold. Keep pool/role/RLS tests, real-browser storage behavior, provider reconciliation, closed-site device observations, OAuth setup and verified backup retention as implementation gates. No application, browser, PostgreSQL, RLS or provider tests ran during TG-007. No dependencies, executable migrations, services, deployment or Git publication were authorized or performed.
