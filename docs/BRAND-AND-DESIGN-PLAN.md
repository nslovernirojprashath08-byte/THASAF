# THASAF — Brand & Design Plan

## Brand
- THASAF is a premium online watch retailer based in Sri Lanka (thasaf.lk).
- Tagline: **Beyond the Ordinary.**
- A watch is an expression of personality, style, confidence and status — not only a way to tell time.
- Categories: Men's Watches, Women's Watches.
- Two classifications, always clearly distinguished and never misrepresented:
  1. **Original Brand Watches** — genuine watches from established brands.
  2. **THASAF Premium Collection** — carefully selected premium-style watches, accessible premium pricing.
- Audience: Sri Lankan customers who value elegant, modern, premium-looking watches; gift buyers included.

## Palette (official)
- Obsidian Black `#0B0B0E` — primary ground
- Royal Gold `#D4AF37` — primary accent
- Champagne Beige `#F5E6C8` — secondary / text on dark
- Slate Grey `#4A4A4A` — neutral
- Burgundy `#6A0D1B` — premium accent, used sparingly

## Direction decision
The motion brief suggested editorial minimalism on an off-white ground. The brand
overview, logo and supplied intro animation all specify a dark luxury aesthetic
with obsidian dominating. **Brand wins**: editorial minimalism (generous space,
hairline rules, restrained type, no rounded-card SaaS kit) executed on obsidian
with royal gold as the single dominant accent and burgundy only as a deep
secondary note (strap, Premium Collection marker).

## Type
- Display serif: Cormorant Garamond (already used in the supplied intro; echoes the logo's serif)
- Body / UI sans: Jost (geometric, Futura-like; no Inter)

## Motion system
Easing rationale (also in code comments):
- Expo-out `cubic-bezier(0.16, 1, 0.3, 1)` for entrances: fast commitment, long
  luxurious settle — like a watch hand sweeping into place. Used for the
  orchestrated load and scroll reveals.
- Standard `cubic-bezier(0.4, 0, 0.2, 1)` 200ms for hover feedback: responsive,
  no overshoot, transform + opacity only, never box-shadow.
- Magnetic CTA uses spring-like lerp in rAF (transform only), the one signature moment.
- Page load: headline → subhead → CTA → hero visual stagger at 80ms, starting as
  the intro shutters part. Intro is skippable (button / click / Esc).
- Scroll reveals: IntersectionObserver, threshold 0.15, 0.6s, 60ms stagger within
  a group, fire once.
- `prefers-reduced-motion`: intro skipped, all reveals instant, magnetic effect off.

## Page structure
1. Supplied luxury watch intro animation (adapted, THASAF branding, skip control)
2. Fixed nav — wordmark, Men, Women, Original Brands, Premium Collection, bag
3. Hero — editorial headline, magnetic CTA, hero watch visual, classification note
4. Classification split — Original Brand vs THASAF Premium Collection, clearly labelled
5. Featured collection — filter (All / Men / Women / Original / Premium),
   favourite toggles, add to bag, bag drawer with quantities
6. Men / Women editorial split
7. Craft & confidence — curation, presentation, gifting, Sri Lanka delivery note
8. Private list signup (front-end only until backend is connected)
9. Footer

## Honesty notes
- Product names and prices on the landing page are launch-preview placeholders
  until the real catalogue is supplied; no real third-party brand names are used,
  so nothing misrepresents Premium Collection pieces as original branded watches.
- The brief links to both thasaf.lk and tassaf.lk; THASAF / thasaf.lk is used
  throughout — confirm the registered domain before launch.
