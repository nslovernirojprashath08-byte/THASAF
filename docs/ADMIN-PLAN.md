# THASAF Admin — dummy now, professional later

Live at `#/admin`. Dummy staff accounts are defined in `src/components/AdminPage.jsx` (administrator = owner, staff01 = manager) — change them before public launch; they are visible in the code until the professional backend.

## What works today (dummy, browser-local)
- **Authorization:** staff login with roles — Owner (full), Manager
  (catalogue/orders/alerts), Viewer (read-only). Role gates the UI.
- **Sections & brands:** Original Brand Watches, THASAF Premium
  Collection and **Other Brands** are built in. Other Brands (and any
  custom section) appears in the top navigation and shop filters only
  while at least one watch is categorized under it, and disappears
  automatically when the last one is removed. Add/delete custom
  sections and brands (e.g. local watch brands) and assign watches.
- **Watches:** add, edit, delete; price, stock qty, low-stock
  threshold, demand score, photo, specs, featured/bestseller, lost flag.
  Changes appear in the shop immediately.
- **Sales reports:** today / yesterday / this week / last 30 days,
  revenue, orders, units, average order, revenue by section, order list.
  Demo orders are labelled; real checkout orders are recorded too.
- **Intelligent alerts:** low stock, out of stock, lost stock,
  high demand, daily sales digest — computed from live data.
- **Notifications:** email / SMS / WhatsApp channel toggles + contact
  fields + per-alert-type switches + test digest (logged, dummy send).
- **Audit log:** every admin action with who/when/role.

Data lives in `src/lib/store.js` (localStorage). That file is the seam.

## Professional version (when ready)
1. **Database + auth:** Supabase (Postgres + Auth). Tables: products,
   sections, brands, orders, order_items, stock_movements, alerts,
   audit_log, profiles(role). Row-level security: customers read
   published products; only staff roles write; viewer read-only.
2. **Real staff accounts:** email OTP or password + MFA for owner;
   server checks role on every write (never trust the browser).
3. **Stock integrity:** stock movements (received/reserved/sold/lost/
   returned) instead of editing qty directly; reserve on order.
4. **Notifications:** email via Resend, SMS via a Sri Lankan gateway,
   WhatsApp via WhatsApp Business API — triggered by database events /
   scheduled checks (low/out/lost/high-demand/daily digest), with
   quiet hours and de-duplication so you are not spammed.
5. **Orders & payments:** payment gateway webhooks update order status;
   admin shows fulfilment queue. Never store card numbers.
6. **Backups/exports:** scheduled DB backups + CSV export of sales,
   stock and audit for your accountant.

Until then: dummy data is per-browser, so use one browser for admin
testing and do not treat demo orders as real sales.
