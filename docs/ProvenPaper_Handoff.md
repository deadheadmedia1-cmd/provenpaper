# **ProvenPaper.com — Production Development Handoff**

Version 1.0 | October 20, 2026

Act as the senior full-stack engineer responsible for advancing ProvenPaper from its existing website concept into a working notary service platform.

Use the supplied PRD and as the starting materials. Audit the actual repository before making implementation decisions.

## **1\. Objective and priorities**

ProvenPaper is an Orlando, Florida business offering:

* Mobile notary appointments.  
* Remote Online Notarization conducted by the business owner.  
* Loan signing appointments.  
* Hospital and senior facility visits.

Build the operational platform behind the existing design:

1. A real appointment booking system and owner-managed calendar.  
2. A client and inquiry database.  
3. A separately consented mailing list.  
4. Secure customer and notary portals.  
5. A working RON session workflow through a suitable technology provider.  
6. Notifications, document handling, and payment capabilities.  
7. Reliable deployment to a Hostinger VPS.

Preserve the approved premium navy, white, and gold/copper identity, typography, service presentation, responsive layouts, and Central Florida visual direction. Extend the existing components and design system.

The existing prototype is a visual and interaction reference. Confirm which features are previews before treating them as implemented.

## **2\. Begin with a repository audit**

Before implementation:

* Read the supplied PRD, README, deployment instructions, package manifest, and lockfile.  
* Inspect the booking widget, calendar export, service catalog, pricing configuration, forms, and navigation.  
* Identify working functionality, temporary behavior, missing integrations, and security gaps.  
* Check whether Next.js currently uses static export.  
* Record the existing design tokens and reusable components.  
* Establish baseline desktop and mobile screenshots.

Create:

* docs/implementation-audit.md  
* docs/production-prd.md  
* docs/architecture.md  
* docs/data-model.md  
* docs/ron-provider-decision.md  
* docs/launch-checklist.md

Then implement in milestones. Continue independently on work that does not depend on missing business details.

## **3\. Recommended architecture**

Use a modular application rather than introducing unnecessary services.

* Next.js, React, TypeScript, and Tailwind CSS.  
* Supabase PostgreSQL, Auth, and private Storage.  
* Server-side routes/actions for sensitive operations.  
* Stripe for service payments and invoices when payment policies are configured.  
* A transactional email provider behind an adapter.  
* A RON provider behind a separate adapter.  
* Durable database-backed jobs for notifications and reconciliation.  
* Hostinger VPS with HTTPS, a reverse proxy, and a documented production runtime.

Retain compatible dependencies where practical. Check current official documentation before upgrading, and commit the lockfile.

Keep ProvenPaper’s data and credentials separate from FinalExam Pro and other businesses.

For the full platform, use a server-capable Next.js deployment. If the current app uses output: export, migrate deliberately and preserve the marketing page’s appearance.

## **4\. Product areas and roles**

Public website:

* Existing landing page and service pages.  
* Book an appointment.  
* Request a quote.  
* Contact form.  
* Newsletter subscription.  
* Pricing, privacy, terms, and cancellation information.

Customer portal:

* Upcoming and past appointments.  
* Appointment details and preparation instructions.  
* Secure document submission.  
* RON preparation and session entry.  
* Rescheduling or cancellation where permitted.  
* Final documents and receipts.

Owner/notary dashboard:

* Today’s appointments and pending requests.  
* Calendar and availability.  
* Clients and inquiries.  
* Quotes and payments.  
* RON readiness and session controls.  
* Document access and delivery status.  
* Notification failures and operational alerts.  
* Business settings and mailing-list management.

Initial roles:

* Customer.  
* Owner/notary.  
* Restricted operations staff, only if needed.

Staff permissions must be explicit. A scheduling assistant should not automatically receive access to identity evidence, recordings, or notarized documents.

Require MFA for the owner and sensitive administrative access.

## **5\. Build our own appointment calendar**

The booking database is the source of truth. Calendar downloads are an additional convenience.

Support:

* Service-specific durations.  
* Weekly availability.  
* Days off, holidays, and manual blocks.  
* Minimum notice and booking horizon.  
* Preparation and travel buffers.  
* Manual appointments and phone bookings.  
* Rescheduling, cancellation, and no-show handling.  
* Owner approval for services requiring review.

Start with one notary resource, while keeping the schema capable of supporting additional notaries later.

All service types share the same resource calendar. A mobile visit, its travel time, and an online appointment must compete for the same availability.

Use America/New\_York as the business timezone. Store timestamps in UTC and display appointment timezone clearly to customers.

Prevent conflicting bookings in PostgreSQL, not just in the browser.

Use one reservation mechanism for temporary holds and confirmed appointments. Enforce non-overlapping occupied time ranges, including buffers. Expire holds explicitly before reallocating their time.

Booking flow:

1. Select service.  
2. Enter location or remote-session information.  
3. Supply minimal intake details.  
4. Select an available time.  
5. Review itemized pricing or submit a quote request.  
6. Verify contact details.  
7. Complete any required payment or owner review.  
8. Receive the appropriate confirmation.

Use precise customer statuses:

* Request received.  
* Awaiting review.  
* Awaiting payment.  
* Confirmed.  
* Rescheduled.  
* Cancelled.  
* Completed.  
* No-show.

Do not present a request or temporary hold as a confirmed appointment.

For mobile appointments, begin with configurable service zones and conservative travel buffers. Send uncertain addresses or travel requirements to owner review.

External calendar synchronization can follow later. Include a reminder that personal commitments must be entered as blocks until synchronization exists.

## **6\. Client database and contact management**

Separate the person requesting an appointment from the people signing documents. A family member or title company may book for someone else.

Capture only information needed for the service:

* Contact name.  
* Email and telephone.  
* Company, if applicable.  
* Preferred communication channel.  
* Service interest and appointment history.  
* Service address where needed.  
* Inquiry source.  
* Operational notes.  
* Communication and marketing preferences.

Use controlled tags and searchable appointment history.

Protect against duplicate submissions and accidental contact merges. An unverified form submission must never expose or overwrite an existing customer’s private information.

Do not use general notes for Social Security numbers, identification images, medical details, or credential-analysis answers.

Hospital intake should gather logistics such as facility access, appointment contact, and witness arrangements. Capacity and willingness decisions remain with the notary.

## **7\. Mailing list and consent**

Build a newsletter subscription workflow independent of RON identity verification.

Requirements:

* Public signup form.  
* Optional, unchecked marketing consent.  
* No requirement to subscribe in order to book.  
* Consent wording/version, source, timestamp, and confirmation history.  
* Double opt-in as the initial product policy.  
* Unsubscribe without requiring a login.  
* Immediate suppression from future campaigns.  
* Bounce and complaint suppression.  
* Separate transactional and marketing preferences.

Never populate the mailing list from identity-check results, document contents, journal entries, recordings, or witness details.

A customer’s appointment record does not automatically establish marketing permission.

Start with subscription management, consent evidence, and consent-filtered export or provider synchronization. Add campaign composition after these foundations work.

Keep marketing messages out of appointment confirmations unless reviewed for the appropriate messaging requirements.

## **8\. RON meeting and transaction module**

The owner must be able to conduct notarizations through the selected provider. Confirm this before implementing an integration.

A provider that only sends customers to an unrelated notary network does not satisfy this requirement.

### **Provider selection**

Document evidence for:

* Support for Florida online notarizations.  
* The owner bringing their own customers and acting as notary.  
* Current Florida provider self-certification and applicable requirements.  
* Credential analysis and identity proofing.  
* Electronic signatures, certificates, and tamper-evident sealing.  
* Required journal and recording capabilities.  
* Recording retention, access, export, and business-continuity arrangements.  
* Witness support.  
* Supported browsers and mobile devices.  
* Actual API, webhook, hosted-session, and embedding capabilities.  
* Contract terms, costs, account eligibility, and production access.

State self-certification must not be presented as a government endorsement.

Do not invent API endpoints or assume an iframe is supported. Verify official provider documentation and the purchased account’s capabilities.

### **Integration approach**

ProvenPaper owns:

* Booking and customer relationships.  
* Appointment management.  
* Session preparation.  
* Authorized participant access.  
* Session status presentation.  
* Secure delivery and operational follow-up.

The selected provider supplies the verified RON transaction capabilities.

Use an embedded experience only where officially supported. Otherwise use an authenticated, provider-hosted session launched from ProvenPaper, with a clear return path.

### **Customer experience**

* Appointment-specific preparation checklist.  
* Device, microphone, camera, and browser readiness guidance.  
* Secure document submission.  
* Identification instructions.  
* Required disclosures and consent.  
* Identity verification.  
* Waiting-room or session-ready state.  
* Authorized entry to the notary session.  
* Document signing and notarization.  
* Processing status.  
* Secure final document delivery.

### **Notary experience**

* Appointment and participant review.  
* Verified identity-check results.  
* Document and witness readiness.  
* Confirmation of required location and eligibility.  
* Start/join session controls.  
* Provider-supported signing and sealing.  
* Ability to pause, decline, or stop.  
* Completion and evidence-status review.

Do not substitute a generic video room or ordinary e-signature feature for the complete RON process.

Keep official identity verification and required recording within the verified provider workflow. Avoid creating a separate unrecorded signing step.

### **Failure handling**

Handle:

* Failed or unavailable identity verification.  
* Unsupported documents or participants.  
* Missing witnesses.  
* Camera or microphone problems.  
* Disconnection during signing.  
* Recording failure.  
* Provider outages.  
* Delayed artifacts or webhooks.  
* Interrupted sessions and permitted retries.

An identity failure must not offer a customer-facing bypass.

A browser redirect or closed video window is insufficient evidence of completion. Derive transaction status from verified provider events and authenticated reconciliation.

Track “notarization performed,” “records processing,” and “delivery complete” separately where needed.

The notary retains professional judgment. Software must not automatically certify capacity, willingness, or legal suitability.

### **Records and retention**

Create a written responsibility matrix for:

* Official electronic journal.  
* Required audiovisual recording.  
* Executed documents.  
* Supporting audit records.  
* Backup and recovery.  
* Authorized access and export.  
* Provider closure or account termination.

Implement the applicable minimum 10-year journal and recording retention requirement. Confirm who is responsible for each record and how continued access is funded and maintained.

Do not treat ordinary database backups as the complete retention strategy.

Keep seal and signing credentials within the provider’s protected notary workflow.

Route electronic wills, sensitive estate documents, special witnessing situations, and unsupported transactions to manual review until their specific workflows are implemented and verified.

## **9\. Database foundation**

Create versioned migrations, relationships, constraints, indexes, and access policies.

Suggested entities:

* profiles, staff\_roles, notary\_credentials  
* contacts, contact\_channels, inquiries  
* services, service\_prices, service\_zones  
* resources, availability\_rules, availability\_exceptions  
* reservations, appointments, appointment\_participants  
* quotes, quote\_items  
* payments, refunds  
* documents, document\_access\_grants  
* ron\_sessions, ron\_participants, ron\_artifacts  
* provider\_events  
* marketing\_subscriptions, consent\_events, suppression\_entries  
* notification\_jobs, notification\_deliveries  
* audit\_events, business\_settings

Use provider identifiers and secure storage references instead of duplicating sensitive evidence unnecessarily.

Keep appointment, payment, RON, and marketing states separate.

A paid invoice does not establish that a notarization occurred.

Do not implement account deletion as an uncontrolled cascade through required notarial records. Define retention, deletion, and legal-hold behavior by record category.

## **10\. Documents, authentication, and security**

* Private storage buckets.  
* Explicit appointment and document access grants.  
* Short-lived authorized download links.  
* Upload size/type validation and malware scanning or quarantine.  
* Server-side permission checks.  
* Row-level security on exposed database tables.  
* No service-role or provider secrets in browser code.  
* Rate limiting and abuse controls.  
* Expiring, revocable appointment access tokens.  
* Redacted logs and error reporting.  
* Audit trails for sensitive administrative actions.  
* No sensitive documents or participant details in public analytics.

A booking contact, signer, witness, and paying company may require different permissions. Do not grant access merely because an email address appears in the same transaction.

Keep consultation calls separate from official RON sessions.

## **11\. Pricing and payments**

Keep notarial acts, travel, provider charges, and additional services itemized.

Use configurable service rates approved by the owner.

For ordinary covered Florida notarial acts, account for the applicable \$10 limit and exceptions. For online notarial acts, account for the \$25 limit. Verify the actual act and statutory treatment rather than applying one blanket price to every service.

Do not invent travel rates, cancellation fees, deposits, refund policies, or loan-signing package prices.

Use Stripe for this service business without introducing RevenueCat.

Payment requirements:

* Server-calculated amounts.  
* Accepted quote and price snapshots.  
* Signed webhook verification.  
* Idempotent processing.  
* Payment and refund history.  
* Receipts.  
* Reconciliation for delayed events.

A late payment event must not take a time slot that has since been booked by someone else. Flag the conflict and apply the configured rebooking/refund process.

Keep live charging disabled until prices and policies are configured.

## **12\. Notifications and administration**

Implement transactional templates for:

* Request received.  
* Appointment confirmed.  
* Quote or payment action required.  
* Preparation instructions.  
* Appointment reminders.  
* Rescheduled or cancelled appointments.  
* RON session access.  
* Documents ready.  
* Receipts.

Use durable jobs with retries and visible failure states.

Cancel or replace outdated reminders when an appointment changes. Duplicate webhooks must not generate duplicate notifications.

Email is the initial channel. Add SMS after provider setup and channel-specific consent are configured.

Admin settings should cover business contact details, service zones, availability, pricing, credentials, provider configuration, and operational policies.

Replace the placeholder telephone number and sample testimonials before public launch. Publish ratings only when supported by verified evidence.

## **13\. Implementation sequence**

Milestone 1 — Foundation:  
Audit, design preservation, architecture, authentication, database migrations, roles, and environment validation.

Milestone 2 — Operations:  
Real inquiries, contacts, appointment calendar, availability, conflict prevention, manual bookings, and customer appointment access.

Milestone 3 — RON integration:  
Complete provider decision, integrate sandbox sessions, implement preparation and participant access, process verified events, and verify evidence handling.

Milestone 4 — Commerce and communication:  
Quotes, configured payments, transactional notifications, document delivery, subscription consent, and unsubscribe handling.

Milestone 5 — Production readiness:  
End-to-end tests, security checks, deployment rehearsal, recovery verification, and a controlled real transaction.

Prepare the RON integration early. Do not leave provider suitability until after the portal is built.

For every milestone, report what works, how it was tested, and the exact dependencies still required.

## **14\. Acceptance tests**

Before launch, demonstrate:

1. Two customers attempting the same slot produce one reservation.  
2. Mobile travel buffers prevent overlapping online bookings.  
3. Rescheduling and cancellation update availability and reminders.  
4. Daylight-saving transitions produce correct appointment times.  
5. Customers cannot access another transaction’s records.  
6. Booking contacts receive only explicitly permitted document access.  
7. Declining marketing consent still allows booking.  
8. Unsubscribing prevents subsequent marketing sends.  
9. Forged or duplicate provider/payment events cannot create false completion or duplicate effects.  
10. Failed identity verification blocks the RON path.  
11. Interrupted sessions cannot be reported as successfully delivered without supporting evidence.  
12. A complete provider sandbox transaction produces the expected documents, journal references, recording references, and status updates.  
13. Backup recovery and authorized record retrieval work.  
14. Mobile booking and session-entry flows work on supported Android and iPhone browsers.

Use meaningful database, authorization, and integration tests alongside browser tests.

Clearly label mocked tests. They do not establish production provider readiness.

## **15\. Deployment and launch**

Prepare:

* .env.example without secrets.  
* Production Docker or PM2 instructions with one clearly designated primary approach.  
* HTTPS reverse-proxy configuration.  
* Separate staging and production configuration.  
* Database migration instructions.  
* Persistent worker scheduling.  
* Health checks and sanitized monitoring.  
* Backup, restore, and rollback instructions.  
* Provider and payment webhook setup.  
* Email-domain authentication instructions.

Verify the domain, application port, reverse proxy, and certificate routing before release.

Live RON requires verified notary registration and credentials, provider onboarding, production access, approved workflows, and tested record handling.

If an integration is unavailable, show an honest unavailable/request state. Do not report a preview or mock session as live RON.

## **16\. Owner decisions to collect**

Maintain a short decision register for:

* Current Florida notary commission and RON registration.  
* Existing RON provider, if any.  
* Actual business telephone and email.  
* Service area, hours, and travel policy.  
* Pricing and payment/cancellation policies.  
* Supported document categories.  
* Email provider and business mailing address.  
* Verified reviews.

Treat these as targeted dependencies. Continue implementing independent infrastructure while they are resolved.

## **17\. Official source register**

Verify current requirements again during implementation and before launch.

Florida RON registration and vendor guidance:  
[https\://dos.fl.gov/sunbiz/other-services/notaries/remote-online-notary-public/](https://dos.fl.gov/sunbiz/other-services/notaries/remote-online-notary-public/)

Florida Statutes, Chapter 117:  
[https\://www\.leg.state.fl.us/statutes/index.cfm?App\_mode=Display\_Statute\&URL=0100-0199/0117/0117.html](https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0117/0117.html)

Review specifically:  
117.05 — fees, duties, and advertising  
117.225 — RON registration  
117.245 — journal and recordings  
117.265 — online procedures  
117.275 — online fees  
117.285 — witnessing  
117.295 — technology standards and information restrictions

Florida Administrative Code, Chapter 1N-7:  
[https\://www\.flrules.org/gateway/ChapterHome.asp?Chapter=1N-7](https://www.flrules.org/gateway/ChapterHome.asp?Chapter=1N-7)

FTC commercial email guidance:  
[https\://www\.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)

Supabase security:  
[https\://supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security)  
[https\://supabase.com/docs/guides/storage/security/access-control](https://supabase.com/docs/guides/storage/security/access-control)  
[https\://supabase.com/docs/guides/auth/auth-mfa](https://supabase.com/docs/guides/auth/auth-mfa)

Stripe webhooks:  
[https\://docs.stripe.com/webhooks](https://docs.stripe.com/webhooks)

Next.js self-hosting:  
[https\://nextjs.org/docs/app/guides/self-hosting](https://nextjs.org/docs/app/guides/self-hosting)

Maintain a source-to-requirement record. Distinguish statutory obligations, provider capabilities, and ProvenPaper product policies.

Start with the repository audit, write the implementation plan into the project, and begin the foundation milestone.

