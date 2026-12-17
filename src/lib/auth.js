/*
 * THASAF auth provider — DUMMY verification (for now).
 *
 * This intentionally does NOT send real email or talk to a server.
 * It generates a 6-digit code in the browser, the account page shows
 * it in a clearly-labelled demo banner, and verification checks it
 * locally. Good enough to design, demo and test the full flow.
 *
 * ── Future professional version ──────────────────────────────────
 * Replace ONLY the three functions below with real calls; the account
 * page UI (src/components/AccountPage.jsx) does not change.
 *
 *   sendEmailOtp({ email, name, createUser })
 *     → POST to your auth provider (Supabase Auth / Firebase / your
 *       own API + Resend). Return {} — no demoCode — so the banner
 *       disappears automatically.
 *   verifyEmailOtp({ email, token })
 *     → verify server-side, return { user: { email, user_metadata: { name } } }
 *       and store the real session token.
 *   signOutRemote()
 *     → revoke the session server-side.
 *
 * A ready-made Supabase walkthrough + branded OTP email template are
 * kept in docs/FUTURE-AUTH.md and docs/otp-email-template.html.
 */

export const authConfigured = false; // dummy mode

let pending = null; // { email, code, expiresAt }

const makeCode = () => String(Math.floor(100000 + Math.random() * 900000));
const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));

/** Dummy: pretend to email a code; return it so the UI can show it. */
export async function sendEmailOtp({ email }) {
  await wait(900); // feel of a real send
  const code = makeCode();
  pending = { email: email.toLowerCase(), code, expiresAt: Date.now() + 5 * 60 * 1000 };
  return { demoCode: code };
}

/** Dummy: check the code locally. */
export async function verifyEmailOtp({ email, token }) {
  await wait(650);
  if (!pending || pending.email !== email.toLowerCase()) {
    throw new Error('Request a new code first.');
  }
  if (Date.now() > pending.expiresAt) {
    throw new Error('This code has expired — request a new one.');
  }
  if (token !== pending.code) {
    throw new Error('That code is not quite right — check and try again.');
  }
  pending = null;
  return { user: { email: email.toLowerCase(), user_metadata: {} } };
}

/** Dummy: nothing server-side to revoke yet. */
export async function signOutRemote() {
  pending = null;
}
