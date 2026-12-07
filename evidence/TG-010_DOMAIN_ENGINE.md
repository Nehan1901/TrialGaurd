# TG-010 · Core domain engine

December 2, 2026. The product owner approved the two runtime dependencies after the TG-009 readiness check. The starting checkout was on `main` at `beb5604` with the Index scaffold and earlier evidence still uncommitted. The readiness check passed 10 unit and 13 browser tests. TG-010 adds an in-process engine while the preview continues to use its synthetic records.

## Files changed

| Location | Files and work |
| --- | --- |
| `src/domain/` | `values.ts`, `errors.ts`, `subscriptions.ts`, `preferences.ts`, `occurrences.ts`, `lifecycle.ts`, `history.ts`, `deadlines.ts`, `reminders.ts`, `money.ts`, `duplicates.ts` |
| `src/application/` | `contracts.ts`, `commands.ts`, `queries.ts` implement dataset-scoped commands, read projections, clock/ID injection and the transaction contract. |
| Tests | `src/domain/deadlines.test.ts`, `src/domain/money.test.ts`, `src/domain/duplicates.test.ts`, `src/application/commands.test.ts`, `src/application/fixtures.test-support.ts` |
| Dependencies and evidence | `package.json`, `pnpm-lock.yaml`, `README.md`, `evidence/CODEX_LOG.md`, this file |

## Decisions and fixtures

- Civil dates resolve to the first valid instant on their source day. A supplied unresolved boundary leaves the other operand visible as provisional. Fixtures cover both cutoff orderings, a cutoff alone, elapsed-hour subtraction across DST, fractional-hour offsets, a skipped midnight, a skipped day and ambiguous or nonexistent wall times.
- Projection starts from the original civil anchor. Correction retains the UUID, sequence and anchor. Explicit advancement closes one occurrence, withdraws its slots and creates its successor. A trial-to-paid advance requires confirmation. Date and time passage never record payment.
- Subscription intent, lifecycle, cancellation confirmation and each reminder action have separate representations. Acknowledgement stores the reviewed aggregate revision and deadline. Correction compares action and cutoff independently, including across a temporary loss of date information. Tests cover safe and unsafe snoozes, follow-up rounding, stable slot revisions and one immediate reservation per occurrence. Queries expose saved slots and the fresh proposed plan separately.
- The dashboard uses the low-level design's half-open 7/30/90-calendar-day windows. Integer millionths are transient. The output contains decimal strings with at least two fractional digits and all significant quoted precision. Risk and accepted commitment each carry their own currency totals and unknown-price count. Duplicate matching uses a configurable inclusive three-day default and supports a deliberate second agreement.
- Command receipt checks run before revision checks. An exact acknowledgement, snooze or cancellation retry can return its original accepted revision. A receipt that cannot prove an identical retry returns a conflict for read-back. Sequence and stale-write tests exercise the decision function against successive snapshots.
- Manual input crosses a strict schema boundary. Forged provenance and lifecycle fields, unknown keys, excessive quote precision, contradictory timestamp evidence and unsafe cancellation URLs are rejected. The engine treats user text as data and does no network I/O. Well-formed but inaccurate provider information still requires user review. Model variant and reasoning effort were not independently confirmed.

## Verification

| Command | Observed result |
| --- | --- |
| `NODE_EXTRA_CA_CERTS=/etc/ssl/cert.pem pnpm add --save-exact --ignore-scripts --strict-peer-dependencies zod@4.6.7 @js-temporal/polyfill@0.5.1` | Installed the approved pins. Zod reused the existing version. The lockfile resolved `jsbi@4.3.2`. An earlier invocation with an unsupported fetch-retries flag exited before installation. The sandboxed retry could not resolve the registry hostname. The network-permitted invocation succeeded. |
| `pnpm install --offline --frozen-lockfile --ignore-scripts --strict-peer-dependencies` | Passed with the local store and generated lockfile. |
| `pnpm lint` | Passed. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck` | Route type generation and strict TypeScript checking passed. |
| `TZ=America/Los_Angeles pnpm test` and `TZ=Asia/Kolkata pnpm test` | All 103 tests in 7 files passed in each timezone. This includes 93 new domain/application cases and 10 existing tests. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm build` | Production build passed and generated 30 static pages. |
| `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` | All 13 existing Chromium regressions passed against the final production build on loopback port 3100. These exercise the synthetic Index frontend. |

## TG-011 handoff

Implement the [repository transaction contract](../src/application/contracts.ts) against one IndexedDB dataset. Read preferences, revisions, duplicate candidates and retained receipts in the same transaction as the change. Persist the aggregate, closed occurrence, history, slot changes and immediate reservation atomically. Translate storage failures to typed local errors and report success on transaction completion.

Browser reload, rollback, quota, blocked upgrade and two-tab contention remain TG-011 verification work. The domain uses the runtime's IANA data through Temporal and Intl. Browser tests in this slice exercised Chromium. No migration, external scheduling, commit, push or deployment occurred.
