import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ShieldCheck, ShieldOff, KeyRound, Check, Copy, AlertTriangle,
  Loader2, ArrowLeft,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

export default function Security2FA() {
  const { t } = useLocale();
  const [status, setStatus] = useState({ enabled: false });
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [enabling, setEnabling] = useState(false);
  const [backupCodes, setBackupCodes] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get('/2fa/status');
      setStatus(r.data);
    } catch (e) {
      toast.error(t('profile.twoFAStatusFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const startSetup = async () => {
    try {
      const r = await api.post('/2fa/setup');
      setSetup(r.data);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Setup failed');
    }
  };

  const enable = async (e) => {
    e.preventDefault();
    if (code.length < 6) return toast.error(t('profile.enter6Digit'));
    setEnabling(true);
    try {
      const r = await api.post('/2fa/enable', { code });
      setBackupCodes(r.data.backupCodes);
      setStatus({ enabled: true });
      setSetup(null);
      setCode('');
      toast.success(t('profile.twoFAEnabled'));
    } catch (e) {
      toast.error(e.response?.data?.error || 'Invalid code');
    } finally {
      setEnabling(false);
    }
  };

  const disable = async () => {
    const code = window.prompt('To turn off 2FA, enter the 6-digit code from your authenticator app (or a backup code):');
    if (!code || !code.trim()) return;
    try {
      await api.post('/2fa/disable', { code: code.trim() });
      setStatus({ enabled: false });
      setBackupCodes(null);
      toast.success('2FA disabled');
    } catch (e) {
      toast.error(e.response?.data?.error || t('profile.twoFADisableFailed'));
    }
  };

  const copyAll = () => {
    if (!backupCodes) return;
    navigator.clipboard.writeText(backupCodes.join('\n'));
    toast.success(t('profile.backupCodesCopied'));
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link
        to="/profile"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to profile
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Two-factor authentication
        </h1>
        <p className="mt-1 text-sm text-slate">
          Add an extra layer of security to your account.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center text-sm text-mute">
          Loading…
        </div>
      ) : (
        <>
          {/* Status */}
          <div className="mb-4 rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${status.enabled ? 'bg-emerald-50' : 'bg-raised'}`}>
                  {status.enabled ? (
                    <ShieldCheck className="h-5 w-5 text-emerald-700" strokeWidth={2} />
                  ) : (
                    <ShieldOff className="h-5 w-5 text-slate" strokeWidth={2} />
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-ink">
                    {status.enabled ? 'Enabled' : 'Not enabled'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate">
                    {status.enabled
                      ? 'Your account is protected with TOTP.'
                      : 'Use an authenticator app like Google Authenticator.'}
                  </div>
                </div>
              </div>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                status.enabled
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  : 'bg-raised text-ink ring-line'
              }`}>
                {status.enabled ? 'ACTIVE' : 'OFF'}
              </span>
            </div>
          </div>

          {/* Start setup */}
          {!status.enabled && !setup && (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="text-sm font-semibold text-ink">Enable 2FA</h2>
              <ol className="mt-3 space-y-1.5 text-xs text-slate">
                <li>1. Install Google Authenticator, Authy, or 1Password.</li>
                <li>2. Click "Start setup" and scan the QR code.</li>
                <li>3. Enter the 6-digit code to confirm.</li>
              </ol>
              <button
                onClick={startSetup}
                className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
              >
                <KeyRound className="h-4 w-4" />
                Start setup
              </button>
            </div>
          )}

          {/* Setup flow */}
          {setup && !status.enabled && (
            <div className="rounded-xl border border-line bg-surface p-5">
              <h2 className="text-sm font-semibold text-ink">{t('profile.scanQr')}</h2>
              <div className="mt-4 flex flex-col gap-6 md:flex-row">
                <div className="rounded-lg border border-line bg-surface p-3">
                  <img src={setup.qrDataUrl} alt="2FA QR" className="h-56 w-56" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate">Can't scan? Enter manually:</p>
                  <code className="mt-2 block break-all rounded-lg bg-paper p-3 text-xs font-mono text-ink">
                    {setup.secret}
                  </code>
                  <form onSubmit={enable} className="mt-5 space-y-3">
                    <label className="block text-xs font-medium text-ink">
                      6-digit code from your app
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      autoFocus
                      className="w-40 rounded-lg border border-line bg-surface px-4 py-3 text-center text-2xl font-mono tracking-widest text-ink focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSetup(null)}
                        className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={enabling || code.length !== 6}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {enabling ? (
                          <><Loader2 className="h-4 w-4 animate-spin" /> Verifying…</>
                        ) : (
                          <><Check className="h-4 w-4" /> {t('common.confirm')}</>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Backup codes */}
          {backupCodes && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-amber-900">{t('profile.saveBackupCodes')}</h2>
                  <p className="mt-1 text-xs text-amber-800">
                    Shown once. Store them somewhere safe. Each works once if you lose your phone.
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {backupCodes.map((c, i) => (
                      <code
                        key={i}
                        className="rounded border border-amber-300 bg-surface px-3 py-2 text-center font-mono text-xs text-ink"
                      >
                        {c}
                      </code>
                    ))}
                  </div>
                  <button
                    onClick={copyAll}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy all
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Disable */}
          {status.enabled && (
            <div className="mt-4 rounded-xl border border-line bg-surface p-5">
              <h2 className="text-sm font-semibold text-ink">Disable 2FA</h2>
              <p className="mt-1 text-xs text-slate">
                You'll only need your password to log in.
              </p>
              <button
                onClick={disable}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700"
              >
                <ShieldOff className="h-4 w-4" />
                Disable 2FA
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
