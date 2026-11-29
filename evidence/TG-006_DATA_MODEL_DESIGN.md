# TG-006 · Database and domain data model design evidence

**2026-11-29 · Project-owner local date.** The initial read-only inventory showed a clean working tree on main at `610ff7f`, matching the local origin/main tracking reference. The product, architecture, integration, threat, deployment and evidence documents and four accepted ADRs were present. The owner reviewed the recommendation and authorized documentation and review-only SQL, including seven clarifications. This adds a dated observation to the existing evidence.

## Artifacts and decisions

| Record | Decision captured |
| --- | --- |
| [Domain model](../docs/DOMAIN_MODEL.md) and [occurrence ADR](../docs/decisions/0005-occurrence-identity.md) | Stable occurrence UUIDs, explicit advancement, exact decimal arithmetic, nullable cadence, independent lifecycle and intent, acknowledgement with follow-up, archive disclosure and independent access end date. |
| [Database design](../docs/DATABASE_DESIGN.md) | Release mapping, entity dictionary and ER diagram, IndexedDB stores and contracts, credentials, jobs, review inbox, retention, access control and planned tests. |
| [Schema proposal](../docs/database/schema.proposed.sql) and [RLS proposal](../docs/database/rls.proposed.sql) | Tenant-consistent keys, relational integrity, idempotent work, private grants and role boundaries. Placement is outside migration paths. |
| [Data migration design](../docs/DATA_MIGRATION.md) | Versioned portable records, explicit account preview, per-record receipts, post-lock epoch checks and verification before local erasure. |
| [Work log](CODEX_LOG.md) and [model record](MODEL_SELECTION.md) | Actual scope and verification. Exact session model and reasoning effort remain unconfirmed. |

The owner approved an unknown cadence even for a schedulable trial, exact calculations throughout, renewed attention after an earlier deadline, archive disclosure, user-confirmed cancellation, an unresolved verified-identity bridge and deletion-safe import retries. Engineering bounds for precision and intervals are recorded in the domain model. The design adds a persistent account-wide import epoch and keeps the Calendar mapping long enough to withdraw an event after subscription deletion. Official challenge lifecycle terminology and the Evidence Pack format remain unverified.

## Validation performed

| Check | Actual method and outcome |
| --- | --- |
| Product and design review | Read the PRD, roadmap, architecture, integration/retention policies and ADRs 0001–0004 against the design. Reviewed unknown cadence with a known cutoff, both deadline orderings, anchored month/leap recurrence, earlier deadline after acknowledgement, archive/restore, user confirmation with later access end, import/delete lock order, and separate user, planner and provider facts. |
| ER and schema | Used Node with the locally available Mermaid ER parser to parse the diagram. A read-only Python comparison matched all 17 parent/child edges and their two endpoint cardinalities to the proposal's direct Auth references, tenant foreign keys, optional columns and one-to-one constraints. Corrected the job/mapping cardinality during review. |
| Ownership and SQL | Static inspection checked all 12 proposed tables against the enable/force-RLS list, owner-first primary/foreign keys and the browser grants. Reviewed nullable composite FKs, the same-subscription event FK, connection-feature constraints, revision fencing, logical job uniqueness, and cleanup mapping detachment. Added read restrictions for account deletion and expired candidate/test data. SQL, grants, wrappers, role assumptions and concurrent transactions were not exercised against PostgreSQL. |
| Format and arithmetic examples | Parsed the portable example with Python JSON. Independently checked decimal 0.10 + 0.20 and the US Eastern spring transition: 48 elapsed hours before noon March 9, 2026 is 11 a.m. March 7. These are design checks, not adapter execution. |
| Diff and document checks | Reviewed the tracked evidence edits with Git diff and checked every new file's full no-index diff against its on-disk contents. Checked local Markdown links, table widths, code fences, whitespace and final newlines; checked tracked diff whitespace with Git. The working-tree inventory contains seven new design/evidence files and two modified evidence logs. |
| Privacy and scope | A scoped scan of the nine changed files found no matches for common private keys/tokens, credential URLs, quoted secret assignments, local user paths or personal email. The files contain design examples only. No application code, dependency, executable migration, live configuration or deployment artifact was added. |

Runtime acceptance cases remain in the [database test matrices](../docs/DATABASE_DESIGN.md) and [import test plan](../docs/DATA_MIGRATION.md). No application, browser, SQL or provider tests ran. No migration, external configuration, cloud resource, commit or push was performed.

## Handoff

TG-006 supplies design inputs for TG-007. The exact command-role/verified-session bridge, pooled identity reset, restricted worker and cleanup entry points, transaction isolation under contention, and deployment-level privileges require implementation-level verification. Real-device Calendar behavior, provider configuration and backup retention remain open under TG-005. TG-007 work has not begun.
