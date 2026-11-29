# TrialGuard domain model

**TG-006 · Approved design · 2026-11-29.** The unit a person manages is a subscription. The unit on which they must act is a particular trial end or renewal. One subscription can have a history of occurrences and at most one current occurrence. Correcting a date preserves that occurrence's identity. Advancing a cycle creates a new one. [Occurrence ADR](decisions/0005-occurrence-identity.md)

## Shared values and stored facts

These TypeScript signatures describe the domain boundary. Constructors validate inputs before creating branded values. The IndexedDB and PostgreSQL adapters encode the same values. Domain functions take an explicit clock and never read the device timezone implicitly.

```ts
type Brand<T, Tag extends string> = T & { readonly __type: Tag }
type Id = Brand<string, "UUID">
type Revision = Brand<number, "positive-int32">
type DecimalAmount = Brand<string, "nonnegative-decimal-14-plus-6">
type Currency = Brand<string, "original-currency-code">
type CivilDate = Brand<string, "ISO-date">
type WallTime = Brand<string, "local-time">
type Instant = Brand<string, "UTC-instant">
type Zone = Brand<string, "IANA-zone">
type Source = "manual" | "reviewed_paste" | "reviewed_gmail" | "reviewed_selection" | "recurrence"
type Fact = { original: string, source: Source, zone: Zone | null }
type Boundary =
  | { precision: "unknown" }
  | (Fact & { precision: "civil_date", date: CivilDate })
  | (Fact & { precision: "wall_time", date: CivilDate, time: WallTime })
  | (Fact & { precision: "instant", instant: Instant })
type Price = { amount: DecimalAmount, currency: Currency }
           | { amount: null, currency: Currency | null }
type Cadence = { count: number, unit: "day" | "week" | "month" | "year" } | null
type Intent = "decide_before_renewal" | "cancel_before_renewal" | "continue_subscription"
type Life = "unknown" | "active_trial" | "active_paid" | "cancelled" | "expired"
```

| Entity | Authoritative inputs and invariants |
| --- | --- |
| Subscription | Stable UUID, creation source, name, optional notes and validated cancellation URL, original tracking type (trial, paid, unknown), current lifecycle, intent, quoted price, optional cadence and anchor, buffer, optional access-end civil date, archive instant, schema version and aggregate revision. Default intent is decide. Creation supplies the effective buffer from the user's settings in the save transaction. |
| Occurrence | Stable UUID, subscription ID, positive sequence, trial-end/renewal/unresolved kind, current/closed disposition, independent billing and provider-cutoff boundaries. Last acknowledgement time and seen revision are a read projection updated atomically with history. An occurrence may have only a cutoff, even when future cadence is unknown. |
| Event | UUID, parent subscription, optional occurrence, resulting aggregate revision, action, source, and action instant. Typed columns capture lifecycle before/after, slot, seen revision, or old/new action times when relevant. Append material changes and explicit confirmations. No raw message, free-form evidence blob, or full record snapshots. |
| Reminder | UUID, occurrence and stable slot, desired presence, planned instant, optional snooze, and plan revision. A V0.2 device test is a separately identified standalone prompt. External mappings, retries and device observations never mutate lifecycle. |
| Preferences | Optional display zone, default buffer of 48 hours, revision. Prompt for the source zone when needed. A display-zone change changes presentation only. |

### Exact money

TG-006 representation limits are 14 integer digits and 6 fractional digits per quoted amount. The range is zero through 99,999,999,999,999.999999 inclusive. Accept a canonical unsigned decimal with an integer part, decimal point only when followed by digits, and no exponent, grouping, sign, padding or whitespace. At ingress reject more than six fractional digits **before** canonicalizing trailing zeros. Preserve the three uppercase letters of the validated original currency. Do not infer a currency from locale or a bare currency symbol. Keep an unconfirmed quote with ambiguous currency in candidate review. Known zero and unknown amount have distinct representations.

Use the same validation for manual entry, import, capture review, and both repositories. For arithmetic, split the decimal string, pad the fraction to six digits, and combine the digits into a `bigint` count of millionths. Sum using integer arithmetic in a separate accumulator per currency and intent group. Format the result from digits, retaining any significant quoted precision even if the currency normally displays fewer places. PostgreSQL uses exact `numeric`; drivers must read and bind decimals as text. Export serializes canonical decimal strings. The per-record cap does not cap totals. For example, adding USD 0.10 and USD 0.20 yields exactly USD 0.30, a EUR charge remains in its own group, and an unknown USD charge increments the unresolved count. Currency display conventions are presentation metadata. There is no exchange-rate source in scope.

### Calendar arithmetic and time precision

* Cadence is either absent or a pair consisting of an integer from 1 through 1,000 and one of the four calendar units. A null cadence or missing anchor prevents recurrence projection. It leaves a known trial cutoff fully actionable. A three-day trial does not imply a three-day recurring charge.
* Preserve the original bounded date token, civil date or instant, source and source zone for each boundary independently. An explicitly offset timestamp identifies an instant and retains its source offset in the token. For an ambiguous wall clock, require the offset/instant or other user clarification. Keep a missing zone unresolved. A date-only value estimates the first valid instant on that civil date in its IANA zone. A skipped civil date needs review.
* Recurrence uses the original anchor date, optional wall time, IANA zone and anchor sequence. Calculate each occurrence from the anchor, clamping month-end as needed. January 31 returns to March 31 after February. A February 29 annual anchor returns in leap years. Day/week increments use calendar days in the anchor zone. A date-only anchor stays date-only. Do not extrapolate a wall-clock recurrence from an offset alone.
* Correcting the current date leaves the series anchor intact. Editing the series explicitly establishes a new anchor and sequence for future calculations. Confirm cycle advancement separately. Never carry a one-off provider cutoff forward as a rule.
* Calculate the recommended action at the earlier of the resolved provider cutoff and billing boundary minus the buffer. With billing alone subtract the buffer once. With cutoff alone use the cutoff directly. Subtract **elapsed** hours after resolving the boundary. Allow whole-hour buffers from 0 through 8,760 as a design bound. Display billing, stated cutoff, recommendation, precision, zone and outstanding uncertainty separately. Use a provisional dashboard warning when one boundary is unresolved. Withhold managed scheduling if resolving it could move the recommendation earlier. [Deadline decision and examples](decisions/0003-deadline-policy.md)

### Facts and projections

Lifecycle, source date precision, provider cutoff, user intent, buffer, cancellation confirmation and user actions are facts. Provider acceptance and user-reported device observation are separately observed facts. Urgency, risk totals, duplicate suggestions, overdue status and recommended action time are derived. Compute them on read with the current clock. The indexed normalized name speeds duplicate lookup. Persist the desired reminder projection so a worker can reconcile a specific revision. Store previous/action instants on relevant events so the app can explain why an acknowledgement became stale. The history records what the user knew at the time.

## Lifecycle and cancellation

| Current state | Permitted explicit action | Result |
| --- | --- | --- |
| Unknown | Resolve as active trial, active paid, cancelled or expired using reviewed facts | Record resolution source/time and advance revision. Setting cancelled requires an explicit cancellation confirmation. |
| Active trial | Confirm first paid cycle, confirm cancellation, or confirm expiry | Move to active paid, cancelled, or expired respectively. A passed trial date leaves the trial awaiting review. |
| Active paid | Confirm next renewal, cancellation, or expiry | Renewal advances the occurrence and keeps the lifecycle. Confirmed cancellation or expiry closes future cancellation work. |
| Cancelled or expired | Confirm reactivation or an explicit factual correction | Record old and new lifecycle and source. Recompute a current occurrence from reviewed facts. |
| Any | Correct a mistaken state explicitly, including a return to unresolved | Preserve prior confirmation history and the correction. Any transition into cancelled uses the cancellation-confirmation command. No duplicate transition on retry. |

A reviewed email can be linked as evidence without changing lifecycle. An unreviewed match stays in the inbox. Recording cancellation requires a user action. Store a `cancel_confirmed` event with confirmation source and timestamp, the previous and resulting lifecycle, and an optional independently known service access end date on the subscription. For example, a user may confirm cancellation on April 2 and retain access through April 30. Stop future cancellation prompts immediately on confirmation. No entitlement subsystem is required.

For active or unresolved records, show this disclosure **before** archiving: “TrialGuard reminders will stop. Archiving does not cancel your subscription. The provider may still charge you.” Archiving sets an instant, suspends managed prompts, and hides the record from the default active view while preserving lifecycle and history. Show pending Calendar withdrawal until reconciled. Restore clears the archive time and recalculates from current facts and clock. Hard deletion has a separate confirmation and cleanup path.

## Reminder decisions

1. The planner reads lifecycle, archive state, intent, boundaries, buffer, current occurrence, prior user actions and clock. Cancel intent prompts cancellation, decide asks for a decision, and continue produces a lower-urgency renewal notice. The deadline inputs are independent of intent.
2. Within the same occurrence, keep each slot ID stable across date, time, or intent edits. Multiple slots are supported. Produce only those justified by the plan. A meaningful change of desired time, purpose or presence increments the plan revision. Save the aggregate, events, desired slots, mappings and logical work atomically where applicable.
3. Acknowledgement records the seen **aggregate** revision and action time. It can quiet the seen prompt. For active cancel/decide records, keep an actionable follow-up eligible within the remaining window. An earlier resolved action time or cutoff than the one last reviewed reopens attention and invalidates unsafe snoozes. Treat any earlier instant as material initially. Preserve the earlier acknowledgement. Screen text must distinguish acknowledged, action still required, and deadline changed.
4. If a corrected plan requires attention and the immediate slot was already used, retain the urgent dashboard state and use the eligible follow-up slot within the remaining window. A snooze is slot-specific. Persist it only if the new prompt is in the remaining actionable window. A corrected deadline clamps or clears an unsafe snooze. If action time has passed but an actionable boundary remains, claim one immediate prompt per occurrence/slot using its event key. Keep a persistent dashboard status check when the cutoff passes or the window is uncertain. Repeated refreshes must not send repeated immediate prompts.
5. Explicit advancement closes the old occurrence, withdraws old slots and creates a new occurrence and plan. Editing a date in place reuses its mapping. Terminal lifecycle or archive withdraws managed prompts. Calendar acceptance applies only to the matching desired revision. A device-test observation has its own ID and never acknowledges a real occurrence. [Calendar lifecycle](INTEGRATION_DESIGN.md)

## Repository contracts

A repository instance is bound to an authenticated owner, one local dataset, or an isolated demo. Commands take validated domain values. Owner IDs, SQL transactions, IndexedDB keys, and OAuth material are absent from the public domain interface. Each mutation below represents a single atomic application operation.

| Operation | Inputs | Outcome |
| --- | --- | --- |
| List, get, get reminder plan | Filters including archive, optional bounded page cursor, or stable record ID | Owner-scoped facts and revisions. Planner derives display state using the supplied clock. |
| Create | Stable command/record IDs and draft facts, explicit duplicate decision | Saved aggregate at revision 1 or validation/possible matches. Same provider can be saved twice on purpose. |
| Edit, correct date, advance occurrence | Subscription ID, expected aggregate revision, typed changes, command ID | New aggregate revision or conflict with current owner-visible facts. Advancing closes and creates in the same transaction. |
| Record lifecycle, link evidence, acknowledge, snooze | Target IDs, reviewed action, expected aggregate revision and command ID | Exactly one accepted action with history and updated plan. Cancellation has an explicit confirmation source. |
| Archive, restore, delete | Target, expected revision and confirmation where required | Atomic visibility/plan change or deletion with cleanup outcome and import invalidation. |
| Read/update preferences | Validated settings patch and expected settings revision on write | Updated revision. Existing subscription buffers remain fixed. |

Use stable event IDs as receipts for retained user actions. On ambiguous success, read the event and saved target before retrying. Reuse of an ID with incompatible action/target is a conflict. For deletion of a missing owner-scoped target, report absent without disclosing another tenant. On a stale expected revision return the current version and require a decision before reapplying. Check dependencies and write in the same transaction. Avoid an unrestricted generic `save(table, row)` endpoint.

V0.1 runs these rules inside IndexedDB transactions. V0.2 runs them in scoped PostgreSQL transactions and reports offline before attempting a signed-in save. V1.0 uses the same command and planning functions with a separate database namespace, fixture IDs, fake clock and fake provider. Reset restores only that namespace. [Database design and adapter checks](DATABASE_DESIGN.md)
