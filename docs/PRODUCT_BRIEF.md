# TrialGuard Product Brief

## Problem

People often begin free trials or recurring subscriptions on different devices and forget to cancel before a charge occurs. Existing information is fragmented across inboxes, webpages, calendars, and devices.

## Product vision

TrialGuard is a responsive, privacy-first PWA that gives a person one place to record, review, and act on upcoming subscription deadlines. It should help people prevent unwanted charges without collecting banking credentials or requiring a native app per operating system.

## Target user

The initial target user is an individual who starts free trials and recurring subscriptions, wants advance notice before a charge, and prefers a low-cost, privacy-conscious tool that works across common device types.

## Confirmed product requirements

- The product is intended to be a cross-platform responsive PWA.
- Users need a way to register subscriptions manually.
- The product should track free-trial and recurring-renewal deadlines.
- Users should be able to set cancellation safety buffers.
- No bank account access or payment-card storage is permitted.
- The product should prefer open-source technology and avoid mandatory paid AI APIs.
- The initial architecture should be a modular monolith.
- External email and webpage content must be treated as untrusted.

## Proposed future capabilities

These are product ideas, not approved MVP commitments:

- Gmail-based subscription detection after explicit authorization.
- Smart extraction of pasted subscription details.
- Screenshot OCR.
- Browser extension capture from subscription pages.
- Subscription review inbox and duplicate prevention.
- Google Calendar integration and actionable reminders.
- Direct cancellation links and cancellation-confirmation detection.
- Money-at-risk dashboard and integration-health monitoring.

## Proposed MVP outcome

A person can manually add and manage subscriptions, see time-sensitive trial/renewal deadlines and an explicitly defined money-at-risk estimate, configure a cancellation buffer, and retain a cancellation link or note. The experience is responsive and private by default.

## Success signals (proposed)

- A user can record a free trial in a few minutes without an external account connection.
- Upcoming cancellation deadlines are clear and timezone-correct.
- Duplicate entries are warned about before being saved.
- Core calculations are covered by automated tests when implementation begins.

## Non-goals for the first MVP

- Financial-account aggregation, payment processing, or payment-card storage.
- Gmail scanning, OCR, browser extension capture, and AI extraction.
- Automatic cancellation of subscriptions.
- Required cloud account, paid service, or paid AI API.

## Open questions

- Does “cross-platform” require data synchronization across devices in the MVP, or browser compatibility only?
- Must reminders fire when the PWA is closed, and which platforms are essential?
- What is the canonical definition of money at risk?
- Which renewal cadences beyond monthly and annual are required at launch?
- Is local-only storage acceptable initially, and what export/import capability is required?
- Which deployment option meets the zero-operating-cost target without weakening privacy?
