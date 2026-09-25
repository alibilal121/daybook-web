import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useLocale } from '../../contexts/LocaleContext';
import { Link } from 'react-router-dom';
import { Activity, Users } from 'lucide-react';
import api from '../../api/client';

export default function Feed() {
  const { t } = useLocale();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.activity') || 'Activity',
    subtitle: `${items.length} ${items.length === 1 ? 'event' : 'events'}`,
  });

  useEffect(() => {
    api.get('/social/feed?limit=50')
      .then(r => setItems(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Activity size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.activity') || 'Activity'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.friends_activity') || "What's happening"}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.feed_banner_desc') || 'See what your friends are up to on Daybook.'}
            </p>
          </div>

          {/* ─── Section header ─── */}
          {!loading && items.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.recent') || 'Recent'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {items.length}
              </span>
            </div>
          )}

          {/* ─── List ─── */}
          {loading ? (
            <div className="grid gap-2 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-white rounded-2xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Activity size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.nothing_here_yet') || 'Nothing here yet'}
              </div>
              <div className="text-sm text-zinc-500 max-w-xs mx-auto mb-5">
                {t('auto.complete_a_lesson_to_appear_in_the_feed') || 'Complete a lesson to appear in the feed'}
              </div>
              <Link
                to="/learn"
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                {t('auto.go_to_learn') || 'Go to Learn'}
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100">
              {items.map(a => (
                <ActivityRow key={a.id} activity={a} t={t} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function ActivityRow({ activity, t }) {
  const initial = (activity.username?.[0] || '?').toUpperCase();
  // Stable emerald-family color from username hash
  const colors = [
    'bg-emerald-100 text-emerald-700',
    'bg-emerald-50 text-emerald-600',
    'bg-teal-100 text-teal-700',
    'bg-emerald-200 text-emerald-800',
  ];
  const colorIdx = (activity.username?.charCodeAt(0) || 0) % colors.length;
  const colorClass = colors[colorIdx];

  return (
    <div className="p-4 flex items-start gap-3 hover:bg-zinc-50 transition">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${colorClass}`}>
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-zinc-700">
          <span className="font-semibold text-zinc-900">{activity.username}</span>
          {' '}
          <span>{activity.title}</span>
        </div>
        {activity.subtitle && (
          <div className="text-xs text-zinc-500 mt-0.5 truncate">
            {activity.subtitle}
          </div>
        )}
        <div className="text-[11px] text-zinc-400 mt-1 font-medium">
          {timeAgo(activity.createdAt, t)}
        </div>
      </div>
      {activity.icon && (
        <div className="w-9 h-9 rounded-lg bg-zinc-50 flex items-center justify-center text-lg shrink-0">
          {activity.icon}
        </div>
      )}
    </div>
  );
}

// Fixed: no hook inside — t passed as argument
function timeAgo(iso, t) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return t('feed.justNow') || 'just now';
  if (m < 60) return `${m}${t('feed.minutesShort') || 'm'}`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}${t('feed.hoursShort') || 'h'}`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}${t('feed.daysShort') || 'd'}`;
  return new Date(iso).toLocaleDateString();
}
