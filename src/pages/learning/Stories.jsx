import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Sparkles, Clock, Star } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

export default function Stories() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const nav = useNavigate();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.stories') || 'Stories',
    subtitle: `${stories.length} ${stories.length === 1 ? 'story' : 'stories'}`,
  });

  useEffect(() => {
    api.get('/learning/stories')
      .then(r => setStories(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <BookOpen size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.short_stories') || 'Short stories'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.read_listen') || 'Read & listen'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('stories.bannerDesc') || 'Short dialogues and stories to practice daily.'}
            </p>
          </div>

          {/* ─── Section header ─── */}
          {!loading && stories.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.all_stories') || 'All stories'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {stories.length}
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
          ) : stories.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <BookOpen size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.no_stories_yet') || 'No stories yet'}
              </div>
              <div className="text-sm text-zinc-500">
                {t('auto.check_back_soon')}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {stories.map((s, i) => (
                <StoryCard
                  key={s.id}
                  story={s}
                  index={i + 1}
                  isAr={isAr}
                  onClick={() => nav(`/learn/stories/${s.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function StoryCard({ story, index, onClick, isAr }) {
  const title = (isAr && story.title_ar) ? story.title_ar : story.title;
  const description = (isAr && story.description_ar) ? story.description_ar : story.description;
  return (
    <button
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-white border border-zinc-200 p-4 lg:p-5 text-start transition-all hover:border-zinc-300 hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        {/* Book tile */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-transform group-hover:scale-105">
          <BookOpen size={24} strokeWidth={2.25} />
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

          {story.description && (
            <div className="truncate text-xs text-zinc-500 mb-2">
              {description}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {story.difficulty && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Star size={10} strokeWidth={2.5} className="fill-emerald-500 text-emerald-500" />
                {story.difficulty}
              </span>
            )}
            {story.xp_reward > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Sparkles size={10} strokeWidth={2.5} />
                +{story.xp_reward} XP
              </span>
            )}
            {story.duration && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Clock size={10} strokeWidth={2.5} />
                {story.duration}m
              </span>
            )}
          </div>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-50 text-zinc-400 transition-all group-hover:bg-emerald-50 group-hover:text-emerald-600">
          <ChevronRight
            size={18}
            strokeWidth={2.75}
            className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
          />
        </div>
      </div>
    </button>
  );
}
