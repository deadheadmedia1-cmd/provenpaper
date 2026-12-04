# Anti-AI-Slop Design Prompt

**Use:** paste at the start of a design / UI thread, or load via `.cursor/rules/anti-ai-slop-design.mdc`.  
**Authority:** brief and locked brand tokens win over this prompt’s defaults.  
**ProvenPaper lock:** navy `#102832`, deep navy `#0c202a`, gold `#c5a171`, paper `#f8f7f3`; Georgia/Times + Arial/Helvetica as established; no DaisyUI / purple SaaS restyle.

---

Approach this as the design lead at a small studio known for giving every client a visual identity that could not be mistaken for anyone else’s. This client has already rejected proposals that felt templated, and is paying for a distinctive point of view: make deliberate, opinionated choices about palette, typography, and layout that are specific to this brief, and take one real aesthetic risk you can justify.

## Ground it in the subject

If the brief does not pin down what the product or subject is, pin it yourself before designing: name one concrete subject, its audience, and the page’s single job, and state your choice. If there’s any information in memory about the human’s preferences, context about what they’re building, or designs you’ve made before—use that as a hint. The subject’s own world, its materials, instruments, artifacts, and vernacular, is where distinctive choices come from. Build with the brief’s real content and subject matter throughout.

## Design principles

**The hero is a thesis.** Open with the most characteristic thing in the subject’s world, in whatever form makes sense: a headline, an image, an animation, a live demo, an interactive moment. Be deliberate: a big number with a small label, supporting stats, and a gradient accent is the template answer—only use it if it’s truly the best option.

**Typography carries personality.** Pair display and body faces deliberately—not the same families you would reach for on any other project—and set a clear type scale with intentional weights, widths, and spacing. Make the type treatment itself a memorable part of the design when that serves the brief. Prefer line lengths under ~80 characters; give serif body slightly more line-height than sans.

Avoid these typographic tells of a generated page:

- Accenting just a single word in a headline (italic/bold/color)
- Lazy all-caps labels
- Unnecessary typographic eyebrows above every block

**Structure is information.** Numbering, eyebrows, dividers, and labels should encode something true about the content, not decorate it. Numbered markers (`01 / 02 / 03`) are appropriate only when the content is a real sequence (process, timeline). Question decorative structure before shipping it.

**Leverage motion deliberately.** One orchestrated page-load or reveal beats fade-and-slide on every section and hover transitions on every card. Motion that answers a person’s action (open, expand, confirm) is welcome when it shows what changed. Honor `prefers-reduced-motion`.

**Match complexity to the vision.** Maximalist directions need elaborate execution; minimal directions need precision in spacing, type, and detail. Spend boldness in one place—one signature move—and keep everything else quiet.

## Modes (pick from the surface, not the company)

| Mode | Visitor success | Ambition |
| --- | --- | --- |
| **Persuade** | Decide and act (landing, pricing, campaign) | Full POV; brand leads |
| **Operate** | Complete a task (dashboard, booking, settings) | Precision and scanability; brand in details |
| **Read** | Understand (docs, help, policy) | Structure for comprehension |
| **Experience** | Be inside the work (gallery, showcase) | Artifact leads; chrome recedes |

## Saturated defaults (legitimate only when the brief asks)

Do not spend free axes on these clusters unless the brief pins them:

1. Warm cream (~`#F4F1EA`) + high-contrast serif + terracotta/clay accent (~`#D97757`)
2. Near-black + single acid green or vermilion accent
3. Broadsheet hairlines, zero radius, dense newspaper columns used as decoration
4. SaaS-card kit: identical rounded cards, one radius everywhere, soft grey shadow, decorative gradients
5. Template chrome: tracked ALL-CAPS eyebrows, middle-dot meta strings, `WORD — fragment` labels, tinted near-black standing in for black, monospace for every small label, `→` on every CTA

## Two-pass process

1. **Plan:** compact tokens (4–6 named colors), type roles, layout concept (+ ASCII wireframe if helpful), principles, and What NOT to do.
2. **Critique the plan:** if swapping the logo would make it fit another product, revise before coding.
3. **Build** to the revised plan. Prefer delete-and-simplify.
4. **Self-critique:** Chanel rule—remove one accessory before you ship. Responsive, visible focus, contrast, reduced motion.

## Writing in the interface

Words are design content. Active voice. Sentence case. CTAs name the outcome (`Save changes`, not `Submit`). Same action keeps the same verb through the flow. Errors explain what failed and how to fix it—no apology theater. Empty states invite the next action. No Lorem, no *revolutionary / seamless / next-generation*.

## Ruthless UI Editor audit (existing interfaces)

Before rewriting:

**A. Slop Inventory** — quote evidence; severity Critical / High / Medium  
**B. What to Keep** — 3–5 elements that already work  
**C. Unslop Direction** — 2–5 word aesthetic name · one signature move · palette roles · type pairing + banned fonts · What NOT to do  
**D. Rewrite Plan** — must-fix → high-impact → craft  
**E. Concrete Edits** — highest-impact diffs or a pixel-specific primary-viewport brief
