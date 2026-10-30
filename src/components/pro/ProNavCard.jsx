import { Link, useLocation } from 'react-router-dom';
import { Sparkles, Crown } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { useProStatus, proText } from '../../lib/pro';

/**
 * "Go Pro" entry for the main side menu. Same look as every other menu row
 * (green accent, same height); a small pill marks it as an upgrade.
 * `compact` = rail tile (icon only).
 */
export default function ProNavCard({ compact = false, onNavigate }) {
  const { lang } = useLocale();
  const tx = proText(lang);
  const { data } = useProStatus();
  const loc = useLocation();
  const isPro = !!data?.is_pro;
  const active = loc.pathname.startsWith('/pro');
  const Icon = isPro ? Crown : Sparkles;

  if (compact) {
    return (
      <Link to="/pro" title={tx.title} aria-label={tx.title} onClick={onNavigate}
        className={[
          'mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] transition-colors duration-150',
          active ? 'bg-pine/[0.12] text-pine' : 'text-pine hover:bg-raised',
        ].join(' ')}>
        <Icon size={20} strokeWidth={2} aria-hidden="true" className={isPro ? "text-amber-600 dark:text-amber-300" : undefined} />
      </Link>
    );
  }
  return (
    <Link to="/pro" onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={[
        'sidebar-row group flex items-center gap-2.5 rounded-xl px-2.5 font-medium transition-colors duration-150',
        active ? 'bg-pine/[0.09] text-ink' : 'text-slate hover:bg-raised hover:text-ink',
      ].join(' ')}>
      <Icon size={18} strokeWidth={2} aria-hidden="true" className={isPro ? "shrink-0 text-amber-600 dark:text-amber-300" : "shrink-0 text-pine"} />
      <span className="sidebar-label min-w-0 flex-1 truncate text-start">{isPro ? tx.pro : tx.title}</span>
      {!isPro && (
        <span className="ms-auto shrink-0 rounded-full bg-pine px-1.5 py-0.5 text-2xs font-bold uppercase leading-none text-surface">{tx.goPro}</span>
      )}
    </Link>
  );
}
