import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Radio as RadioIcon, Play, Clock, Headphones, MessageSquare } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

export default function Radio() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const nav = useNavigate();
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.duoradio') || 'Radio',
    subtitle: `${episodes.length} ${episodes.length === 1 ? 'episode' : 'episodes'}`,
  });

  useEffect(() => {
    api.get('/learning/radio/episodes')
      .then(r => setEpisodes(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const play = async (ep) => {
    try {
      await api.post(`/learning/radio/episodes/${ep.id}/play`).catch(() => {});
      toast.success(`Playing: ${ep.title}`);
      nav(`/practice/radio/${ep.id}`);
    } catch {
      toast.error(t('practice.failedToPlay'));
    }
  };

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <RadioIcon size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.listen_learn') || 'Listen & learn'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.immerse_yourself') || 'Immerse yourself'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              Real conversations. Real speed. Perfect for practice on the go.
            </p>
          </div>

          {/* ─── Section header ─── */}
          {!loading && episodes.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.episodes') || 'Episodes'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {episodes.length}
              </span>
            </div>
          )}

          {/* ─── List ─── */}
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-28 bg-white rounded-2xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : episodes.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Headphones size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.new_radio_episodes_will_appear_soon') || 'New episodes soon'}
              </div>
              <div className="text-sm text-zinc-500">
                {t('auto.check_back_soon') || 'Check back soon'}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {episodes.map((ep, i) => (
                <EpisodeCard
                  key={ep.id}
                  episode={ep}
                  index={i + 1}
                  isAr={isAr}
                  onClick={() => play(ep)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function EpisodeCard({ episode, index, isAr, onClick }) {
  const { t } = useLocale();
  const title = (isAr && episode.title_ar) ? episode.title_ar : episode.title;
  const description = (isAr && episode.description_ar) ? episode.description_ar : episode.description;

  return (
    <button
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-white border border-zinc-200 p-4 lg:p-5 text-start transition-all hover:border-zinc-300 hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        {/* Play icon tile */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-105">
          <Play size={22} className="fill-current" strokeWidth={2.5} />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold text-zinc-400 tabular-nums">
              #{String(index).padStart(2, '0')}
            </span>
          </div>

          <div className="truncate text-[15px] font-bold tracking-tight text-zinc-900 mb-1">
            {title}
          </div>

          {description && (
            <div className="truncate text-xs text-zinc-500 mb-2">
              {description}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {episode.lines_count > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <MessageSquare size={10} strokeWidth={2.5} />
                {episode.lines_count} lines
              </span>
            )}
            {episode.duration_seconds && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Clock size={10} strokeWidth={2.5} />
                {episode.duration_seconds}s
              </span>
            )}
          </div>
        </div>

        {/* Right-side play glyph */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-50 text-zinc-400 transition-all group-hover:bg-emerald-50 group-hover:text-emerald-600">
          <Play size={14} strokeWidth={2.75} className="fill-current" />
        </div>
      </div>
    </button>
  );
}
