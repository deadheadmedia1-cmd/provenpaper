# ProvenPaper.com — Cursor Production Handoff

Version 1.2 • October 20, 2026 • Consolidated launch specification

## Start here: instructions for Cursor

Act as the senior engineer advancing the supplied ProvenPaper Next.js project into an operational notary business platform. Read this entire brief and the source README before changing code. Preserve the approved landing page and extend its components. Implement the launch scope below in reviewable milestones.

This document consolidates the earlier v1.0 production brief and v1.1 addendum. Its budget, hosted RON workflow, manual provider coordination, and phased document handling supersede earlier assumptions that a paid RON API, embedded room, or custom document repository must ship at launch. Carry the original security and recordkeeping requirements through every phase.

Attach `Provenpaper-Nextjs-Hostinger.zip` alongside this document. Extract its `provenpaper/` source into the working repository. The generated static website is a reference artifact, not the application's backend.

First audit the repository, write the implementation plan, establish visual baselines, and begin independent foundation work. No provider has been purchased or selected by this brief. Do not activate subscriptions, charge customers, or enable production RON merely because configuration placeholders exist.

## 1. Confirmed context and product direction

- Brand/domain: ProvenPaper / provenpaper.com. Existing source uses `Provenpaper`; preserve the approved logo treatment and centralize naming rather than inconsistently changing capitalization across the UI.
- Business: Orlando/Central Florida mobile notary, remote online notarization, loan signing, and hospital/senior facility visits.
- Owner: Damian Thomas, a commissioned Florida notary by his report.
- RON status: education/course assessment underway; RON registration not yet active; no provider selected. Do not describe an application as approved or pending submission unless verified.
- Fixed monthly operating software budget: **$50 maximum before bookings become consistent**.
- Recommended launch experience: ProvenPaper booking and preparation followed by a secure, provider-hosted RON session conducted by Damian. Fully embedded video is a later option.
- Operating model: one notary and one shared resource calendar at launch. Make the data model extensible without building a marketplace.

Treat $50 as the proposed recurring subscription/operating overhead limit. Track usage-based RON charges, payment processing, taxes, annual renewals, regulatory costs, and development tools separately and visibly. This is a planning interpretation, not authorization to hide them outside the owner's cash budget. If $50 includes all usage charges too, apply a transaction spending limit and recalculate before committing to service costs.

## 2. Launch decisions and commercial checks

### RON provider

Evaluate **Proof's independent Notary-Sourced Transaction (NST) account first**, then BlueNotary's independent-notary hosted workflow as an alternative. This replaces the earlier API-first preference for BlueNotary. The change follows from the $50 cap and hosted launch architecture, not a conclusion that one provider is universally superior.

Proof's current NST documentation supports Florida notaries serving their own clients and describes transaction creation, customer links, platform training, and a meeting simulator. Its fee page lists $10 per transaction including the first seal, $3 per additional seal, and $7.50 per on-demand witness [S1–S3]. Do not apply Proof's $199 Business Pro+ API plan to an NST account, or assume the NST account includes API access. Confirm current subscription/minimum charges, independent Florida eligibility, account capabilities, and payment collection in writing before enrollment.

BlueNotary is an alternative, not a quoted purchase. Official pages inspected on October 20 conflict: an older notary fee schedule lists a $5 first-seal cost for private billing, while a newer billing article lists $10 and different extras [S4–S5]. Do not advertise old $2/$3/$5 session economics or promise an unverified $27 all-inclusive plan. Confirm the actual independent-notary subscription, transaction fees, billing controls, and retention terms. API access is a separate commercial question [S6].

For either provider, confirm Damian personally conducts invited sessions; no unapproved outside-notary overflow; customer and notary device support; required identity/signature/seal/journal/recording capabilities; data access and exit terms; and all charges for failures, retries, witnesses, and multiple signers. A self-certification or marketing claim is not state endorsement.

### Electronic signatures

Use the selected RON provider's supported signing and sealing workflow. Standalone DocuSign eSignature is deferred until a specific non-notarized agreement workflow justifies it. DocuSign offers both embedded eSignature and a separate Notary product/API [S7–S8]; ordinary eSignature is not the full RON process. Never insert an unrelated signing step that undermines witnessing or recording.

### Budget envelope — planning ceilings, not vendor quotations

| Item | Monthly planning treatment |
| --- | --- |
| RON fixed subscription | Target $0 through a verified usage-based independent account; current terms must confirm |
| Supabase database/Auth | Pro starts at $25; identify actual dedicated-project/organization cost |
| Hostinger application hosting | Allocate up to $20; replace with actual recurring/renewal cost and resource capacity |
| Transactional email | Target $0 at low volume within a verified free allowance |
| Domain/backup/tax contingency | Remaining $5 planning allowance; replace with actual amortized costs |
| Paid scheduling license, DocuSign, RON API, SMS | $0 at launch; not subscribed |

The example $25 + $20 + $5 = $50 only fits if the actual costs and provider terms fit. Existing VPS hosting is not free; record both existing shared cost and incremental cost. Count backup storage, renewal prices, taxes, and paid project add-ons. Flag any excess rather than declaring the plan affordable by omission.

Supabase Free is suitable for development; its published inactivity pausing and limited included recovery features require an explicit reliability/recovery decision before taking live bookings. Pro starts at $25 and includes short-term database backups, which are not a ten-year notarial archive [S9]. Do not use shared FinalExam Pro tables or credentials to avoid a separate project bill. A separate project in an existing paid organization still has actual compute costs to verify.

Resend currently lists a free transactional allowance of 3,000 emails/month and 100/day [S10]. Verify current terms; enforce quotas, show failed deliveries, and keep marketing sends from consuming capacity needed for bookings. No dedicated IP, paid email automation suite, or paid campaign builder is required at launch.

## 3. Source-grounded design and functional baseline

The original ZIP was inspected for this handoff. No application code was changed and no new build/browser test is claimed by this document.

Source ZIP SHA-256:
`bd3df9f12e8ea76a9b184c47d77922308a2bac6c2a35c07956b832eba81149c5`

Reference preview: https://provenpaper.damianthevideographe.chatgpt.site

The preview may be private. The source ZIP remains available for local inspection if a developer cannot open the preview.

### Exact starting tokens

These values are read from `provenpaper/src/app/globals.css`; use them rather than substituting a generic navy/gold theme.

| Token | Existing value |
| --- | --- |
| Navy | `#102832` |
| Deep navy | `#0c202a` |
| Gold | `#c5a171` |
| Light gold | `#e4ceb0` |
| Ink | `#18313b` |
| Muted | `#647074` |
| Paper | `#f8f7f3` |
| Line | `#e2e4df` |
| Serif | Georgia, Times New Roman, serif |
| Sans | Arial, Helvetica, sans-serif |

The base source uses 15px body text, line-height 1.6, a 1240px maximum container with responsive gutters, and 104px base section padding. These are baseline values, not commands to override later responsive rules. Preserve the complete stylesheet, including its existing readability adjustments and reduced-motion rules. Audit the full cascade.

Existing breakpoints include 1500px, 1190px, 940px, 740px, and 380px. Establish comparisons at 390px, 820px, and 1440px; include narrow-device and keyboard checks. Extract exact borders, shadows, typography scales, spacing, and motion from the remaining source.

### Existing components and page order

`LandingPage.tsx` composes Header → Hero → values band → Features → HowItWorks → Pricing → Testimonials → ServiceArea → FAQ → Footer. It also includes the mobile Call/Book bar and dynamically loaded BookingModal and PrivacyModal. Preserve this order and the approved composition unless a concrete production requirement warrants a documented adjustment.

Use the existing Hero, FloridaMap, Features, Pricing, ServiceArea, FAQ, Header, Footer, Icon, and modal components. The map is local vector artwork with selectable city markers; this design requires no paid map API. The source uses local/system fonts and local graphics.

`site-config.ts` currently defines services `mobile`, `online`, `loan`, and `care`. Listed service areas are Orlando, Winter Park, Lake Mary, Kissimmee, Winter Garden, and Oviedo. These are prototype configuration values; owner confirmation is still required for actual coverage, hours, and travel rates.

`LandingPage.tsx` holds a shared appointment object containing service, city, date, time, and act count. Service CTA selections and service-area selection feed that state. Preserve selection continuity when connecting the backend.

`BookingModal.tsx` currently offers fixed preference times, a per-act estimate, and a TENTATIVE `.ics` download. It does not reserve a slot, collect contact details, store documents, or send a request. When `NEXT_PUBLIC_BOOKING_URL` is configured, it navigates to that URL; the README explicitly states that preferences are not transferred to a provider.

`next.config.ts` uses standalone output only when `DEPLOY_TARGET=standalone`; otherwise it exports static files. Production booking needs the server-capable build. Do not deploy only the static export and imply the database operations are present.

### Interaction contract

| Existing area | Production extension |
| --- | --- |
| Hero/service CTA | Keep composition and selected service; enter the real booking flow |
| City markers and chips | Keep synchronized selection; validate actual service eligibility server-side |
| Preferred date/time | Fetch real availability; show requests and confirmations accurately |
| Booking modal | Preserve styling, focus behavior, and selection continuity; add contact verification and server persistence |
| Fee estimate | Use approved, itemized quotes; clearly distinguish an estimate and final accepted total |
| Calendar file | Export persisted appointment data with the correct confirmation status |
| Header/mobile Call | Use the real verified number; remove the placeholder before public launch |
| FAQ/privacy | Preserve interactions; update content to actual operating policies |
| Testimonials | Replace samples with verified reviews or remove unsupported rating claims |
| New customer/admin pages | Derive reusable forms, cards, tables, and status badges from the same tokens |

Inventory hover, focus, selected, loading, error, empty, disabled, and success states. Maintain touch targets, accessibility, reduced motion, and mobile readability. Preserve the landing page's editorial feel without forcing its decorative composition into every administration screen.

## 4. What ships at launch

1. The approved landing page connected to real service inquiries and appointment booking.
2. Owner-controlled availability and a unified calendar for all service types.
3. Contact/inquiry records and a searchable appointment history.
4. Separate voluntary mailing-list signup with consent, confirmation, and unsubscribe.
5. Customer appointment access, preparation instructions, and a secure route into the chosen provider's transaction.
6. A practical owner dashboard for requests, appointments, quotes, provider preparation, and follow-up.
7. Transactional email, honest status handling, and recovery procedures.
8. Actual hosted RON service once legal and provider readiness are verified. Manual provider coordination is allowed at launch; fake API automation is not.

Defer embedded RON video, commercial RON API access, standalone DocuSign, SMS, paid calendar services, mass campaign composition, advanced routing, multi-notary dispatch, and copying RON identity evidence/recordings into a new custom document repository.

## 5. Architecture and roles

Use the supplied Next.js/React/TypeScript/Tailwind source, a dedicated Supabase project for PostgreSQL/Auth, and private Storage only where the current milestone actually needs files. Keep domain modules separate within one application; no unnecessary microservices or Redis dependency.

Use server-side routes/actions for trusted writes, time reservations, access links, quote calculation, and owner operations. Apply row-level security on exposed tables. Keep secrets and service-role access server-side. Preserve the source lockfile; make upgrades only for demonstrated compatibility/security needs.

Initial roles: customer and owner/notary; restricted operations staff only if required. Enforce owner MFA. A booking requester, signer, witness, paying business, and scheduler may be different people. Use explicit appointment and document access grants. Matching an unverified email is not authorization.

Reuse existing VPS infrastructure only after checking resources, isolation, renewal cost, backups, and port availability. The supplied README proposes localhost port 3008; confirm it is free and use a dedicated Nginx server block and certificate. Preserve all other hosted products and databases.

## 6. Real appointment calendar

The ProvenPaper database is the source of truth for bookings. Provider scheduling labels or downloaded files do not establish a reservation.

Support service durations, business hours, manual time blocks, minimum notice, booking horizon, holidays, cancellation/rescheduling, travel and preparation buffers, and owner-entered phone bookings. The owner confirms workable hours; never promise 24/7 availability by default.

One resource calendar must include online appointments, mobile visits, and their occupied buffers. Use PostgreSQL to prevent overlaps, not a browser-only check. Prefer one reservations table for holds and confirmed occupancy with constrained time ranges. Explicitly expire holds under transaction control before reallocating time. Test concurrent requests and half-open interval boundaries.

Store UTC instants and display America/New_York and the customer's timezone unambiguously. Use timezone-aware conversion and test daylight-saving changes. Native calendar management is included; external calendar synchronization is later. Until synchronization exists, the owner must block personal commitments manually.

Flow: service → minimal intake/location → available time → price or quote request → verified contact → required review/payment → actual confirmation. Use statuses such as requested, awaiting_review, awaiting_payment, confirmed, cancelled, completed, and no_show. Slot-hold state remains separate from appointment state.

Do not label a tentative request confirmed. Confirm only after required eligibility, quote, and resource checks. Handle uncertain mobile travel conservatively through owner review.

## 7. Hosted RON operating workflow

### Launch: manual coordination with private links

1. Customer books through ProvenPaper and receives appointment preparation instructions.
2. Owner reviews the service and document/witness requirements.
3. Owner creates the transaction in the selected provider's supported dashboard and assigns it to his own notary account.
4. Owner records the provider, transaction reference, and private participant-access information in the restricted appointment record. Follow provider permissions and terms for distributing links; let provider invitations deliver them where required.
5. Verified customers see an appointment-specific action such as **Open secure signing room** with the actual provider identified. Explain that Damian of ProvenPaper conducts the session.
6. Identity checks, document upload, signing, sealing, required recording, and journal occur in the provider's official workflow.
7. Owner reconciles the result and records actual status, provider reference, supporting artifact availability, and source of confirmation.
8. Deliver final documents through the provider's supported secure mechanism. Use ProvenPaper for customer follow-up and receipts as appropriate.

Never expose private transaction links on public pages or in analytics. Validate provider domains/URLs, encrypt sensitive link values at rest where appropriate, and authorize each participant before displaying access. A general business upload link is not the same as a private appointment session link. Do not prefill sensitive data into unverified query parameters.

Opening the provider room in a new tab may preserve the preparation page and help on mobile, but test the chosen provider's documented browser requirements. Include a clear return/help path. Do not iframe an unsupported room, scrape a dashboard, collect the provider password, or invent an API.

The portal may time-limit its own join action, but must not claim that an already-issued provider URL expires or enforces appointment timing unless the provider actually supports that. Provider schedule displays may not lock access; verify its controls.

### Status integrity and interruption

Manual coordination means status is not automatically synchronized. Label owner-entered updates and store who updated them, when, and what evidence was checked. Separate appointment, payment, notarization-performed, records-processing, and delivery status. A redirect, opened link, paid invoice, or ended video call does not prove completion.

Handle failed identity checks, unavailable witnesses, unsupported documents, device failures, disconnections, interrupted recording, missing artifacts, and outages. No customer identity bypass. Only the notary determines willingness, capacity, and whether to proceed. Route special witnessing, estate, electronic-will, and unsupported categories to review until their specific requirements are implemented and verified.

### Later API adapter

Keep a narrow provider boundary so transaction creation, authorized participant access, verified events, reconciliation, and artifact lookup can be added later without rebuilding booking or contact management. Do not spend the initial phase implementing an unpurchased provider API. Require an evidenced commercial case and supported APIs before making synchronization automatic.

## 8. Notary readiness and official records

Track education completion, provider contract, state registration verification, commission/registration expiry, required bond/insurance, provider onboarding, and credential readiness separately. Florida's guidance requires a provider contract before the RON application; coordinate with provider pre-registration support rather than assuming its notary approval comes first [S11]. State registration and provider account activation are distinct. Check both before enabling live RON at the server.

The official journal and recording have applicable minimum ten-year retention requirements under section 117.245 [S12]. Write a responsibility matrix for journal custody, recording custody, journal backup, authorized retrieval, long-term access, account termination, and vendor closure. Verify the provider's contract and export procedures; do not treat a generic database backup as the complete notarial recordkeeping system.

Do not copy identification images, KBA answers, notary private keys, seal credentials, journals, or raw recordings into general CRM notes. Phase one minimizes duplicate sensitive data by using provider custody and authorized delivery. Required journal backup and custody duties still need a verified operational solution; provider-hosted service does not erase the notary's responsibilities.

## 9. Contacts, inquiries, and mailing-list consent

Persist minimal contact details, communication preferences, service interest, necessary address, inquiry source, appointment relationships, and operational notes. Verify ownership before merging records or exposing appointment history. Limit facility intake to logistics; no unnecessary medical detail.

Build newsletter signup as an independent opt-in. Use an unchecked optional box, consent text/version/source/time, a confirmation flow, suppression lists, and unsubscribe without login. Booking remains available without marketing consent. Do not harvest RON identity information, document contents, witness details, or official records into marketing. Follow section 117.295 information-use restrictions and current commercial email requirements [S13–S14].

Launch with consent capture, preference management, and a consent-filtered export/provider adapter. Defer paid campaign tools. Respect suppression during imports, exports, and subsequent sends. Transactional reminders remain separate from promotional messages.

## 10. Data model and access

Create versioned migrations, foreign keys, constraints, indexes, and tested permissions. Suggested launch entities:

- profiles, staff_roles, notary_credentials
- contacts, contact_channels, inquiries
- services, service_prices, service_zones
- resources, availability_rules, availability_exceptions, reservations
- appointments, appointment_participants, appointment_events
- quotes, quote_items, payments, refunds
- ron_sessions, provider_transaction_references, participant_access_grants
- marketing_subscriptions, consent_events, suppression_entries
- notification_jobs, notification_deliveries, audit_events, business_settings

Add documents/document_access_grants and provider_events only when the corresponding capabilities ship. Restrict provider URLs and credentials beyond ordinary contact access. Maintain explicit state transitions and an audit trail. Do not conflate paying, signing, notarizing, or delivering.

Privacy deletion must respect record categories, retention, and legal holds. No uncontrolled cascade that deletes required notarial records when a customer closes an account. Keep ProvenPaper isolated from FinalExam Pro even if hosting or billing organizations are shared.

## 11. Pricing, collection, and notifications

Use approved itemized quotes and price snapshots. Distinguish notarial acts, provider charges, travel, printing, witness services, and other services. Verify current statutory caps, exceptions, and permitted charges rather than applying a single total to every service [S15–S16]. Owner rates, refund policy, deposits, cancellation terms, loan-signing scope, and travel charges remain unapproved.

Choose one customer collection workflow per transaction. A provider charge plus a ProvenPaper Stripe charge must not duplicate payment for the same service. Proof payment options depend on account capacity; Florida support documentation should be confirmed for an NST-only versus ODN/NST account. Do not infer universal in-platform payout availability from another account type.

An approved Stripe invoice/payment-link flow can be the initial collection path; maintain real payment evidence and do not infer payment from a browser return. If automated Stripe webhooks ship, verify signatures, preserve raw payload requirements, process idempotently, and reconcile delayed events. A late payment must not steal a newly occupied time slot. Keep live charging disabled until rates and policies are set.

Use durable notification jobs for requests, confirmations, preparation, reminders, changes, cancellations, room access where permitted, delivery notifications, and receipts. Cancel outdated reminders after changes. Show failures and retries to the owner. Authenticate the sending domain and enforce quota limits. No sensitive document attachments in routine email and no marketing tracking on private appointment/session links.

## 12. Security, reliability, and recovery

Require server-side authorization, RLS, protected owner roles/MFA, rate limits, validated input, secure expiring appointment access, secret isolation, and redacted logs. Use private storage and short-lived authorized links when uploads are added; include file-type/size validation and malware scanning or quarantine. At launch use the RON provider's secure document upload path whenever possible.

Test cross-customer and cross-participant access; a booking family member should not automatically see a signer's final document. Never store business secrets in NEXT_PUBLIC variables. Keep production/staging separated and avoid indexing customer/admin pages. Preserve existing products, DNS, reverse proxies, certificates, and databases.

Implement encrypted recoverable backups for booking/customer data, retention and deletion policies, a restore drill, operational monitoring, and notification-failure alerts. Record responsibility and recovery steps. Free development tiers or backups on the same failed server are not a substitute for a verified recovery plan.

## 13. Competitive service requirements

Aim to outperform local alternatives on measurable service quality: accurate availability, fast responses within posted hours, clear accepted totals, calm preparation, reliable session access, careful execution, and helpful follow-up. An embedded room is an implementation choice, not a demonstrated conversion advantage.

Recommended initial internal targets, subject to owner availability: acknowledge inquiries within 30 minutes during posted hours; review appointment requirements before confirming; send device/ID/witness preparation; start on time or proactively notify; make final-document access clear; request reviews consistently without filtering by sentiment or implying a positive review is required.

Track inquiry-to-booking conversion, response time, inquiry source, no-shows, preparation failures, platform interruptions, repeat customers, provider expense, and contribution per job. Keep analytics free of document and identity details. Do not promise superiority, instant availability, verified ratings, or 24/7 personal service without evidence.

Contribution tracking should subtract provider charges, payment fees, travel, and other direct job costs before treating the remainder as available for labor/overhead. For illustration, a $25 customer payment less a $10 provider fee leaves $15 before other costs; this is not net profit or a locked retail price.

## 14. Implementation milestones and acceptance

**A — Audit and visual preservation.** Read source/README/lockfile, capture baselines, inventory interactions, extract tokens, identify preview behavior. Deliver implementation audit and cost ledger. Documentation inspection here does not replace the developer's browser audit.

**B — Database and real booking.** Implement auth/roles, availability, reservations, inquiries, contacts, owner calendar, manual blocks, and appointment access. Replace hardcoded preference slots with availability. Test two simultaneous requests, mobile/online overlap with buffers, expiry, rescheduling, cancellation, DST, and verified-contact permissions.

**C — Communication and consent.** Implement durable transactional email, preparation, reminders, subscription consent/confirmation/unsubscribe, suppression, and owner delivery-error visibility. Test a booking without marketing permission and an unsubscribe affecting the next send.

**D — Live hosted RON.** Complete legal/provider onboarding outside code, practice in the supported simulator/test process, and implement owner-managed transaction references/private access. Test customer access, device support, failure paths, own-notary assignment, manual reconciliation, secure document retrieval, custody, and billing. No simulated session may be reported as live.

**E — Controlled production release.** Approve pricing/policies, replace phone/reviews/credential placeholders, verify actual costs, rehearse deploy/restore/rollback, and perform a controlled end-to-end real transaction when authorized and ready. Keep RON unavailable if its gates fail; eligible mobile operations can proceed independently.

**F — Revenue-supported automation.** Measure manual work and error rate, obtain actual API quotes, and add only capabilities whose business benefit justifies their subscription and integration cost. Upgrade database/email resources before exhausting capacity. Do not migrate away from adequate provider custody merely to make the website appear more custom.

Core security tests: unauthorized customers/staff cannot access others' records or session links; forged/duplicate events cannot create false status; failed ID cannot be bypassed; interrupted sessions remain accurately represented; one customer collection per invoice; sensitive logs remain redacted; recovery retrieves actual data. Browser checks cover phone, tablet, desktop, keyboard use, and visual parity.

## 15. Production delivery and business dependencies

Deliver code, SQL migrations, .env.example without secrets, deployment/worker configuration, rollback/restore instructions, meaningful automated tests, visual comparisons, setup steps, and a candid completed/pending report. Use a clearly designated Docker or PM2 primary deployment path with HTTPS reverse proxy and health checks. Do not redeploy unrelated sites. Source already supports build:vps; inspect and preserve its intended standalone asset handling.

Owner must supply/verify: current commission and RON readiness, provider contract/account terms, actual operating budget inclusions, hosting renewal/resource details, live phone/email, hours/service zones, rates and policies, supported document categories, business mailing address, and genuine reviews. Continue work independent of those details. No paid enrollment, provider message, production deployment, or customer charge is performed by generating this handoff.

Create docs/production-prd.md, implementation-audit.md, design-system.md, interaction-contract.md, architecture.md, data-model.md, operating-costs.md, ron-provider-decision.md, and launch-checklist.md in the development repository. Keep this consolidated version as the starting product authority and resolve changes explicitly.

## 16. Official source register

Checked October 20, 2026; verify again during implementation and before purchase/launch. Legal obligations, provider capabilities, provisional price observations, and product recommendations are different categories. Prices are not guaranteed quotations. Do not rely on promotional snippets when current account terms differ.

- S1 — Proof NST overview/Florida eligibility/hosted operating model: https://support.proof.com/hc/en-us/articles/6190767807127-Notary-Sourced-Transactions-NST-Overview
- S2 — Proof NST fees: https://support.proof.com/hc/en-us/articles/19239738708375-Fees-for-Notary-Sourced-Transactions
- S3 — Proof NST account creation: https://support.proof.com/hc/en-us/articles/35549332867863-Create-a-Notary-Sourced-Transaction-Account
- S4 — BlueNotary newer client-billing article: https://help.bluenotary.us/en/article/notary-billing-your-customer-esxqnd/
- S5 — BlueNotary older conflicting notary fee schedule: https://help.bluenotary.us/en/article/notary-fee-schedule-ttqhk4/
- S6 — BlueNotary API/webhooks commercial capability: https://help.bluenotary.us/en/article/api-webhooks-for-your-business-workflows-1cc1e21/
- S7 — DocuSign embedded signing: https://developers.docusign.com/docs/esign-rest-api/esign101/concepts/embedding/embedded-signing/
- S8 — DocuSign Notary offering: https://www.docusign.com/products/notary
- S9 — Supabase pricing, free-plan pause, and paid backups: https://supabase.com/pricing
- S10 — Resend pricing/limits: https://resend.com/pricing
- S11 — Florida DOS RON process/provider contracting: https://dos.fl.gov/sunbiz/other-services/notaries/remote-online-notary-public/
- S12 — Journal/recording obligations: https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.245.html
- S13 — Standards/provider information restrictions: https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.295.html
- S14 — Commercial email guidance: https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
- S15 — In-person duties/fees/advertising: https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.05.html
- S16 — Online fees: https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.275.html
- S17 — Online procedures: https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/Sections/0117.265.html
- S18 — Florida RON rules: https://www.flrules.org/gateway/ChapterHome.asp?Chapter=1N-7
- S19 — Proof business API pricing, separate from independent NST: https://www.proof.com/pricing

## 17. Validation of this handoff

This is a planning and source-inspection deliverable. Original ZIP contents, named component paths, stylesheet tokens, service configuration, build-output switch, and preview booking behavior were inspected. No production application changes, provider enrollment, new application build/browser validation, live RON, or Hostinger deployment was performed for this version. The developer must run the implementation checks specified above.
