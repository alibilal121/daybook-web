import { EryduBadgeIcon } from '../../components/ui/EryduArt';
import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Theater, ChevronRight, Sparkles, Target, Lock } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

export default function RoleplayList() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const nav = useNavigate();
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.ai_roleplay') || 'AI Roleplay',
    icon: '🎭',
  });

  useEffect(() => {
    api.get('/learning/roleplay/scenarios')
      .then(r => setScenarios(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-full flex flex-col bg-paper">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Theater size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.ai_roleplay') || 'AI Roleplay'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.have_a_real_conversation') || 'Have a real conversation'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('roleplay.bannerDesc') || 'Practice real conversations with AI characters.'}
            </p>
          </div>

          {/* ─── Section header ─── */}
          {!loading && scenarios.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate">
                {t('auto.all_scenarios') || 'All scenarios'}
              </h3>
              <span className="text-xs font-semibold text-mute tabular-nums">
                {scenarios.length}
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
          ) : scenarios.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-line px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Theater size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-ink mb-1">
                {t('auto.no_scenarios_yet') || 'No scenarios yet'}
              </div>
              <div className="text-sm text-slate">
                {t('auto.check_back_soon') || 'Check back soon'}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {scenarios.map((s, i) => (
                <ScenarioCard
                  key={s.id}
                  scenario={s}
                  index={i + 1}
                  isAr={isAr}
                  onClick={() => nav(`/practice/roleplay/${s.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ScenarioCard({ scenario, index, onClick, isAr }) {
  const { t } = useLocale();
  const title = (isAr && scenario.title_ar) ? scenario.title_ar : scenario.title;
  const description = (isAr && scenario.description_ar) ? scenario.description_ar : scenario.description;
  const locked = scenario.locked || false;

  return (
    <button
      onClick={onClick}
      disabled={locked}
      className={`group relative w-full overflow-hidden rounded-2xl bg-surface border border-line p-4 lg:p-5 text-start transition-all ${
        locked
          ? 'opacity-60 cursor-not-allowed'
          : 'hover:border-line hover:shadow-sm'
      }`}
    >
      <div className="flex items-center gap-4">
        {/* Icon tile */}
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-2xl transition-transform ${
          locked
            ? 'bg-raised'
            : 'bg-emerald-50 text-emerald-600 group-hover:scale-105'
        }`}>
          {locked ? <Lock size={22} className="text-mute" /> : <EryduBadgeIcon emoji={scenario.icon || '🎭'} size={28} />}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold text-mute tabular-nums">
              #{String(index).padStart(2, '0')}
            </span>
          </div>

          <div className="truncate text-[15px] font-bold tracking-tight text-ink mb-1">
            {title}
          </div>

          {scenario.description && (
            <div className="truncate text-xs text-slate mb-2">
              {description}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {scenario.difficulty && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Target size={10} strokeWidth={2.5} />
                {scenario.difficulty}
              </span>
            )}
            {scenario.xp_reward > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Sparkles size={10} strokeWidth={2.5} />
                +{scenario.xp_reward}{uiText(" XP")}</span>
            )}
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
