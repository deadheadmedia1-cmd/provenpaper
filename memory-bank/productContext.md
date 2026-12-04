# Product Context

## Users

- **Customers / bookers** — request appointments from the landing page
- **Owner / notary** — manage calendar, review requests, confirm/cancel, see email failures
- Later: signers, witnesses, payers as distinct participants

## Core flows

1. Landing → booking modal → verified contact → **slot hold** or slot-less urgent/quote request (never labeled “confirmed”)
2. Owner reviews in `/owner/` → itemized quote / confirm / cancel
3. Customer opens `/appointment/<token>/` for status, prep, quote accept/decline, reschedule (new time is a hold), or cancel
4. Optional mailing list (unchecked; double opt-in; unsubscribe without login)

## Service types

| Code | Name | Notes |
| --- | --- | --- |
| `mobile` | Mobile notarization | Active; $10/act statutory cap |
| `online` | RON | Gated until `ron_live_enabled`; $25/act statutory cap |
| `loan` | Loan signing | From **$175** starting local package; itemized quote; often $200–$250 for heavier packages |
| `care` | Hospital & senior care | From **$85** ($75 travel/coord + $10 one act); extras quoted upfront |

### Package definitions (published)

- **Local** = within **10 road miles** of business base
- **Loan starting package:** ≤60 min on-site, 2 printed sets ≤100 pages each, one nearby prepaid-label drop, agreed acts itemized in quote
- **Care extras:** +$10/act; wait beyond 30 min = $20 / 15 min (agreed first); parking/tolls/witnesses/extended travel quoted beforehand
- Always separate notarial line items from travel/coordination

## Honesty rules

- Holds/requests ≠ confirmed
- RON “coming soon” until legal + provider ready; server enforces
- Stripe live charging off until rates/policies approved (`STRIPE_LIVE_CHARGING=false`)
- Sample phone must be replaced before public indexing
- Testimonials stay unmounted until real reviews exist (no Review JSON-LD)
- Group / workplace signings are custom quotes, not live calendar slots

## RON launch model

ProvenPaper booking/prep → owner eligibility review → itemized quote → customer accept → confirmed time → **Proof NST** hosted session conducted by Damian. Owner pastes private participant URL (encrypted at rest) only after eligible + accepted quote + live flag. Customer sees **Open secure signing room** only when session is `ready` and the appointment is confirmed or in progress. BlueNotary remains fallback. DocuSign deferred. `ron_live_enabled` stays false until DOS registration + Proof account are ready.
