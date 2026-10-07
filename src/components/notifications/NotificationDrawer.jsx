import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  X, CheckCheck, Inbox, Bell, MessageSquare, GraduationCap,
  Users, Settings, Trash2, Trophy,
} from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

const CATEGORY_META = {
  chat:     { icon: MessageSquare, tone: 'bg-emerald-50 text-emerald-700' },
  learning: { icon: GraduationCap, tone: 'bg-blue-50 text-blue-700' },
  social:   { icon: Users,         tone: 'bg-purple-50 text-purple-700' },
  system:   { icon: Settings,      tone: 'bg-zinc-100 text-zinc-700' },
  achievement: { icon: Trophy,     tone: 'bg-amber-50 text-amber-700' },
};

function timeAgo(iso) {
  if (!iso) return '';
  try {
    const then = new Date(iso).getTime();
    const diff = Math.max(0, Date.now() - then);
    const m = Math.floor(diff / 60_000);
    if (m < 1) return 'now';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d`;
    return new Date(iso).toLocaleDateString();
  } catch {
    return '';
  }
}

export default function NotificationDrawer({
  open,
  onClose,
  items = [],
  loading,
  onMarkRead,
  onMarkAllRead,
  onRemove,
}) {
  const { t } = useLocale();
  const nav = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;

  const handleRowClick = async (n) => {
    if (!n.read_at) await onMarkRead?.(n.id);
    if (n.action_url) {
      onClose?.();
      if (/^https?:\/\//.test(n.action_url)) {
        window.location.href = n.action_url;
      } else {
        nav(n.action_url.replace(/^\/app/, '') || '/');
      }
    }
  };

  const unread = items.filter((n) => !n.read_at).length;

  // Portal to <body>: the header/page wrappers create stacking contexts that would trap a fixed child behind the page.
  return createPortal(
    <div className="fixed inset-0 z-[1000]">
      <div className="absolute inset-0 bg-zinc-900/40" onClick={onClose} aria-hidden />

      <aside
        className="absolute inset-y-0 end-0 flex w-full max-w-[420px] flex-col bg-white shadow-2xl"
        role="dialog"
        aria-label={t('notif.notifications')}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">{t('notif.notifications')}</h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {unread > 0 ? `${unread} unread` : 'You\'re all caught up'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button
                onClick={onMarkAllRead}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              aria-label={t('notif.close')}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {loading && items.length === 0 ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3.5">
                  <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-zinc-200/70" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-200/70" />
                    <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-200/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
                <Inbox className="h-6 w-6 text-zinc-400" strokeWidth={1.75} />
              </div>
              <p className="text-sm font-medium text-zinc-800">{t('notif.noNotifications')}</p>
              <p className="mt-1 max-w-xs text-xs text-zinc-500">
                You'll see updates about messages, lessons, and friends here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {items.map((n) => {
                const meta = CATEGORY_META[n.category] || CATEGORY_META.system;
                const Icon = meta.icon;
                const isUnread = !n.read_at;

                return (
                  <li key={n.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => handleRowClick(n)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleRowClick(n); }}
                      className={`group flex cursor-pointer items-start gap-3 px-5 py-3.5 transition-colors ${
                        isUnread ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'hover:bg-zinc-50'
                      }`}
                    >
                      {/* Icon */}
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.tone}`}>
                        {n.icon ? (
                          <span className="text-base leading-none">{n.icon}</span>
                        ) : (
                          <Icon className="h-4 w-4" strokeWidth={2} />
                        )}
                      </div>

                      {/* Body */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className={`truncate text-sm ${isUnread ? 'font-semibold text-zinc-900' : 'font-medium text-zinc-800'}`}>
                            {n.title || 'Notification'}
                          </div>
                          <span className="shrink-0 text-[11px] tabular-nums text-zinc-400">
                            {timeAgo(n.created_at)}
                          </span>
                        </div>
                        {n.body && (
                          <p className="mt-0.5 line-clamp-2 break-words text-xs text-zinc-600 [overflow-wrap:anywhere]">
                            {n.body}
                          </p>
                        )}
                      </div>

                      {/* Dismiss */}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onRemove?.(n.id); }}
                        aria-label={t('notif.dismiss')}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-400 opacity-0 transition-opacity hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Unread dot */}
                      {isUnread && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-5 py-2.5 text-xs text-zinc-500">
          <span>{items.length} total</span>
          <button
            onClick={() => { onClose?.(); nav('/notifications'); }}
            className="cursor-pointer font-medium text-emerald-700 hover:text-emerald-800"
          >
            View all
          </button>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
