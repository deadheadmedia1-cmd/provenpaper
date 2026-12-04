# Visual baselines

Comparison viewports required by handoff: **390 / 820 / 1440**.

## Capture procedure

```bash
npm run dev
# Open http://localhost:3000
# Capture full-page screenshots at 390, 820, and 1440 widths
# Store under docs/baselines/ (gitignored binaries optional)
```

## Inventory (source-grounded)

Landing order preserved: Header → Hero → values → Features → HowItWorks → Pricing → Testimonials → ServiceArea → FAQ → Newsletter → Footer.

Tokens verified from `globals.css` (see `design-system.md`). Portal routes (`/owner`, `/appointment/*`) use the same CSS variables with a calmer layout in `globals-portal.css`.

## Intentional production diffs

| Area | Diff |
| --- | --- |
| Booking modal | Contact fields, live slots, request submit (not tentative-only `.ics`) |
| Online service | Coming-soon gate until `ron_live_enabled` |
| Newsletter band | New optional consent surface above footer |
| Owner / appointment | New operational pages; not decorative hero clones |
