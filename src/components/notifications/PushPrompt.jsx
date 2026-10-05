import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { registerAndGetToken } from '../../lib/push/firebase';

import { useLocale } from '../../contexts/LocaleContext';
const DISMISS_KEY = 'push_prompt_dismissed_at';
const DISMISS_DAYS = 14;

function isDismissedRecently() {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!ts) return false;
    const ageDays = (Date.now() - ts) / 86400000;
    return ageDays < DISMISS_DAYS;
  } catch {
    return false;
  }
}

function hasToken() {
  try {
    return Boolean(localStorage.getItem('push_token'));
  } catch {
    return false;
  }
}

export default function PushPrompt() {
  const { t } = useLocale();
  const [visible, setVisible] = useState(false);
  const [enabling, setEnabling] = useState(false);

  useEffect(() => {
    // Guards
    if (typeof window === 'undefined') return;
    if (!('Notification' in window)) return;                       // unsupported
    if (!('serviceWorker' in navigator)) return;
    if (!localStorage.getItem('token')) return;                     // not signed in
    if (Notification.permission === 'granted' && hasToken()) return; // already on
    if (Notification.permission === 'denied') return;               // hard-blocked
    if (isDismissedRecently()) return;

    // Delay so it doesn't pop on first paint
    const t = setTimeout(() => setVisible(true), 4000);
    return () => clearTimeout(t);
  }, []);

  const handleEnable = async () => {
    setEnabling(true);
    try {
      const token = await registerAndGetToken();
      if (!token) {
        toast.error(t('auto.could_not_enable_notifications'));
        return;
      }
      await api.post('/learning/push/register', { token, platform: 'web' });
      try { localStorage.setItem('push_token', token); } catch {}
      toast.success(t('auto.notifications_enabled'));
      setVisible(false);
    } catch (e) {
      console.error('push enable:', e);
      toast.error(t('auto.failed_to_enable_notifications'));
    } finally {
      setEnabling(false);
    }
  };

  const handleDismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed top-20 right-4 z-50
                    w-[calc(100%-2rem)] max-w-sm animate-[pushSlideDown_300ms_ease-out]">
      <div className="bg-surface rounded-2xl shadow-2xl border border-line p-4 flex gap-3 items-start">

        <div className="shrink-0 w-10 h-10 rounded-xl bg-emerald-100
                        flex items-center justify-center">
          <Bell className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-extrabold text-ink mb-0.5">{t('auto.stay_in_the_loop')}</p>
          <p className="text-xs text-slate leading-snug">{uiText("Get notified about friend requests, achievements, and streak reminders.")}</p>

          <div className="flex gap-2 mt-3">
            <button
              onClick={handleEnable}
              disabled={enabling}
              className="h-9 px-4 rounded-lg bg-emerald-600 text-white text-xs font-extrabold
                         hover:bg-emerald-700 disabled:opacity-60 transition"
            >
              {enabling ? uiText("Enabling…") : uiText("Enable")}
            </button>
            <button
              onClick={handleDismiss}
              disabled={enabling}
              className="h-9 px-4 rounded-lg text-slate text-xs font-bold
                         hover:bg-raised transition"
            >{t('auto.not_now')}</button>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center
                     text-slate hover:bg-raised transition"
          aria-label={t('auto.dismiss')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <style>{`
        @keyframes pushSlideDown {
          from { opacity: 0; transform: translateY(-12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
