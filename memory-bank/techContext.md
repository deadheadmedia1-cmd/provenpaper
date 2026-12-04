# Tech Context

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5.0 (App Router, webpack; `experimental.agentUpgrade: "security"`) |
| UI | React 19, Tailwind 4, custom CSS in `globals.css` |
| Language | TypeScript |
| DB / Auth | Supabase (Postgres + Auth + RLS) |
| Email | Resend + `notification_jobs` |
| Payments | Stripe (gated) |
| Validation | Zod |
| Time | date-fns + date-fns-tz |

## Key paths

| Path | Role |
| --- | --- |
| `src/components/LandingPage.tsx` | Landing composition |
| `src/components/BookingModal.tsx` | Real booking UI |
| `src/lib/booking/create-request.ts` | Hold + appointment creation |
| `src/lib/ron/flow.ts` | RON eligibility/session/join gates |
| `src/lib/booking/lifecycle.ts` | Customer reschedule/cancel rules |
| `src/lib/seo/jsonld.ts` | Verified LocalBusiness / FAQ / breadcrumb JSON-LD |
| `supabase/migrations/20261023_005_ron_eligibility.sql` | RON eligibility columns |
| `supabase/migrations/20261023_006_phase5_reschedule_accounts.sql` | Reschedule + business accounts |
| `src/lib/availability/slots.ts` | Slot computation |
| `src/lib/email/*` | Queue, Resend, marketing consent |
| `src/lib/stripe/*` | Gated payment links + webhook helpers |
| `src/app/owner/` | Owner dashboard |
| `src/app/owner/update-password/` | Owner password reset (Supabase recovery) |
| `src/app/appointment/[token]/` | Customer access |
| `supabase/migrations/20261020_001_initial.sql` | Schema |
| `docs/` | Handoffs + generated PRD/architecture |

## Build modes

| Command | Mode |
| --- | --- |
| `pnpm dev` / `npm run dev` | Server-capable local (default) |
| `npm run build:vps` | `DEPLOY_TARGET=standalone` for PM2 |
| `npm run build:static` | Static export only (no booking backend) |

## Env (see `.env.example`)

Required for full booking: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CRON_SECRET`. Stripe optional until charging enabled.

## Local

- Repo root: `E:\_projects\provenpaper` (moved from `C:\_Projects\provenpaper`)
- Dev: <http://localhost:3000>
- Node 22+ recommended (project also runs on Node 24)
- Package manager: npm lockfile present; pnpm works for scripts
