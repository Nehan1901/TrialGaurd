# TG-013 · Local product foundation

December 8, 2026. Continued in the existing working tree after TG-012B. Codex performed the implementation. Exact model variant and reasoning effort were unconfirmed.

## Implementation and boundaries

- PWA delivery uses `public/manifest.webmanifest`, the two PNG application icons, `scripts/build-worker.mjs`, `scripts/worker.template.js`, `src/components/offline-shell.tsx`, the root layout and prerendered demo route. The production build writes a matching worker to `public/sw.js`. Package scripts, ESLint and Git ignore rules account for that generated file.
- The worker requests public pages anonymously and verifies their SHA-256 digests against prerendered HTML. Its fixed cache also contains the build's scripts, styles, fonts, icons and manifest. It never adds runtime responses. Failed installations discard their new cache. Existing clients can finish on their current version.
- Personal export and selective restore use `src/local/portable.ts`, `src/local/workspace.ts`, `src/adapters/indexeddb/repository.ts`, and the Backup and Settings components. Validate the version, byte, depth and record limits, relationships, identities and historical facts before preview. The transaction rechecks the destination and rebuilds local reminder plans with the domain engine. Existing IDs are skipped. Suspected duplicates and imported preferences require deliberate selection.
- Confirmed deletion clears the personal stores and opens a fresh dataset identity with default tracking preferences in the same transaction. Demo files, browser appearance and previously downloaded copies have separate lifetimes. A backup is readable by anyone who has the file. A browser may evict local storage. The feature has no remote recovery service.
- Overview, Directory and their CSS modules clarify the decision window, unresolved items, spending and singular counts. Dossier action spacing uses the shared Index stylesheet. README, DESIGN, ROADMAP and IMPLEMENTATION_PLAN describe operation, release checks and sequencing. [Rendered synthetic restore preview](tg-013/backup-preview.png).

## Verification

| Command | Observed result |
| --- | --- |
| `pnpm lint` | Passed |
| `pnpm typecheck` | Passed |
| `pnpm test` | 113 passed across 10 files, including portable-format checks |
| `NEXT_TELEMETRY_DISABLED=1 pnpm build` | Production build and worker generation passed |
| `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` | 47 Chromium tests passed in 19.2 seconds, including IndexedDB repository and responsive regressions |
| `git diff --check` | Passed |

Coverage added in `src/local/portable.test.ts` and `tests/browser/foundation.spec.ts`. Existing functional and layout assertions follow the corrected singular labels. Tested production offline reload, creating and reopening a file offline, demo navigation, reconnection, installability diagnostics in a disposable regular profile, worker upgrade deferral, and rejection of modified HTML while retaining the working version. Tested an actual backup download, collision preview, invalid input, stale approval, aborted restore and successful retry with the original ID and edited history. Reviewed the rendered desktop restore preview and narrow dark Settings layout. Tests used synthetic records in isolated browser profiles.

## Release handoff

TG-013A can start. The next acceptance gate is a working public site with entry into the local app and demo, reviewed help/legal pages and an owner-designated support destination. Local screenshot and pasted-text review follow the public site. Authentication, cloud import, cross-device use and delivered reminders are later milestones. Standalone calendar export remains optional.

The environment exercised Chromium. OS installation, physical devices, screen readers, Safari/WebKit and Firefox were unverified. Offline availability requires a successful first online setup on a secure origin or localhost. Only the supported application routes are precached. No deployment was performed.
