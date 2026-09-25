import { useState } from 'react';
import { AlertTriangle, X, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';

/**
 * DeleteAccountBanner — shows across every page when the user's account
 * is scheduled for deletion. Click Cancel to clear the pending state.
 *
 * Replaces itself with `null` if there's no pending deletion.
 */
export default function DeleteAccountBanner() {
  const { user, updateUser } = useAuth();
  const { t, lang } = useLocale();
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);

  const scheduledAt = user?.deletion_scheduled_at;
  if (!scheduledAt || hidden) return null;

  const when = new Date(scheduledAt).toLocaleDateString(
    lang === 'ar' ? 'ar-EG' : 'en-GB',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post('/users/me/cancel-delete');
      toast.success(
        t('auto.deletion_cancelled') ||
        (lang === 'ar' ? 'تم إلغاء حذف الحساب' : 'Account deletion cancelled')
      );
      // Clear the field locally so the banner disappears immediately
      if (updateUser) {
        updateUser({ ...user, deletion_scheduled_at: null, deletion_requested_at: null });
      } else {
        setHidden(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel');
    } finally {
      setBusy(false);
    }
  };

  const title = lang === 'ar'
    ? `سيتم حذف حسابك في ${when}`
    : `Your account will be deleted on ${when}`;

  const ctaLabel = lang === 'ar' ? 'إلغاء الحذف' : 'Cancel deletion';
  const subLabel = lang === 'ar'
    ? 'سجّل الدخول خلال 30 يومًا لإلغاء الحذف.'
    : 'Log in within 30 days to keep your account.';

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center gap-3">
      <AlertTriangle size={16} className="text-amber-600 shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-amber-900 truncate">{title}</div>
        <div className="text-[11px] text-amber-700/80 truncate">{subLabel}</div>
      </div>
      <button
        onClick={cancel}
        disabled={busy}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-50"
      >
        {busy ? <Loader2 size={12} className="animate-spin" /> : null}
        {busy ? (lang === 'ar' ? '…' : '…') : ctaLabel}
      </button>
      <button
        onClick={() => setHidden(true)}
        className="shrink-0 p-1 rounded hover:bg-amber-100 text-amber-700/70"
        title={t('auto.hide_for_now')}
      >
        <X size={14} />
      </button>
    </div>
  );
}
