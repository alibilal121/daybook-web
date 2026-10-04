import { uiText } from "../../lib/uiText.js";
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { renderGoogleButton } from '../../lib/auth/google';
import { signInWithApple } from '../../lib/auth/apple';
import { useLocale } from '../../contexts/LocaleContext';

export default function OAuthButtons({ onSuccess }) {
  const { t } = useLocale();
  const googleRef = useRef(null);
  const [providers, setProviders] = useState({ google: { enabled: false }, apple: { enabled: false } });
  const [busyApple, setBusyApple] = useState(false);
  const [appleConfig, setAppleConfig] = useState(null);

  useEffect(() => {
    let cancelled = false;
    // Used to also call the admin-only /admin/integrations/apple endpoint
    // here — its own comment said "public info not needed, skip" but the
    // call was never actually removed. From a logged-out page that 401s,
    // and the API client's global interceptor treats any 401 as a dead
    // session and hard-redirects to /login — which is what was bouncing
    // people straight off the register page.
    api.get('/auth/providers').catch(() => ({ data: {} })).then((pRes) => {
      if (cancelled) return;
      setProviders(pRes.data || { google: { enabled: false }, apple: { enabled: false } });
    });
    return () => { cancelled = true; };
  }, []);

  // Render Google button when enabled
  useEffect(() => {
    if (!providers.google?.enabled || !googleRef.current) return;
    (async () => {
      try {
        // Need the Google client_id — fetch from a public config endpoint
        const r = await api.get('/auth/google/client-id').catch(() => ({ data: null }));
        const clientId = r.data?.clientId;
        if (!clientId) return;
        await renderGoogleButton(googleRef.current, clientId, async (idToken) => {
          try {
            const s = await api.post('/auth/google', { idToken });
            onSuccess?.(s.data);
          } catch (e) {
            toast.error(e.response?.data?.error || 'Google sign-in failed');
          }
        });
      } catch (e) {
        console.warn('google render failed:', e.message);
      }
    })();
  }, [providers.google?.enabled, onSuccess]);

  const handleApple = async () => {
    setBusyApple(true);
    try {
      const r = await api.get('/auth/apple/client-id').catch(() => ({ data: null }));
      const cfg = r.data;
      if (!cfg?.clientId) {
        toast.error(t('auth.appleNotConfigured'));
        return;
      }
      const data = await signInWithApple({
        clientId: cfg.clientId,
        redirectURI: cfg.redirectUri,
      });
      const s = await api.post('/auth/apple', data);
      onSuccess?.(s.data);
    } catch (e) {
      if (e?.error !== 'popup_closed_by_user') {
        toast.error(e.response?.data?.error || e.message || 'Apple sign-in failed');
      }
    } finally {
      setBusyApple(false);
    }
  };

  if (!providers.google?.enabled && !providers.apple?.enabled) return null;

  return (
    <div className="mt-6 space-y-3">
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        <span className="relative bg-surface px-3 text-xs text-slate">{uiText("or continue with")}</span>
      </div>

      {providers.google?.enabled && (
        <div ref={googleRef} className="flex justify-center" />
      )}

      {providers.apple?.enabled && (
        <button
          type="button"
          onClick={handleApple}
          disabled={busyApple}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
          </svg>
          {busyApple ? uiText("Signing in…") : uiText("Sign in with Apple")}
        </button>
      )}
    </div>
  );
}
