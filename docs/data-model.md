# ProvenPaper Data Model

## Principles

- One shared `resources` calendar for all service types
- Holds and confirmed occupancy in `reservations` with exclusion constraints
- Explicit appointment status transitions + `appointment_events` audit
- Marketing consent separate from booking contacts
- RON provider URLs restricted; encrypt at rest when stored (Milestone D)

## Core tables

| Table | Purpose |
| --- | --- |
| `profiles` | Auth-linked user profile |
| `staff_roles` | owner / staff flags |
| `contacts` | People (bookers, signers) |
| `contact_channels` | email/phone channels |
| `inquiries` | Pre-booking interest records |
| `services` | mobile, online, loan, care |
| `service_prices` | Act fees / quote-required flags |
| `service_zones` | Eligible cities/areas |
| `resources` | Single notary resource at launch |
| `availability_rules` | Weekly hours |
| `availability_exceptions` | Holidays / overrides |
| `reservations` | Holds + confirmed blocks (half-open UTC) |
| `appointments` | Customer-facing appointment entity |
| `appointment_participants` | Roles on an appointment |
| `appointment_events` | Status/audit trail |
| `quotes` / `quote_items` | Itemized quotes |
| `payments` / `refunds` | Stripe evidence (live charge gated) |
| `ron_sessions` | RON readiness records (gated) |
| `provider_transaction_references` | Manual provider refs |
| `participant_access_grants` | Secure customer links |
| `marketing_subscriptions` | List membership |
| `consent_events` | Versioned consent audit |
| `suppression_entries` | Do-not-mail |
| `notification_jobs` / `notification_deliveries` | Durable email |
| `audit_events` | Security/ops audit |
| `business_settings` | Feature flags and config |
| `reschedule_requests` | Customer/owner time-change audit |
| `business_accounts` / `business_account_members` | B2B portal architecture (flagged off) |

## Reservation states

`hold` (expires), `confirmed`, `released`, `cancelled`

## Appointment statuses

`requested` → `awaiting_review` → `awaiting_payment` → `confirmed` → `completed`  
Also: `quote_sent`, `awaiting_acceptance`, `in_progress`, `cancelled`, `no_show`, `expired`, `declined`

Customer reschedule of a confirmed time drops the appointment to `awaiting_review` and places a **hold** (never self-confirmed).

## RLS summary

- Customers see only their contacts/appointments via grants
- Owners (staff_roles) full operational access
- Service role bypasses RLS for trusted server jobs only
