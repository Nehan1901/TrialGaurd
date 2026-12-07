# TrialGuard application and REST contracts

**TG-007 · Approved design · 2026-11-29.** V0.1 calls application commands in-process against one IndexedDB dataset. The same commands run on the server for V0.2. The REST base is `/api/v1`. V0.3 adds the review inbox and the Gmail integration feature. These contracts describe planned behavior. [Shared algorithms](LOW_LEVEL_DESIGN.md) · [Database authorization](decisions/0006-authenticated-database-commands.md)

## Common types and boundaries

| Type | Contract |
| --- | --- |
| Facts | Use the tagged Boundary, Price, Cadence, Source, Life, Intent, UUID, positive revision and IANA zone types in the [domain model](DOMAIN_MODEL.md). Instants are ISO timestamps with an offset, serialized in UTC. Civil dates retain YYYY-MM-DD and source precision. |
| Draft | Required name and originType. Optional initial active/unknown lifecycle, intent, price, cadence, anchor, bufferHours, cancellationUrl, notes, occurrence kind, billing and providerCutoff. Omitted price/dates/cadence remain unknown. Default intent is decide. Read the default buffer in the save transaction. Trusted entry point sets provenance. |
| Patch | Allowlisted editable draft fields. Omission preserves a value and explicit null clears an optional value. Date correction names the current occurrence ID. Series changes require explicit anchor/sequence scope. Lifecycle, ownership, acknowledgement, revisions and archive state use separate commands. |
| Record / Saved | Record contains id, revision, facts, current occurrence with its UUID/sequence/boundaries, material history and slot projections. Saved returns id, resulting revision, currentOccurrenceId (nullable) and scheduling state. Lists return summaries and nextCursor (nullable). |
| Plan / Dashboard | A slot has id, occurrenceId, slot, desired presence, plannedAt, snoozeUntil, planRevision and purpose. Dashboard returns window start/end/zone, risk and commitment arrays of {currency, amount}, unknownPriceCount by group, review counts and urgency items. All monetary values cross JSON as exact decimal strings or permitted nulls. |
| Settings / Health | Settings contains revision, displayZone and defaultBufferHours. Health per feature contains connection ID/generation if applicable, status, last success, pending age, affected work, overdue state and safe recovery code. Device-test summaries carry test ID and acceptance/observation separately. |
| Portable / Candidate | Portable is the versioned envelope in [data migration](DATA_MIGRATION.md). Candidate contains immutable id, source kind, observation kind, bounded fields, allowlisted uncertain fields, expiresAt and advisory matches. Candidate fields are limited to name, amount/currency, cadence, billingToken, cutoffToken, sourceZone and accessEndDate. Uncertainty codes cover name, amount, currency, cadence, billing, cutoff, zone, access_end and kind. Only confirmed subscription facts can produce subscription reminders. |

All routes require a live, verified TrialGuard account and scope all lookups, cursors, child IDs and results to it. The OAuth return also requires the initiating session and single-use state binding. Protect cookie-authenticated mutations with origin/CSRF checks. Return private, no-store responses. Reject unknown fields, owner IDs, claimed roles, provider credentials and client-derived plans. Validate UUIDs, endpoint-specific enums, bounded pagination, redirects and payload size before work. Check cutoff tokens, precision and source provenance on the server. Limit names to 160 characters, notes to 2,000, HTTPS links to 2,048 with no userinfo, and monetary scale to six before normalization. Render user text escaped. [Field constraints](DATABASE_DESIGN.md)

An aggregate action carries a stable UUID commandId (the Idempotency-Key header over HTTP) and expectedRevision in the body. Retained actions use an event ID as a receipt. Under lock, check for the same accepted action and target **before** a revision conflict, return its accepted revision on replay, and reject incompatible key reuse. Treat each command ID as immutable for one logical request. If retained facts cannot establish an identical retry, return command_conflict and the owner-visible receipt revision for read-back. Never apply a second write on an ambiguous match. In a lost-response recovery, read back the receipt and current facts. After erasure or expiry an absent receipt cannot prove a failed command. Never recreate erased data on a blind retry. Settings use their own compare-and-set. Read-only queries never create history, reserve reminders or enqueue jobs.

## Tracking and preferences

Each successful material aggregate mutation below increments one aggregate revision (create starts at 1), appends its typed event(s), and updates desired slots plus any cloud mapping/job in one transaction. Delete has its own cleanup path. A stale revision changes nothing. Reads return 200 and have no side effects. Common error codes below apply to every row.

| Method and path | Application operation and validated request | Success, conflict and side effects |
| --- | --- | --- |
| GET /subscriptions | listSubscriptions({archive: active/archived/all, cursor?, limit?}). Proposed limit 1–100. | Page of summaries in stable ID order. Invalid filter/cursor 422. |
| GET /subscriptions/{id} | getSubscription(id). | Owner-visible Record from a consistent read, otherwise 404. |
| POST /subscriptions | createSubscription({id, occurrenceId, draft, duplicateDecision?}). Stable IDs, fresh command key. | 201 Saved. Store first occurrence, create event and plan. Return 409 duplicate_warning with matches before saving unless explicitly accepted. ID collision returns 409. |
| PATCH /subscriptions/{id} | updateSubscription({expectedRevision, patch, duplicateDecision?}). Reject empty or forbidden changes. | 200 Saved. Append edit/date correction, retain same-cycle identity, recompute match warnings and plans. |
| POST /subscriptions/{id}/actions | runSubscriptionAction({expectedRevision, action}) using the union below. | 200 Saved. Invalid transition or obsolete cycle 409. |
| POST /subscriptions/{id}/occurrences/{occId}/actions | acknowledgeOccurrence or snoozeReminder with expectedRevision and action below. Validate current occurrence and slot membership. | 200 Saved. Append user action, adjust eligible slots. Invalid snooze 422, obsolete review 409. |
| DELETE /subscriptions/{id} | deleteSubscription(id). Require If-Match with quoted aggregate revision and explicit confirmation header TrialGuard-Confirm: delete. | 200 {outcome: deleted/absent, cleanup: pending/none/unknown}. Already absent and inaccessible have the same result with unknown cleanup. Lock account fence, increment epoch on actual deletion, detach mappings for withdrawal, delete dependents and receipts. Repeat has no further effect. |
| GET /dashboard | getDashboard({days?, zone}, clock). Days default 7, optional 30/90. Zone comes from settings or an explicit valid reporting zone. Server supplies now. | Dashboard snapshot. Unknown dates remain visible. |
| GET /preferences | getPreferences(). | Settings, including default 48-hour buffer. |
| PATCH /preferences | updatePreferences({expectedRevision, patch: {displayZone?, defaultBufferHours?}}). At least one public field. | 200 Settings. Update in place, preserving epoch. On ambiguous retry read current values and revision. Concurrent changes return 409. |

**Subscription actions** are closed discriminated unions. Additional fields are invalid.

| action.kind and additional fields | Preconditions and effects |
| --- | --- |
| recordCancellation · confirmed=true, accessEndDate?, reviewedCandidateId? | Explicit user confirmation, trusted action time and validated provenance. Store cancel_confirmed and close future work. If reviewing a candidate, consume it in the same transaction. Cancellation acts only on the tracking record. |
| advance · currentOccurrenceId, nextOccurrenceId, reviewedNextFacts or confirmed anchor projection, confirmPaid if moving from trial to paid | One current occurrence. Close and withdraw old cycle, create successor and plan. A one-off cutoff requires new evidence for the successor. |
| setLifecycle · targetLife, reason (resolve/expire/reactivate/correct), reviewedOccurrenceFacts when needed | Apply the [transition table](DOMAIN_MODEL.md). Any entry into cancelled requires recordCancellation. Record before/after and recompute. |
| archive · disclosureAccepted when active/unresolved / restore · no additional fields | Show the exact archive disclosure in the domain model before confirmation. Archive suspends prompts and preserves history. Restore recomputes from today's facts and clock. |

**Occurrence actions** are acknowledge {seenRevision, slot} or snooze {slot, until}. Bind seenRevision to the actually displayed revision and require it to match the expected revision. Record the reviewed action time from stored facts. A changed cutoff reopens attention. Reject a past or out-of-window snooze. Neither action changes subscription lifecycle.

## Portability, integrations and account

| Method and path | Request and authorization | Response, retry rule and transaction |
| --- | --- | --- |
| GET /export | exportData() for the verified account. | 200 Portable, one consistent snapshot. Exact decimals as strings. Exclude grant, job, inbox and provider material. |
| POST /imports/preview | previewImport({portable, selectedIds, includeSettings}). Locally preflight limits and obtain consent for cloud preview. | 200 {preview, expiresAt, units, settingsDiff?}. Authenticated preview binds destination, dataset, epoch and compared revisions. No writes. Unsupported version 422, size limit 413. |
| POST /imports/approve | approveImport({preview, decisions, settingsDecision?}). Each unit specifies create/skip/merge, source, selected fields and target/revision when merging. | 200 {approval, expiresAt}. Bind canonical digests, ID mapping, decisions and expected revisions under verified owner and current epoch. Changed preview 409, expired approval 410. |
| POST /imports/apply | applyImport({approval, units, settingsUnit?}). Tokens travel in request bodies. Revalidate every unit. | 200 {results[], settingsResult?}, including created/merged/already_imported/skipped/invalid/conflict with source ID, destination ID and revisions when allowed. One transaction per unit. For an invalid approval before execution, return 403 for account mismatch, 409 for a stale epoch or 410 for expiry. If the fence changes after a unit commits, return committed outcomes plus a stopped reason. Require fresh preview for the remainder. |
| GET /integrations | listHealth() for supported features. | 200 {features[], recentTests[]}. Return sanitized owner projections only. |
| POST /integrations/{feature}/connect | beginConsent({requestId, lookback?}). Calendar or, from V0.3, Gmail. Gmail requires disclosed bounded lookback. | 200 {authorizationUrl, expiresAt}. One active attempt per session/feature. Repeated request resumes a valid attempt or requires a fresh gesture. Rate limit 429. |
| GET /integrations/{feature}/callback | finishConsent(code,state) or provider denial. Verify session, state, expiry, feature, subject, redirect and granted scopes. | 303 to fixed in-app health screen. Single-use state prevents double completion. On denial show disconnected/reconnect. Invalid binding 403. Separate grant operation stores encrypted grant and opens only matching work. |
| DELETE /integrations/{feature} | disconnect({connectionId, expectedGeneration, cleanupMappedEvents?}) as query parameters, explicit gesture. | 200 {status, cleanup}. Fence generation, stop work, perform bounded cleanup/revocation, purge secrets. Already disconnected is idempotent. A newer connection/generation returns 409. |
| POST /integrations/calendar/tests | requestTest({testId}), connected Calendar only. Server selects a near-future time and enforces rate limit. | 201 {testId, plannedAt, zone, scheduling}. Persist standalone test and work atomically. Repeat same test ID returns existing result while retained. 409 disconnected, 429 throttled. |
| POST /integrations/calendar/tests/{id}/observation | observeTest({outcome: seen/not_seen}). Require owned, unexpired test. | 200 {testId, scheduling, observation}. Compare-and-set first observation and request mapped cleanup. Identical retry succeeds, incompatible replay 409. Test data expires within 336 hours. |
| DELETE /account | deleteAccount(). Require fresh verified authentication bound to this account and TrialGuard-Confirm: delete-account. | 202 {state: deleting, remoteCleanup}. Lock singleton, set deleting, advance epoch and fence workers atomically. Restricted purge owns bounded cleanup, session invalidation, active-data and Auth identity removal. Resume by fenced account state. New ordinary commands are denied. Repeated request after identity removal requires authentication and reveals no account state. |

Local export/restore uses the same portable validators, preview and explicit decisions without a cloud session. For cloud import, lock the account singleton first and verify live epoch after lock acquisition even when a receipt exists. Repeated unchanged units return their receipts and disclose subsequent cloud revision. Preserve newer cloud edits. Proposed digest encoding uses UTF-8 canonical JSON (sorted object keys, stable-ID order for unordered child collections, normalized typed dates and decimal strings), excluding exportedAt. Bind choices and approved ID remaps too. Freeze byte-level vectors before interoperable import. [Import interleavings and settings retry](DATA_MIGRATION.md)

## V0.3 candidate review

| Method and path | Request and validation | Response and atomic effects |
| --- | --- | --- |
| GET /candidates | listCandidates({cursor?,limit?}). Same bounds as subscription list. | 200 page of unexpired Candidates, imminent/unknown-date review flags and match reasons. Check expiry on read even if the sweep is late. |
| POST /candidates | submitPaste({id, kind, fields, uncertainFields}). Only allowlisted candidate fields from on-device extraction. Set source=paste and createdAt server-side. | 201 {id, expiresAt}. Matching retained ID/input returns existing candidate. ID collision 409. After ambiguous success, refresh inbox before any new submission. Raw paste and Gmail identifiers are invalid. |
| POST /candidates/{id}/resolve | resolveCandidate({decision}) with command key. create supplies reviewed draft and stable IDs, merge supplies targetId/expectedRevision and selected patch, linkEvidence supplies targetId/expectedRevision, dismiss takes no target. | 200 {outcome, saved?}. Check creation + 720 hours under lock. Consume once with subscription change, history and plan or simple dismissal. Absent/expired 404. For a lost response check retained target receipt where available. A disappearance alone proves no specific decision. |

Cancellation evidence accepted via linkEvidence appends evidence_linked only. A separate explicit recordCancellation can confirm it, or consume a still-pending reviewed cancellation candidate with confirmation in one transaction. Review and import cannot use a generic patch to enter cancelled.

## Error and recovery contract

Local commands return a success value or {code, field?, recovery, currentRevision?, matches?, retryAfterSeconds?}. HTTP wraps the same fields in {error}. Successful saves can separately carry pending scheduling. Safe codes and field paths are presentation inputs. Never echo rejected content. A malformed JSON envelope returns 400. A missing required revision precondition returns 428. A stale body revision returns 409. A stale If-Match on deletion returns 412 with the same revision_conflict recovery.

| Code / HTTP | User-recoverable behavior |
| --- | --- |
| invalid_input, unsupported_precision, date_needs_review / 422 | Highlight safe field paths. Accept explicitly unknown facts for tracking. For operations requiring an instant, ask for the zone or offset. Oversized requests return 413. |
| invalid_transition, revision_conflict, command_conflict / 409 | Show permitted action or current owner-visible revision. Reload and compare before resubmitting. duplicate_warning (409) returns scoped reasons and permits an explicit save-separately decision. |
| not_found / 404 · unauthenticated / 401 · forbidden / 403 | Hide ownership and expired inbox items. Sign in again or repeat authorized consent when appropriate. |
| offline / local only · storage_unavailable / local only | Preserve the draft for user retry. A signed-in save requires connectivity. Quota, abort and blocked IndexedDB upgrade have specific local recovery instructions. |
| rate_limited / 429 · provider_unavailable / 503 · grant_expired / 409 | Respect Retry-After for retryable calls. Surface paused/reconnect for an invalid grant, without discarding tracking data. An asynchronous provider failure appears in health. |
| approval_stale / 409 · approval_expired / 410 · partial import / 200 results | Re-preview changed or expired units. Show committed counts and recoverable failures, keep local data until verified and separately cleared. |

Diagnostic logging uses allowlisted operation/reason codes, timing and a correlation ID. Keep SQL details, provider bodies, bearer material, URLs, subscriptions and raw captures out of client errors and logs. Job/test diagnostics expire within 14 days. [Retention and trust boundaries](THREAT_MODEL.md)
