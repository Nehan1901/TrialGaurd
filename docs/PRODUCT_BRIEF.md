# TrialGuard Product Brief

## Problem

People begin free trials and recurring subscriptions across devices, then miss cancellation windows because the information is fragmented across inboxes, webpages, calendars, and devices.

## Product vision

TrialGuard is a responsive, privacy-first PWA that gives an individual one place to track upcoming charges and cancellation deadlines. It avoids bank credentials and payment-card storage, and should work on laptops, phones, and tablets without native apps per operating system.

## Confirmed product-owner requirements

- Responsive cross-platform PWA and cross-device synchronization are separate requirements.
- Manual subscription registration and editing are required.
- Free-trial and recurring-renewal tracking are required, including monthly, annual, and custom intervals.
- The default cancellation safety buffer is 48 hours and is configurable.
- Explicit provider cancellation deadlines take precedence over estimated deadlines.
- Money at risk means potential upcoming charges requiring a user decision.
- Unknown prices are not zero; original currencies are retained and never silently combined.
- Subscription intent is required: `cancel_before_renewal`, `decide_before_renewal`, or `continue_subscription`; the default without an explicit selection is `decide_before_renewal`.
- Intent, actual lifecycle status, cancellation confirmation, and reminder delivery/acknowledgement are separate concepts. Intent does not alter provider deadlines or safety buffers, and intent to cancel is not confirmation.
- Cross-device synchronization and reminders that work while the website is closed are required for V0.2.
- No bank credentials or payment-card details will be collected.
- The product remains free for personal usage wherever feasible, prefers open source, and has no mandatory paid AI API.
- The initial architecture is a modular monolith with a migration path from local to cloud persistence.
- Email, webpage, pasted, OCR, and extension content are untrusted input.

## Approved incremental releases

### V0.1 — Functional Prototype

- Responsive PWA, manual registration/editing, and local persistence.
- Trial and renewal tracking, configurable buffers, cancellation URL, subscription intent, money-at-risk dashboard, and basic duplicate warnings.
- Tested date and reminder calculations.

### V0.2 — Usable MVP

- Everything in V0.1.
- Authentication, secure cloud-backed storage, and cross-device synchronization.
- Google Calendar integration and cancellation reminders that work while the website is closed.
- Basic data export and deletion.

### V0.3 — Intelligent MVP

- Everything in V0.2.
- Authorized Gmail detection, rule-based extraction, smart pasted-text capture, review inbox, duplicate merging, and cancellation-confirmation detection.
- Browser-based capture only if feasible within the timeline.

### V1.0 — Challenge Release

- Stable tested functionality, a public deployment or runnable release, and synthetic-data demo mode.
- Security/privacy review, CI/CD automation, public GitHub documentation, and a complete authentic Codex Evidence Pack.

## V0.1 non-goals

- Authentication, cloud persistence, cross-device synchronization, Google Calendar, and closed-site reminders.
- Gmail scanning, browser capture, OCR, and smart extraction.
- Automatic cancellation, financial-account aggregation, payment processing, or card storage.

## Implementation uncertainties

- Authentication, secure cloud-storage, and synchronization design for V0.2.
- Closed-site reminder mechanisms, supported platforms, and reliability guarantees.
- Calendar scopes, consent, revocation, and event lifecycle.
- Custom renewal representation, timezone policy, export format, and deletion guarantees.
- Presentation of multiple currencies and unknown-price records.
- Zero-cost deployment approach consistent with privacy.
