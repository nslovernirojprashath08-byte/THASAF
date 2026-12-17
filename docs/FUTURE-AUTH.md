# THASAF email OTP — future professional setup (Supabase Auth)

> Status: DUMMY verification is live for now (src/lib/auth.js generates
> the code locally and the account page shows it). This document is the
> ready-made plan for when we make it professional — only the three
> functions in src/lib/auth.js change; the UI stays the same.

The account page already speaks to Supabase Auth. Connecting real email
delivery is a one-time, ~10 minute setup in your own Supabase account —
no code changes. Until then the site runs in preview mode and shows the
code on screen.

## 1. Create the Supabase project (free)
1. Go to https://supabase.com and sign up / log in.
2. **New project** → name it `thasaf`, choose a strong database password
   (save it in your password manager), region closest to Sri Lanka
   (e.g. Singapore), Free plan.
3. Wait for the project to finish provisioning.

## 2. Turn on email OTP codes
1. Left sidebar → **Authentication** → **Providers** → **Email**: make
   sure it is enabled.
2. **Authentication** → **Email Templates** → **Magic Link** template:
   this is the email sent for OTP sign-in. Replace its body with the
   branded template in `docs/otp-email-template.html` (it contains
   `{{ .Token }}`, the 6-digit code). Subject suggestion:
   `Your THASAF verification code`.
   Do the same for the **Confirm signup** template if shown.
3. Optional but recommended: **Authentication** → **Settings** →
   set OTP expiry to 300 seconds (matches the site's 5:00 countdown).

Note: Supabase's built-in email sender is rate-limited and meant for
testing. For launch volume, connect your own sender under
**Authentication → SMTP Settings** (e.g. Resend, which needs your domain
verified — another reason to confirm thasaf.lk vs tassaf.lk).

## 3. Give the site its two public values
1. **Project Settings** → **API**: copy the **Project URL** and the
   **anon / publishable key**. (Never the `service_role` key — that one
   stays secret and is never used by the website.)
2. In the project root, copy `.env.example` to `.env` and fill in:

   ```
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```

3. Rebuild / redeploy (`npm run build`). The demo banner disappears and
   codes are emailed for real. On a host like Vercel/Netlify, set the
   same two variables in the host's environment settings instead.

## 4. Test it
1. Open `#/account`, create an account with your own email.
2. The 6-digit code should arrive by email within a minute (check spam
   the first time). Enter it — you land on your signed-in account page.
3. In Supabase → **Authentication** → **Users**, your user now exists
   with the name you entered.

## How it works in code
- `src/lib/auth.js` — `sendEmailOtp()` → `POST /auth/v1/otp`,
  `verifyEmailOtp()` → `POST /auth/v1/verify`, session kept in
  `localStorage` (`thasaf-session`), remote sign-out on sign out.
- Signup sends `create_user: true` with the customer's name; login sends
  `create_user: false`, so unknown emails get a friendly
  "create an account first" message.
