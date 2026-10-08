import { Link } from 'react-router-dom';
import { Sparkles, BadgeCheck } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { useProStatus, proText } from '../../lib/pro';

/** "Go Pro" card for the main side menu (gradient tile, badge, GO PRO pill). `compact` = round badge only. */
export default function ProNavCard({ compact = false, onNavigate }) {
  const { lang } = useLocale();
  const tx = proText(lang);
  const { data } = useProStatus();
  const isPro = !!data?.is_pro;
  const Icon = isPro ? BadgeCheck : Sparkles;
  const sub = isPro ? tx.pro : (lang === 'ar' ? 'افتح الميزات المميزة' : 'Unlock premium features');

  if (compact) {
    return (
      <Link to="/pro" title={tx.title} aria-label={tx.title} onClick={onNavigate}
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white shadow-md">
        <Icon size={20} />
      </Link>
    );
  }
  return (
    <Link to="/pro" onClick={onNavigate}
      className="flex items-center gap-3 rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-100 to-amber-50 p-3 transition hover:from-amber-200 dark:from-amber-500/20 dark:to-amber-500/10 dark:border-amber-400/30">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-md">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-extrabold text-ink">{tx.title}</span>
        <span className="block truncate text-xs text-slate">{sub}</span>
      </span>
      {!isPro && (
        <span className="shrink-0 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold uppercase text-white">{tx.goPro}</span>
      )}
    </Link>
  );
}
