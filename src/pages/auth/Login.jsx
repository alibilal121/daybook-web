import { uiText } from "../../lib/uiText.js";
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/client';
import DaybookMasthead from '../../components/DaybookMasthead';
import DaybookTracks from '../../components/DaybookTracks';
import OAuthButtons from '../../components/auth/OAuthButtons';
import QrLogin from '../../components/auth/QrLogin';
import { getRecaptchaToken } from '../../lib/auth/recaptcha';
import TwoFAChallengeModal from './TwoFAChallengeModal';

import { useLocale } from '../../contexts/LocaleContext';
// ── Palette from Flutter _Palette.light ──
const C = {
  paper:   'rgb(var(--c-paper))',
  surface: 'rgb(var(--c-surface))',
  ink:     'rgb(var(--c-ink))',
  slate:   'rgb(var(--c-slate))',
  line:    'rgb(var(--c-line))',
  pine:    '#4d7258',
  danger:  '#B3261E',
};

// ── Breakpoint hook: 900px = Flutter's wide threshold ──
function useIsWide(breakpoint = 900) {
  const [wide, setWide] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth >= breakpoint
  );
  useEffect(() => {
    const onResize = () => setWide(window.innerWidth >= breakpoint);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);
  return wide;
}

// ── Reveal: fade + slide up with delay ──
function Reveal({ delay = 0, duration = 0.55, children }) {
  return (
    <div
      style={{
        animation: `revealFade ${duration}s cubic-bezier(0.33, 1, 0.68, 1) ${delay}s both`,
      }}
    >
      {children}
    </div>
  );
}

// ── Floating-label text field ──
function FloatInput({
  id, label, type = 'text', value, onChange,
  autoComplete, disabled, rightAdornment, onKeyDown,
}) {
  const [focused, setFocused] = useState(false);
  const floated = focused || (value && value.length > 0);

  return (
    <div style={{ position: 'relative' }}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        autoComplete={autoComplete}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          width: '100%',
          background: C.surface,
          color: C.ink,
          fontSize: 16,
          padding: '22px 18px 10px 18px',
          paddingRight: rightAdornment ? 48 : 18,
          borderRadius: 14,
          border: `${focused ? 1.6 : 1}px solid ${focused ? C.pine : C.line}`,
          outline: 'none',
          transition: 'border-color 0.15s ease',
          fontFamily: 'inherit',
        }}
      />
      <label
        htmlFor={id}
        style={{
          position: 'absolute',
          left: 18,
          pointerEvents: 'none',
          transition: 'all 0.15s ease',
          top: floated ? 8 : '50%',
          transform: floated ? 'translateY(0)' : 'translateY(-50%)',
          fontSize: floated ? 13 : 15.5,
          fontWeight: floated ? 600 : 500,
          letterSpacing: floated ? 0.3 : 0,
          color: floated ? C.pine : C.slate,
        }}
      >
        {label}
      </label>
      {rightAdornment && (
        <div
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {rightAdornment}
        </div>
      )}
    </div>
  );
}

// ── Primary button ──
function PrimaryButton({ children, loading, loadingLabel, onClick, type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading}
      style={{
        width: '100%',
        height: 56,
        borderRadius: 16,
        background: C.pine,
        color: 'rgb(var(--c-surface))',
        fontSize: 16,
        fontWeight: 600,
        letterSpacing: 0.2,
        border: 'none',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.55 : 1,
        boxShadow: loading ? 'none' : '0 8px 20px rgba(43,110,99,0.26)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        transition: 'box-shadow 0.15s, opacity 0.15s, transform 0.1s',
        fontFamily: 'inherit',
      }}
      onMouseDown={(e) => !loading && (e.currentTarget.style.transform = 'scale(0.99)')}
      onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
    >
      {loading ? (
        <>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '2px solid rgba(255,255,255,0.35)',
              borderTopColor: 'rgb(var(--c-surface))',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <span>{loadingLabel || children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

// ── Error note ──
function ErrorNote({ message }) {
  return (
    <div
      role="alert"
      style={{
        background: `${C.danger}12`,
        border: `1px solid ${C.danger}52`,
        borderRadius: 12,
        padding: '13px 14px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke={C.danger}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0, marginTop: 1 }}
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span style={{ color: C.danger, fontSize: 13.5, lineHeight: 1.35 }}>
        {message}
      </span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Main component
// ═══════════════════════════════════════════════════════
export default function Login() {
  const { t, lang } = useLocale();
  const nav = useNavigate();
  const { isAuthenticated, loading:authLoading, login, loginWithGoogle, loginWithApple, completeLogin } = useAuth();
  useEffect(()=>{if(!authLoading&&isAuthenticated)nav('/',{replace:true});},[authLoading,isAuthenticated,nav]);
  const isWide = useIsWide(900);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState(null);
  const [twoFA, setTwoFA] = useState({ open: false, tempToken: null, username: null });
  const [error, setError] = useState(null);

  const submit = async (e) => {
    if (e) e.preventDefault();
    const em = email.trim();
    const pw = password;

    if (!em) { setError(t('auth.enterEmail')); return; }
    if (!pw) { setError(t('auth.enterPassword')); return; }

    setError(null);
    setLoading(true);
    try {
      let recaptchaToken = null;
      if (recaptchaSiteKey) {
        recaptchaToken = await getRecaptchaToken(recaptchaSiteKey, 'login');
      }
      const result = await login(em, pw, { recaptchaToken });

      // 2FA required — show challenge modal
      if (result && result.requires2FA) {
        setTwoFA({ open: true, tempToken: result.tempToken, username: result.username });
        setLoading(false);
        return;
      }

      toast.success(t('auth.welcomeBack'));
      nav('/');
    } catch (err) {
      setError(uiText("That email and password don't match. Check them and try again."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/auth/providers')
      .then((r) => { if (r.data?.recaptcha?.siteKey) setRecaptchaSiteKey(r.data.recaptcha.siteKey); })
      .catch(() => {});
  }, []);

  const Form = (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <FloatInput
        id="login-email"
        label={t('auth.email')}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        disabled={loading}
      />

      <FloatInput
        id="login-password"
        label={t('auth.password')}
        type={showPw ? 'text' : 'password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        disabled={loading}
        rightAdornment={
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            tabIndex={-1}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 6,
              color: C.slate,
              display: 'flex',
              alignItems: 'center',
            }}
            aria-label={showPw ? uiText("Hide password") : uiText("Show password")}
          >
            {showPw ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            )}
          </button>
        }
      />

      {error && (
        <div style={{ paddingTop: 0 }}>
          <ErrorNote message={error} />
        </div>
      )}

      <div style={{ marginTop: 8 }}>
        <PrimaryButton
          type="submit"
          loading={loading}
          loadingLabel="Opening your day"
        >{t('auto.open_my_day')}</PrimaryButton>
      </div>

      <div style={{ textAlign: 'center', marginTop: 6 }}>
        <Link to="/forgot-password" style={{ fontSize: 13, textDecoration: 'underline', color: C.slate }}>
          {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot your password?'}
        </Link>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          marginTop: 2,
          fontSize: 14.5,
        }}
      >
        <span style={{ color: C.slate }}>{t('auth.newHere')}</span>
        <Link
          to="/register"
          style={{
            color: C.pine,
            fontWeight: 600,
            textDecoration: 'none',
            padding: '12px 8px',
          }}
        >{t('auto.create_an_account')}</Link>
      </div>
    </form>
  );

  const SignInOptions = (<>
<QrLogin onApproved={async data => { await completeLogin(data); nav('/'); }} />
              <OAuthButtons
                onSuccess={async (data) => {
                  if (data?.requires2FA) {
                    // Google/Apple account with 2FA on: same code prompt as password login.
                    setTwoFA({ open: true, tempToken: data.tempToken, username: data.username });
                    return;
                  }
                  if (data?.token) {
                    await completeLogin(data);
                    toast.success(t('auth.welcomeBack'));
                    nav('/');
                  }
                }}
              />
  </>);
  const Challenge = (
      <TwoFAChallengeModal
        open={twoFA.open}
        tempToken={twoFA.tempToken}
        username={twoFA.username}
        onVerified={async (data) => {
          await completeLogin(data);
          setTwoFA({ open: false, tempToken: null, username: null });
          toast.success(t('auth.welcomeBack'));
          nav('/');
        }}
        onCancel={() => setTwoFA({ open: false, tempToken: null, username: null })}
      />
  );

  // ──────────────────────────────────────────────────
  //  WIDE LAYOUT (>= 900px): two panes
  // ──────────────────────────────────────────────────
  if (isWide) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: C.paper,
          display: 'flex',
        }}
      >
        {/* Left pane — surface */}
        <div
          style={{
            flex: 6,
            background: C.surface,
            padding: '56px 72px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
          }}
        >
          <div style={{ maxWidth: 480, width: '100%' }}>
            <Reveal delay={0.0}>
              <DaybookMasthead size={60} />
            </Reveal>
            <div style={{ height: 44 }} />
            <Reveal delay={0.08}>
              <DaybookTracks rowGap={19} />
            </Reveal>
          </div>
        </div>

        {/* Divider */}
        <div style={{ width: 1, background: C.line }} />

        {/* Right pane — paper */}
        <div
          style={{
            flex: 5,
            background: C.paper,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '48px 56px',
          }}
        >
          <div style={{ maxWidth: 372, width: '100%' }}>
            <Reveal delay={0.3}>
              <p
                style={{
                  fontSize: 17,
                  lineHeight: 1.4,
                  fontWeight: 600,
                  color: C.ink,
                  margin: 0,
                  marginBottom: 24,
                }}
              >{t('auto.sign_in_to_pick_up_today')}</p>
              {Form}
              {SignInOptions}
            </Reveal>
          </div>
        </div>
        {Challenge}
      </div>
    );
  }

  // ──────────────────────────────────────────────────
  //  COMPACT LAYOUT (< 900px): single column
  // ──────────────────────────────────────────────────
  return (
    <div className="calm-auth"
      style={{
        minHeight: '100vh',
        background: C.paper,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px 28px',
        // Centering + minHeight clips content taller than the visible
        // viewport (e.g. mobile browser chrome eating into 100vh) with no
        // way to scroll to it — that's what was hiding the "Create an
        // account" link at the bottom of this form on small screens.
        overflowY: 'auto',
      }}
    >
      <div style={{ maxWidth: 420, width: '100%' }}>
        <Reveal delay={0.0}>
          <DaybookMasthead size={46} />
        </Reveal>
        <div style={{ height: 28 }} />
        <Reveal delay={0.08}>
          <DaybookTracks rowGap={15} />
        </Reveal>
        <div style={{ height: 30 }} />
        <Reveal delay={0.34}>
          <p style={{ fontSize: 15, lineHeight: 1.4, color: C.slate, margin: 0 }}>{t('auto.sign_in_to_pick_up_today')}</p>
        </Reveal>
        <div style={{ height: 26 }} />
        <Reveal delay={0.4}>
              {Form}
              {SignInOptions}
            </Reveal>
      </div>

      {/* 2FA challenge modal */}
      {Challenge}
    </div>
  );
}
