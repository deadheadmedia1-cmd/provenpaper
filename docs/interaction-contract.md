# ProvenPaper Interaction Contract

Maps approved landing interactions to production behavior (Milestones A–C).

| Area | Preserve | Production behavior |
| --- | --- | --- |
| Hero / service CTA | Composition, selected service | Opens booking flow with selection continuity |
| City markers / chips | Sync hero ↔ service area | Server validates zone eligibility |
| Preferred date/time | UI pattern | Fetch real availability; show hold vs confirmed distinctly |
| Booking modal | Style, focus, dialog | Collect verified contact; create reservation hold + inquiry; never label tentative as confirmed |
| Fee estimate | Itemized narrative | Notarial estimate vs quote-required extras; final total only after owner acceptance |
| Calendar `.ics` | Download affordance | Export persisted appointment with correct status (`TENTATIVE` until confirmed) |
| Header / mobile Call | CTA placement | Real verified number before public launch |
| FAQ / privacy | Interactions | Update copy to operating policies |
| Testimonials | Layout | Verified reviews or remove rating claims |
| Online (RON) service | Tab remains | UI “coming soon” + optional notify; server rejects confirmed RON until `ron_live_enabled` |
| Marketing checkbox | N/A on landing | Optional, unchecked; independent of booking |
| Owner dashboard | New | Same tokens; calendar, requests, blocks, quote notes |
| Customer appointment page | New | Secure token access; prep; status; no private provider URLs until Milestone D |

## States to support

hover, focus, selected, loading, error, empty, disabled, success — on booking, owner, and customer surfaces.

## Honesty rules

- Holds and requests are never “confirmed.”
- RON unavailable must not accept payment or confirmation.
- Stripe live charging remains off until policies approved (`STRIPE_LIVE_CHARGING=false`).
