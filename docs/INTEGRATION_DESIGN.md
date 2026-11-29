# TrialGuard integration design

**TG-005 · 2026-11-29.** Google identity, Calendar reminders and mailbox detection serve three different user purposes. Each feature has its own entry point. Tracking and pasted confirmation text work when a user declines or disconnects Gmail. Directions and retention are approved. Exact OAuth client configuration, scope grants and live operation require a later security review and authorization.

## Identity and consent

| Entry point | Proposed Google grant | User-visible purpose and boundary |
| --- | --- | --- |
| V0.2 sign in | Identity-only OpenID Connect through Supabase Auth, using its documented `openid`, email and profile identity scopes | Establish the app account. Use the verified account subject for ownership. Minimize retained profile fields. No workspace API access at sign-in. |
| V0.2 connect Calendar | `https://www.googleapis.com/auth/calendar.app.created` | Create a dedicated secondary calendar owned by the consenting user and manage TrialGuard events there. Keep the returned calendar ID. No primary-calendar scan, invitations or attendee access is needed. |
| V0.3 enable Gmail detection | `https://www.googleapis.com/auth/gmail.readonly` | Read messages in a disclosed search window for subscriptions and cancellation clues. The scope can read broadly across the mailbox. Search filters limit app behavior. Metadata-only access omits the body evidence needed for confirmation text. No send, modify or delete scope. |

The scope descriptions, sign-in setup and grant classifications come from the providers. Store an integration's account binding separately from the app session. Show the connected identity during consent so a user can identify a wrong-account connection. [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Calendar scopes](https://developers.google.com/workspace/calendar/api/auth) · [Calendar ownership](https://developers.google.com/workspace/calendar/api/v3/reference/calendars/insert) · [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)

```mermaid
sequenceDiagram
    actor U as User
    participant A as TrialGuard
    participant I as Supabase Auth
    participant G as Google identity
    U->>A: Sign in
    A->>I: Start identity flow
    I->>G: Request identity scopes
    G-->>I: Validated identity exchange
    I-->>A: App session
    A->>A: Verify session and derive owner for each command
    A-->>U: Account records accessible across devices
```

For each integration use the web-server authorization code flow, HTTPS exact redirect allowlists, short-lived single-use state bound to the session and integration, and PKCE where supported. Request offline access only for the connected feature. Check the granted scopes. Exchange the code server-side. Keep access tokens short-lived, and encrypt refresh tokens with a versioned key held separately from the database. Serialize refresh per connection and atomically retain the last usable refresh token when Google omits a replacement. Never expose tokens to the PWA, extension, logs or user exports.

Google revocation can invalidate all previously granted scopes and clients for the user in a project. Separate consent buttons alone cannot isolate revocation. Decide project layout before implementation. With a shared project, warn about linked effects, mark affected grants for revalidation and offer reconnect for each. Preserve local manual tracking, saved records and paste access through an outage. If identity reauthentication is required, show that separately. [Google web-server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)

External apps in Testing generally receive seven-day refresh tokens when requesting these integration scopes. Personal-use/testing exceptions have conditions. Public server-side use of restricted Gmail data can require Google verification and a security assessment, including when data is transmitted. Record actual eligibility and consent-screen status before offering public Gmail access. A synthetic demo can exercise the workflow without an external grant. [Token expiration](https://developers.google.com/identity/protocols/oauth2) · [Verification requirements and exceptions](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)

## Calendar scheduling, edits and cancellation

The application writes the subscription revision and desired reminder work in one transaction. Project each occurrence into a timed event at the intended prompt instant with an explicit supported popup override, for example zero minutes before event start. This avoids midnight all-day alarms and a second subtraction of the billing buffer. Prefer a generic event title with no notes, URL, price or attendees. Schedule ahead, and enqueue the next eligible occurrence as the lifecycle advances. Never silently skip an overdue, unresolved renewal.

```mermaid
sequenceDiagram
    participant A as Application
    participant J as Job repository
    participant W as Worker
    participant C as Google Calendar
    A->>J: Commit desired state with record revision
    W->>J: Claim work and read current revision
    alt New occurrence
        W->>C: Create event using persisted opaque ID
    else Time or intent changed
        W->>C: Update mapped event with version precondition
    else Cancellation or removal
        W->>C: Delete mapped event
    end
    alt Google confirms current operation
        W->>J: Save mapping and applied revision
    else Response lost
        W->>C: Read by calendar and event ID before retry
    end
```

Keep the opaque provider-compatible event ID stable across retries. Persist calendar ID, logical occurrence and reminder kind, desired revision, applied revision and remote ETag. After a conflicting insert, confirm the event belongs to this mapping. Use conditional updates. A missing event during deletion satisfies desired absence after verifying the correct calendar and authorization. If an active event was removed or edited externally, expose the difference and ask before recreating or overwriting it. On repeated calendar setup after an ambiguous create, reconcile the original calendar or request user repair before creating another. [Google event identifiers](https://developers.google.com/workspace/calendar/api/v3/reference/events) · [Resource versions](https://developers.google.com/workspace/calendar/api/guides/version-resources) · [Calendar reminders](https://developers.google.com/workspace/calendar/api/concepts/reminders)

### What the app can report

| Visible state | Evidence | User action |
| --- | --- | --- |
| Record saved | Repository committed the revision | View billing facts and recommended action time, including with Calendar disconnected. |
| Scheduling pending | Desired reminder revision exceeds applied revision | Show last attempt and affected occurrence. Surface overdue work if it misses the scheduling target. |
| Scheduled in Calendar | Google accepted or reconciliation found the intended event at the current revision | Show scheduled time and zone. Device delivery remains unobserved. |
| Connection failed or reconnect needed | Retryable error, missing grant or permanent authorization failure | Explain retry or reconnect. Show which changes still need to reach Calendar. |
| Work overdue | Current time has crossed an unscheduled prompt or missed cutoff | Bring it to the dashboard. Re-evaluate whether an immediate prompt is still actionable. |
| Acknowledged or snoozed | Explicit user action for this occurrence | Show acknowledgement time or next prompt. Neither implies cancellation or provider confirmation. |

**User-initiated test reminder, V0.2.** After connection, offer one short, generic test event using the normal scheduler. Show the target calendar, time and timezone. Ask the user to close TrialGuard and observe their device, then select “I saw it” or “I didn't see it.” Record only the test time, platform if volunteered, provider acceptance and user-reported outcome. Rate-limit retries, offer settings/reconnect guidance, and clean up the mapped test event. Never mark a failed observation as delivered or change a subscription's acknowledgement. Keep the control simple. If deferred, retain the real-device closed-site release test. [Device notification settings](https://support.google.com/calendar/answer/37242)

## Gmail and independent capture

At consent, disclose the lookback, mailbox breadth, retention and candidate purpose. Bound pages, message count, bytes and execution time. Search narrowly and fetch only what extraction needs. Skip attachments, remote resources, signatures and quoted history where feasible. Treat all message content as inert. Extract allowlisted facts transiently, discard the source, and leave uncertain matches for review. Never serialize raw provider responses into jobs, logs, retry queues or traces.

```mermaid
sequenceDiagram
    actor U as User
    participant A as Application
    participant G as Gmail
    participant R as Candidate repository
    U->>A: Enable mailbox detection
    A->>G: Request read-only consent and offline access
    G-->>A: Granted scopes and tokens
    A->>A: Verify grant and store protected connection
    A->>G: Establish baseline history ID and scan bounded window
    G-->>A: Paged messages
    A->>R: Upsert candidate fields or handled outcomes
    A->>G: Replay changes since baseline or last durable checkpoint
    alt History available
        G-->>A: Changed message IDs and pages
        A->>R: Persist outcomes before advancing history checkpoint
    else History expired
        A->>R: Mark stale and start bounded baseline recovery
    end
```

Use an account-scoped source identifier for replay suppression. If a message vanishes before fetch, record a bounded handled outcome. Complete all pages before advancing the durable history checkpoint, or keep a resumable cursor with idempotent page processing. A history `404` requires a fresh baseline and catch-up. Disclose any gap outside the approved lookback. A filtered query and per-message processing must enforce the same user-approved window during recovery. Polling suits personal scale. Push requires Pub/Sub, watch renewal at least every seven days, and catch-up after dropped notifications. [Gmail synchronization](https://developers.google.com/workspace/gmail/api/guides/sync) · [Gmail push](https://developers.google.com/workspace/gmail/api/guides/push)

```mermaid
sequenceDiagram
    actor U as User
    participant G as Gmail adapter
    participant X as Extraction rules
    participant R as Review inbox
    participant S as Subscriptions
    alt Pasted confirmation
        U->>X: Process selected text locally
    else Gmail message
        G->>X: Process transient bounded message
    end
    X->>R: Submit only allowed candidate fields and uncertainty
    R->>S: Find potential duplicates under same owner
    R-->>U: Show expiry, matches and field differences
    alt New distinct subscription
        U->>R: Confirm fields
        R->>S: Create once and resolve candidate
    else Match or cancellation clue
        U->>R: Choose record and approve specific changes
        R->>S: Link evidence or merge with revision check
    else Dismiss
        U->>R: Discard candidate
    end
```

Use an atomic confirm/merge and candidate resolution so repeated clicks or replayed jobs cannot create a second record. Warn about imminent deadlines in the inbox before expiry. Only user confirmation schedules a subscription reminder. Cleanup and dismissal handling are bounded by the [retention policy](THREAT_MODEL.md).

## Job execution and recovery

Use PostgreSQL for work state. A scheduled dispatcher claims bounded batches under a lease, using row locks or equivalent atomic claims. Separate work keys for reminder occurrence/kind, mailbox connection and maintenance. Deduplicate by logical key, update desired revisions atomically, and verify ownership, connection generation and current revision before external calls. Use timeouts below lease expiry and fence completion by lease token. A crash after remote success is still possible. Reconcile by stable remote ID before replay. If a newer revision arrives in flight, enqueue convergence to the latest desired state.

```mermaid
sequenceDiagram
    participant J as Job repository
    participant W as Worker
    participant P as Provider
    participant A as Application
    actor U as User
    W->>J: Claim due work with lease
    W->>P: Apply current desired operation
    alt Throttled or temporary outage
        P-->>W: Retryable error
        W->>J: Store next attempt and sanitized reason
    else Invalid grant
        W->>J: Pause this connection and expose reconnect
        U->>A: Reconnect affected feature
        A->>J: Enqueue recovery after verified consent
    else Worker stops before checkpoint
        J->>J: Expire lease and permit another claim
    end
    W->>P: Reconcile after recovery
    W->>J: Confirm applied state or expose repair action
```

Prioritize imminent Calendar changes over mailbox scans. Respect retry guidance, including `Retry-After` when supplied. Use capped exponential backoff with jitter for throttling and temporary failures. Pause permanent failures, limit attempts and expose manual repair. A scheduling backlog older than its action time must trigger reevaluation. Health includes last success, oldest due job, last sanitized reason and grant status. Cap concurrency per account and provider, prune diagnostics, and monitor actual quotas. No Redis, dedicated queue service or exact-once delivery assumption is required. [Calendar quotas](https://developers.google.com/workspace/calendar/api/guides/quotas) · [Gmail quotas](https://developers.google.com/workspace/gmail/api/guides/quotas)

**Disconnect and deletion.** Stop new jobs and fence workers first. While access exists, offer cleanup of mapped Calendar events only. Revoke grants, purge local tokens and checkpoints, and show incomplete remote cleanup with manual instructions if authorization was lost. A user can finish local deletion despite provider unavailability. Reconnection must obtain fresh consent before resuming. Reconcile affected records, then present outstanding reminders and gaps. [Account deletion and residual copies](THREAT_MODEL.md)
