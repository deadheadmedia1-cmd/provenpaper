# Active Context

## Current focus

Public `/` is the coming-soon page (navy/gold teaser; no booking). Anti-slop pass (Rev 5.11): wax-seal letterhead stays the signature move; removed spark chrome, decorative service eyebrows, single-word italic accent, ALL-CAPS shout labels, and non-sequence `01/02/03` on service cards (kept on How-it-works steps). Copy now states launch-notice / no-booking explicitly. Phone/tablet layouts stack below 1024px; desktop two-column. Mailing list under What’s ahead (`#newsletter`, source `coming_soon`). Full landing/booking at `/preview/`. Flip `NEXT_PUBLIC_SHOW_FULL_SITE=true` for homepage. Remaining ops: Auth redirect URLs, production `OWNER_NOTIFY_EMAIL`, indexing off, deploy when ready.

## Recent decisions

- v1.2 handoff is product authority (Proof NST–first; hosted/manual RON; DocuSign deferred)
- Design tokens from ZIP preserved (no DaisyUI redesign)
- PM2 primary deploy path (not Docker)
- Newsletter form client-mounted after hydration to avoid LastPass/Grammarly hydration noise
- `suppressHydrationWarning` on `html`/`body` for extension attributes
- **Pricing:** loan from $175, facility from $85; local = 10 road miles; itemized quotes; notarial acts kept separate (Fla. Stat. caps)
- Hero ticker lists extended service menu from `docs/A notary business can earn.md` (launch subset still primary in Features/Pricing)
- **RON:** Proof NST selected; owner saves encrypted participant URLs; customer **Open secure signing room** when session `ready`
- Phase 2: three public paths (appointment / urgent / custom quote); loan `in_training`; weeknights 6–9pm ET + weekends 9am–5pm
- Phase 3: owner sections Overview–Settings; quote accept is not a confirmation; Stripe charging stays off
- Phase 4: RON join link stays hidden until eligible + accepted quote + confirmed/in-progress + session `ready`
- Toasts: `useToast()` + `placement="dialog"` inside native `<dialog>` (top layer); page toasts sit below the 94px sticky header (`z-index` 1200)
- Phase 5: customer reschedule/cancel on the token page; new times are holds; business accounts flagged off
- Phase 6: LocalBusiness/FAQ/breadcrumb JSON-LD from verified details only; no review schema; sitemap empty until indexing flag

## Immediate next steps (owner/ops)

1. Sign in at `/owner/` and set weekly hours, price rules, and a first itemized quote
2. Contract / create Proof NST account; get written fees
3. Complete Florida DOS RON packet (provider contract first; $25k bond + $25k E&O; $10 fee; mail forms)
4. Practice in Proof simulator (never report as live)
5. In `/owner/`, acknowledge readiness → **Enable RON booking**
6. Schedule production cron → `POST /api/cron/notifications/` with Bearer `CRON_SECRET`
7. Keep `NEXT_PUBLIC_ALLOW_INDEXING=false` until launch
8. Stripe keys still optional until charging approved
9. VPS zip `provenpaper-vps-20261023-212848.zip` deployed; previous tree saved under `/var/www/provenpaper/releases/prev-20261024-014225`
10. Confirm business-base address before publishing a street NAP in schema
11. Set `OWNER_NOTIFY_EMAIL` in production `.env.local` to the real owner inbox (example default is `owner@provenpaper.com`)
12. In Supabase Auth → URL configuration, allow `https://provenpaper.com/owner/update-password/` and `http://localhost:3000/owner/update-password/`

## Open product gates

- Real street address for the 10-mile local radius
- Proof contract + FL DOS registration before enabling `ron_live_enabled`
- `STRIPE_LIVE_CHARGING` stays false until policies approved
- Business accounts stay off until you approve a B2B portal

## Working notes

- Local workspace: `E:\_projects\provenpaper` (not `C:\_Projects\provenpaper`); clear `.next` after path moves
- Design governance: Master OS Rev **5.11** at `docs/MASTER_AI_ARCHITECT_PRODUCT_OPERATING_SYSTEM.md`; anti-slop prompt `docs/design-prompt-anti-slop.md`; Cursor rule `.cursor/rules/anti-ai-slop-design.mdc` (locked navy/gold/paper still wins)
- Dev server typically `npm run dev` / `pnpm dev` on port 3000; kill prior process if `EADDRINUSE`
- Health: `/api/health/`
- RON private URLs encrypted with key derived from `ACCESS_TOKEN_SECRET`
- Owner dashboard tabs: `/owner/?s=quotes` (and other section ids)
- JSON-LD omits telephone when `NEXT_PUBLIC_PHONE` is a 555 placeholder
