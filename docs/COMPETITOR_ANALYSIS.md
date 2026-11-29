# TrialGuard Competitor Analysis

## Method and limitations

Research used the named products’ public pages and public GitHub repositories, accessed 2026-11-29. These are vendor or repository claims, not independent product, privacy, security, accessibility, or pricing audits. `Unknown` means the cited public material did not clearly establish the capability. “Not stated” is not evidence that a product lacks a feature.

`Subby.io` is the product supplied for this analysis. It is distinct from similarly named mobile applications and has not been conflated with them.

## Comparison

| Product | Free plan / manual entry / trials | Detection and capture | Sync and calendar | Reminders and cancellation | Duplicates / confirmation | Privacy, banking, source availability |
| --- | --- | --- | --- | --- | --- |
| [TrackMySubs](https://trackmysubs.com/) | Free: 10 subscriptions; manual entry verified; trials verified. | Email detection, browser capture, screenshot/text extraction: Unknown. | Account-based cross-device synchronization: Unknown; calendar verified. | Custom payment alerts and free-trial tracking verified; cancellation-specific reminders and confirmation tracking: Unknown. | Duplicate detection: Unknown. | Its FAQ says it intentionally does not inspect bank accounts for discovery; banking credentials are not required for that flow. Open source: Unknown/not stated. |
| [Subby.io](https://subby.io/) | Free scan/view/analyze claim; manual entry and trial tracking: Unknown. | Gmail discovery verified; browser capture and screenshot/text extraction: Unknown. | Cross-device sync and calendar: Unknown. | Three-day renewal alerts and cancellation guides/direct links verified; cancellation-confirmation tracking: Unknown. | Pro duplicate detection is claimed; confirmation tracking: Unknown. | Gmail connection is claimed; banking-access requirement and open-source availability: Unknown. |
| [DueStub](https://duestub.com/) | Free: up to 8 subscriptions; manual entry and free trials verified. | Chrome checkout capture verified; Pro receipt-forwarding capture verified; screenshot/text extraction: Unknown. | Phone/browser sync verified; calendar integration: Unknown. | Browser/email reminders three and one day before, plus cancellation links/steps, verified; confirmation tracking: Unknown. | Duplicate detection: Unknown. | Says it does not scan email or banks, and does not read card details. Open source: Unknown/not stated. |
| [Trialy](https://trialy.app/) | Free: 5 active trials; manual fallback and free-trial tracking verified. | Local Chrome signup-page detection verified; email detection and screenshot/text extraction: Not stated. | Cloud sync is marked coming soon; calendar: Not stated. | Two-day browser reminders verified; cancellation-specific reminders and confirmation tracking: Unknown. | Duplicate detection: Unknown. | Claims local-only trial data and no account/analytics/server transmission; no banking claim found. Open source: Unknown/not stated. |
| [RENEW](https://renewaddon.com/) | Free/no-account claim; manual entry verified; free-trial support: Unknown. | Order-confirmation capture plus on-device PDF, screenshot, and bank-CSV extraction claimed. | Free-account device sync and private calendar link verified. | Push reminders, including when browser is closed, and cancellation-deadline links verified; confirmation tracking: Unknown. | Duplicate detection: Unknown. | Claims local processing/no uploads for import; it accepts bank CSV exports, but bank-login requirement is not stated. Open source: Unknown/not stated. |
| [Subs / OpenApps](https://openapps.free/apps/subs) | Free, no-sign-up/no-ads claim; manual entry, custom cadence, and free trials verified. | CSV import verified; email detection, browser capture, screenshot/text extraction: Not stated. | Email-based cross-device list access and calendar files/Google Calendar links verified. | Calendar reminders and official-service cancellation links verified; users mark items cancelled, but independent confirmation tracking: Unknown. | Duplicate detection: Unknown. | Explicitly says no bank login; source is claimed inspectable. |

## Relevant open-source projects

| Project | Publicly described scope | Research use |
| --- | --- | --- |
| [Wallos](https://github.com/ellite/Wallos) | Open-source, self-hostable personal subscription tracker. | Reference for self-hosted/manual-tracking patterns; no code or license audit performed here. |
| [subscription-manager](https://github.com/dh1011/subscription-manager) | Public repository describing a simple subscription/expense web application. | Reference only; feature/security claims require later code review. |
| [Zublo](https://github.com/danielalves96/zublo) | Public repository describing an open-source, self-hostable personal subscription tracker. | Reference only; no dependency or architecture adoption proposed. |
| [SubTracker](https://github.com/Smile-QWQ/SubTracker) | Public repository describing a self-hosted tracker with reminders, budgeting, analytics, capture, backup, and multi-currency support. | Reference only; its AI-related claims do not alter TrialGuard’s no-mandatory-paid-AI constraint. |

## Findings relevant to TrialGuard

- Manual entry, trial tracking, reminders, cancellation links, and calendar support are common; they are not sufficient differentiation on their own.
- Browser capture, email detection, document extraction, and synchronisation exist in the market but create different trust, permission, and delivery risks.
- Several products market privacy through local storage or no bank login. TrialGuard should avoid claims of being the first or only privacy-preserving option.
- Public information did not establish broad competitor support for separately modeling user intent, actual lifecycle, cancellation evidence, and reminder acknowledgement. This is an opportunity to make TrialGuard’s decision workflow clearer, not a uniqueness claim.

## Source register

All sources accessed 2026-11-29:

- [TrackMySubs home](https://trackmysubs.com/), [manual-entry guide](https://trackmysubs.com/knowledge-base/using-trackmysubs/how-to-add-a-new-subscription/), and [FAQ](https://trackmysubs.com/frequently-asked-questions/)
- [Subby.io home and FAQ](https://subby.io/)
- [DueStub home and FAQ](https://duestub.com/)
- [Trialy home and FAQ](https://trialy.app/)
- [RENEW product page](https://renewaddon.com/)
- [Subs / OpenApps product page](https://openapps.free/apps/subs)
- The four GitHub repository links in the open-source table above
