# ProvenPaper Production PRD (Launch Scope A–C)

## Goal

Operational notary platform on the approved landing page: real booking, owner calendar, contacts, transactional email, mailing-list consent. Hosted RON and live charging gated.

## In scope (this pass)

1. Landing preserved and connected to real booking requests/holds
2. Unified owner calendar + availability rules + manual blocks
3. Contacts, inquiries, appointment history
4. Customer appointment access (token) with prep and honest status
5. Resend transactional email + durable notification jobs
6. Separate mailing-list double opt-in / unsubscribe / suppression
7. Stripe payment-link helpers behind `STRIPE_LIVE_CHARGING=false`
8. RON schema + “coming soon” gate (`ron_live_enabled=false`)
9. PM2 deploy documentation for Hostinger

## Out of scope

Embedded RON video, commercial RON API sync, DocuSign, SMS, paid maps, multi-notary marketplace, public go-live with live charges.

## Roles

- **Customer / booker** — create requests, view own appointment via access grant
- **Owner / notary** — MFA-enforced; calendar, review, quotes, blocks, notification failures
- Participants (signer, witness) modeled for later; launch may be booker-only

## Appointment flow

service → intake/location → available time → estimate/quote request → verified contact → review/payment (gated) → confirmation

Statuses: `requested`, `awaiting_review`, `awaiting_payment`, `confirmed`, `cancelled`, `completed`, `no_show` + separate reservation hold state.

## Success criteria

- Concurrent booking cannot double-book the single resource
- RON cannot be confirmed while gated
- Booking works without marketing consent
- Unsubscribe suppresses future marketing sends
- Secrets never in `NEXT_PUBLIC_*`
