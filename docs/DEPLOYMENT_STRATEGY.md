# TrialGuard deployment and recovery strategy

**TG-005 · 2026-11-29.** Target zero monthly operating cost for personal usage. This is a design target contingent on plan eligibility and actual use. No hosting, Google project, credentials, deployment or live backup has been configured.

## Release topology

| Stage | Proposed operation |
| --- | --- |
| V0.1 | Run the responsive app locally with a service worker for the public shell and IndexedDB on the device. A local origin can serve the prototype. Use HTTPS for a hosted PWA. No remote identity, mailbox, database or scheduler is needed. |
| V0.2 | Serve Next.js and trusted routes on an eligible personal host such as Vercel Hobby. Use Supabase Auth and PostgreSQL. Use Supabase Cron to wake one bounded worker for due jobs. Candidate worker hosts are a Supabase Edge Function or an authenticated Next.js endpoint if that avoids runtime incompatibility. |
| V0.3 | Enable the approved personal Gmail connection only after consent and security gates. Share the existing scheduler and data store. Set separate concurrency and execution budgets so mailbox work cannot starve urgent reminders. |
| V1.0 | Provide a runnable release and isolated demo. CI builds and checks synthetic workflows. Publish or deploy only after explicit authorization and hosting eligibility review. A fake-provider demo needs no OAuth grant or private account. |

Separate development and live identities, callback allowlists and secrets. Keep CI and preview builds on fake providers by default. Restrict the worker entry point to authenticated scheduler calls and keep provider keys server-side. Record the actual runtime, region and limits at deployment approval.

## Verified provider constraints

These are documentation findings reviewed on 2026-11-29. Recheck the selected plan, project, quota dashboard and terms before deployment. No capacity benchmark or provider account was inspected.

| Provider | Documented limitation | Design consequence |
| --- | --- | --- |
| Supabase Free | Published allowances include a 500 MB database per project, 50,000 monthly active users and 500,000 Edge Function invocations per month. Free Edge workers have a 150-second wall-clock limit. [Billing](https://supabase.com/docs/guides/platform/billing-on-supabase) · [Function limits](https://supabase.com/docs/guides/functions/limits) | Limit batch sizes, diagnostics and retries. Inspect egress and org-wide allowances as well as per-project storage. Keep a margin below worker timeouts. |
| Supabase operation | Free projects can pause during inactivity. Cron can execute SQL or invoke an HTTP worker. Supabase recommends off-site database dumps for Free projects. [Pausing](https://supabase.com/docs/guides/platform/free-project-pausing) · [Cron](https://supabase.com/docs/guides/cron) · [Backups](https://supabase.com/docs/guides/platform/backups) | A paused project cannot advance pending work. Schedule the next eligible Calendar event early. After resume, reconcile changes and show missed deadlines. A free plan supplies no verified restore objective for this app. |
| Identity | Default Supabase outbound auth email is restricted to team addresses without a custom SMTP configuration. [SMTP limitations](https://supabase.com/docs/guides/auth/auth-smtp) | Google identity-only sign-in avoids a public mail-delivery dependency. Calendar and Gmail consent remain independent. |
| Vercel Hobby | Eligibility is limited to personal or non-commercial use under its terms. Hobby cron allows once-daily execution with hour-level precision. [Terms](https://vercel.com/legal/terms) · [Cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) | Check eligibility for the actual challenge publication. Use the database scheduler for reminder work. Retain a local runnable path. |
| Google Workspace APIs | Gmail applies method-weighted limits and Calendar applies quota and operational limits. Verification and restricted-data assessment can apply independently of API usage costs. [Gmail quotas](https://developers.google.com/workspace/gmail/api/guides/quotas) · [Calendar quotas](https://developers.google.com/workspace/calendar/api/guides/quotas) · [Verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) | Use no-charge eligible quotas, bounded polling and backoff. Confirm project-specific access before any release claim. Public Gmail assessment could exceed a personal budget. |
| GitHub Actions | Standard hosted runners for public repositories have free usage. Private-repository allowances, larger runners and storage have separate billing rules. [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | Check repository visibility. Use standard Linux runners, small synthetic fixtures, short retention and a bounded browser matrix. Keep deployment credentials out of pull-request checks. |

**Sizing estimate.** One dispatcher call every five minutes is 288 calls/day or 8,640 in a 30-day month, before retries, provider requests or user traffic. This is a proposed interval, not a delivery promise. Favor already-scheduled Calendar events over last-minute polling. Recheck job lag, database size, egress, function invocations, build use and CI artifact storage under actual usage. A paid verification assessment, additional compute, overages on upgraded plans, custom domains, backup storage or commercial hosting could change cost. Require an explicit decision before any paid tier or add-on.

## Local development, backups and restore

Use a supported Node runtime, a pinned package manager and a local browser for V0.1. For V0.2, a local Supabase stack can exercise Auth, PostgreSQL policies and jobs against synthetic accounts. Use fake Google adapters for repeatable tests. A self-hosted Node/PostgreSQL deployment avoids a managed-tier dependency but requires operator-provided identity integration, TLS, scheduler, updates, monitoring, encrypted backups and uptime. Self-hosting on available hardware still has operational costs. [Local Supabase development](https://supabase.com/docs/guides/local-development)

Before admitting live data, approve a backup owner, encrypted destination, frequency, recovery objectives and verified retention period. Prefer a logical backup of authorized application data with explicit inventory of covered schemas, role policies and configuration. Keep token material and keys out of routine portable exports. Document which auth and platform settings require independent recovery. A user JSON export is useful for portability but cannot restore a whole service.

Restore into an isolated environment with workers and provider egress disabled. Verify schema, ownership relationships, row policies, record counts and account access. Reapply deletions since the snapshot, purge expired candidates and diagnostics, and fence obsolete jobs or grants before reopening access. Reconnect providers when consent cannot be verified. Reconcile existing event IDs before scheduling, to prevent duplicate or stale alarms. Record the date and outcome of an actual restore rehearsal before claiming recoverability.

## Release checks

Run pure-domain, repository, row-policy, provider-contract and browser checks before producing a runnable build. Manually verify an opted-in Calendar reminder on each platform claimed to work with TrialGuard closed. Review consent, retention, deletion, public evidence and user-facing failure wording. An outage, expired token or unmet quota must be visible to the account owner. Actual availability, backups, delivery and challenge submission remain open until observed. [Release test boundaries](ARCHITECTURE.md) · [Threat model](THREAT_MODEL.md)
