# ProvenPaper Design System

Extracted from `src/app/globals.css`. Do not substitute a generic navy/gold theme.

## Color tokens

| Token | CSS variable | Value |
| --- | --- | --- |
| Navy | `--navy` / `--color-navy` | `#102832` |
| Deep navy | `--navy-deep` | `#0c202a` |
| Gold | `--gold` / `--color-gold` | `#c5a171` |
| Light gold | `--gold-light` | `#e4ceb0` |
| Ink | `--ink` | `#18313b` |
| Muted | `--muted` | `#647074` |
| Paper | `--paper` / `--color-paper` | `#f8f7f3` |
| Line | `--line` | `#e2e4df` |

## Typography

| Role | Stack |
| --- | --- |
| Serif (headings, emphasis) | `Georgia, "Times New Roman", serif` |
| Sans (body, UI) | `Arial, Helvetica, sans-serif` |

Baselines: body **15px**, line-height **1.6**. Heading scale centered on `h2` at ~47px serif with tight tracking; preserve existing cascade rather than inventing a new type ramp.

## Layout

- Max container: **1240px** with responsive gutters
- Base section padding: **104px** (responsive reductions in cascade)
- Breakpoints in source: 1500, 1190, 940, 740, 380px
- Visual comparison targets: **390 / 820 / 1440**

## Components to reuse

- `.button`, `.button-gold`, `.button-navy`, `.button-outline`
- `.eyebrow`, `.container`, section wrappers
- Booking dialog (`.booking-dialog`, `.dialog-inner`)
- Status messaging (`.form-error`, `.saved-message`)

## Admin / portal guidance

Derive forms, cards, tables, and status badges from the same tokens. Prefer calm editorial spacing; do not force decorative hero composition into owner screens. Maintain touch targets, focus rings, and `prefers-reduced-motion` behavior.

## Motion

Preserve existing transitions and reduced-motion rules in `globals.css`. New motion should be intentional and sparse (2–3 purposeful cues max on marketing surfaces).
