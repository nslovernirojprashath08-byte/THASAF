# THASAF — Beyond the Ordinary

Premium online watch store for Sri Lanka. Professional multi-page store
(Home, Shop, Product, Cart, Checkout, Wishlist, About, Contact, FAQ) modelled
on professional watch retailers — see docs/REFERENCE-ANALYSIS.md. Brand palette only — Obsidian Black #0B0B0B, Royal Gold #D4AF37,
Champagne #F5E6C8, Slate Grey #4A4A4A, Burgundy #6A0D1B — with smooth
curved premium surfaces throughout (pill buttons and banners, rounded
cards/panels/inputs, frosted header). No light theme. Opens with the
supplied luxury watch intro animation (once per session).

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # production build into dist/
npm run preview  # preview the production build
```

Stack: React 19 + Vite + Motion for React. Fonts are self-hosted
(Cormorant Garamond display serif, Jost sans — no Inter).

## What's inside

- `src/components/Intro.jsx` + `src/intro.css` — the supplied
  `watch-intro-luxury.html` opening animation, adapted to React: gold watch on
  a burgundy stitched strap, hands spin then settle on the real time,
  THASAF letters rise, black shutters part into the hero. Skippable
  (button / click / Esc) and never plays with `prefers-reduced-motion`.
- `src/App.jsx` — the landing page and its motion system. Easing rationale is
  documented at the top of the file:
  - Hero: one orchestrated load, headline → subhead → CTA → hero image,
    80ms stagger, expo-out, transform + opacity only, timed to the intro shutters.
  - Scroll reveals: IntersectionObserver, 15% visibility, fire once,
    0.6s, 60ms stagger.
  - Hover: 200ms, transform + opacity only, never box-shadow.
  - Signature moment: magnetic hero CTA.
  - `prefers-reduced-motion`: everything collapses to instant.
- Store pages (hash routing, works as a static site): Home with trust bar,
  category tiles, featured/best sellers and a gift finder; Shop with search,
  category/classification/price filters and sorting; Product pages with
  gallery, specifications, package contents and delivery/warranty accordions;
  Cart and Checkout with order summary and confirmation; Wishlist, About,
  Contact and FAQ. Compare up to three watches from any card.
- Classification is explicit everywhere: **Original Brand** (gold badge) vs
  **THASAF Premium Collection** (burgundy badge), in cards, bag and compare.

## Before launch

- Product names, prices and photography are a launch preview. Replace the
  `PRODUCTS` array in `src/App.jsx` with the real catalogue, including real
  brand names for Original Brand pieces.
- Confirm the domain: the brief mentions both thasaf.lk and tassaf.lk;
  thasaf.lk is used throughout.
- Checkout and the private-list form are front-end only until a backend /
  commerce platform is connected.
- Original logo and intro source are kept in `assets/`; brand and design
  decisions are in `docs/BRAND-AND-DESIGN-PLAN.md`; QA screenshots in
  `docs/screenshots/`.

## Design skills installed for this project

Installed project-locally under `.agents/skills/` (tracked in
`skills-lock.json`; reinstall any time with `npx skills install`):

| Skill | Source |
| --- | --- |
| frontend-design | anthropics/skills |
| ui-ux-pro-max | nextlevelbuilder/ui-ux-pro-max-skill |
| design-taste-frontend | Leonxlnx/taste-skill |
| emil-design-eng | emilkowalski/skills |
| animate | emilkowalski/skills |
| web-design-engineer | ConardLi/garden-skills |
| impeccable | pbakaus/impeccable |

Notes:
- `npx impeccable install` failed twice on a network error downloading its
  release bundle, so impeccable was installed from its GitHub repo via the
  skills CLI instead — same skill, version 4.13.16. The `impeccable` CLI
  itself works (`npx impeccable detect …`).
- Security audits from skills.sh: most skills are Safe/Low. `design-taste-frontend`
  was flagged critical by one scanner (its reference library lists two
  blacklisted URLs and it can fetch arbitrary sites), and a few others carry
  medium Snyk warnings. Treat these skills as design guidance only: do not let
  them fetch arbitrary websites or run bundled scripts without review.
- Duplicate commands in the original list (frontend-design and
  design-taste-frontend appeared twice) were installed once each.
