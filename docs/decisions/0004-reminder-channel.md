# ADR 0004 · Dedicated Calendar for closed-site reminders

**Accepted 2026-11-29.** V0.2 must support reminders when TrialGuard is closed. The application needs to distinguish what it saved, what Google scheduled and what a person observed.

**Decision.** Connect Google Calendar under separate consent and create a dedicated, user-owned TrialGuard calendar. Schedule a timed event ahead of each actionable occurrence through durable PostgreSQL jobs. Use provider-confirmed mappings to update or withdraw it on edits. Expose connection health, overdue work and explicit acknowledgement. A user-initiated test reminder can validate delivery on a particular device.

**Alternatives.** Browser timers depend on an active runtime. Web Push adds another consent, subscription and platform support path. A V0.1 downloadable iCalendar event is a low-cost optional fallback whose import, changes and alarms the user manages. None of those provide evidence that Google actually scheduled a reminder.

**Consequence.** Events already accepted by Calendar can trigger while the app or worker is down. An outage can still delay a new event, an edit or a deletion. Permissions, user settings and device state can suppress a notification. Keep platform claims limited to observed tests. [Calendar lifecycle and test flow](../INTEGRATION_DESIGN.md)
