# TG-011 · IndexedDB persistence

December 6, 2026. Started from a clean `main` at `ff489b0`. The TG-010 baseline passed all 103 unit tests. The existing synchronous application decision contract fit a native IndexedDB write transaction. The implementation uses the existing Zod, Vite and Playwright dependencies.

## Schema and transaction boundary

`openLocalRepository("personal" | "demo", onVersionChange?)` opens one named database at version 1. Each database gets its own dataset UUID and default settings in the initial upgrade transaction. Each read returns the identity, preferences and validated aggregates from one consistent snapshot.

| Store | Key and indexes |
| --- | --- |
| subscriptions | Subscription UUID, index on normalized name |
| renewalOccurrences | Occurrence UUID, parent subscription index, unique subscription/sequence index |
| subscriptionEvents | Event UUID, subscription/revision index, stored event position within the aggregate |
| reminders | Reminder UUID, unique occurrence/slot index |
| userPreferences, meta | One out-of-line singleton key per store |

The write lock covers all six stores before the adapter reads preferences, receipts, duplicate candidates or revisions. TG-010 decides the change synchronously. The adapter checks the expected revision, validates relationships and writes the affected rows. Retained events are append-only. Existing closed cycles retain their identities and facts. Explicit deletion removes all children in the same transaction. The caller receives a saved result after the completion event. The adapter returns typed recovery actions for quota, denied access, transaction abort, blockers, version changes and incompatible data. A blocked open abandons its eventual upgrade. [IndexedDB transaction and connection semantics](https://www.w3.org/TR/IndexedDB-3/)

**Privacy and integrity.** The trust boundary runs from manual commands and browser storage into the domain model. Strict codecs reject unknown fields, malformed prices, unsafe links, invalid relationships and incompatible versions. The manual name and notes validators reject recognizable card numbers and labelled payment or banking credentials. Free text can still contain private information. Personal and synthetic records use separate database names, even when their record IDs coincide. A device holder or same-origin script can access the data, and browser eviction can remove it.

## Files

- `src/adapters/indexeddb/database.ts`, `records.ts`, `repository.ts`, `records.test.ts` implement database lifecycle, snapshot codecs, transactions and integrity tests.
- `src/application/contracts.ts`, `src/domain/errors.ts`, `src/domain/subscriptions.ts` add the dataset-aware read contract, typed recovery actions and manual text validation.
- `tests/browser/repository.spec.ts` and `tests/browser/fixtures/repository.ts` exercise the adapter through a Playwright-only bundle on a real Chromium origin.
- `README.md`, `evidence/CODEX_LOG.md` and this file record the current status. The Index screens still show synthetic records.

## Verification

| Command | Observed result |
| --- | --- |
| `pnpm lint` | Passed. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck` | Route type generation and strict TypeScript checks passed. |
| `pnpm test` | 107 passed in 8 files, including the 103 existing cases. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm build` | Production build passed and generated 30 static pages. |
| `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` | 25 passed in Chromium, including 12 repository tests and 13 Index regressions. |

Reload preserved the dataset UUID, exact decimal string, date precision, original offset, zone, slot IDs and preferences. Two tabs racing with the same revision produced one accepted edit and one conflict, then one accepted advance and one conflict. A real reminder key collision and a forced transaction abort rolled back earlier writes. Browser tests also covered archive/restore, cancellation receipt replay, deletion, malformed rows, missing metadata, database isolation, first-initialization rollback and a test-only upgrade blocked by another tab.

During the targeted `repository.spec.ts` runs, the first denied-storage fixture needed a page reload to restore the browser property. Chromium’s DevTools quota override subsequently allowed both a small write and a 4 MiB synthetic allocation. The final quota case injects a `QuotaExceededError` inside a real write transaction, checks `free_storage`, verifies rollback and retries successfully. Physical quota exhaustion and non-Chromium engines remain unverified. Version 1 is the first application schema. The hypothetical version 2 in the browser suite exercises upgrade rollback and forward-version refusal.

## TG-012 handoff

Open the personal repository in the browser, pass it to `execute`, and use its snapshot with the existing queries. Surface revision conflicts with the current revision, preserve unsaved form input on failures, and use the version-change callback to request a reload. The adapter reads the whole personal dataset per transaction. Portable file encoding, restore, cloud import and offline shell loading remain later work. Exact model variant and reasoning effort were not independently confirmed. No commit, push or deployment occurred.
