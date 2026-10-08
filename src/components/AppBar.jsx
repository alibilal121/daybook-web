import { uiText } from '../lib/uiText.js';
import { Search, Menu } from 'lucide-react';
import { useLocale } from '../contexts/LocaleContext';
import { usePageTitle } from '../contexts/PageTitleContext';
import NotificationBell from './notifications/NotificationBell';

export default function AppBar({ compact = false, onOpenMenu, onOpenSearch } = {}) {
  const { t } = useLocale();
  const {
    title: customTitle,
    icon: customIcon,
    subtitle: customSubtitle,
    titleTrailing: customTitleTrailing,
    rightAction: customRightAction,
  } = usePageTitle();

  const label = (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };

  return (
    <header className="calm-appbar z-30 h-14 shrink-0 border-b border-line bg-surface md:h-16">
      <div className="flex h-full items-center justify-between gap-3 px-3 md:px-7">

        {/* Left — where you are */}
        <div className="flex min-w-0 items-center gap-2">
          {compact && (
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={label('nav.openMenu', 'Open menu')}
              className="-ms-1 shrink-0 rounded-xl p-2 text-slate transition-colors active:bg-raised"
            >
              <Menu size={22} strokeWidth={2} />
            </button>
          )}

          {customIcon && <span className="shrink-0 text-xl leading-none" aria-hidden="true">{customIcon}</span>}
          {customTitleTrailing && <span className="shrink-0">{customTitleTrailing}</span>}
          {customTitle && typeof customTitle !== 'string' && <span className="min-w-0">{customTitle}</span>}
          {customSubtitle != null && <span dir="auto" className="hidden min-w-0 max-w-[180px] truncate rounded-full bg-raised px-2.5 py-0.5 text-[11px] font-bold text-mute tabular-nums sm:inline-block">{uiText(customSubtitle)}</span>}
        </div>

        {/* Right — what you can do here */}
        <div className="flex shrink-0 items-center gap-1">
          {customRightAction}

          {/* Desktop keeps search in the sidebar; the phone needs it up here. */}
          {compact && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={label('appbar.search', 'Search')}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate transition-colors active:bg-raised"
            >
              <Search size={20} strokeWidth={2} />
            </button>
          )}

          <NotificationBell />
        </div>
      </div>
    </header>
  );
}