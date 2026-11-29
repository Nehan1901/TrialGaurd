# TrialGuard system architecture

**TG-005 · Approved design · 2026-11-29.** A person can record a trial on a laptop, decide on a phone, and receive a Calendar prompt before the opportunity to cancel passes. Each release delivers a usable part of that workflow. The repository is at the design stage. The [PRD](PRD.md) owns product requirements and the [roadmap](ROADMAP.md) owns release scope.

## System boundary

One TypeScript modular monolith owns subscription decisions. The Next.js App Router and React present the responsive PWA. Pure domain functions depend only on their inputs, including an explicit clock. Application commands coordinate validation, domain rules and persistence. IndexedDB, PostgreSQL, OAuth and external APIs sit behind adapters. A scheduled worker is another entry point to the same application logic.

A browser-only build serves V0.1 and the judge demo cheaply. It cannot securely hold long-lived server grants or reliably run timers while closed. A separately deployed API and queue would add deployment coordination, network failures and operational work for a solo developer. The monolith keeps the UI and worker independently testable within one release. CSS Modules and semantic HTML cover the initial forms and dashboard. [Decision rationale](decisions/0001-modular-monolith.md)

## Modules and interfaces

| First release | Owner | Inputs, outputs and dependencies |
| --- | --- | --- |
| V0.1 | PWA and user settings | Forms issue commands and render query results. Store the chosen display zone and default buffer. Show the zone, deadline source, save result and urgency in text. Maintain keyboard navigation, visible focus, form errors and mobile layouts. Cache the public shell for offline launch. |
| V0.1 | Subscription management | Create, edit and retrieve trial and renewal records through a repository. Validate bounded input before persistence. Return the saved revision, duplicate warning, conflict or validation error. |
| V0.1 | Intent and lifecycle | Accept intent changes, user-reported cancellation and later reviewed evidence. Keep actual lifecycle, confirmation source/time, intent, and reminder history independent. Only an explicit lifecycle change can suppress future cancellation prompts. |
| V0.1 | Deadline engine | Given original billing facts, provider cutoff, cadence, zone and buffer, return occurrence, action time, source, precision and unresolved inputs. No I/O. [Deadline decision and worked cases](decisions/0003-deadline-policy.md) |
| V0.1 | Reminder planner | Consume the calculated occurrence, intent, current time, acknowledgement and snooze. Produce desired reminders or a reason to withhold scheduling. V0.2 dispatches those results. |
| V0.1 | Money at risk | For a stated dashboard window, group actionable cancel/decide amounts by original currency. Show continue commitments separately. Retain unknown prices as an unresolved count and records with unknown dates in review. Exclude cancelled future renewals. Use exact amounts with currency-aware precision. |
| V0.1 | Duplicate detection | Compare normalized provider/name and compatible cadence and nearby dates. Return possible matches and the reasons. Multiple subscriptions to one provider are valid. V0.3 review explicitly links, creates, merges or dismisses. |
| V0.2 | Identity, authorization and cloud persistence | Obtain Google identity through Supabase Auth, verify the session server-side, and bind repository access to its owner. Use transactional writes, expected revisions and row-level security. Own account import, export and deletion. |
| V0.2 | Calendar adapter and background jobs | Turn desired reminder work into provider operations. Store event mappings, leases and provider-confirmed state. Keep retries and credential use outside ordinary record edits. |
| V0.2 | Integration health | Query connection status, last success, pending age and affected occurrence. Offer reconnect, repair and a user-initiated test reminder. Keep acknowledgements separate from provider scheduling. |
| V0.3 | Capture and extraction | Accept manually pasted confirmation text independently of Gmail. Deterministic rules return bounded, allowlisted candidate fields, source and uncertainty. Other adapters can call the same rules. |
| V0.3 | Gmail adapter | Poll a consented lookback window and incremental history. Submit candidate fields to review and persist progress after durable handling. A Gmail outage affects only this adapter. |
| V0.3 | Candidate review inbox | Show candidate expiry, uncertainty and possible matches. Confirm fields, merge selected changes, link cancellation evidence or dismiss. Require explicit confirmation before changing a subscription. |
| V0.3 stretch | Browser extension | On supported desktop browsers, pass user-selected text from an explicit gesture through the capture boundary. Request temporary access only. Defer if permissions or mobile expectations threaten the timeline. |
| V1.0 | Demo mode | Compose the same commands and UI with synthetic records, a fake clock, isolated storage and fake integrations. Expose reset and controlled clock advances. No credentials or external operations. |

## Persistence and cross-device behavior

Use the same repository contract for both releases. It must support stable IDs, owner-scoped reads in cloud mode, revision-checked writes and atomic changes to related state. Keep source data and its schema version distinct from derived reminder projections. V0.1 can run offline after the shell loads. IndexedDB is device- and origin-bound, and browser data can be erased. V0.2 makes PostgreSQL authoritative for signed-in records. Refresh from it at sign-in, foregrounding and explicit refresh. Offline signed-in screens show connectivity status and require reconnection to save. Never queue an apparent success on a shared device.

The import is an explicit user operation with account preview, validation, idempotency and recoverable results. An update collision shows both revisions for a user decision. Database representation and import mechanics belong to the next design stage. [Persistence alternatives and import contract](decisions/0002-persistence-and-sync.md)

### Manual creation, deadline calculation and duplicate decision

```mermaid
sequenceDiagram
    actor U as User
    participant A as Application
    participant D as Domain rules
    participant R as Repository
    U->>A: Enter trial or renewal facts
    A->>R: Look up possible matches
    A->>D: Validate facts and compare candidates
    opt Likely duplicate
        A-->>U: Show match and reason
        U->>A: Choose to save distinct record
    end
    A->>D: Resolve original dates and compute action time
    D-->>A: Cutoff, precision, action time and reminder plan
    A->>R: Save record and desired work atomically
    R-->>A: Saved revision
    A-->>U: Display save result and scheduling state
```

### Updates, cancellation and access from a second device

```mermaid
sequenceDiagram
    participant A as Device A
    participant S as Signed-in application
    participant D as Domain rules
    participant R as Cloud repository
    participant B as Device B
    A->>S: Edit record or record cancellation with expected revision
    S->>D: Recompute or withdraw future reminders
    S->>R: Write record and desired state under verified owner
    alt Revision matches
        R-->>S: Saved with new revision
        S-->>A: Show saved revision and pending changes
    else Concurrent edit
        R-->>S: Conflict with current revision
        S-->>A: Show both versions for review
    end
    B->>S: Refresh under same account
    S->>R: Read owner records and scheduling health
    R-->>S: Current records and reminder state
    S-->>B: Show any pending Calendar change
```

## Reminder behavior

Default intent is `decide_before_renewal`. Ask for a decision by the recommended action time. Emphasize cancellation for `cancel_before_renewal` and give `continue_subscription` a lower-urgency renewal notice. Changing intent leaves the calculation inputs intact. Acknowledgement applies to one occurrence. Snoozing moves a prompt within the remaining actionable window and does not move the cutoff. If no useful window remains, show the deadline and invite a status check. Preserve history when an edit brings the deadline forward and surface the new urgency.

V0.1 can optionally download a single, generic iCalendar event after a user gesture. Generate a standards-compliant timed event and optional display alarm using browser facilities, with an opaque UID, UTC timestamps, proper escaping, line folding and CRLF. Include no notes, links, credentials or raw captured text. Label the result **Calendar file exported — import in your calendar app**. Import support and alarm handling vary by client. Changes in TrialGuard do not update a downloaded file. Defer export if format and client testing displace core date tests. V0.2 establishes the first managed, provider-confirmed scheduling channel. [iCalendar specification](https://www.rfc-editor.org/rfc/rfc5545) · [Reminder channel decision](decisions/0004-reminder-channel.md)

## Technology choices and compatibility

The framework, persistence, identity, CSS and integration directions above are approved. The following are implementation candidates or documented constraints reviewed on 2026-11-29. Exact versions and runtime interoperability require an approved install and build.

| Candidate | Assessment |
| --- | --- |
| Next.js, React, TypeScript | Use App Router, strict TypeScript and thin Route Handlers for trusted commands and callbacks. The published Next.js 16 support line and Node minimum permit a supported Node 24 LTS patch as a common toolchain candidate. Vite/React alone would need another server boundary in V0.2. [Support policy](https://nextjs.org/support-policy) · [Installation](https://nextjs.org/docs/app/getting-started/installation) · [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) · [Node releases](https://nodejs.org/en/about/previous-releases) |
| Tailwind CSS and shadcn/ui | Revisit for a specific interaction once CSS Modules become insufficient. shadcn documents Tailwind v4 and React 19 support. Tailwind v4 targets modern browsers, and copied UI components add maintenance and accessibility checks. [Compatibility](https://tailwindcss.com/docs/compatibility) · [shadcn/ui guidance](https://ui.shadcn.com/docs/tailwind-v4) |
| Zod and zoned date processing | Zod is a candidate for runtime validation. Its supported TypeScript baseline is 5.5+ in strict mode. Use a single Temporal-compatible date boundary and evaluate a polyfill for supported browsers. Native availability varies. [Zod](https://zod.dev/) · [Temporal support](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal) · [Polyfill releases](https://github.com/js-temporal/temporal-polyfill/releases) |
| PostgreSQL and Supabase | Transactions, unique constraints, Auth and row policies fit the import, jobs and isolation requirements. Select a supported database major and check local/hosted parity before implementation. [PostgreSQL support](https://www.postgresql.org/support/versioning/) · [Supabase row policies](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| Manifest V3 and Tesseract.js | A gesture can grant temporary tab access. Extension workers have a finite lifecycle. Tesseract.js runs OCR via WebAssembly, requires assets and lacks native PDF input support. OCR brings image privacy and mobile performance costs beyond the challenge baseline. [Chrome permissions](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [Worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle) · [Tesseract.js](https://github.com/naptha/tesseract.js) |
| Vitest, Playwright and pnpm | Candidates for pure logic, real browsers and reproducible installs respectively. A current Node 24 LTS patch fits their documented support. Pin the approved versions and lockfile, then verify in CI. [Vitest](https://vitest.dev/guide/) · [Playwright](https://playwright.dev/docs/intro) · [pnpm](https://pnpm.io/installation) |

## Release gates and testing boundaries

The following sequence is a one-month planning estimate. The dependency chain runs from accurate dates through durable records and isolation to early Calendar scheduling. Reserve the final week for stabilization. A missing confirmed capability keeps its release gate open.

| Target | Implementation order | Evidence required at implementation |
| --- | --- | --- |
| Week 1 · V0.1 functional prototype | Domain fixtures and clock, IndexedDB, manual forms, dashboard, PWA shell. Optional file export last. | Pure-rule cases for DST, date precision, provider precedence, custom recurrence, money and duplicates. Adapter tests for reload, interrupted writes and previous record versions. Browser checks for offline start after first load, responsive layout and keyboard access. |
| Week 2 · V0.2 usable MVP | Identity and row policies, validated import, two-device reads and edit conflicts, jobs and Calendar, export/deletion. Test on a real device early. | Two-account isolation including child rows and export. Interrupted and repeated imports. Fake-provider tests for retries, edits and cancellation. Authorized device test of an actual reminder with TrialGuard closed and notification settings recorded. |
| Week 3 · V0.3 intelligent MVP | Pasted text and review first, then Gmail consent, extraction, checkpoint recovery and reviewed merges. Extension last if feasible. | Synthetic messages and pasted text, uncertain fields, false cancellation matches, replayed pages and expired checkpoints. Verify manual entry and paste with Gmail disconnected. Evidence distinguishes personal live access from public authorization. |
| Week 4 · V1.0 challenge release | Freeze features, exercise demo and restore, review accessibility/privacy, CI and runnable packaging. Deployment requires approval. | Browser workflow from short trial through decision and simulated failure/recovery. A judge can reset to an identical seed and time, advance across a deadline, and repeat the result. Label simulated provider responses. Record supported platforms and real outcomes separately. |

**Reproducible judge scenario.** Reset clears only the demo repository, candidate inbox, fake jobs and provider state, then restores the same fixture IDs and clock instant. Include a short trial with an upcoming action, a continue commitment in another currency and a pasted confirmation matching an existing record. Let the judge advance to the next prompt or past its cutoff, acknowledge it, simulate a disconnected Calendar and reconnect. Show the simulated time and mode on every screen. A small set of fixed clock advances suffices. Assert that reset leaves every personal record untouched.

The [integration design](INTEGRATION_DESIGN.md) owns provider interactions and job recovery, the [threat model](THREAT_MODEL.md) owns retention and trust boundaries, and the [deployment strategy](DEPLOYMENT_STRATEGY.md) owns operating limits and recovery. Detailed entities, cardinalities, constraints and migration design remain open for TG-006.
