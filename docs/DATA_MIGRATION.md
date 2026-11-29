# Local export and explicit cloud import

**TG-006 · Design contract.** V0.1 records belong to one browser origin/profile. V0.2 signed-in records belong to the verified account and PostgreSQL is authoritative. Sign-in, foreground refresh and sign-out never initiate import. A shared device can hold someone else's local dataset. Show its record count and the destination identity before inviting selection. [Accepted persistence ADR](decisions/0002-persistence-and-sync.md)

## Portable data

Use UTF-8 JSON with the following envelope. This empty, synthetic example shows array and settings boundaries. The local adapter generates the dataset ID once and includes the same value in later exports.

```json
{
  "format": "trialguard.portable",
  "formatVersion": 1,
  "datasetId": "00000000-0000-4000-8000-000000000001",
  "exportedAt": "2026-11-29T12:00:00Z",
  "preferences": { "revision": 1, "displayZone": null, "defaultBufferHours": 48 },
  "subscriptions": []
}
```

Each subscription element carries the domain schema version, source revision and stable subscription ID. Nest its occurrences (IDs, sequences, boundary facts, disposition), material user history (IDs, original timestamps, sources) and explicit acknowledgement/snooze decisions under it. Include subscription facts, archive state and optional access end date. Export exact prices as strings and date-only values as civil dates with their original zone/precision. Carry slot identity where a user decision references it. Exclude derived deadlines except historical values actually seen, upcoming jobs, provider IDs, connection grants, source digests, mailbox cursors, active leases and deletion fences. Candidate inboxes and device-test diagnostics are outside the portable tracking record. Warn that a downloaded file can reveal personal subscriptions.

For a cloud export, verify the session and read an owner-bound consistent snapshot across related tables. Use a stable opaque dataset identifier within that export lineage (for example, a server-keyed derivation of the verified account UUID and format namespace). Never accept an exported owner, role or dataset identifier as authentication. Optional settings are independently reviewable. Restore on a fresh local database validates the same envelope and rebuilds projections. Restoring alongside existing local data requires a preview of collisions. Never replace a browser database as a side effect of signing in.

## Preview, approve, execute

1. **Read and validate locally.** Cap bytes, records, children, field lengths and parser depth before allocation or upload. Reject unsupported versions, invalid field shapes, unsafe URLs, forbidden sensitive data, dangling references, duplicate child IDs, duplicate sequence/current slots, contradictory lifecycle/evidence and malformed timestamps. Mark invalid aggregates with a path and sanitized reason. Convert known earlier schemas in memory with explicit version-to-version transforms. Preserve missing facts. An unknown future version blocks that file.
2. **Show account and matches.** Fetch the destination user's owner-scoped duplicate lookup data after authentication and compare locally where feasible. Explain any local fields the user would send for cloud preview. Require a user gesture before disclosing them. Compare normalized names, compatible cadence and near dates; allow multiple genuine agreements. Show record-count totals, unknown fields, changed cloud facts and per-record decisions to create, skip or merge selected fields. Settings replacement is opt-in with its own expected revision.
3. **Bind the approval.** On explicit confirmation, server-side validation issues a short-lived, authenticated approval for the verified account, dataset ID, account import epoch, expiry, approved unit digests, decision and target IDs, and expected cloud revisions. A server-authenticated manifest or per-unit tickets can implement this without storing the file. Bind any approved settings change too. Specify canonical UTF-8 field ordering, child ordering by stable ID, normalized decimals/dates and SHA-256 digest before implementing the format. Exclude incidental export timestamps. Keep tokens out of URLs and logs. Reject any altered decision or input and recheck identity on **every** unit.
4. **Apply one subscription in one transaction.** Lock the owner's persistent preferences/fence row first with `SELECT ... FOR UPDATE`. After acquiring the lock, check live account, current epoch and expiry. Then lock relevant subscription/receipt rows, validate the exact approved unit again, and compare expected revisions. Write accepted facts, history, desired slots, any Calendar work and the receipt together. Roll back all writes for an invalid or conflicted unit. Resume other approved units independently.
5. **Verify the result.** Return created, merged, already imported, skipped, invalid or conflict for each source ID. On a lost response, re-read committed receipts under the same approval and account. Read back the destination IDs, revisions and counts, and show remaining conflicts and changed cloud records. Scheduling can still be pending. Keep local records until the user verifies the outcome and separately chooses local cleanup. Before deleting a local record, compare its current revision to the verified export so a later local edit survives.

### Stable identity and cloud edits

The receipt key is `(owner_id, dataset_id, source_id)`. Store the accepted source revision/digest, destination subscription ID and resulting cloud revision. The source revision alone cannot prove equal content. For an existing receipt and identical digest, return already imported, indicating any subsequent cloud revision. Do not replay old values or enqueue jobs. For a changed digest or target revision, require a fresh comparison and explicit resolution. Two concurrent retries of the same unit serialize on the owner lock and receipt key.

For a distinct creation, preserve UUIDs where available. On an unrelated owner-local ID collision propose replacement IDs in the reviewed mapping, remap all child references consistently, and never infer a merge from the collision. Keep source history chronological and distinguish imported source revisions from live concurrency tokens. For a newly imported aggregate, validate a coherent positive source revision/history sequence and adopt it as the initial base. For a merge, apply only reviewed changes to the existing cloud aggregate, append a merge event at the new cloud revision, and explicitly list which source history or occurrence actions would be retained. Map any imported historical events to the accepted merge revision while preserving source time and source kind. Remap seen revisions to the matching reviewed context or mark an acknowledgement historical and require renewed attention. Do not acknowledge a different cloud occurrence or adopt conflicting cancellation evidence implicitly. Recompute desired work using the destination clock and connection. Preserve newer cloud history in every case.

Apply approved settings under the same lock, epoch and expected settings revision. On retry, if revision is the expected successor and the approved values already match, report the desired settings present. Otherwise a revision mismatch returns conflict even if other records succeeded. Do not update buffers already copied onto subscriptions.

### Deletion invalidates outstanding approvals

Create one server-controlled preferences/fence row when provisioning an account, before issuing any preview. Its `import_epoch` starts at 1 and increases on **every** subscription deletion, including deletion of a record never imported. Settings reset, normal edits and import cannot reset or replace that row. Under the same owner lock, deletion increments the epoch, detaches remote-cleanup mappings, deletes the aggregate and cascades its receipt. Commit all or none. Capture the epoch with the previewed destination state and compare it when issuing the approval as well as at execution. A changed epoch requires a new preview and renewed consent.

| Interleaving | Required outcome |
| --- | --- |
| Import commits, response is lost, then user deletes | Delete removes the record and receipt and advances the epoch. A retry carrying the older epoch is rejected **before** looking for a missing receipt. |
| Deletion commits while another tab holds an earlier preview | The waiting import reads the newer epoch after acquiring the lock and rejects the old approval. A missing target cannot become an implicit create. |
| Import obtains the lock first | It commits or rolls back first. A later delete checks the actual revision and, if accepted, removes that version and advances the epoch. |
| Account changes, deletion starts, approval expires, or the device reconnects later | Reject the mismatched, deleting, or expired context. Preserve the local file and any already committed cloud edits. |
| User intentionally wants to re-import a deleted item | A fresh preview under the current epoch shows a new creation, obtains fresh explicit approval and writes a new receipt. |

This coarse account-wide fence can require a second preview for unrelated pending units after any deletion. It avoids keeping identifiers of erased subscriptions indefinitely. At personal scale that trade-off is preferable to per-record tombstones. Use post-lock checks under the chosen isolation level, or abort and retry the entire transaction on serialization failure. Account deletion sets a durable deleting flag and advances the epoch under the same lock before canceling work. All relevant entry points must observe that flag. A restored database must invalidate outstanding approvals and reapply post-snapshot deletions before reopening import or workers. [Operational recovery](DEPLOYMENT_STRATEGY.md)

## Implementation acceptance

Use synthetic fixtures for two accounts sharing a browser, two tabs importing, stable IDs across repeated exports, same-ID/different-content collisions, nonmatching currencies, prior/future file versions, malformed children, settings-only changes, conflict after preview, deletion during import, ambiguous success and user-approved re-creation. Observe the transactions from independent sessions and assert receipt, aggregate, event and job counts. Exercise an offline or aborted import between units and verify the local data remains available. These are planned checks. [TG-006 validation record](../evidence/TG-006_DATA_MODEL_DESIGN.md)
