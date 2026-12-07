# TG-008B · Visual exploration and design decision

**Recommended for owner review: Fold.** It puts the next decision and its time on the same surface as the provider and amount. The phone view then gives the provider cutoff and renewal separate lines before showing weekly totals. Its main risk is that a prominent December 3 could be remembered as the provider deadline. Testing that distinction is the first condition I would put on selecting the direction.

Research resumed and checked December 2, 2026. These are disposable, local design proposals. No final identity, application dependency or production implementation has been approved. [Open the comparison](../prototypes/tg-008b/index.html) · [Grayscale structures](../prototypes/tg-008b/wireframes.html) · [Baseline](../prototypes/tg-008b/baseline.html)

## Installation and use of the approved skill

TG-008A identified the pinned [Anthropic source](https://github.com/anthropics/skills/tree/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/frontend-design). The owner approved that revision and its repository-local destination. The first installer call encountered a Python TLS certificate trust error. Retrying with the operating system CA bundle succeeded with certificate verification enabled.

```sh
env -u GITHUB_TOKEN -u GH_TOKEN SSL_CERT_FILE=/etc/ssl/cert.pem python3 \
  "$HOME/.codex/skills/.system/skill-installer/scripts/install-skill-from-github.py" \
  --method download --repo anthropics/skills \
  --ref e4bb5d960d87126ff3b3a8af1a104b7db67560ba \
  --path skills/frontend-design --dest .agents/skills
```

| Complete installed inventory | Mode | SHA-256, equal to reviewed source |
|---|---|---|
| SKILL.md | regular 0644 | d91970639e9f5c37682ac7ab60094d35f1c7c1f38d731bd56396563aee10c1d3 |
| LICENSE.txt | regular 0644 | 0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594 |

The complete Apache-2.0 license is present. The directory contains zero hooks, scripts, executable files or symlinks. The archive installation does not create a nested Git checkout. The immutable installer reference plus both matching content hashes establish provenance. The local Codex app-server `skills/list` query with this working directory and force reload returned `frontend-design`, `scope=repo`, `enabled=true`, and the expected absolute path. A separate app-server process was needed for that inspection because the sandbox initially denied startup. The active conversation subsequently listed the skill in its own inventory. A new conversation is unnecessary here.

Explicit invocation: `$frontend-design` applied to the question “What should a person see first about a USD 12 trial with three different dates?” The minimal output was a dated decision leaf for the recommended action with the authoritative cutoff and billing time labeled independently. The three grayscale structures were developed before the styled prototypes. A minimal plain row baseline was written before explicitly reading and applying the installed instructions during TG-008B. The same agent had already researched the skill during TG-008A. The baseline is a comparison aid, not a blinded experiment. No Vercel skill or other plugin was installed.

## Research translated into design decisions

| Public reference | Principle drawn from the source | Application in the study |
|---|---|---|
| [YNAB scheduled transactions](https://support.ynab.com/scheduled-transactions-a-guide-BygrAIFA9) | A future transaction has a distinct lifecycle and can be understood before it clears. | An expected renewal amount stays separate from the user's decision and from cancellation confirmation. |
| [Day One calendar](https://dayoneapp.com/guides/tips-and-tutorials/calendar-view-in-day-one/) and [Todoist Upcoming](https://www.todoist.com/help/todoist/get-started/plan-your-week-with-the-upcoming-view-OKOg1mR8) | A day can be a navigation control and a useful reading boundary. A week can be scanned in a list on a phone. | Interval offers a compact day selector, an explicit empty day and a chronological text agenda. |
| [NPS Unigrid editorial design](https://www.nps.gov/subjects/hfc/a-brief-history-of-the-unigrid.htm) | A repeatable fold or grid creates recognition while accommodating very different content. | Fold uses one recognizable date leaf. Index uses one open tab with consistent fields. All drawings, geometry and layouts were created here. |
| [GOV.UK form structure](https://www.gov.uk/service-manual/design/form-structure) | Ask only for facts a user can supply, in an order they understand. | Manual entry permits an unknown amount and an absent provider cutoff. Review shows their consequences before anything could be saved. |
| [USWDS color roles](https://designsystem.digital.gov/components/colors/) and [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Specify ink, surfaces, status, boundaries and focus by function. | Each palette has light and dark roles, measured pairs and text equivalents for urgent or uncertain states. |
| [Anthropic craft guidance](https://github.com/anthropics/skills/tree/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/frontend-design) and [Impeccable critique rubric](https://github.com/pbakaus/impeccable/blob/89dd7ea1627fa5a68fc528212293fa9e46ee8972/.agents/skills/impeccable/reference/critique-rubric.md) | Check where the first read lands, what communicates the product's purpose, and which visual choices survive a change of content. | Compared original rendered views in grayscale and color. Removed repeated price emphasis from non-billing agenda events and redundant intent copy from the open file. Used the published critique material as reading only. |

Research used the authors' public written descriptions. No reference-gallery screenshot, product artwork, copied template or product mockup was ingested into an image prompt or redistributed. The expressive elements are native type, color, geometry and document order. ImageGen was unnecessary for comparing these interactions.

## Shared comparison fixture

Clock: Wednesday, December 2, 2026, 9 AM in America/Los_Angeles. The December example uses PST (UTC−08). The dashboard window is seven days. All three records have a 48-hour buffer and monthly billing.

| Record | Intent | Buffered/recommended action | Provider cutoff | Expected renewal and price |
|---|---|---|---|---|
| Fieldnotes Studio | Decide | Dec 3, noon | Dec 4, 5 PM | Dec 5, noon · USD 12.00 |
| Orbit Reader | Cancel | Dec 5, noon | Unknown | Dec 7, noon · price unknown |
| Common Radio | Continue | Dec 6, noon, lower emphasis | Unknown | Dec 8, noon · EUR 8.00 planned |

All cancellations are unconfirmed and all reminders unscheduled. The summary gives USD 12.00 known at risk, one unresolved trial price, and EUR 8.00 accepted commitment. Nothing combines currencies. The illustrated add flow calculates a preview from a December 2026 Pacific timestamp. Typed amounts can be unknown or zero. Input never leaves the local form. The preview is deliberately narrower than the eventual production manual-entry flow.

## Three visual concepts

| Design choice | Fold | Interval | Index |
|---|---|---|---|
| Personality and first read | Calm, personal decision brief. Next action earns the largest date. | Precise, brisk week planner. Week first, then events in time order. | Tactile personal filing system. Choose the agreement and examine its evidence. |
| Structural composition | One dominant lead and dated leaf, exposure beside it, other subscriptions below. | A wide day selector and a vertically aligned agenda. A day with two events keeps both. | Compact provider directory and one open dossier. Its selected tab and layered paper edge encode which file is open. |
| Pairing and density | Fraunces display, Source Sans 3 UI. Generous lead space, quiet 13–24 px row spacing. | Barlow Condensed for headings and time, IBM Plex Sans for facts. Tighter 71 px event rows and a stable time column. | Bricolage Grotesque headings and UI, Literata for the amount and intent. Roomier document with 28–34 px desktop inset. |
| Color and marks | Violet and lilac paper, plum on dark. Folded corner marks the decision date. The simple provider mark carries no status. | Deep marine and ice blue, blue-black and cyan at night. A rail binds events within a day. Event names carry meaning in text. | Pine and sage with paper surfaces, forest and pale leaf in dark mode. File tabs navigate, circular provider marks identify the open sheet. |
| Navigation and interaction | Review the lead trial, select another row or open manual entry. The phone read runs from the date leaf to the three labeled times. | Select one day, return to All, or open an occurrence. On a phone the same week and readable time column remain above the agenda. | Switch files in place using native buttons. On phones the directory becomes a row of provider tabs; weekly amounts remain available in a disclosure. |
| Detail and entry | Provider identity at left, three dates and independent status at right. Mobile stacks them. Entry previews the outcome of the facts supplied. | Occurrence detail keeps week/time vocabulary. Squared controls and compact type carry through entry. | An agreement record has a bound top edge, separate date sheet and status fields. Entry uses the same “file a subscription” action throughout. |
| Principal weakness | A large “03” can be mistaken for the provider cutoff. Long names and multiple equally urgent items need new fixtures. | Repeated events increase vertical scanning. Reading all the facts about one service usually takes a second step. | The file metaphor is distinctive but switching among many providers could be slow. Three mobile tabs do not establish scalability. |

The mobile and desktop add/detail flows share fields and semantic order to make a fair comparison. The overviews carry the biggest structural differences. Theme toggles work in all three. No external icon or interface libraries are used.

## Type and color evidence

[Ten live type specimens and four pairings](../prototypes/tg-008b/specimens.html) show real local glyphs for prices, date/time notation, $/€/£ and ambiguous characters at interface size. Each family includes a judgment about display, small text or numerical fit, along with family weight range, variable/static status, language subsets, actual file size and source/license links. [Font inventory](../prototypes/tg-008b/fonts/inventory.json) records exact package versions, upstream archive URLs, selected filenames, sizes and local SHA-256 digests. Archive integrity was checked against registry metadata before copying font data and OFL notices. No npm package was installed or executed.

Fold loads about 64 KiB of Latin fonts, Interval 66 KiB, and Index 92 KiB if both faces are needed. These are compressed file bytes, not measured load times. Newsreader with Atkinson Hyperlegible Next tests a more literary headline against a highly differentiated UI face. Archivo and Space Grotesk round out the ten-family shortlist. The English fixture and Latin subset are appropriate for this comparison. More scripts, currency symbols, italics or optical axes would require corresponding files and verification. Recommend at most the selected concept's two families.

[Four palette alternatives and all measured pairs](../prototypes/tg-008b/contrast.md) include both themes, canvas, secondary surface, accent, primary/secondary text, border, urgency, attention, success, focus and tint. Signal's warm peach/oxide pairing is the fourth independent candidate. Its brand accent is visually closer to the urgent state, a disadvantage for this product. In Fold the normal body text against canvas is 15.51:1 light and 15.15:1 dark. The solid primary button is 10.47:1 and 8.54:1. The focus indicator against tint is 5.90:1 and 7.66:1. Border colors in two preliminary palettes were darkened after measurement. Native browser controls or operating-system renderings can differ.

## Critique and selection

Ratings are design assessments from rendered inspection, on a 0–10 scale. The weighted score multiplies each rating by its percentage weight and scales the sum to 100. No users were tested.

| Criterion | Weight | Fold | Interval | Index |
|---|---:|---:|---:|---:|
| Originality and brand identity | 20% | 9 | 8.5 | 9.5 |
| Subscription decision clarity | 20% | 9.5 | 8 | 8 |
| Typography and visual quality | 15% | 9 | 8.5 | 8.5 |
| Ease of use | 15% | 8.5 | 8 | 8 |
| Mobile experience | 10% | 8.5 | 7.5 | 8 |
| Accessibility | 10% | 8 | 8 | 8 |
| Trust and professionalism | 5% | 9 | 8.5 | 9 |
| Implementation feasibility | 5% | 9 | 9 | 8 |
| **Weighted score / 100** | **100%** | **88.75** | **82.00** | **84.25** |

Compared with the [plain baseline](../prototypes/tg-008b/baseline.html), Fold gives the next action priority before the user has to read a record. Interval answers a question the baseline handles poorly: what happens across agreements on a particular day? Index keeps one complete record in view and makes accidental conflation between agreements less likely. The baseline is more compact and already preserves the financial facts. Observed improvement is in hierarchy, differentiation and navigation. A causal claim about the skill or a claim about speed, recall or user preference would need independent testing.

Rendered critique resulted in four changes. Amounts now appear beside renewal events only in the agenda. The phone decision brief places all three date labels before weekly exposure. The file sheet states the user's intent once, with cancellation and reminder states independent. The mobile timetable reserves enough width for “12 PM” on one line. The capture workflow resets the page between views after an initial comparison carried prior selections forward.

## Verification and inspection

Open [the local comparison page](../prototypes/tg-008b/index.html) in a browser. No server or build is required. Each concept has an overview, all three detail records, an interactive add/preview flow, and a theme control. The comparison page links all 21 actual Chrome PNGs: overview, Fieldnotes detail and add at 1440 × 960 and 390 × 844 for each concept, plus a dark desktop overview per concept.

The reproducible browser check uses installed Node and Chrome, an isolated temporary browser profile, and a private debugging pipe. Its checks cover viewport overflow at 320, 390 and 1440 CSS pixels, actual font loading, expected dates and states, selected day/file, previewing an unknown price, an actual zero and an earlier provider cutoff, keyboard reachability of a primary control and a reduced-motion check. The static page makes no remote font or API calls. No production app tests ran. Use only synthetic input.

```sh
node --check prototypes/tg-008b/prototype.js
node prototypes/tg-008b/verify.cjs
```

Final run on December 2: Chrome 158.0.8127.89, **80 browser assertions passed and 21 PNGs captured**. A separate local check resolved the HTML and evidence links, validated the ten font hashes and notices, read each PNG's dimensions and checked the documented contrast ratios against the stated thresholds. The original hashes of the two installed skill files still matched. Existing TG-007 edits were preserved.

Browser and viewport checks provide partial accessibility evidence. Screen-reader announcements, keyboard-only completion of every field, non-Latin localization, real touch devices, Safari, DST dates, storage recovery and scale beyond this fixture remain unverified. The form has no persistence, real reminder delivery, or cancellation action.

**Owner decision requested:** choose Fold, Interval or Index, or request a specific revision. For Fold, next test the dates without coaching, with a case in which the provider cutoff is earlier, and with two equally urgent trials. Ask participants what they would do, by when, what could be charged, and what has been confirmed. Use the answers to revise hierarchy before approving a permanent type or color system. Production setup, dependencies and Git publication require their own approvals.
