# Progress

## Completed (Milestones A–C)

- [x] Extract ZIP to repo root; SHA verified
- [x] Audit + design/interaction docs under `docs/`
- [x] Supabase migration (full launch entity set for B/C)
- [x] Real booking holds + availability + RON gate
- [x] Owner dashboard `/owner/`
- [x] Customer appointment token pages
- [x] Stripe helpers + webhook (live charging off)
- [x] Resend notification jobs + cron route
- [x] Mailing list double opt-in / unsubscribe / suppression
- [x] PM2 deploy docs + expanded `.env.example`
- [x] Typecheck + production build smoke
- [x] Hydration hardening for newsletter + body (extensions)

## In progress / blocked on credentials

- [x] Apply `20261023_003_booking_platform.sql` in live Supabase (service status, intake, evening/weekend hours)
- [x] Apply `20261023_004_phase3_ops.sql` in live Supabase (price categories, quote metadata)
- [x] Apply `20261023_005_ron_eligibility.sql` in live Supabase (RON eligibility + online requires_quote)
- [x] Apply `20261023_006_phase5_reschedule_accounts.sql` in live Supabase (reschedule + business accounts flagged off)
- [x] Phase 2 booking paths + service status UI in code
- [x] Phase 3 owner ops: availability editor, quote composer, price rules, metrics
- [x] Phase 4 gated RON pipeline in code
- [x] Toast/UX pass: dialog overlay toasts, page toasts below header, form-error banners, wait-dot, slot shimmer
- [x] Phase 5 customer reschedule/cancel + business accounts flagged off (`npm test` 19 passing)
- [x] Phase 6 verified JSON-LD, breadcrumbs, local copy, portal/marketing rate limits
- [x] Landing follow-ups: hide reviews, group-signing band (quote only), owner alerts + job flush, owner password reset + logo
- [x] Coming-soon public homepage; full site at `/preview/` (`NEXT_PUBLIC_SHOW_FULL_SITE` to launch)
- [x] Coming-soon launch mailing list (`#newsletter`, source `coming_soon`; confirm-by-email; not an appointment)
- [ ] Production Auth redirect URLs for `/owner/update-password/`
- [ ] Production `OWNER_NOTIFY_EMAIL` set to the real owner inbox
- [x] Rebuild/deploy VPS zip so provenpaper.com includes landing follow-ups (`provenpaper-vps-20261023-212848.zip`, health ok, group copy live)
- [ ] Configure `.env.local` with real keys
- [ ] Owner MFA + staff_roles seed
- [x] Resend domain DNS + API key + local cron (`CRON_SECRET` in `.env.local`)
- [ ] Cron worker scheduled in production (Hostinger/PM2)
- [x] Local VPS release zip built (`releases/provenpaper-vps-20261023-212848.zip` — landing follow-ups, owner reset, group quotes; noindex)
- [x] Hostinger PM2 + Nginx HTTPS (`https://provenpaper.com` — cert through 2027-01-20)
- [x] Production `.env.local` wired into PM2 (`supabaseConfigured: true`)
- [ ] Notification cron on VPS (crontab not saved yet)

## Milestone D (hosted RON — code)

- [x] Proof NST decision recorded (`docs/ron-provider-decision.md`)
- [x] Encrypt/decrypt private access URLs (`src/lib/crypto/secrets.ts`)
- [x] Owner save provider ref + session status + live-gate toggle
- [x] Customer **Open secure signing room** on appointment token page
- [x] Eligibility review (`pending`/`eligible`/`ineligible`) before Proof session
- [x] Join link hidden until eligible + accepted quote + confirmed time + session ready
- [ ] Owner: Proof NST enrollment + FL DOS registration (ops, outside code)
- [ ] Flip `ron_live_enabled` via `/owner/` after gates pass

## Docs / agent governance

- [x] Anti-AI-slop design Cursor rule (`.cursor/rules/anti-ai-slop-design.mdc`)
- [x] Pasteable design prompt (`docs/design-prompt-anti-slop.md`)
- [x] Master AI Architect OS merged to Rev 5.11 (`docs/MASTER_AI_ARCHITECT_PRODUCT_OPERATING_SYSTEM.md`)
- [x] ProvenPaper unslop pass on coming-soon + preview landing (copy, type, markers, values band)
- [x] Next.js security upgrade 16.4.2 → 16.5.0 (`experimental.agentUpgrade: "security"`)

## Deferred (post Phase 6)

- [ ] Controlled public go-live with live charges and indexing
- [ ] Enable business accounts / B2B portal
- [ ] Embedded video, SMS, DocuSign, automation upgrades / provider API

## Known issues

- Search indexing gated off (`NEXT_PUBLIC_ALLOW_INDEXING=false`; robots disallow + noindex)
- Placeholder testimonials removed; replace with real reviews later
- Business base address for “10 road miles” local radius still needs owner confirmation
- RON booking stays gated until owner enables live flag; loan is in-training (quote only)
