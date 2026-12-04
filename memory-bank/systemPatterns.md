# System Patterns

## Architecture

Single Next.js App Router app. Domain modules under `src/lib/`. No microservices, no Redis.

```text
Landing / BookingModal → Server Actions → Supabase (Postgres + Auth)
Owner (/owner)        → Server Actions → Supabase (RLS + service role)
Customer access       → token hash lookup → appointment page
Cron                  → /api/cron/notifications → Resend
Owner-critical jobs   → enqueue then flushNotificationJobs (cron is backup)
Stripe webhook        → signature verify + idempotent payments table
```

## Design system (preserve)

| Token | Value |
| --- | --- |
| Navy | `#102832` |
| Deep navy | `#0c202a` |
| Gold | `#c5a171` |
| Paper | `#f8f7f3` |
| Serif | Georgia, Times New Roman |
| Sans | Arial, Helvetica |

Do **not** apply generic DaisyUI/dark-mode/purple themes. Portal pages use same tokens via `globals-portal.css`.

Anti-slop protocol (hero as thesis, structure-as-information, ban list) lives in `docs/design-prompt-anti-slop.md` and `.cursor/rules/anti-ai-slop-design.mdc`. Locked tokens above still win over greenfield defaults.

Native `<dialog>` is a top layer: toasts that must appear over a booking/privacy dialog render **inside** that dialog (`placement="dialog"`, absolute overlay, open dialog `position: fixed`). Page toasts use `z-index: 1200` and clear the sticky header.

JSON-LD (`LegalService`/`LocalBusiness`, `FAQPage`, `BreadcrumbList`) is rendered on the homepage from verified details only. No Review/AggregateRating markup. Telephone is omitted when the public phone is a 555 placeholder. Indexing still follows `NEXT_PUBLIC_ALLOW_INDEXING`.

## Data truths

- ProvenPaper DB is source of truth for reservations (not provider calendars)
- One shared resource calendar for all service types
- Store UTC; display `America/New_York`
- Half-open `[starts_at, ends_at)` ranges; GiST exclusion on holds/confirmed
- Secrets never in `NEXT_PUBLIC_*`

## Booking statuses

Appointment: `requested` | `awaiting_review` | `awaiting_payment` | `quote_sent` | `awaiting_acceptance` | `in_progress` | `confirmed` | `cancelled` | `completed` | `no_show` | `expired` | `declined`  
Reservation: `hold` | `confirmed` | `released` | `cancelled`  
Quote: `draft` | `sent` | `accepted` | `void` — accepted quotes are not confirmations  
RON eligibility: `pending` | `eligible` | `ineligible` — Proof session and join link require `eligible` plus an accepted quote

## Feature flags

- `business_settings.ron_live_enabled` (default false)
- `STRIPE_LIVE_CHARGING` env (default false)
- `NEXT_PUBLIC_ALLOW_INDEXING` (default false)

## Deploy

**PM2 + Nginx** primary on Hostinger port **3008**. Docker secondary. See `docs/deploy-pm2.md`.
