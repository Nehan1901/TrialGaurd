# TrialGuard database design

**TG-006 · 2026-11-29.** IndexedDB owns the V0.1 local dataset. PostgreSQL owns signed-in records from V0.2. Only V0.3 needs a mailbox cursor or review inbox. All three use the [shared domain rules](DOMAIN_MODEL.md). The [schema](database/schema.proposed.sql) and [access policies](database/rls.proposed.sql) are review specimens outside migration paths. They have no configured database, role membership or executable application entry point.

## Entities and relationships

The diagram shows each distinct physical parent/child relationship. A mandatory parent with zero or more children appears as `||--o{`. Two foreign keys can guard one relationship, for example checking both an event's subscription and its optional occurrence within that subscription. Owner IDs on indirect descendants participate in composite foreign keys all the way to the Auth tenant.

```mermaid
erDiagram
    AUTH_USERS ||--o| USER_PREFERENCES : configures
    AUTH_USERS ||--o{ SUBSCRIPTIONS : owns
    AUTH_USERS ||--o{ REMINDERS : owns
    AUTH_USERS ||--o{ INTEGRATIONS : authorizes
    AUTH_USERS ||--o{ SUBSCRIPTION_CANDIDATES : reviews
    SUBSCRIPTIONS ||--o{ RENEWAL_OCCURRENCES : tracks
    SUBSCRIPTIONS ||--o{ SUBSCRIPTION_EVENTS : records
    RENEWAL_OCCURRENCES o|--o{ SUBSCRIPTION_EVENTS : contextualizes
    RENEWAL_OCCURRENCES o|--o{ REMINDERS : prompts
    SUBSCRIPTIONS ||--o{ IMPORT_RECORDS : identifies
    INTEGRATIONS ||--o| INTEGRATION_CREDENTIALS : protects
    INTEGRATIONS ||--o{ CALENDAR_EVENT_MAPPINGS : manages
    REMINDERS o|--o{ CALENDAR_EVENT_MAPPINGS : projects
    INTEGRATIONS ||--o{ JOBS : scopes
    CALENDAR_EVENT_MAPPINGS o|--o| JOBS : targets
    INTEGRATIONS ||--o{ CAPTURE_SOURCES : processes
    CAPTURE_SOURCES o|--o{ SUBSCRIPTION_CANDIDATES : yields
```

Each mapping can have **at most one** Calendar reconciliation job. A mapping can exist before the worker is enqueued or after it completes. Each non-test reminder has exactly one occurrence. Test reminders are owned directly by the account. A detached mapping is allowed only for desired absence. A paste candidate has no mailbox source. Source receipts can outlive a rejected candidate or expire while the inbox retains a candidate within its own retention period.

### Entity dictionary

The SQL is the field-level dictionary of record for names, PostgreSQL types, nullability, defaults, checks, unique keys, foreign keys and indexes. Unless stated there, fields have no implicit default. Required UUIDs come from the trusted creation command or validated source mapping. Cloud primary keys are owner-scoped. The exceptions are the singleton preferences key, the credential's connection key and the import receipt's source key. `auth.users` is the existing identity provider table.

| First use and entity | Facts, defaults and access paths | Deletion and retention |
| --- | --- | --- |
| V0.1 · subscriptions | UUID, name/key, source, origin type, lifecycle (initially unknown unless confirmed), default decide intent, optional quote/currency, interval/anchor, buffer, URL, notes, optional access end/archive, revision and schema version (both initially 1). Index owner/name for duplicate candidates. | Until explicit subscription/account deletion. Archive is reversible. Delete occurrences, history and receipts atomically after detaching mappings. |
| V0.1 · renewal_occurrences | UUID, subscription, positive sequence, kind, disposition (current), independent billing/cutoff fields and optional last acknowledgement snapshot. Unique subscription/sequence, partial unique current row and composite parent key for events. | Follow parent lifetime, including closed cycles. A correction updates the same UUID. Advance explicitly. |
| V0.1 · subscription_events | UUID, parent, optional occurrence, aggregate revision, time, action, provenance and action-specific values. Index owner/parent/revision, enforce one immediate-prompt event per occurrence/slot. | Append under parent until deletion. Cascade removes history. A mistaken confirmation is corrected with another event. |
| V0.1 · reminders | UUID, optional occurrence, slot, desired presence, optional planned/snooze times and plan revision (1). Unique occurrence/slot. Device tests require request time and may hold a user observation. | Retain current desired work and necessary history through events. Prune withdrawn rows after cleanup. Test metadata expires within 14 days of request. |
| V0.1 · user_preferences | One per local dataset or cloud owner. Nullable display zone, default buffer 48, revision 1. Cloud-only import epoch starts at 1 and account-deletion time is normally null. | Account lifetime. The cloud singleton must exist before import. A settings reset edits its public fields in place. |
| V0.2 · integrations | UUID, unique owner/feature, provider subject, status, generation (1), optional last success. Calendar owns dedicated calendar ID. Gmail owns lookback, baseline, durable history ID and resumable page cursor. | Fence generation before cleanup. Disconnect purges connection secrets, checkpoints and source receipts. Only minimal connection state is necessary while a grant is paused awaiting repair. |
| V0.2 · integration_credentials | Owner/connection PK and FK, authenticated-encryption envelope as bytes (including nonce/tag), separate key version, credential revision (1). PK supports scoped refresh lock. | Only while connected and authorized. Purge live secret on disconnect, definitive revocation or deletion. Key access is separate from ordinary storage/exports. |
| V0.2 · calendar_event_mappings | UUID, Calendar connection, optional reminder, exact calendar and opaque provider event ID, ETag, desired presence/revision and applied revision (initially 0). Unique remote event within connection/calendar and unique live reminder within connection. | Keep until confirmed absence or bounded cleanup disposition/disconnect. The mapping carries desired absence and revision so deleting private tracking facts can proceed. |
| V0.2 · jobs | UUID, typed connection, optional mapping, kind, desired revision, generation, due time, priority, state, lease token/expiry, attempts and optional sanitized error/time. Partial unique indexes per work identity. Index due work and expired leases. | Remove completed one-shot jobs. Keep minimal outstanding state to recover. Clear diagnostic reason/time within 14 days independent of pauses. Reset operational attempt counter for new work. |
| V0.2 · import_records | Unique owner/dataset/source ID, target FK, accepted source revision, 32-byte digest, cloud revision and import time. Index destination for deletion and receipt lookup. | Cascade with destination or account. The account-wide import epoch prevents stale replay after the receipt disappears. |
| V0.3 · capture_sources | UUID, Gmail connection, owner/mailbox-scoped opaque keyed message digest, handling outcome/time and absolute expiry. Unique owner/connection/digest. Index expiry. | Replay suppression within consented scan window. Use original message window membership to set expiry. Replay never extends retention. Detach pending candidate before purging an expired marker. |
| V0.3 · subscription_candidates | UUID, optional source FK, source kind, observation kind, creation time, optional name, price/currency, cadence, date tokens, zone/access-end and allowlisted uncertainties. Index owner/time, global expiry scan and source reference. | Unreviewed fields expire at creation + 720 elapsed hours. Reviewed/dismissed fields are removed immediately. Disconnect can discard pending Gmail candidates with clear notice. Paste remains independent. |

Column defaults intentionally leave an unknown price, cadence, timezone and access end date unset. A record with a known currency and unknown price remains representable. A candidate may also hold a tentative amount whose currency needs review. Promotion requires the stricter subscription invariant. Proposed numeric and length bounds are engineering choices for validation, subject to fixture review at implementation.

Use the Auth subject directly. A profile table would duplicate identity data with no current product use. A single Gmail stream can keep its checkpoint on the connection. Separate source receipts are justified because replay suppression survives candidate resolution and some messages produce zero candidates. The optional extension would enter through the existing review boundary. A separate entitlement, occurrence forecast, event-sourcing or generic JSON document store has no current requirement.

## IndexedDB V0.1 and adapter parity

Open a personal local database at version 1. Keep a separate named database for synthetic demo fixtures. Stable UUID strings are keys across reloads and exports. One singleton `meta` store holds the source dataset UUID. The local database is a single-user namespace and has no cloud owner, credentials, mappings or worker tables.

| Object store · key | Indexes and transaction obligations |
| --- | --- |
| subscriptions · id | Nonunique normalized name. Filter archives in memory for the personal-scale list. Validate the same bounded fields, money, zone and revision constraints as the cloud adapter. |
| renewalOccurrences · id | Unique compound subscriptionId/sequenceNo. Query by subscriptionId. Enforce one current occurrence during the aggregate write transaction. |
| subscriptionEvents · id | Compound subscriptionId/atRevision. Check immediate-prompt uniqueness under the same write lock, scoped to occurrence and slot. |
| reminders · id | Unique compound occurrenceId/slot for subscription work. Local V0.1 holds no device-test or external scheduling records. |
| userPreferences · singleton | Default 48 and revision 1. Read with create when copying the default buffer. Compare-and-increment on settings edit. |
| meta · singleton | Generate datasetId once when the store is initialized. Preserve it during upgrades and consistent export. |

Capture old facts, compare expected revision, validate references, compute changes and write affected stores in one read/write transaction. Include every store used to enforce uniqueness or delete dependents. Use one read-only snapshot for export or aggregate reads. Return saved after transaction completion. Only pure computation and IndexedDB requests belong inside the active transaction. Treat abort, quota failure and blocked upgrade as recoverable user-visible outcomes. Close old connections on version change and prompt the other tab to reload where necessary. Upgrade stores/indexes in the database upgrade transaction. Validate domain schema versions separately, test old fixtures, abort a failed upgrade and reject future versions. An explicit user-approved migration is required before deploying a shape change.

Cache public shell assets only. Offline reload uses persisted local facts and today's clock. Report an empty local dataset without asserting whether this is a first visit or eviction. Offer a versioned export and explicit restore. A local deletion transaction removes related facts and indexes. Clear-all removes only the selected local dataset, closes other connections and reports a blocked deletion. An optional V0.1 iCalendar file records only that an export occurred. It has no managed mapping or delivery confirmation. A device holder can inspect browser data or downloads. Signed-in V0.2 performs online-only writes and refreshes on sign-in, foreground and explicit refresh. The isolated demo uses artificial time, fake Calendar/Gmail and independent reset. [Import and export specification](DATA_MIGRATION.md)

## PostgreSQL transactions and jobs

* **User mutation.** Bind a verified owner to a transaction. Apply a revision guard on the target row, e.g. `UPDATE … WHERE owner_id = … AND id = … AND revision = expected RETURNING revision` with a single increment. Missing or stale rows cannot produce events or jobs. Lock the relevant occurrence/child rows in stable order. An aggregate command, event append, desired reminder change and any mapping/job upsert commit together. When deleting, lock the account fence first. Retry deadlock/serialization failures from the start with the same logical IDs. Never make provider calls inside the business transaction.
* **Queue identity.** One Calendar job per mapping and one Gmail poll per connection. Upsert the newest desired revision/generation in the transaction that changes it. Keep an in-flight lease intact or deliberately fence it, retaining newer pending work. Use bounded row-lock claims with `FOR UPDATE SKIP LOCKED`, higher priorities first, and recover expired leases. A random lease token identifies one claim. Use timeouts below the lease lifetime.
* **Execution.** In a scoped entry point check owner, live account, connection status/generation, current desired revision and urgency before egress. A claim alone grants no provider access. Persist provider-compatible event ID before insert. Use generic timed events, ETag preconditions and lookup after a lost response. Record provider acceptance only after confirming the expected remote identity/content. An ambiguous calendar creation or external event edit requires reconciliation/repair. A missing event satisfies a validated delete. Fence completion by claim token, generation and expected revision. If a stale remote success occurs, reconcile to current desired state. Do not drop newer work.
* **Recovery.** Prioritize imminent Calendar changes over polling, cap attempts and concurrency, use capped exponential backoff/jitter and respect retry guidance. Pause invalid grants and show reconnect or repair. When a past-due job is claimed, re-evaluate the window. Create one immediate action only if still useful. A user-initiated test follows the same queue, is rate limited, stores provider acceptance separately from user observation and cleans up its event. Health exposes pending age, last success, affected occurrence, overdue status and sanitized reason. Maintenance may use bounded scheduled SQL sweeps for expiry and lease recovery. No third queue service is required.
* **Capture.** Parse bounded paste on device independently of Gmail. Parse mailbox inputs transiently and retain only allowlisted fields. No email body, headers, quoted text, credentials, card data or diagnostic payloads. One message receipt and its zero or more candidates commit together. Persist pages idempotently, then advance the durable Gmail checkpoint only after all outcomes are durable. History expiration triggers bounded catch-up with a disclosed gap. Never expand the consented lookback. Candidate expiry is anchored to first creation and independent of replay or reconnect. Show imminent/unknown-date items before expiry. Enforce the expiry at read/review time even if a sweep is late. Atomically resolve via user-selected create, merge, evidence-link or dismissal with target revision checks and inbox consumption.
* **Evolution.** Explicitly version database DDL separately from portable records. Introduce compatible read support first, validate counts and constraints on synthetic previous versions, verify rollback/recovery and obtain migration approval. Record revisions report business writes. Codecs validate UUIDs, finite dates and instants, lexical decimals, recognized currencies/zones, canonical date tokens, safe HTTPS links and sensitive-content boundaries before SQL/IndexedDB writes. SQL shape checks supplement those checks. Keep derived values outside export unless needed to explain a historical action. The schema and policy proposals draw on the documented constraint and RLS semantics. [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) · [Supabase row policies](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Security review and access matrix

**Threat model.** Tracking data crosses the device/server boundary only through approved import or authenticated commands. Credentials cross from a separately authorized OAuth callback into a private encrypted store. A leased worker can transmit minimal Calendar timing or process bounded Gmail data. Credible abuse includes forged ownership, stale pooled identity, same-owner records attached to the wrong subscription, import replay after deletion, a stale worker after revocation, and unsafe captured text/links or private data in logs. Composite foreign keys, verified identity, RLS, command validation, the deletion fence, generation checks, encryption, short leases and allowlisted diagnostics address these paths. Shared-device access, a compromised privileged worker and provider events already in flight remain residual risks. Check account/feature binding, key rotation, sensitive-looking input rejection and escaped rendering in the implementation. [Approved threat model](THREAT_MODEL.md)

| Surface | Anonymous | Authenticated browser | Trusted command | Restricted background roles |
| --- | --- | --- | --- | --- |
| Subscription, occurrence, reminder, event, preferences | Denied | Read own user-facing fields. Direct insert/update/delete denied. | Own aggregate commands, append history, CAS preferences. Internal epoch/deletion fields server controlled. | Read only settings and claimed prompt needed for authorized work. |
| Candidate inbox | Denied | Read own eligible candidates through expiry-filtered access | Create from reviewed input or paste, merge, link, dismiss, delete | Scoped Gmail worker creates candidates and handles its source receipts. Cleanup handles expiry. |
| Connections, mappings and jobs | Denied | Owner-bound sanitized health/test results via application | Read connection state, reconcile desired mappings/jobs in owner transaction | Dispatcher claims jobs only. Worker is fenced to its validated owner and connection. |
| Encrypted grants | Denied | Denied | Ordinary command has no grant-table privileges | Grant operations only under separate scoped role. Refresh under connection lock, preserve a still-valid refresh token if omitted in a response. |
| Import receipts and capture sources | Denied | Approved owner commands return filtered results | Read/write own receipts, update review outcomes | Mailbox worker handles scoped sources. |
| Export, disconnect, account deletion | Denied | Explicit commands, reauthenticate for account deletion | Owner-filtered snapshot, stop/fence and authorize cleanup | Restricted purge/revocation routines only. No general client access or browser service key. |

### Identity propagation is an open TG-007 decision

The SQL assumes separate non-login roles with explicit table grants and enforced RLS. `authenticated` can read allowed owner rows; `tg_command` is available only to audited server operations. `USING` restricts visible/existing rows and `WITH CHECK` restricts inserted/updated rows. A missing verified identity must yield denial. Every owned table has RLS, including private credentials, jobs, mappings and receipts. An owner ID supplied by a browser is ignored/rejected, never used as authentication. Privileges prevent direct user writes even for the user's own rows.

**Open mechanism.** A forwarded user JWT through a Supabase request and a direct pooled PostgreSQL session can establish different identities. Do not assume `auth.uid()` is populated correctly when a command role is used. TG-007 must select and verify either a tightly scoped RPC using verified request claims, or a trusted server connection that verifies the session and binds an unforgeable-to-clients, transaction-local identity. Specify membership, function ownership, restricted EXECUTE, fixed search path, pool/reset behavior, transaction isolation and rollback. Do not expose a SQL executor, arbitrary role switch, or caller-set identity context. Never run ordinary commands as service role, table owner or a role bypassing RLS. Unverified bridges, missing context or unrestricted functions keep this path closed.

The dispatcher alone needs cross-tenant visibility to claim a due job. A bounded, private function validates the lease, fixes the worker's owner/connection context and checks live generation before any provider action. The grant path requires its own consent/claim validation. The private settings in the SQL are scope carriers **after** those checks; a caller that can set them or assume the role directly defeats the design. TG-007 must define restricted projections for account state and due-work recalculation, expiry/purge entry points, and validate privileges against actual hosting roles. Keep credentials inaccessible through health endpoints, error messages, logs and exports.

### Deletion ordering

Subscription deletion locks and advances the import fence, marks mapped prompts absent at a newer revision, detaches their mappings and enqueues cleanup before removing local facts, events and receipts. Disconnect stops new work and advances the generation. Offer deletion of mapped Calendar events while authorized, then revoke and destroy grants. Purge Gmail receipts, checkpoints and unreviewed Gmail items on disconnect with notice. Other owner data and independent paste remain available. On reconnect verify consent and the provider subject before reusing a binding; do not attach a previous account's mappings to a new provider identity.

Account deletion locks its fence, marks deleting, rejects new commands, fences workers, offers bounded remote cleanup, reports incomplete provider cleanup and purges active rows and identity. Invalidate sessions and recheck identity at every entry point. User exports, original device copies, residual external events and backup expiry have distinct lifetimes. Provider outages cannot indefinitely retain the active account. Verify backup retention before live use. Restore offline with egress disabled, reapply deletions, expire candidates/diagnostics and invalidate stale approvals/leases before reopening. [Deletion and recovery policy](DEPLOYMENT_STRATEGY.md)

## Planned acceptance matrices

These cases specify the evidence required when adapters and commands exist. The [TG-006 evidence record](../evidence/TG-006_DATA_MODEL_DESIGN.md) lists only validation performed during design.

| Run against the relevant adapters | Expected observation |
| --- | --- |
| Create a valid free trial with unknown cadence/price and a known cutoff. Reject zero interval, incomplete cadence pair, oversized text and unsafe links. | Trial still schedules against cutoff; invalid records produce no partial writes. |
| Sum 0.10 + 0.20, known zero, maximum, too many digits, negative, exponent, unknown price, mixed currencies and sum beyond per-record maximum. | Exact totals per currency and intent group, unresolved counts, identical adapter decisions, no floating-point conversion. |
| Jan 31, Feb 29, custom weeks, DST gap/overlap, skipped civil day, non-hour zone, offset-only instant, travel/change of display zone. Exercise both cutoff/buffer orderings. | Stable anchors and original precision, correct elapsed buffer, unresolved warnings without unsafe scheduling. |
| Intent to cancel, unreviewed email, elapsed trial, user confirmation with later access end, invalid implicit transition, explicit correction and reactivation. | Only confirmed lifecycle changes suppress future cancellation work. Preserve evidence source/time and history. |
| Earlier deadline after acknowledgement or snooze, repeated overdue scan, archive/restore with an in-flight event, explicit renewal advancement. | Same occurrence for correction, one immediate prompt per slot, renewed attention when required and independent history on new cycle. |
| Two devices edit/advance same revision, worker runs during edit, remote success loses response, lease expires, account disconnects. | One accepted user revision, no duplicate logical work, conditional provider reconciliation or visible repair. |
| Previous IndexedDB version, blocked/aborted upgrade, quota failure, offline reload, clear local data, demo reset and signed-in offline save. | Atomic failure and explicit status, personal data survives demo reset, no false save or real demo provider traffic. |
| Interrupted import, lost acknowledgement, newer cloud edit, stale approval after deletion and fresh intentional re-import. | One aggregate and receipt per accepted unit, newer edits preserved; only fresh consent permits recreation. |
| Candidate replay, invalid pricing or false cancellation match, disappeared Gmail message, expired checkpoint, day 30 expiry, day 14 diagnostics and test results. | No raw content retained, replay cannot reset expiry, bounded catch-up, atomic review, independent paste works. |
| Delete account during remote outage and restore a pre-deletion snapshot in isolation. | Active data purged, sessions and stale work fenced, residuals reported, deleted facts excluded before egress resumes. |

| Two real synthetic tenants A and B, then reverse roles | Required result |
| --- | --- |
| A lists, gets, joins or exports B's subscription, child, settings, health and inbox | No B data or distinguishable existence signal. A can read its own allowed data. |
| A directly inserts an own row or supplies B's owner in a command | Direct write denied. Command derives A and rejects spoofed input; valid scoped A create succeeds. |
| A updates/deletes B's record, reassigns own owner to B, or uses B's expected revision | No mutation or disclosure. Direct update/delete denied even for A. Valid scoped A edit/delete succeeds. |
| A creates child pointing at B's subscription, occurrence, candidate source, integration or mapping | Rejected even through privileged write tests. Also reject same-owner wrong subscription/occurrence or mismatched job/mapping connection. |
| A queries encrypted grants, private jobs, worker functions or raw provider IDs; anonymous caller tries every verb | Denied. Browser role cannot assume command/worker roles, set trusted context or call private wrappers. |
| Reuse one pooled connection A → B → missing identity, also after rollback, timeout and sign-out | Each transaction resolves its actual verified subject, empty identity fails closed, no cross-owner leakage or stale claims. |
| Race target delete against import, expire a lease mid-call, switch Google subject on reconnect | Observe actual isolation/lock ordering, epoch and generation fencing, and no reuse of another subject's grant or mapping. |
