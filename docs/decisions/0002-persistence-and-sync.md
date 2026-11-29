# ADR 0002 · Local prototype and cloud-authoritative signed-in records

**Accepted 2026-11-29.** V0.1 needs offline manual tracking. V0.2 needs cross-device access, account isolation and atomic reminder updates.

**Decision.** Put IndexedDB and PostgreSQL/Supabase behind a repository contract. Keep stable record identity, schema version and record revision. V0.2 signed-in writes require connectivity. Read the authoritative state on sign-in, foreground and refresh. Reject a stale expected revision and let the user resolve or abandon their proposed edit.

**Import contract.** Show the destination account, record counts, invalid fields and potential duplicates. Ask for explicit confirmation after preview. The repository derives the owner from the authenticated session. Bind retries to the same account and source record identity. Preserve newer cloud revisions, distinguish already-imported records from conflicts, and report each outcome. Commit each accepted unit and its import marker together. Resume interrupted imports without duplicate records or jobs. Leave local data intact until the user verifies the result and chooses cleanup. Never upload a shared browser's records on sign-in alone.

| Alternative | Effort, privacy and failure modes |
| --- | --- |
| Local then cloud · selected | One import and two adapter contract suites. Useful without signup, works offline in V0.1, and local data stays on the device until import. Browser eviction or device loss can erase it. |
| Cloud first | Removes import work and tests isolation earlier, but requires auth, connectivity, hosting and remote disclosure in V0.1. Changes the approved release scope. |
| Ongoing optional or hybrid writes | Improves signed-in offline editing, but requires replay, tombstones, merge rules and shared-device cleanup across writable copies. Cost outweighs the one-month benefit. |

**Verification at implementation.** Exercise two devices, two accounts on one device, duplicate and invalid records, earlier schema versions, import interruption, cloud edits after import and a retry after an ambiguous response. TG-006 can define representations within these contracts. [Architecture](../ARCHITECTURE.md)
