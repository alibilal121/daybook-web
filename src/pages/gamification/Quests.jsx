import { EryduArt, EryduBadgeIcon } from '../../components/ui/EryduArt';
import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useRewards } from '../../hooks/useRewards';
import { useNavigate } from 'react-router-dom';
import { Target, Sparkles, CheckCircle2, ArrowLeft, Gift } from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function Quests() {
  const rewards = useRewards();
  const { t } = useLocale();
  const nav = useNavigate();
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/learning/gamification/quests')
      .then(r => setQuests(r.data?.quests || r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const completed = quests.filter(q => q.completed || (q.progress >= q.target)).length;
  const totalXp = quests.reduce((sum, q) => sum + (q.reward_gems || q.reward || 0), 0);

  useSetPageTitle({ title: t('auto.daily_quests'), subtitle: `${completed} / ${quests.length}` });

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-5">

          {/* Hero */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Target size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.daily_quests')}</div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">{t('auto.earn_gems_level_up')}</h2>
            <p className="text-sm opacity-90 mt-1">{t('auto.complete_quests_before_midnight_to_collect_re')}</p>
            {quests.length > 0 && (
              <div className="flex items-center gap-4 mt-4 text-sm">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} />
                  <span className="font-medium">{completed}{uiText(" done")}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Sparkles size={15} />
                  <span className="font-medium">{totalXp}{uiText(" 💎 available")}</span>
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-28 bg-surface rounded-xl border border-line animate-pulse" />
              ))}
            </div>
          ) : quests.length === 0 ? (
            <div className="bg-surface rounded-xl border border-line px-6 py-16 text-center">
              <Target size={48} className="text-zinc-200 mx-auto mb-4" />
              <div className="text-base font-semibold text-ink mb-1">{t('auto.no_quests_today')}</div>
              <div className="text-sm text-slate">{t('auto.check_back_tomorrow')}</div>
            </div>
          ) : (
            <div className="space-y-3">
              {quests.map(q => (
                <QuestCard key={q.id} quest={q} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function QuestCard({ quest }) {
  const { t, lang } = useLocale();
  const isAr = (lang || '').startsWith('ar');
  const target = quest.target || 1;
  const progress = quest.progress || 0;
  const done = quest.completed || progress >= target;
  const pct = Math.min(100, (progress / target) * 100);

  return (
    <div className={`bg-surface rounded-xl border p-5 transition ${
      done ? 'border-emerald-200 bg-emerald-50/50' : 'border-line'
    }`}>
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${
          done ? 'bg-emerald-100' : 'bg-paper'
        }`}>
          <EryduBadgeIcon emoji={done ? '✅' : (quest.icon || '🎯')} size={35} />
        </div>

        {/* Body */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-1">
            <div className={`text-base font-semibold tracking-tight ${
              done ? 'text-emerald-900' : 'text-ink'
            }`}>
              {(isAr && quest.title_ar) ? quest.title_ar : quest.title}
            </div>
            <div className="flex items-center gap-1 shrink-0 text-sm font-semibold text-sky-600">
              <EryduArt name="gem" size={17} />
              {quest.reward_gems || quest.reward || 5}
            </div>
          </div>

          {(quest.description || (isAr && quest.description_ar)) && (
            <div className="text-sm text-slate mb-3">
              {(isAr && quest.description_ar) ? quest.description_ar : quest.description}
            </div>
          )}

          {/* Progress */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-raised rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  done ? 'bg-emerald-500' : 'bg-emerald-600'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs font-medium tabular-nums text-slate shrink-0">
              {progress} / {target}
            </span>
          </div>
        </div>
      </div>

      {/* Reward row if complete */}
      {done && (
        <div className="mt-4 pt-4 border-t border-emerald-200 flex items-center gap-2 text-sm font-medium text-emerald-700">
          <Gift size={15} />{t('auto.reward_claimed')}</div>
      )}
    </div>
  );
}
