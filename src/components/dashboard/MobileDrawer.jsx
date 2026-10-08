import './navigation.css';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, Search, Bookmark, Sun, Moon } from 'lucide-react';

/* ── project wiring — keep your own paths if these differ ────────── */
import { useLocale } from '../../contexts/LocaleContext';
import { useChat } from '../../contexts/ChatContext';
/* ───────────────────────────────────────────────────────────────── */

import { NAV_SECTIONS, isActiveItem } from './navModel';
import { LifeBuoy } from 'lucide-react';
import { openSupport, useSupportInfo } from '../support/SupportButton';
import ProNavCard from '../pro/ProNavCard';
import { useSetupStatus, schoolHidden } from '../../lib/setupStatus';

/**
 * The phone has room for five tabs; the app has forty destinations.
 * This is where the rest live.
 */
export default function MobileDrawer({ open, onClose, onOpenSearch }) {
  const hideSchool = schoolHidden(useSetupStatus()); // hooks stay above the early return
  const { t } = useLocale();
  const { unreadCount } = useChat();
  const loc = useLocation();
  const closeRef = useRef(null);

  const label = (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };

  // Close once the person actually goes somewhere (not on open).
  const openedAt = useRef(loc.pathname);
  useEffect(() => {
    if (!open) { openedAt.current = loc.pathname; return; }
    if (loc.pathname !== openedAt.current) onClose();
  }, [loc.pathname, open]);

  // Escape closes; the page behind stays put.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const supportOn = !!useSupportInfo()?.enabled;
  const links = NAV_SECTIONS.filter((s) => s.kind === 'link' && s.id !== 'today' && s.id !== 'pro');
  const groups = NAV_SECTIONS.filter((s) => s.kind === 'group' && !(hideSchool && s.id === 'school'));
  const home = NAV_SECTIONS.find((s) => s.id === 'today');
  const dark = document.documentElement.classList.contains('dark');

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
    onClose();
  };

  const Row = ({ item, nested }) => {
    const active = isActiveItem(item, loc);
    const Icon = active && item.ActiveIcon ? item.ActiveIcon : item.Icon;
    return (
      <Link
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={[
          'relative flex min-h-11 items-center gap-3 rounded-xl py-2.5 transition-colors',
          nested ? 'ps-3 pe-3' : 'px-3',
          active ? 'bg-pine/[0.09] font-medium text-ink' : 'font-medium text-slate active:bg-raised',
        ].join(' ')}
      >
        {active && (
          <span aria-hidden="true" className="absolute inset-y-2 -start-3 w-[3px] rounded-full bg-pine" />
        )}
        <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? 'shrink-0 text-pine' : 'shrink-0 text-mute'} />
        <span className="sidebar-label min-w-0 flex-1 text-start">{label(item.labelKey, item.label)}</span>
        {item.badge === 'chat' && unreadCount > 0 && (
          <span className="rounded-full bg-pine px-1.5 py-0.5 text-2xs font-bold leading-none text-surface">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        type="button"
        aria-label={label('common.close', 'Close menu')}
        onClick={onClose}
        className="absolute inset-0 animate-fadeIn bg-ink/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={label('nav.primary', 'Main')}
        className="original-sidebar original-drawer absolute inset-y-0 start-0 flex w-[86%] max-w-[330px] animate-sheetIn flex-col bg-surface shadow-pop"
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-pine">
            <Bookmark size={15} strokeWidth={0} className="fill-surface" />
          </span>
          <span className="flex-1 text-[15px] font-extrabold tracking-tight text-ink">
            {label('auto.daybook', 'Daybook')}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={label('common.close', 'Close menu')}
            className="rounded-lg p-2 text-mute active:bg-raised"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        <div className="shrink-0 px-4 pt-3">
          <button
            type="button"
            onClick={() => { onClose(); onOpenSearch?.(); }}
            className="flex w-full items-center gap-2 rounded-xl border border-line bg-raised px-3 py-2.5 text-slate"
          >
            <Search size={16} strokeWidth={2} className="text-mute" />
            <span className="sidebar-label">{label('nav.coherent.search', 'Search')}</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-3">
          {home && <Row item={home} />}
          <div className="my-2"><ProNavCard onNavigate={onClose} /></div>

          {groups.map((section) => (
            <section key={section.id} className="mt-3">
              <h2 className="sidebar-label mb-1 px-3 text-slate">
                {label(section.labelKey, section.label)}
              </h2>
              <div className="flex flex-col gap-px">
                {section.items.map((item) => <Row key={item.to} item={item} nested />)}
              </div>
            </section>
          ))}

          <div className="mt-4 flex flex-col gap-px border-t border-line pt-3">
            {links.map((item) => <Row key={item.id} item={item} />)}
            {supportOn && (
              <button
                type="button"
                onClick={() => { onClose(); openSupport(); }}
                className="relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-slate transition-colors active:bg-raised"
              >
                <LifeBuoy size={16} strokeWidth={1.8} className="shrink-0 text-mute" />
                <span className="sidebar-label min-w-0 flex-1 text-start">{label('nav.support', 'Support')}</span>
              </button>
            )}
          </div>
        </nav>

        <div className="shrink-0 border-t border-line px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-slate active:bg-raised"
          >
            {dark ? <Sun size={19} strokeWidth={1.9} className="text-mute" />
                  : <Moon size={19} strokeWidth={1.9} className="text-mute" />}
            <span className="sidebar-label">
              {dark ? label('nav.coherent.lightMode', 'Light mode') : label('nav.coherent.darkMode', 'Dark mode')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}