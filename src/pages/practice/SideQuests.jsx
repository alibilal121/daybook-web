import { EryduBadgeIcon } from '../../components/ui/EryduArt';
import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useRewards } from '../../hooks/useRewards';
import { useNavigate } from 'react-router-dom';
import { Target, ChevronRight, Sparkles, Clock, Zap } from 'lucide-react';
import api from '../../api/client';
import {usePracticeCourse} from '../../lib/usePracticeCourse';
import { useLocale } from '../../contexts/LocaleContext';

export default function SideQuests() {
  const rewards = useRewards();
  const { t, lang: locale } = useLocale();
  const {courseId,courseLoading}=usePracticeCourse();
  const isAr = (locale || '').startsWith('ar');
  const nav = useNavigate();
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.side_quests') || 'Side quests',
    subtitle: `${quests.length} available`,
  });

  useEffect(() => {
    let live=true;setLoading(true);setQuests([]);
    if(courseLoading)return()=>{live=false};
    if(!courseId){setLoading(false);return()=>{live=false};}
    api.get('/side-quests',{headers:{'x-learning-course':courseId},params:{course_id:courseId}})
      .then(r => {if(live)setQuests(r.data || []);})
      .catch(() => {})
      .finally(() => {if(live)setLoading(false);});
    return()=>{live=false};
  }, [courseId,courseLoading]);

  return (
    <div className="h-full flex flex-col bg-paper">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Target size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.side_quests') || 'Side quests'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.quick_challenges') || 'Quick challenges'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.side_quests_banner_desc') || 'Fast exercises to sharpen your skills between lessons.'}
            </p>
          </div>

          {/* ─── Section header ─── */}
          {!loading && quests.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate">
                {t('auto.all_quests') || 'All quests'}
              </h3>
              <span className="text-xs font-semibold text-mute tabular-nums">
                {quests.length}
              </span>
            </div>
          )}

          {/* ─── List ─── */}
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-28 bg-surface rounded-2xl border border-line animate-pulse" />
              ))}
            </div>
          ) : quests.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-line px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Target size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-ink mb-1">
                {t('auto.no_quests_yet') || 'No quests yet'}
              </div>
              <div className="text-sm text-slate mb-5">
                {t('auto.check_back_soon_for_new_challenges') || 'Check back soon for new challenges'}
              </div>
              <button
                onClick={() => nav('/review')}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                {t('auto.back_to_practice') || 'Back to practice'}
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {quests.map((q, i) => (
                <QuestCard
                  key={q.id}
                  quest={q}
                  index={i + 1}
                  isAr={isAr}
                  rewards={rewards}
                  onClick={() => nav(`/practice/quests/${q.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function QuestCard({ quest, index, isAr, rewards, onClick }) {
  const { t } = useLocale();
  const title = (isAr && quest.title_ar) ? quest.title_ar : quest.title;
  const description = (isAr && quest.description_ar) ? quest.description_ar : quest.description;

  return (
    <button
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-surface border border-line p-4 lg:p-5 text-start transition-all hover:border-line hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        {/* Icon tile */}
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-2xl transition-transform group-hover:scale-105">
          <EryduBadgeIcon emoji={quest.icon || '🎯'} size={28} />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold text-mute tabular-nums">
              #{String(index).padStart(2, '0')}
            </span>
            {quest.completed && (
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                {t('practice.done') || 'Done'}
              </span>
            )}
          </div>

          <div className="truncate text-[15px] font-bold tracking-tight text-ink mb-1">
            {title}
          </div>

          {description && (
            <div className="truncate text-xs text-slate mb-2">
              {description}
            </div>
          )}

          {/* Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            {quest.timeLimitSeconds && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Clock size={10} strokeWidth={2.5} />
                {quest.timeLimitSeconds}{uiText("s")}</span>
            )}
            {quest.exerciseCount && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Zap size={10} strokeWidth={2.5} />
                {quest.exerciseCount} Q
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <Sparkles size={10} strokeWidth={2.5} />
              +{rewards.get('side_quest_base', quest.xpReward || 20)}{uiText(" XP")}</span>
          </div>
        </div>

        {/* Chevron */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper text-mute transition-all group-hover:bg-emerald-50 group-hover:text-emerald-600">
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
