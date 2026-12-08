# TG-012 · Functional UI integration

December 7, 2026. The working tree builds on the approved TG-011 commit `69e6413`. Its application contracts, version 1 schema, IndexedDB transaction handling and recorded 107-unit/25-browser-test baseline were present. TG-012 uses the pinned dependency set. Codex ran the implementation and verification. The exact model variant and reasoning effort were unconfirmed.

## Implementation and files

| Area | Changed files | Behavior |
| --- | --- | --- |
| Local application boundary | `src/local/{workspace,entry,file-list,presentation}.ts`, `src/application/commands.ts` | Load a dataset, validate and preview drafts, send commands and refresh from the committed snapshot. Compare the reviewed default buffer inside the create transaction. Wake for relevant time boundaries, reconcile due local slots through the existing engine and refresh on tab activation or dataset broadcasts. |
| Routes and mode selection | `src/app/{layout,page,not-found}.tsx`, `src/app/{add,settings,subscriptions}/page.tsx`, `src/app/subscriptions/{[id],file}/page.tsx`, `src/app/demo/[[...path]]/page.tsx`, `src/components/{workspace,navigation}.tsx` | Personal tracking starts empty. Demo routes bind a separate workspace. File links carry local IDs in the URL fragment. |
| Subscription workflows | `src/components/{draft-form,file-page,files,date-picker,option-picker}.tsx` | Create and correct records, review deadlines and duplicate matches, confirm cancellation and optional access end, archive, restore, advance a cycle, acknowledge, snooze and confirm deletion. Stale edits retain their inputs for review. |
| Index screens | `src/components/{overview,directory,appearance,settings}.tsx`, `src/components/{index,overview,shell}.module.css` | Search and filter files, review upcoming and overdue work, inspect exact risk and commitment groups over 7/30/90 days. Workspace preferences persist in IndexedDB and the system/light/dark choice persists for the device origin. |
| Demo fixture boundary | `src/demo/{subscriptions,seed}.ts`, `src/adapters/indexeddb/repository.ts` | Seed 24 sample records through domain decisions at a fixed clock. Only the named demo database accepts fixture initialization or reset. Reset commits replacement demo records and preferences together. |
| Verification and handoff | `src/local/entry.test.ts`, `tests/browser/{functional,index,repository}.spec.ts`, `README.md`, `evidence/CODEX_LOG.md`, this file | New draft and end-to-end tests. Existing prototype regressions use the labeled demo and repository tests initialize on a dedicated harness route. |

## Verification

Environment used Node 24.14.0 and pnpm 12.23.0. Playwright launched the production app on loopback with the existing Chromium installation.

| Command | Observed result |
| --- | --- |
| `pnpm lint` | Passed. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck` | Route generation and strict TypeScript checks passed. |
| `pnpm test` | 110 unit tests passed across 9 files, including all 107 previous cases. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm build` | Passed. Next generated 7 static pages and built the dynamic routes. |
| `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` | 35 Chromium tests passed. All 25 existing browser cases and 10 new functional scenarios ran against the production server. |

The functional suite verifies first-use emptiness, persisted edits, actual preview and dashboard values, unknown and zero prices, multiple currencies, commitments, deliberate duplicate override, reminder actions, cancellation, archive/restore, advancement and deletion. Two-page tests cover stale edits and changing the default buffer after preview. Advancing the browser clock moved a past charge to review while the trial stayed active on its original cycle. Injected access and quota errors exercised recovery with form contents retained. The repository suite also exercised a real blocked upgrade.

The first regression run exposed a 320 px dossier overflow and a theme assertion on the wrong route. The source date/zone now wraps and the test checks the persisted control on Settings. Inspected rendered desktop and mobile Index screens, including the directory, light and dark dossiers, personal entry form and overview. The suite captures screenshots under ignored `test-results/`. It checks keyboard focus, tap targets, horizontal overflow and tested contrast pairs.

## Privacy and TG-013 handoff

Manual fields and browser storage cross the domain validation boundary before saving. React renders text and the dossier shows the validated provider hostname before user-initiated navigation. Dataset notifications contain only a change signal. The browser tests checked sample file names and UUIDs stayed out of requests, demo reset left a personal file intact, and the tested Index screens made no third-party requests. Access by someone sharing the browser profile and loss through site-data clearing or eviction remain possible.

TG-013 can use the personal repository and these browser flows to verify offline reload and portable export/restore. External delivery remains unavailable. Chromium desktop and emulated mobile viewports were tested. Physical-device behavior, other browser engines and actual disk-quota exhaustion remain unverified.
