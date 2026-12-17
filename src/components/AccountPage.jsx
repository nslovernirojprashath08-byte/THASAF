import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sendEmailOtp, signOutRemote, verifyEmailOtp } from '../lib/auth.js';

/*
 * THASAF account — passwordless signup / login with email OTP.
 * Dummy verification for now: src/lib/auth.js generates the code
 * locally and this page shows it in a labelled demo banner. The
 * provider interface is the seam where a professional backend
 * (Supabase / Firebase / own API + email sender) plugs in later —
 * see docs/FUTURE-AUTH.md. No UI change needed then.
 */

const EXPO_OUT = [0.16, 1, 0.3, 1];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  return (
    <div className="auth-clock" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, i) => (
        <span key={i} className="auth-clock-tick" style={{ transform: `rotate(${i * 30}deg) translateY(-104px)` }} />
      ))}
      <span className="auth-hand hour" style={{ transform: `rotate(${h * 30}deg)` }} />
      <span className="auth-hand minute" style={{ transform: `rotate(${m * 6}deg)` }} />
      <span className="auth-hand second" style={{ transform: `rotate(${s * 6}deg)` }} />
      <span className="auth-clock-pin" />
    </div>
  );
}

function OtpBoxes({ value, onChange, error, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, ' ').split('');

  const setDigit = (i, raw) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      onChange((value.slice(0, i) + value.slice(i + 1)).slice(0, 6));
      return;
    }
    const next = (value.slice(0, i) + clean + value.slice(i + clean.length)).slice(0, 6);
    onChange(next);
    const focusAt = Math.min(i + clean.length, 5);
    refs.current[focusAt]?.focus();
    refs.current[focusAt]?.select();
  };

  const onKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i].trim() && i > 0) {
      e.preventDefault();
      onChange((value.slice(0, i - 1) + value.slice(i)).slice(0, 6));
      refs.current[i - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  const onPaste = (e) => {
    e.preventDefault();
    const clean = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (clean) {
      onChange(clean);
      refs.current[Math.min(clean.length, 5)]?.focus();
    }
  };

  return (
    <div className={`otp-boxes${error ? ' shake' : ''}`} role="group" aria-label="6 digit verification code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className={`otp-box${d.trim() ? ' filled' : ''}`}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${i + 1}`}
          maxLength={6}
          disabled={disabled}
          value={d.trim()}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          onPaste={onPaste}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}

export default function AccountPage({ s, go }) {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState('signup'); // signup | login
  const [step, setStep] = useState('details'); // details | otp | done
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(300);

  useEffect(() => {
    if (step !== 'otp') return undefined;
    const t = window.setInterval(() => {
      setResendIn((v) => Math.max(0, v - 1));
      setExpiresIn((v) => Math.max(0, v - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step]);

  const expiryLabel = useMemo(
    () => `${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, '0')}`,
    [expiresIn],
  );

  const sendCode = async () => {
    setError('');
    if (mode === 'signup' && name.trim().length < 2) { setError('Please tell us your name.'); return; }
    if (!EMAIL_RE.test(email.trim())) { setError('That email address does not look complete.'); return; }
    setSending(true);
    try {
      const result = await sendEmailOtp({
        email: email.trim().toLowerCase(),
        name: mode === 'signup' ? name.trim() : '',
        createUser: mode === 'signup',
      });
      setSentCode(result?.demoCode || '');
      setCode('');
      setResendIn(30);
      setExpiresIn(300);
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const verify = async (candidate) => {
    if (candidate.length !== 6 || verifying) return;
    if (expiresIn <= 0) {
      setError('This code has expired — request a new one.');
      setShakeKey((k) => k + 1);
      return;
    }
    setVerifying(true);
    try {
      let accountName = mode === 'signup' && name.trim() ? name.trim() : '';
      const session = await verifyEmailOtp({ email: email.trim().toLowerCase(), token: candidate });
      accountName = session?.user?.user_metadata?.name || accountName;
      setError('');
      setStep('done');
      const displayName = accountName
        || email.trim().split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      window.setTimeout(() => s.signIn({ name: displayName, email: email.trim().toLowerCase() }), reduce ? 60 : 1500);
    } catch (err) {
      setError(err.message);
      setShakeKey((k) => k + 1);
      setCode('');
    } finally {
      setVerifying(false);
    }
  };

  const onCodeChange = (next) => {
    setCode(next);
    setError('');
    if (next.length === 6) verify(next);
  };

  const switchMode = (next) => {
    setMode(next);
    setStep('details');
    setError('');
    setCode('');
  };

  if (s.user) {
    return (
      <section className="section container auth-account">
        <motion.div
          className="auth-welcome"
          initial={reduce ? false : { opacity: 0, transform: 'translateY(28px) scale(0.985)' }}
          animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
          transition={{ duration: 0.7, ease: EXPO_OUT }}
        >
          <span className="auth-avatar" aria-hidden="true">{s.user.name.charAt(0).toUpperCase()}</span>
          <p className="kicker">Your THASAF account</p>
          <h1>Welcome, {s.user.name.split(' ')[0]}.</h1>
          <p className="auth-welcome-sub">{s.user.email} · verified by email code</p>
          <div className="auth-welcome-actions">
            <button type="button" className="btn btn-gold" onClick={() => go('/shop')}><span>Continue shopping</span></button>
            <button type="button" className="btn btn-ghost" onClick={() => go('/wishlist')}><span>Your wishlist</span></button>
            <button type="button" className="btn btn-ghost" onClick={() => go('/cart')}><span>Your cart</span></button>
          </div>
          <button type="button" className="auth-signout" onClick={async () => { await signOutRemote(); s.signOut(); }}>Sign out</button>
        </motion.div>
      </section>
    );
  }

  const stepIndex = step === 'details' ? 0 : step === 'otp' ? 1 : 2;

  return (
    <section className="section container auth-section">
      <div className="auth-shell">
        <div className="auth-visual" aria-hidden="true">
          <span className="auth-orbit orbit-a" />
          <span className="auth-orbit orbit-b" />
          <LiveClock />
          <div className="auth-visual-copy">
            <p className="kicker">THASAF members</p>
            <p className="auth-visual-title">Your time,<br /><em>kept beautifully.</em></p>
            <p className="auth-visual-sub">Wishlist, faster checkout and first word on new pieces — one email code, no password to remember.</p>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-steps" aria-hidden="true">
            {['Your details', 'Verify email', 'Welcome'].map((label, i) => (
              <span key={label} className={`auth-step-dot${i <= stepIndex ? ' on' : ''}`}>
                <i>{i < stepIndex ? '✓' : i + 1}</i><small>{label}</small>
              </span>
            ))}
            <span className="auth-steps-line"><span style={{ transform: `scaleX(${stepIndex / 2})` }} /></span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {step === 'details' && (
              <motion.div
                key="details"
                initial={reduce ? false : { opacity: 0, transform: 'translateX(26px)' }}
                animate={{ opacity: 1, transform: 'translateX(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(-26px)' }}
                transition={{ duration: 0.45, ease: EXPO_OUT }}
              >
                <div className="auth-toggle" role="tablist" aria-label="Sign up or log in">
                  {['signup', 'login'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      className={mode === m ? 'on' : ''}
                      onClick={() => switchMode(m)}
                    >
                      {mode === m && <motion.span layoutId="auth-toggle-pill" className="auth-toggle-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                      <span>{m === 'signup' ? 'Create account' : 'Log in'}</span>
                    </button>
                  ))}
                </div>

                <h1 className="auth-title">{mode === 'signup' ? 'Join THASAF' : 'Welcome back'}</h1>
                <p className="auth-sub">
                  {mode === 'signup'
                    ? 'Tell us who you are — we will email a 6-digit code to verify it is really you.'
                    : 'No password needed. We will email a 6-digit code to sign you in.'}
                </p>

                <form
                  className="auth-form"
                  onSubmit={(e) => { e.preventDefault(); sendCode(); }}
                >
                  <AnimatePresence initial={false}>
                    {mode === 'signup' && (
                      <motion.label
                        key="name-field"
                        className="auth-field"
                        initial={reduce ? false : { opacity: 0, height: 0, marginBottom: 0 }}
                        animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, marginBottom: 0 }}
                        transition={{ duration: 0.4, ease: EXPO_OUT }}
                      >
                        <span>Full name</span>
                        <input
                          type="text"
                          autoComplete="name"
                          placeholder="Your name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                        />
                      </motion.label>
                    )}
                  </AnimatePresence>
                  <label className="auth-field">
                    <span>Email address</span>
                    <input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  {error && <p className="auth-error" role="alert">{error}</p>}
                  <button type="submit" className="btn btn-gold btn-block auth-submit" disabled={sending}>
                    <span>{sending ? 'Sending your code…' : 'Email me a verification code'}</span>
                    {sending && <span className="auth-spinner" aria-hidden="true" />}
                  </button>
                  <p className="auth-fine">We only email you about your account and orders. No spam, ever.</p>
                </form>
              </motion.div>
            )}

            {step === 'otp' && (
              <motion.div
                key="otp"
                initial={reduce ? false : { opacity: 0, transform: 'translateX(26px)' }}
                animate={{ opacity: 1, transform: 'translateX(0px)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateX(-26px)' }}
                transition={{ duration: 0.45, ease: EXPO_OUT }}
              >
                <span className="auth-mail-badge" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18v12H3zM3 7l9 6 9-6" />
                  </svg>
                  <i />
                </span>
                <h1 className="auth-title">Check your inbox</h1>
                <p className="auth-sub">
                  We sent a 6-digit code to <strong>{email.trim()}</strong>.
                  It expires in <strong>{expiryLabel}</strong>.
                </p>

                {sentCode && (
                  <p className="auth-demo" role="note">
                    Dummy verification — no real email yet, so here is your code: <strong>{sentCode}</strong>
                  </p>
                )}

                <div key={shakeKey}>
                  <OtpBoxes value={code} onChange={onCodeChange} error={Boolean(error)} disabled={verifying} />
                </div>
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button
                  type="button"
                  className="btn btn-gold btn-block auth-submit"
                  disabled={code.length !== 6 || verifying}
                  onClick={() => verify(code)}
                >
                  <span>{verifying ? 'Verifying…' : mode === 'signup' ? 'Verify & create account' : 'Verify & log in'}</span>
                  {verifying && <span className="auth-spinner" aria-hidden="true" />}
                </button>

                <div className="auth-otp-links">
                  <button type="button" onClick={() => { setStep('details'); setError(''); }}>
                    ← Use a different email
                  </button>
                  <button
                    type="button"
                    disabled={resendIn > 0}
                    onClick={async () => {
                      setError('');
                      try {
                        const result = await sendEmailOtp({ email: email.trim().toLowerCase(), name: mode === 'signup' ? name.trim() : '', createUser: mode === 'signup' });
                        setSentCode(result?.demoCode || '');
                        setCode(''); setResendIn(30); setExpiresIn(300);
                      } catch (err) { setError(err.message); }
                    }}
                  >
                    {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'done' && (
              <motion.div
                key="done"
                className="auth-done"
                initial={reduce ? false : { opacity: 0, transform: 'scale(0.94)' }}
                animate={{ opacity: 1, transform: 'scale(1)' }}
                transition={{ duration: 0.55, ease: EXPO_OUT }}
              >
                <span className="auth-check" aria-hidden="true">
                  <svg viewBox="0 0 52 52">
                    <circle cx="26" cy="26" r="24" />
                    <path d="M15 27l7.5 7.5L37 19" />
                  </svg>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <i key={i} style={{ '--a': `${i * 36}deg` }} />
                  ))}
                </span>
                <h1 className="auth-title">Verified</h1>
                <p className="auth-sub">
                  {mode === 'signup' ? 'Your THASAF account is ready.' : 'Signed in — good to see you again.'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
