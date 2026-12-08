# TG-012A · Index usability refinement

December 7, 2026. Reviewed the existing uncommitted TG-012 implementation using the repository’s frontend-design, trialguard-design and pinned Vercel web-design-guidelines skills. Browser runs used disposable Chromium profiles and synthetic records.

| Finding | Change and files |
| --- | --- |
| Filing competed with navigation and the directory toolbar lacked a creation action. | Moved Add subscription into the toolbar, Overview and empty states. Updated navigation, directory, overview and their CSS Modules. |
| The entry heading occupied a separate desktop column, and the currency picker preselected USD. | Add and edit share a bounded form with aligned fields, optional advanced details, field-associated validation and explicit currency selection. Billing zone stays unknown until selected. A device zone alone is insufficient evidence of provider location. The form accepts optional editable draft defaults for future reviewed capture. See `src/components/draft-form.tsx`. |
| Five equally prominent dossier buttons obscured the next action. Raw timestamps, slot identifiers and event names competed with the deadline. | Updated `files.tsx`, `file-page.tsx`, `src/local/presentation.ts` and the Index styles. Manage file groups occasional operations. The dossier labels estimates, exposes exact source timestamps on request, names each planned reminder, and lists newest activity first. Review and snooze stay per slot because the existing commands record the occurrence and slot together. |
| Generic success messages could carry onto the add page. | The workspace and its React provider display action-specific, dismissible feedback for the destination pathname and expire it after six seconds. |
| Capture had conflicting sequencing in the roadmap. | `docs/ROADMAP.md` and `docs/IMPLEMENTATION_PLAN.md` schedule screenshot OCR and pasted-text prefill directly after TG-013. `DESIGN.md` records reusable layout and action conventions. |

## Verification

- `pnpm lint`, `pnpm typecheck`, and `NEXT_TELEMETRY_DISABLED=1 pnpm build` passed.
- `pnpm test` passed all 110 unit tests.
- `PLAYWRIGHT_BROWSERS_PATH=.playwright-browsers pnpm test:e2e` passed all 38 Chromium tests in 17.8 seconds, including IndexedDB repository, workflow, picker and layout tests. Updated the existing browser assertions for intentional navigation, wording and currency changes.
- `tests/browser/layout.spec.ts` exercised five route types at 320, 390, 768, 1024 and 1440 CSS pixels in both themes, checked overflow with doubled CSS zoom at 1024 pixels, and exercised search at 1, 15 and 30 records after an empty start. Additional rendered captures cover mobile editing, cancellation confirmation and expanded activity.
- Compared the [before](tg-012a/before/) and [after](tg-012a/after/) screenshots. The desktop directory now has one aligned toolbar. The mobile dossier keeps the long provider name visible and groups secondary actions. The focused final pass moved exact source times into disclosures, added space between Settings controls and placed name and amount errors beside the inputs.

Visual verification covered Chromium emulation. Physical-device, screen-reader and cross-engine checks remain open. The CSS zoom check is a reflow proxy. TG-013 can proceed with offline PWA, portable export/restore and release validation.
