import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  X, CheckCheck, Bell, MessageCircle, GraduationCap, Users,
  Trophy, Trash2, BellOff, Check,
} from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

// ── Flutter DayTone palette (exact iOS system tints) ──────────────────
const TONE = {
  blue:'#3E88F7', sky:'#32ADE6', teal:'#30B0C7', green:'#34C759',
  amber:'#F5A300', orange:'#FF9500', red:'#FF3B30', pink:'#FF2D55',
  purple:'#AF52DE', indigo:'#5856D6', gray:'#8E8E93',
};
const hexRgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const CATEGORY = {
  chat:        { Icon: MessageCircle, tone: 'green'  },
  learning:    { Icon: GraduationCap, tone: 'blue'   },
  social:      { Icon: Users,         tone: 'purple' },
  achievement: { Icon: Trophy,        tone: 'amber'  },
  system:      { Icon: Bell,          tone: 'gray'   },
};
const CATEGORY_ORDER = ['learning', 'social', 'achievement', 'chat', 'system'];

const catTone = (c) => TONE[CATEGORY[c]?.tone] || TONE.gray;
const catIcon = (c) => CATEGORY[c]?.Icon || Bell;

function dayBucket(dateStr) {
  const d = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((today - d) / 86400000);
  if (diff <= 0) return 0;
  if (diff === 1) return 1;
  if (diff < 7) return 2;
  return 3;
}

function formatTime(dateStr, lang) {
  const d = new Date(dateStr);
  const b = dayBucket(dateStr);
  if (b <= 1) return d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString(lang, { month: 'short', day: 'numeric' });
}

export default function NotificationDrawer({
  open, onClose, items = [], loading, unreadCount: totalUnread,
  onMarkRead, onMarkAllRead, onRemove,
}) {
  const { t, lang, isRtl } = useLocale();
  const nav = useNavigate();
  const [filter, setFilter] = useState('all');
  const dialogRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose?.(); }
      if (e.key !== 'Tab') return;
      const controls = [...(dialogRef.current?.querySelectorAll('button, a[href], [tabindex="0"]') || [])]
        .filter((el) => !el.disabled && el.getClientRects().length);
      const first = controls[0], last = controls[controls.length - 1];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // The bell and inbox represent the same categories and server unread total.
  const all = items || [];
  const unreadCount = totalUnread ?? all.filter((n) => !n.read_at).length;

  const presentCats = useMemo(() => {
    const s = new Set();
    for (const n of all) s.add(n.category || 'system');
    const ordered = CATEGORY_ORDER.filter((c) => s.has(c));
    const extras = [...s].filter((c) => !CATEGORY_ORDER.includes(c));
    return [...ordered, ...extras];
  }, [all]);

  // A category filter that no longer has items falls back to All.
  const effectiveFilter =
    filter === 'all' || filter === 'unread' || presentCats.includes(filter)
      ? filter
      : 'all';

  const visible = useMemo(() => {
    if (effectiveFilter === 'unread') return all.filter((n) => !n.read_at);
    if (effectiveFilter !== 'all') {
      return all.filter((n) => (n.category || 'system') === effectiveFilter);
    }
    return all;
  }, [all, effectiveFilter]);

  const groups = useMemo(() => {
    const g = {};
    for (const n of visible) {
      const b = dayBucket(n.created_at);
      (g[b] = g[b] || []).push(n);
    }
    return g;
  }, [visible]);

  const bucketKeys = useMemo(
    () => Object.keys(groups).map(Number).sort((a, b) => a - b),
    [groups]
  );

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

  const catLabel = (cat) => {
    if (cat === 'chat') return t('notif.inboxChat');
    if (cat === 'learning') {
      const v = t('nav.learning'); return v === 'nav.learning' ? 'Learning' : v;
    }
    if (cat === 'social') {
      const v = t('notif.social'); return v === 'notif.social' ? 'Social' : v;
    }
    if (cat === 'achievement') return t('nav.achievements') || 'Achievements';
    const v = t('notif.system'); return v === 'notif.system' ? 'System' : v;
  };

  const bucketLabel = (b) => {
    const key = ['notif.today', 'notif.yesterday', 'notif.thisWeek', 'notif.earlier'][b];
    const fallback = ['Today', 'Yesterday', 'This week', 'Earlier'][b];
    const v = t(key);
    return !v || v === key ? fallback : v;
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100]" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-zinc-900/40" onClick={onClose} aria-hidden />

      <aside
        ref={dialogRef}
        className="absolute inset-y-0 end-0 flex w-full max-w-[460px] flex-col bg-paper shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={t('notif.notifications')}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold tracking-tight text-ink truncate">
              {t('notif.notifications')}
            </h2>
            <p className="mt-0.5 text-xs text-slate">
              {unreadCount > 0
                ? `${unreadCount} ${t('notif.inboxUnread')}`
                : (t('notif.allCaughtUp') || "You're all caught up")}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold
                           text-pine hover:bg-pine/10 transition-colors"
              >
                <CheckCheck size={14} /> {t('notif.markAllRead')}
              </button>
            )}
            <button
              ref={closeRef}
              onClick={onClose}
              aria-label={t('notif.close') || 'Close'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-mute
                         hover:bg-raised transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Filter chips */}
        {all.length > 0 && (
          <div className="shrink-0 bg-surface border-b border-line px-3 py-3 overflow-x-auto whitespace-nowrap
                          [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <FilterChip
              label={t('notif.all') || 'All'}
              selected={effectiveFilter === 'all'}
              onClick={() => setFilter('all')}
            />
            <FilterChip
              label={t('notif.inboxUnread')}
              count={unreadCount}
              selected={effectiveFilter === 'unread'}
              onClick={() => setFilter('unread')}
            />
            {presentCats.map((cat) => (
              <FilterChip
                key={cat}
                label={catLabel(cat)}
                dot={catTone(cat)}
                selected={effectiveFilter === cat}
                onClick={() => setFilter(cat)}
              />
            ))}
          </div>
        )}

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-4 sm:px-4">
          {loading && all.length === 0 ? (
            <Skeleton />
          ) : visible.length === 0 ? (
            <EmptyState filter={effectiveFilter} t={t} />
          ) : (
            bucketKeys.map((b) => (
              <div key={b} className="space-y-2">
                <div className="text-xs font-bold text-slate px-1.5">
                  {bucketLabel(b)}
                </div>
                <div className="bg-surface rounded-[22px] border border-line overflow-hidden">
                  {groups[b].map((n, i) => (
                    <Row
                      key={n.id}
                      n={n}
                      t={t}
                      lang={lang}
                      first={i === 0}
                      onClick={() => handleRowClick(n)}
                      onRemove={onRemove}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>,
    document.body,
  );
}

// ── Pieces ────────────────────────────────────────────────────────────

function FilterChip({ label, count = 0, dot, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 me-2 h-8 px-3.5 rounded-full
                  text-sm font-bold transition-colors border
                  ${selected
                    ? 'bg-pine text-white border-pine'
                    : 'bg-surface text-ink border-line hover:bg-raised'}`}
    >
      {dot && (
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: selected ? '#fff' : dot }}
        />
      )}
      <span>{label}</span>
      {count > 0 && (
        <span
          className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold
                      inline-flex items-center justify-center
                      ${selected ? 'bg-white/25 text-white' : 'bg-pine text-white'}`}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  );
}

function Row({ n, t, lang, first, onClick, onRemove }) {
  const isUnread = !n.read_at;
  const cat = n.category || 'system';
  const tint = catTone(cat);
  const Icon = catIcon(cat);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick?.(); } }}
      className={`group flex items-start gap-3 px-3.5 py-3 cursor-pointer
                  transition-colors
                  ${!first ? 'border-t border-line' : ''}
                  ${isUnread ? 'hover:bg-pine/[0.07]' : 'hover:bg-raised'}`}
      style={isUnread ? { backgroundColor: 'rgb(var(--c-pine) / 0.04)' } : undefined}
    >
      {/* 44px circular tinted icon */}
      <div
        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: hexRgba(tint, 0.14), color: tint }}
      >
        {n.icon
          ? <span className="text-[21px] leading-none">{n.icon}</span>
          : <Icon size={20} strokeWidth={2} />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className={`flex-1 min-w-0 line-clamp-2 text-sm break-words
                          ${isUnread ? 'text-ink font-extrabold' : 'text-ink font-semibold'}`}>
            <span dir="auto">{n.title || t('notif.notifications')}</span>
          </div>
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            <span className={`text-[11px] tabular-nums ${isUnread ? 'text-pine font-bold' : 'text-mute font-medium'}`}>
              {formatTime(n.created_at, lang)}
            </span>
            {isUnread && <span className="w-[9px] h-[9px] rounded-full bg-pine" />}
          </div>
        </div>
        {n.body && (
          <p className="mt-0.5 line-clamp-2 break-words text-xs text-slate [overflow-wrap:anywhere] leading-snug">
            <span dir="auto">{n.body}</span>
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onRemove?.(n.id); }}
        aria-label={t('notif.dismiss') || 'Dismiss'}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md
                   text-mute opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity
                   hover:bg-red-50 hover:text-danger"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function EmptyState({ filter, t }) {
  const isUnread = filter === 'unread';
  const Icon = isUnread ? Check : BellOff;
  const tint = isUnread ? TONE.green : TONE.gray;
  const title = isUnread
    ? (t('notif.allCaughtUp') || "You're all caught up")
    : (t('auto.no_notifications_yet') || 'No notifications yet');
  const sub = t('notif.emptyHint')
    || 'Lessons, friends and achievements will show up here.';

  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
        style={{ backgroundColor: hexRgba(tint, 0.14), color: tint }}
      >
        <Icon size={26} strokeWidth={1.75} />
      </div>
      <p className="text-sm font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-slate">{sub}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-start gap-3 bg-surface rounded-[22px] border border-line p-3.5">
          <div className="w-11 h-11 shrink-0 rounded-full bg-raised animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 rounded bg-raised animate-pulse" />
            <div className="h-3 w-3/4 rounded bg-raised animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
