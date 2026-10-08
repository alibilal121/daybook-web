import './navigation.css';
import { Link, useLocation } from 'react-router-dom';

/* ── project wiring — keep your own paths if these differ ────────── */
import { useLocale } from '../../contexts/LocaleContext';
import { useChat } from '../../contexts/ChatContext';
/* ───────────────────────────────────────────────────────────────── */

import { MOBILE_TABS, isTabActive } from './navModel';
import { Book } from 'lucide-react';
import { useSetupStatus, schoolHidden } from '../../lib/setupStatus';

// People who are not in school get their books in the School tab's place.
const LIBRARY_TAB = { id: 'library', to: '/library', labelKey: 'nav.coherent.library', label: 'Library', Icon: Book };

export default function MobileNav() {
  const setup = useSetupStatus();
  const { t } = useLocale();
  const { unreadCount } = useChat();
  const { pathname } = useLocation();

  const label = (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };

  return (
    <nav
      aria-label={label('nav.primary', 'Main')}
      className="calm-mobile-nav shrink-0 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <div className="flex h-[60px]">
        {MOBILE_TABS.map((tab) => (schoolHidden(setup) && tab.id === 'school' ? LIBRARY_TAB : tab)).map((tab) => {
          const active = isTabActive(tab, pathname);
          const Icon = active && tab.ActiveIcon ? tab.ActiveIcon : tab.Icon;
          const unread = tab.badge === 'chat' ? unreadCount : 0;

          return (
            <Link
              key={tab.id}
              to={tab.to}
              aria-current={active ? 'page' : undefined}
              className="group relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl"
            >
              {/* The bookmark, springing into the tab you just opened */}
              <span
                aria-hidden="true"
                className={[
                  'absolute top-0 h-[3px] w-9 rounded-b-full bg-pine',
                  'origin-center transition-transform duration-300 ease-ribbon',
                  active ? 'scale-x-100' : 'scale-x-0',
                ].join(' ')}
              />

              <span className="relative">
                <Icon
                  size={22}
                  strokeWidth={active ? 2.3 : 1.85}
                  className={[
                    'transition-[color,transform] duration-200',
                    active ? '-translate-y-px text-pine' : 'text-mute group-active:scale-90',
                  ].join(' ')}
                />
                {unread > 0 && (
                  <span className="absolute -top-1.5 start-3 min-w-[17px] rounded-full bg-pine px-1 text-center text-[9px] font-extrabold leading-[17px] text-surface tabular-nums">
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </span>

              <span
                className={[
                  'text-2xs leading-none tracking-tight transition-colors duration-200',
                  active ? 'font-medium text-pine' : 'font-medium text-mute',
                ].join(' ')}
              >
                {label(tab.labelKey, tab.label)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}