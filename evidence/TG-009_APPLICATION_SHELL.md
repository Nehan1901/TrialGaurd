# TG-009 · Index application shell

**December 2, 2026.** The owner approved the pinned npm package set and the Playwright Chromium install, then separately approved the pinned Vercel review skill after the application rendered. [Design approval](TG-008C_INDEX_DESIGN.md)

## Implementation

- Next.js App Router, React and strict TypeScript provide the local shell. CSS Modules implement the approved palette, typography, file tabs and dossiers. The original SVG mark and both OFL-licensed Latin fonts are served locally.
- The overview exposes three time-ordered decisions and a sample seven-day amount summary. The searchable directory uses 24 sample files. The dossier separates recommended action, provider cancellation cutoff, expected renewal, intent, cancellation confirmation and reminder scheduling. The fixture distinguishes unknown price from USD 0.00 and uses a fixed December 2026 Pacific clock.
- The add form previews civil dates, original currency, expectations and intent in memory. It makes no write requests. It displays deadline calculation as unavailable and holds native controls disabled until JavaScript can handle submission. Settings follow the OS by default and keep overrides in the current page session across app navigation. Reload returns to the OS preference.
- A local CI workflow runs quality checks on changes with read-only contents permission and SHA-pinned actions. Hosted CI has yet to run. Existing product, technical and prototype evidence was preserved. The development smoke run exposed Next’s default agent-text injection into AGENTS.md. The framework-generated blocks were removed and both generators were disabled in Next config to preserve the repository guide.

[Scaffold](../package.json) · [App sources](../src/app/) · [Components](../src/components/) · [Fixtures](../src/demo/) · [Checks workflow](../.github/workflows/checks.yml) · [Launch and check commands](../README.md#run-locally)

## Tools and approvals

| Use | Execute or review |
| --- | --- |
| Runtime | `next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1` |
| Development | `eslint@9.39.5`, `eslint-config-next@16.5.0`, `typescript@6.0.3`, `vitest@5.1.2`, `vite@8.4.1`, `@playwright/test@1.65.2`, `@types/node@24.19.4`, `@types/react@19.3.3`, `@types/react-dom@19.3.0` |
| Package management | Node v24.14.0 and existing pnpm 12.23.0. Registry engine and peer metadata checked. ESLint 9 matches current React, import and JSX accessibility peer ranges. The pnpm-generated, package-specific release-age exceptions apply to 12 entries in the approved Next 16.5.0 package family. The lockfile captures resolved transitive packages. |
| Browser | Approved Playwright Chromium 159.0.8154.6, revision 1255. The macOS headless-shell executable crashed while locating ICU data for its GPU helper. Tests use Playwright’s full bundled Chromium channel in headless mode. |
| Design | Explicit use of the existing Anthropic frontend-design skill, the TG-008B cabinet prototype and local Chrome evidence. The owner’s exact color tokens were retained. |
| Review | The skill-installer installed `web-design-guidelines` from commit `5a37a6329fbad3666c3207392a6a7c0110e92efb` into `.agents/skills`. The bundled rules matched SHA-256 `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`. The pinned upstream Vercel Labs MIT notice was retained. No review rules were fetched during use. |

Install commands executed with the macOS system CA bundle for network access.

```sh
pnpm install --ignore-scripts --strict-peer-dependencies --store-dir .pnpm-store
PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm exec playwright install chromium
```

## Pinned UI review

- `src/components/overview.tsx` — a touch selection brings the open file into view on narrow screens. Native keyboard selection retains focus, with an announced file change.
- `src/components/directory.tsx` — unknown dates use a direct label. Empty search reports zero results and clear search restores input focus.
- `src/components/draft-form.tsx` — autocomplete off, native labels, whitespace-only name feedback and focus, and no network writes.
- `src/app/globals.css` and `src/components/index.module.css` — touch manipulation, heading wrapping, focus offsets, reduced motion and tabular numerals. Spot checks covered selected tabs, form controls, price alignment and the long-title dossier.
- The local fixture’s formatted example prices and summary are static. Search and theme choices are session state. Directory entries have stable deep links. Browser chrome theme overrides, localization beyond the fixture and recovery of unsaved form content are outside this slice.

## Verification

| Command | Observed result |
| --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies` | Passed, reusing the approved lockfile. |
| `pnpm lint` | Passed. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck` | Route types generated and strict type checking passed. |
| `pnpm test` | 7 Vitest tests passed in 2 files. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm build` | Passed. Produced 24 public sample dossiers and the main application routes. |
| `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` | 10 Chromium tests passed. Covered 320px layout, keyboard focus, touch selection, long and unknown values, zero price, empty results, theme and reduced motion, script-disabled draft controls, used text/control contrast pairs in both themes, same-origin font loading, and no write requests from the preview. |
| `NEXT_TELEMETRY_DISABLED=1 pnpm dev --hostname 127.0.0.1` | Started on port 3000. Overview, directory, Northstar dossier, add and settings each returned HTTP 200. The guide stayed byte-identical on the repeat run. |
| Local skill and font checks | Ruby YAML parser validated the local skill name, description and specification path. The bundled skill-creator validator could not start because the existing Python lacks PyYAML. Copied font bytes and license notices matched TG-008B. |

The tests captured desktop at 1440 × 960 and mobile at 390 × 844, with page height used for full-page captures. Reviewed [desktop overview](tg-009-previews/desktop-overview.png), [desktop directory](tg-009-previews/desktop-directory.png), [mobile overview](tg-009-previews/mobile-overview.png), [mobile form](tg-009-previews/mobile-add.png) and [dark mobile dossier](tg-009-previews/mobile-dark-dossier.png). No WCAG compliance claim. Screen-reader behavior, physical touch devices and non-Chromium engines remain unverified.

## TG-010 handoff

The fixture and preview modules are separate from the reusable UI. The next slice can implement domain input validation, time zone and deadline rules, then connect the form to persistence using the approved module contracts. The shell currently has no real domain calculations, subscription persistence, cancellation updates, reminder delivery, service worker, auth, sync or integrations. No migrations, deployment, commit or push occurred. [Implementation sequence and acceptance examples](../docs/IMPLEMENTATION_PLAN.md)


## December 2 follow-up · Overview and form controls

The owner requested a less dense, more engaging home page and matching calendar and dropdown controls. The overview now features the next decision and a calendar-style date slip in one tinted file, links to subsequent decisions, and puts the seven-day amounts behind a disclosure. The dossiers remain the entry point for complete facts.

The add form now uses the app palette for all five dropdowns and both calendar pickers. The currency picker contains 58 explicit codes. The time zone picker draws from the runtime’s IANA list and includes UTC, a Kolkata label and an explicit unknown option. Node 24.14.0 exposed 419 selectable zones including UTC. Choices retain their identifiers in the local preview. The date field also accepts a typed civil date, with invalid and leap dates covered by tests. No new dependencies were added.

The frontend-design and trialguard-design skills guided the overview and form. The pinned web-design-guidelines rules guided keyboard focus, labelled choices, validation, touch controls and narrow layout review. Executed `pnpm lint`, `NEXT_TELEMETRY_DISABLED=1 pnpm typecheck`, `pnpm test` (10 passed), `NEXT_TELEMETRY_DISABLED=1 pnpm build` and `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` (13 passed). Chromium verified the themed popovers, focus return, keyboard calendar navigation, touch selection at 320px, three-decimal currency preview, and the home disclosure. Screen-reader and cross-browser verification remain open.

[Light desktop overview](tg-009-refinements/desktop-overview.png) · [Dark desktop overview](tg-009-refinements/desktop-dark-overview.png) · [Mobile overview](tg-009-refinements/mobile-overview.png) · [Dark calendar](tg-009-refinements/dark-calendar.png) · [Mobile currency search](tg-009-refinements/mobile-dark-currency.png)
