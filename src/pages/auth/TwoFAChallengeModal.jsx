import { uiText } from "../../lib/uiText.js";
import { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

export default function TwoFAChallengeModal({ open, tempToken, username, onVerified, onCancel }) {
  const { t } = useLocale();
  const [code, setCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setCode('');
      setUseBackup(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  if (!open) return null;

  const submit = async (e) => {
    e?.preventDefault?.();
    if (code.length < 6) return toast.error(t('auth.enterFullCode'));
    setSubmitting(true);
    try {
      const r = await api.post('/users/login/verify-2fa', {
        tempToken, code, useBackup,
      });
      if (r.data?.token) {
        toast.success(t('auth.verified'));
        onVerified(r.data);
      } else {
        toast.error(t('auth.verificationFailed'));
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Invalid code');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-900/60 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-xl">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
            <ShieldCheck className="h-6 w-6 text-emerald-700" strokeWidth={2} />
          </div>
          <h2 className="text-lg font-semibold text-ink">{uiText("Two-factor verification")}</h2>
          <p className="mt-1 text-xs text-slate">
            {useBackup
              ? uiText("Enter one of your backup codes")
              : `Enter the 6-digit code from your authenticator app`}
          </p>
          {username && (
            <p className="mt-2 text-xs text-mute">{uiText("Signed in as ")}{username}</p>
          )}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <input
            ref={inputRef}
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, '').slice(0, useBackup ? 12 : 6))}
            placeholder={useBackup ? uiText("BACKUP CODE") : '000000'}
            maxLength={useBackup ? 12 : 6}
            className={`w-full rounded-lg border border-line bg-surface px-4 py-3 text-center ${
              useBackup ? 'text-base font-mono uppercase tracking-widest' : 'text-2xl font-mono tracking-widest'
            } text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20`}
          />

          <button
            type="submit"
            disabled={submitting || code.length < 6}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" />{uiText(" Verifying…")}</>
            ) : uiText("Verify")}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => { setUseBackup(v => !v); setCode(''); }}
              className="cursor-pointer font-medium text-emerald-700 hover:text-emerald-800"
            >
              {useBackup ? uiText("Use authenticator code") : uiText("Use a backup code")}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer font-medium text-slate hover:text-ink"
            >{uiText("Cancel")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
