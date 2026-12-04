# **ProvenPaper.com — Development Handoff Addendum**

Version 1.1 | October 20, 2026

Merge this addendum into the previous production development brief. Preserve its database, calendar, security, customer portal, consent, deployment, and acceptance requirements.

This addendum updates the owner’s current status, makes visual fidelity explicit, and clarifies RON and electronic-signature integration.

## **1\. Owner status and launch controls**

Current owner-reported status:

* Damian Thomas is a commissioned Florida notary.  
* Florida RON education/course assessment is underway.  
* RON registration is not yet active.  
* No RON provider has been selected.

Build the RON infrastructure now, while keeping production RON availability controlled by verified readiness.

Track these milestones separately:

* Required education completed.  
* Provider contracted.  
* Required registration materials completed.  
* Florida RON registration verified.  
* Provider notary onboarding completed.  
* Credentials and production access verified.  
* End-to-end transaction and record retrieval tested.

Course completion must not automatically enable live RON.

Before activation, the public experience may offer “Online notarization — coming soon” and an optional availability notification signup. It must not accept payment or confirm appointments for an unavailable RON service.

Enforce availability on the server as well as in the interface.

## **2\. Preserve the approved website**

The existing ProvenPaper landing page is the visual and interaction baseline.

Reference:  
[https\://provenpaper.damianthevideographe.chatgpt.site](https://provenpaper.damianthevideographe.chatgpt.site/)

Primary implementation reference:  
Provenpaper-Nextjs-Hostinger.zip

The preview may require access. Use the supplied source package as the primary reference when the preview cannot be opened.

Advance this project while preserving its approved identity and composition.

Before changing components:

1. Run the supplied project.  
2. Capture the existing desktop, tablet, and mobile layouts.  
3. Inventory its components, assets, design tokens, and interactions.  
4. Record which behaviors are functional and which are previews.  
5. Establish screenshot comparisons for the production conversion.

Extract exact values from the source for:

* Navy, white, gold/copper, and supporting colors.  
* Font families, weights, sizes, and line heights.  
* Content widths, spacing, and section rhythm.  
* Borders, corner radii, shadows, and surfaces.  
* Button and input treatments.  
* Icons and image assets.  
* Breakpoints, stacking order, and navigation.  
* Existing transitions and motion.

Create docs/design-system.md and docs/interaction-contract.md.

Do not replace measured source values with a generic interpretation of “premium navy and gold.”

## **3\. Landing page behavior contract**

Preserve the existing appearance while connecting each interaction to its production behavior.

| Area | Preserve | Production behavior |
| ----- | ----- | ----- |
| Header/navigation | Existing branding, spacing, links, and mobile treatment | Working destinations, keyboard access, visible focus, and correct menu behavior |
| Hero | Approved headline composition, background, map treatment, and CTA hierarchy | Book Now opens the real booking flow; Call uses the verified business number |
| Central Florida map | Existing styling, coverage presentation, and selection feedback | Connect selections to service-area intake; validate coverage server-side |
| Scheduling widget | Existing controls, selection states, and visual treatment | Fetch real availability, reserve slots safely, and distinguish requests from confirmations |
| Service sections | Existing hierarchy and presentation | Open the appropriate service-specific intake and preparation information |
| Pricing | Existing table styling and readable fee breakdown | Use approved, server-calculated prices; show quote-required states where pricing is unset |
| Calendar download | Existing convenience and visual treatment | Export the actual appointment details and status; a download must not imply confirmation |
| Contact/newsletter forms | Existing brand styling | Persist submissions securely and keep marketing consent separate |
| Trust/footer | Existing visual placement and legal-copy treatment | Use verified credentials, genuine reviews, current contact information, and accurate service availability |

Inventory all additional interactions found in the source and document their expected outcomes.

Include hover, focus, selected, loading, empty, error, disabled, and success states.

Keep the stylized map’s purpose clear. Coverage graphics must not imply precise travel estimates or live tracking unless those features are implemented.

## **4\. Extend the design into the application**

Build the booking flow, customer portal, owner dashboard, document area, and RON preparation screens from the same design system.

Reuse shared components for:

* Buttons and links.  
* Inputs, validation, and helper text.  
* Cards and section headings.  
* Status badges.  
* Appointment summaries.  
* Tables, dialogs, and notifications.

Support accessible contrast, readable text, touch targets, keyboard navigation, and reduced-motion preferences.

Preserve customer-entered booking information through ordinary navigation and recoverable errors. Keep sensitive identity evidence out of browser persistence.

Verify representative layouts at 390px, 768px, and 1440px widths. Compare the landing page with its original baseline and document intentional differences.

## **5\. RON provider decision**

Evaluate BlueNotary first and Proof as an alternative. Include DocuSign Notary if its proposal offers a better fit.

The provider decision remains provisional until confirmed against actual account capabilities and contract terms.

Confirm:

* Damian can personally conduct sessions for his own customers.  
* Florida onboarding and applicable provider requirements are supported.  
* API access and own-notary operation are available together.  
* Sandbox access supports the intended workflow.  
* Session creation, participant access, status updates, and document retrieval are supported.  
* Required identity checks, signing, sealing, journals, and recordings are covered.  
* Retention, export, continued access, and provider-exit arrangements are documented.  
* Branding and embedded-session capabilities are explicitly supported.  
* Monthly fees, minimums, session charges, identity-check charges, extras, and failed-session costs are disclosed.

Do not assume that an ordinary notary subscription includes commercial API access.

Keep customer routing under ProvenPaper’s control. Do not silently overflow appointments to an outside notary network.

Create a decision record with official documentation, written commercial confirmation, limitations, and total operating costs.

## **6\. Customer session experience**

ProvenPaper owns the branded experience for:

* Service selection and booking.  
* Contact information and appointment management.  
* Document preparation and authorized access.  
* RON instructions and readiness.  
* Session entry.  
* Progress updates.  
* Final document delivery and receipts.

Use an embedded RON session only where the provider officially supports it.

Otherwise implement a secure provider-hosted session launched from the ProvenPaper portal, with clear participant instructions and a supported return path.

A hosted launch is an acceptable initial architecture pending the owner’s branding preference. It must still support Damian conducting the notarization.

Document which portions of the session experience can be customized.

## **7\. DocuSign and electronic signatures**

Distinguish three capabilities:

1. Ordinary electronic signatures on non-notarized agreements.  
2. Signatures applied during a RON transaction.  
3. The notary’s electronic seal and digital certificate.

Keep the authoritative RON signing and sealing process within the selected RON provider’s supported workflow.

Do not insert a separate preliminary DocuSign signing step that could interfere with required witnessing or recording.

Treat standalone DocuSign eSignature as an optional future integration for a defined business use case.

If that integration is selected later:

* Verify the required production API plan.  
* Use supported server-side authentication.  
* Verify completion notifications.  
* Store envelope and document references securely.  
* Keep ordinary signing status separate from notarization status.  
* Ensure an ordinary signed document is never described as notarized.

Standard contact forms and newsletter signup must not depend on purchasing an eSignature platform.

## **8\. Integration boundaries and billing**

Keep provider-specific code behind an adapter covering:

* Transaction creation.  
* Participant access.  
* Status reconciliation.  
* Verified event handling.  
* Artifact retrieval.

Use only documented capabilities. Represent unsupported capabilities explicitly.

Separate disabled, sandbox, and production modes. Mock sessions must remain visibly identified during development.

Keep API secrets server-side.

Confirm who charges the customer. If ProvenPaper collects payment through Stripe, ensure provider-side automatic customer billing cannot create a duplicate charge.

Track provider expenses separately from customer invoices.

## **9\. Additional acceptance criteria**

Add these checks to the original acceptance plan:

* The landing page retains the approved visual hierarchy and styling.  
* Existing interactions are accounted for in the interaction contract.  
* Production booking replaces tentative planning behavior.  
* RON activation requires verified registration and provider readiness.  
* Public RON claims match actual availability.  
* Damian receives and conducts his intended sessions.  
* Unanswered sessions cannot silently route to another notary.  
* Provider-hosted or embedded entry works on supported mobile browsers.  
* Signing, notarization, artifact processing, and delivery statuses remain distinct.  
* Customer billing occurs once.  
* Provider failure states preserve accurate appointment and transaction status.

## **10\. Required deliverables**

Alongside the original production deliverables, provide:

* A merged canonical PRD containing this addendum.  
* Design-system documentation based on the actual source.  
* An interaction inventory and production behavior mapping.  
* Before/after visual comparisons.  
* A provider decision record.  
* An owner RON onboarding checklist.  
* A documented activation procedure.  
* A clear report of working features, tested integrations, and remaining dependencies.

Begin with the source audit and visual baseline. Continue calendar, database, portal, and consent development while provider selection and RON registration are completed.

