# THASAF — improvement roadmap

Done in this pass
- Animated signup / login page (`#/account`) with email OTP verification:
  sliding Create account / Log in pill, 3-step progress, live clock visual
  with orbiting gold rings, 6-box OTP entry (auto-advance, paste, shake on
  wrong code), resend countdown, code expiry, drawn checkmark + gold sparks
  on success, signed-in account page, header avatar, mobile bottom-nav
  Account tab. Preview build shows the code on screen; connect Supabase
  Auth / Firebase + an email sender (Resend) for real delivery — the UI
  flow does not change.
- Brand-name field merged back in (cards, product page, search); Premium
  Collection pieces never display a brand.
- Palette audit: removed the two off-palette near-blacks from premium.css.

Next, in order of launch impact
1. Real catalogue (brands, models, prices, photos, stock) via the intake sheet.
2. Real auth backend + email delivery, order history on the account page.
3. Payments (card gateway + Koko/Mintpay if partnered) and order emails.
4. Permanent hosting on the confirmed domain with HTTPS and OG/social cards.
5. Search suggestions, recently viewed, back-in-stock notify for sold-out pieces.
6. Analytics + SEO (product schema, sitemap) once the domain is live.
