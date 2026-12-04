# ProvenPaper Operating Costs Ledger

Planning envelope: **$50/mo** software overhead before consistent bookings. Usage-based RON, payment processing, taxes, annual renewals tracked separately.

| Item | Planning | Notes |
| --- | --- | --- |
| Supabase | ~$25 Pro (or Free for Dev) | Dedicated project; Free OK for development; Pro decision before live bookings |
| Hostinger VPS | ≤ $20 allocated | Record shared vs incremental cost |
| Resend | Target $0 | Free allowance ~3k/mo / 100/day — verify current terms |
| Stripe | Usage | Processing fees; live charging off until policies set |
| RON provider | Usage-based target | Proof NST evaluate first; no API subscription at launch |
| Domain / contingency | ~$5 | Backup, tax, amortizations |

## This pass

- No paid RON API, SMS, DocuSign, or scheduling SaaS subscribed by the codebase
- Docker kept secondary; PM2 avoids container overhead if preferred operationally

## Open owner checks

- Actual Hostinger renewal + resources
- Whether $50 includes usage charges
- Supabase Free vs Pro for go-live reliability
