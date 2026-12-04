# ProvenPaper Architecture

## Application shape

Single Next.js App Router application with domain modules. No microservices, no Redis at launch.

```
src/
  app/                 # routes, server actions, API
  components/          # landing + shared UI
  lib/
    supabase/          # browser, server, admin clients
    booking/           # holds, appointments, access tokens
    availability/      # slot computation
    email/             # Resend + notification jobs
    stripe/            # gated payment links / webhooks
    config/            # feature flags, business settings
supabase/migrations/   # versioned SQL + RLS
```

## Trust boundaries

| Layer | Responsibility |
| --- | --- |
| Browser | Public UI; anon Supabase only where RLS-safe |
| Server Actions / Route Handlers | Trusted writes, holds, quotes, owner ops |
| Supabase service role | Admin/owner privileged paths; never exposed to client |
| Stripe / Resend | Server-only secrets |

## Data truth

ProvenPaper Postgres is the source of truth for reservations and appointments. Provider dashboards do not establish bookings.

## Time

- Store UTC timestamptz
- Display `America/New_York` and customer timezone labels clearly
- Half-open `[starts_at, ends_at)` intervals for occupancy

## Deploy

Primary: Hostinger VPS + **PM2** + Nginx reverse proxy to `127.0.0.1:3008`.  
Secondary: Docker Compose retained from ZIP but not primary.

## Feature flags (`business_settings` + env)

- `ron_live_enabled` — default false
- `STRIPE_LIVE_CHARGING` — default false
- `NEXT_PUBLIC_ALLOW_INDEXING` — default false until placeholders cleared
