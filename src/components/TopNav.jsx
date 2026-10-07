import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useChat } from '../contexts/ChatContext';
import { useLocale } from '../contexts/LocaleContext';
import { languageLabel } from '../i18n/languages';
import Avatar from './Avatar';
import NotificationBell from './notifications/NotificationBell';

const LANG_FLAGS = {
  Chinese: '🇨🇳', Mandarin: '🇨🇳',
  Spanish: '🇪🇸', French: '🇫🇷', German: '🇩🇪',
  Italian: '🇮🇹', Japanese: '🇯🇵', Korean: '🇰🇷',
  Arabic: '🇸🇦', Turkish: '🇹🇷', English: '🇬🇧',
  Russian: '🇷🇺', Portuguese: '🇵🇹', Hindi: '🇮🇳',
};

export default function TopNav() {
  const { t } = useLocale();
  const { user } = useAuth();
  const { unreadCount, connected } = useChat();
  const { learningLang, t, lang } = useLocale();
  const loc = useLocation();
  const nav = useNavigate();

  const isChat = loc.pathname.startsWith('/chat');

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-line">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">📔</span>
          <span className="text-lg font-extrabold text-pine tracking-tight">{t('auto.daybook')}</span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Connection */}
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
            <span
              className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500' : 'bg-amber-400'}`}
            />
            <span className="text-slate">
              {connected ? t('nav.live') : t('nav.offline')}
            </span>
          </div>

          {/* Learning language button */}
          {learningLang && (
            <button
              onClick={() => nav('/change-language')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-paper transition"
              title={`${t('nav.languageLearning')}: ${languageLabel(learningLang, lang)}`}
            >
              <span className="text-lg leading-none">
                {LANG_FLAGS[learningLang] || '🌐'}
              </span>
            </button>
          )}

          {/* Chat */}
          <Link to="/chat" className="relative p-2 rounded-xl hover:bg-paper transition" aria-label={t('nav.chat')}>
            <span className="text-xl leading-none">💬</span>
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          {/* Notifications */}
          <NotificationBell />

          {/* Avatar */}
          <button onClick={() => nav('/profile')} aria-label={t('nav.profile')} className="rounded-full">
            <Avatar name={user?.username} size={34} />
          </button>
        </div>
      </div>
    </header>
  );
}
