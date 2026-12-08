# TrialGuard design

Index is TrialGuard's personal filing system for subscriptions. The product owner selected it on December 2, 2026. Use the [approved Index prototype](prototypes/tg-008b/cabinet.html) for its filing tabs, layered paper and editorial hierarchy. Lead with the next decision and keep the record complete.

## Type and color

Bricolage Grotesque is the interface family for headings, navigation, buttons, labels and body text. Use 16px as the base size and 14px for supporting facts. Give page and dossier headings a responsive scale, tight line height and enough width for long names. Use Literata for prominent amounts and occasional editorial copy. Use lining tabular numerals for dates and amounts where the face supports them. Use explicit currency codes and preserve unknown prices and confirmed zeros. The two Latin variable fonts are self-hosted with their OFL notices. System fallbacks cover other glyphs.

| Semantic token | Warm paper | Deep forest |
| --- | --- | --- |
| Canvas | `#F6F4E9` | `#202B22` |
| Surface | `#FFFEF5` | `#29352B` |
| Accent | `#24533D` | `#C2DFA6` |
| Ink | `#192E23` | `#F3F6E7` |
| Muted | `#536352` | `#C5CDB7` |
| Line | `#788476` | `#92A08E` |
| Urgent | `#843E34` | `#FFBAAD` |
| Attention | `#6C5100` | `#ECD38B` |
| Success | `#246342` | `#A3DFB6` |
| Focus | `#4E458C` | `#D9C1FF` |
| Tint | `#DBE7C6` | `#354735` |

Use canvas for the page, surface for paper and tint for selected or highlighted areas. Filled accent buttons use surface-colored text. Use line for control boundaries and focus for outlines. Accompany all status colors with text. Default to the system theme and offer explicit light and dark settings. Measure any new foreground/background combination in both themes. [Prototype contrast measurements](prototypes/tg-008b/contrast.md#index)

## Layout and components

- Build on 4px increments with 8–16px within groups, 24–32px between sections, and 16px minimum page gutters at narrow widths. Give desktop pages a shared maximum width and left-aligned text.
- Use file-tab links for Overview, Subscriptions and Settings. Indicate the current route with a physical edge and `aria-current`. Keep filing a subscription visible on mobile. Allow the tab row to wrap at narrow widths and high zoom.
- Feature the next decision on the overview with a date slip and a direct link to its file. Put the other urgent decisions in an ordered list with a verb, date, time and subscription name. Keep the seven-day spending breakdown in a disclosure. On its own page, give the dossier an identifying tab, shallow layered edge and restrained borders.
- Use a searchable list for a full directory. Keep the overview list short and link to the remaining files. Let long names wrap, including unbroken text. Stack directory and dossier content at narrow widths and keep labels beside or immediately above their values.
- Label recommended action time, provider cancellation cutoff and expected renewal independently. Include the timezone and whether the time is estimated or unknown. Show intent, cancellation confirmation and reminder scheduling in separate rows. Keep risk and planned commitments separate by original currency.
- Use native form elements with visible labels, inline help and associated errors. Date fields allow typing as well as selection in a themed calendar. Show large currency and time zone lists in searchable themed popovers. Keep facts users may lack optional and explain the resulting unknown state. Keep a visible action and truthful confirmation or unavailable state. Preview interactions only show what can be reviewed locally.

## Accessibility and motion

Target WCAG 2.2 AA. Preserve a skip link, semantic headings and landmarks, visible offset focus, 44px interactive targets where practical, and a usable reading and tab order at narrow widths. Announce changing results and preview feedback where focus alone will not communicate the update. Use short transitions for direct interaction feedback and remove them under reduced motion. Avoid glass effects, decorative gradients and charts, generic KPI tiles, pill-shaped chrome, stock marks and entrance animation.

Place Add subscription in the directory toolbar and on Overview. Keep entry and editing on one readable column of paper, with paired controls where space permits. In dossiers, keep frequent actions visible and group occasional operations under Manage file. Use readable activity descriptions and name the reviewed reminder slot.

## User Experience Quality

For each feature, walk through first use, successful completion, interruption and recovery. Protect meaningful unsaved edits, offer a safe way back, and make irreversible actions explicit. Test empty, pending, success and failure states with keyboard input and a narrow viewport. Keep controls, visual hierarchy and terminology consistent. Describe only outcomes the app can verify. Apply these checks to manual entry, reviewed capture, Calendar, sign-in and synchronization.

For each release, inspect the rendered workflow in both themes, including first-time discovery and recovery. Verify persistence across reload, privacy boundaries, performance with representative records and any platform or support limitations users need to know.
