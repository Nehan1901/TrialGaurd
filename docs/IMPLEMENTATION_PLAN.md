# TrialGuard implementation plan

**TG-007 · 2026-11-29.** Start the combined TG-008/TG-009 batch with the mobile form, dashboard and offline save flow. Share a synthetic short-trial fixture between UI work and domain checks. The deliverable is working V0.1 software. Each row below states a future acceptance test.

| Order | Work item | Acceptance criterion and test level |
| --- | --- | --- |
| 1 | Scaffold the local PWA and first UI route | Select and obtain approval for the minimal dependency/version set, then pin it. Start and build the app through its normal entry points. A keyboard user can reach manual entry from the narrow-screen dashboard. Browser smoke check. |
| 2 | Shared types, clock, IDs, input validation | Unit fixtures distinguish unknown and zero, absent cadence, offset instant, civil date and missing zone. Reject excess decimal precision, unsafe URLs and unbounded inputs. Accept only bounded calendar units and positive revisions. |
| 3 | Deadline and recurrence functions | Unit tests with fixed clocks cover both provider/buffer orderings, cutoff alone, 48 elapsed hours across DST, gaps/overlaps, half-hour offsets, skipped days, January 31 and leap-day anchors. A date correction preserves identity and anchor. |
| 4 | Exact money and dashboard window | Unit tests cover window start/end inclusion, seven days by default, 30/90 options, DST, zero/unknown prices, currency and intent groups, maximum price and totals exceeding a single quote. API/export encoders round-trip decimal strings. |
| 5 | Lifecycle, duplicates and reminder planner | Unit tests cover three-calendar-day threshold and deliberate second agreement, 24-hour early/primary/follow-up timing, short trials, cutoff equality, earlier cutoff after acknowledgement, unsafe snooze, explicit advancement, archive/restore and cancellation with continued access. |
| 6 | IndexedDB repository | Repository tests in a browser reload a saved record, interrupt a transaction, race two tabs and advance once. Check quota/blocked upgrade recovery, uniqueness, history/slot atomicity, unsupported versions and isolated dataset IDs. Exercise previous-version fixtures when a version exists. |
| 7 | Manual registration and editing | Browser flow creates trial and paid records, saves with an unknown price or cadence, edits the same occurrence, chooses a duplicate outcome and reports a stale edit. Display field errors with focus and associate them with labels. |
| 8 | Dashboard and subscription management | Browser flow finds the deadline basis/zone, distinct risk/commitment and unresolved amounts, and urgent action in text. Acknowledge, snooze, record cancellation, archive with disclosure, restore and delete with confirmation. Validate external link hostname before user-initiated navigation. |
| 9 | Portable data and optional calendar file | Repository/browser tests export and restore a synthetic versioned dataset with stable IDs, exact decimals, historical actions and unknown facts. Preview collisions and preserve unrelated records. If included, parse the .ics output, verify timing/escaping and label it as a manual export. |
| 10 | Responsive and offline PWA | Browser tests load once, close/reopen offline and render current local facts. Cache only the public shell. Check narrow/wide layouts, visible focus, keyboard flow and text-based urgency. State supported browsers from actual results. |
| 11 | V0.1 acceptance | Run domain, repository and browser suites. Walk the PRD from registration through offline reload, dashboard decision and data recovery. Record commands, actual outcomes, accessibility observations and known gaps. |
| 12 | Subsequent releases | V0.2 begins with the ADR 0006 two-account security suite, pool tests and interrupted import/delete races. Then exercise Calendar reconciliation with a fake provider and verify a consented real-device observation with the site closed. V0.3 proves independent paste/review first, then Gmail consent, checkpoint recovery, retention and false cancellation matches using synthetic messages. |

**First vertical slice.** On a mobile viewport, enter a short trial with an explicit zone, see the source cutoff and recommended action time, save to IndexedDB, and retrieve the same UUID offline. Sketch the screens and empty, invalid, saved and overdue states while building that flow. A cloud account, background scheduler and live provider are later-release dependencies.

**Approval and evidence gates.** Review the implementation threat model before crossing a new trust boundary. Obtain separate approval for dependencies, migrations, services, credentials, deployment and Git publication. Record test commands after execution. Verify provider configuration, backup retention, platform delivery and actual privileges before making corresponding release claims. [PRD acceptance criteria](PRD.md) · [Cloud security gate](decisions/0006-authenticated-database-commands.md) · [Import and deletion cases](DATA_MIGRATION.md)

### Immediately after TG-013 · TG-013A public website

Deliver the public routes and acceptance checks in ROADMAP.md. Obtain the monitored support destination and owner review of public legal copy before publication. Preserve working paths into local and demo workspaces.

### First capture slice after TG-013A

1. Add manual, screenshot and pasted-text entry paths. Evaluate browser-local OCR with no paid runtime API or default external upload. Discard the raw image once text is available and minimize incidental personal or payment data.
2. Feed OCR output and pasted text to one constrained parser for provider name, price, currency, frequency, renewal, provider cutoff and source zone. Keep missing and uncertain facts unresolved.
3. Prefill the existing editable form. Run domain validation, deadline preview and duplicate checks before explicit save. Test incomplete and conflicting facts, privacy boundaries and cancellation of capture.
