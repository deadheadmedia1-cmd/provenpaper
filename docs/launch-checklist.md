# ProvenPaper Launch Checklist

## Engineering (A–C)

- [x] Extract approved ZIP; preserve design tokens
- [x] Supabase migration SQL + RLS authored (`supabase/migrations/20261020_001_initial.sql`) — apply in your project
- [x] Real booking holds + owner calendar
- [x] Resend transactional emails + job worker
- [x] Mailing list consent / confirm / unsubscribe
- [x] Stripe helpers with live charging **off**
- [x] RON gated server-side
- [x] PM2 deploy docs + `.env.example`
- [x] Typecheck / production build smoke

## Owner / business (before public)

- [ ] Replace placeholder phone
- [ ] Replace or remove sample testimonials / ratings
- [ ] Confirm hours, zones, travel rates
- [ ] Approve itemized pricing + cancellation/refund policy
- [ ] Verified commission / RON readiness
- [ ] Provider contract (required before FL RON application)
- [ ] Authenticated sending domain for Resend
- [ ] Supabase reliability decision (Free vs Pro)
- [ ] Backup + restore drill
- [ ] Set `NEXT_PUBLIC_ALLOW_INDEXING=true` only after placeholders cleared

## Hostinger / PM2

- [ ] Port 3008 free; dedicated Nginx server block
- [ ] TLS certificate for provenpaper.com (+ www if used)
- [ ] `pm2 save` + startup script
- [ ] Health check `curl -I http://127.0.0.1:3008`
- [ ] Do not disturb unrelated sites/databases

## RON (Milestone D)

- [x] Manual provider-ref + signing-room wiring in app
- [ ] Proof NST contract/account + written fees
- [ ] Florida DOS online notary registration active
- [ ] Practice in Proof simulator
- [ ] Enable `ron_live_enabled` from `/owner/` (acknowledgment required)

## Go-live gates

- [ ] Controlled end-to-end mobile booking (no live charge until policies set)
- [ ] RON remains unavailable until all RON gates pass
