# ProvenPaper Implementation Audit

Version: 1.0 • October 20, 2026  
Authority: ProvenPaper-Cursor-Production-Handoff-v1.2  
Source ZIP SHA-256: `bd3df9f12e8ea76a9b184c47d77922308a2bac6c2a35c07956b832eba81149c5`

## Stack (from lockfile)

| Package | Version |
| --- | --- |
| Next.js | 16.4.2 |
| React / React DOM | 19.3.1 |
| Tailwind CSS | 4.3.3 |
| TypeScript | ^5.9.3 |

## Extract status

- ZIP extracted into repository root (flat layout).
- `npm ci` and `npm run typecheck` succeed.
- Production booking requires server-capable build (`DEPLOY_TARGET=standalone`). Static `output: export` is retained only via `DEPLOY_TARGET=static`.

## Component inventory

| Component | Role | Preview vs production gap |
| --- | --- | --- |
| `LandingPage.tsx` | Composition + shared appointment state | State is client-only; not persisted |
| `Header.tsx` | Nav + Book CTA | Call uses placeholder phone env |
| `Hero.tsx` | Headline, map, service tabs, planner | Preferences local only |
| `FloridaMap.tsx` | Local vector city selection | No server zone validation |
| `Features.tsx` / `HowItWorks` | Service cards + steps | CTAs open planner only |
| `Pricing.tsx` | Fee narrative | Not wired to approved quote engine |
| `Testimonials.tsx` | Sample quotes + 5.0 rating | **Must replace or remove before public launch** |
| `ServiceArea.tsx` | City chips | Prototype areas in `site-config` |
| `FAQ.tsx` | Accordion | Content may need policy updates |
| `Footer.tsx` | CTA + links | Privacy opens modal |
| `BookingModal.tsx` | Planner dialog | No contact, hold, or email; tentative `.ics` only |
| `PrivacyModal.tsx` | Privacy/terms preview | Update to real policies |
| `Icon.tsx` | Local SVG icons | Keep; no Lucide required for landing |

## Page order (preserve)

Header → Hero → values band → Features → HowItWorks → Pricing → Testimonials → ServiceArea → FAQ → Footer (+ mobile Call/Book bar).

## Interaction states observed

- Hover/focus on buttons, city markers, time chips, FAQ details.
- Dialog focus via native `<dialog>`.
- Reduced-motion rules present in `globals.css`.
- Booking modal: selected time (`aria-pressed`), form errors, saved status.

## Placeholders blocking public launch

1. Phone `(407) 555-0199` / `4075550199`
2. Sample testimonials and 5.0 rating claim
3. RON not legally/provider-ready — must stay gated
4. Owner rates, travel, cancellation policies unapproved
5. `NEXT_PUBLIC_ALLOW_INDEXING` defaults false

## Build modes

| Mode | Env | Use |
| --- | --- | --- |
| Dev / server | unset or `DEPLOY_TARGET=standalone` | Real booking, API routes, server actions |
| Static export | `DEPLOY_TARGET=static` | Marketing-only reference artifact |
| VPS | `DEPLOY_TARGET=standalone` + PM2 | Production primary path |

## Milestone progress (this pass)

| Milestone | Status |
| --- | --- |
| A Audit / docs | Complete |
| B Database + booking | Complete (apply migration + env to activate) |
| C Email + consent | Complete (Resend + cron required to send) |
| D Live hosted RON | Deferred |
| E Controlled production release | Deferred |
| F Automation | Deferred |
