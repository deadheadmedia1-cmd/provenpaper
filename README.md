# Provenpaper

A premium, responsive Orlando notary landing page built with **Next.js 16, React 19, TypeScript, and Tailwind CSS 4**. Includes reusable Hero, Features, Pricing, Footer, map, FAQ, and scheduling components. Custom vector graphics are local; there are no remote image requests, map API costs, third-party font requests, or analytics.

## Start locally

Requires Node.js 22+ and npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Run `npm run typecheck` to check TypeScript.

## What works

- Responsive desktop/tablet/mobile layouts and mobile menu with persistent booking CTA.
- Interactive service-area map and synchronized city chips/location selectors.
- Mobile/online service tabs and service-specific calls to action.
- Accessible native booking dialog with date, service, location, act count, preferred times, and a fee estimate.
- An `.ics` download containing an explicitly **TENTATIVE** appointment plan in America/New_York, including daylight-saving rules. No reservation or request is created.
- Per-act fee calculation: $10 in person or $25 online; travel/service charges are explicitly excluded until quoted.
- FAQ accordions, telephone CTAs, privacy/terms dialog, keyboard focus treatment, and reduced-motion support.
- App Router metadata, canonical URLs, social card, sitemap, and robots configuration.

## Connect real booking

Set `NEXT_PUBLIC_BOOKING_URL` to your own **HTTPS** scheduling provider URL and rebuild. The final planner CTA then opens that provider so the customer can check live availability and complete the actual reservation. The preferred slots shown locally do not represent live availability. Preferences are not transferred to the provider because each provider has its own prefill contract; the provider remains authoritative for live times, confirmation, cancellation, and payment. The local page does not store contact data, collect documents, or send an email.

For fully native instant booking, connect a calendar/booking backend with real availability, transactional slot holds, confirmation notifications, and cancellation/rescheduling. Do not present local UI state as a confirmed appointment.

## Before public launch

1. Replace the supplied placeholder phone number `(407) 555-0199` in the environment. It is clearly identified as preview content.
2. Replace **all illustrative testimonials and the sample 5.0 rating** with verified reviews, or remove the section. No Review or AggregateRating structured data is fabricated.
3. Confirm the actual commissioned notary/business information, registered RON capability and provider, service coverage, loan signing scope, hours, and policies.
4. Set your own travel, platform, printing, witness, after-hours, cancellation, and signing-package rates. The page currently says “quoted upfront” because those rates were not supplied. Agree the itemized total before confirmation.
5. Connect live scheduling, review provider data handling, and update the privacy notice and FAQ to match your real operations.
6. Set `NEXT_PUBLIC_SITE_URL` to the actual production origin; set `NEXT_PUBLIC_ALLOW_INDEXING=true` only after removing preview content, then rebuild. Preview defaults to noindex and a disallow-all robots.txt.
7. Review the supplied PNG social preview and website copy against your real business details. The editable SVG source is included.

## Fees and legal copy

Official Florida Legislature references checked October 20, 2026:

- https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.05.html — ordinary in-person notarial acts generally capped at $10 per act; witnessing a vote-by-mail ballot has no notary fee. Section 117.05(10) provides the exact non-attorney notice for non-English advertising; it is also included here in English as requested.
- https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.275.html — online notarial acts capped at $25 per act; other services are separately addressed.

These are per-act limits, not a universal price per page, document, or signature. The website does not choose a notarial certificate or give legal advice. Verify eligibility and requirements for each appointment.

## Build a static hosting package

```bash
npm run build
```

`out/` is the self-contained static website and can be served by Nginx/Apache. It includes client-side booking interactions; no application server is required. Serve `.html` files with route fallbacks as appropriate. Do not upload only the source `src` directory.

## Production booking (Milestones A–C)

Native booking uses Supabase + server actions (not the optional `NEXT_PUBLIC_BOOKING_URL` redirect). Apply `supabase/migrations/20261020_001_initial.sql`, fill `.env.local` from `.env.example`, then `npm run dev`.

- Customer booking modal creates holds + inquiries
- Owner dashboard: `/owner/`
- Appointment access: `/appointment/<token>/`
- Mailing list: footer band + confirm/unsubscribe routes
- Stripe helpers exist but `STRIPE_LIVE_CHARGING=false` by default
- RON remains gated via `business_settings.ron_live_enabled`

See `docs/deploy-pm2.md`, `docs/architecture.md`, and the handoff set under `docs/`.

## Hostinger VPS with Node / PM2 (primary)

```bash
npm ci
cp .env.example .env.local
# Edit configuration before building (include server secrets).
npm run build:vps
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public
HOSTNAME=127.0.0.1 PORT=3008 NODE_ENV=production pm2 start .next/standalone/server.js --name provenpaper
pm2 save
```

Use `nginx.conf.example` in front of port 3008. Full steps: `docs/deploy-pm2.md`.

## Hostinger VPS with Docker (secondary)

The image uses a non-root runtime and Next.js standalone output. Prefer PM2 unless you explicitly choose Docker.

```bash
cp .env.example .env
docker compose up -d --build
curl -I http://127.0.0.1:3008
```

Do not put secrets in `NEXT_PUBLIC_*` variables.

## Project map

- `src/app/`: Next.js routing, metadata, responsive stylesheet.
- `src/components/`: reusable React sections and lazy-loaded modal widgets.
- `src/lib/site-config.ts`: public settings, service names, date and URL helpers.
- `public/`: local brand icon and social artwork.
- `Dockerfile`, `compose.yaml`, `nginx.conf.example`: VPS deployment support.
- `.env.example`: documented public build settings.

## Verification

Production static and Node standalone builds and TypeScript checks passed. Desktop, mobile (390 px), and tablet (820 px) were reviewed in a browser, including map selection, online mode, appointment preferences, calendar-plan download, FAQ, and dialogs. Docker config is provided; an actual container build and a deployment to your Hostinger account are not performed without that infrastructure.
