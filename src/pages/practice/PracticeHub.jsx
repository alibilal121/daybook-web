import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  XCircle, Zap, Radio, Mic, Target, ChevronRight, Dumbbell,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
const MODES = [
  {
    id: 'mistakes',
    to: '/review?tab=mistakes',
    icon: XCircle,
    iconColor: 'text-rose-600',
    iconBg: 'bg-rose-50',
    titleKey: 'practice.mistakesReview',
    subtitleKey: 'practice.practiceTripped',
  },
  {
    id: 'match',
    to: '/practice/match',
    icon: Zap,
    iconColor: 'text-amber-600',
    iconBg: 'bg-amber-50',
    titleKey: 'practice.matchMadness',
    subtitleKey: 'practice.speedMatching',
  },
  {
    id: 'radio',
    to: '/practice/radio',
    icon: Radio,
    iconColor: 'text-sky-600',
    iconBg: 'bg-sky-50',
    titleKey: 'practice.duoRadio',
    subtitleKey: 'practice.listenOnGo',
  },
  {
    id: 'speaking',
    to: '/practice/speaking',
    icon: Mic,
    iconColor: 'text-violet-600',
    iconBg: 'bg-violet-50',
    titleKey: 'practice.speakingMode',
    subtitleKey: 'practice.practicePronun',
  },
  {
    id: 'quests',
    to: '/practice/quests',
    icon: Target,
    iconColor: 'text-emerald-600',
    iconBg: 'bg-emerald-50',
    titleKey: 'practice.sideQuests',
    subtitleKey: 'practice.funChallenges',
  },
];

export default function PracticeHub() {
  const { t } = useLocale();
  const nav = useNavigate();
  useSetPageTitle({ title: t('auto.practice'), icon: '🎯' });
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/learning/practice/summary')
      .then(r => setSummary(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const mistakesCount = summary?.mistakesCount || 0;

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 space-y-6">

          {/* Hero card */}
          <div className="calm-page-hero rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <Dumbbell size={20} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.practice_hub')}</div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-3">{t('auto.ready_to_level_up')}</h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('practice.chooseMode')}
            </p>
          </div>

          {/* Mistakes banner (if any) */}
          {mistakesCount > 0 && (
            <button
              onClick={() => nav('/review?tab=mistakes')}
              className="w-full flex items-center gap-4 bg-rose-50 border border-rose-200 rounded-xl p-5 hover:bg-rose-100 transition text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-surface flex items-center justify-center shrink-0">
                <XCircle size={20} className="text-rose-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-rose-900">
                  {mistakesCount}{uiText(" mistake")}{mistakesCount === 1 ? '' : uiText("s")}{uiText(" to review")}</div>
                <div className="text-xs text-rose-700 mt-0.5">{t('auto.clear_them_out_to_keep_your_xp_streak_going')}</div>
              </div>
              <ChevronRight size={20} className="text-rose-600 shrink-0" />
            </button>
          )}

          {/* Mode grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {MODES.map(mode => (
              <ModeCard
                key={mode.id}
                {...mode}
                title={t(mode.titleKey)}
                subtitle={t(mode.subtitleKey)}
                onClick={() => nav(mode.to)}
              />
            ))}
          </div>

        </div>
      </main>
    </div>
  );
}

function ModeCard({ icon: Icon, iconColor, iconBg, title, subtitle, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group bg-surface rounded-xl border border-line p-5 hover:border-line hover:shadow-sm transition-all text-left flex flex-col"
    >
      <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center mb-4`}>
        <Icon size={20} className={iconColor} strokeWidth={1.75} />
      </div>
      <div className="text-base font-semibold tracking-tight text-ink mb-1">
        {title}
      </div>
      <div className="text-sm text-slate flex-1">
        {subtitle}
      </div>
      <div className="flex items-center justify-end mt-4 pt-3 border-t border-line">
        <ChevronRight
          size={16}
          className="text-mute group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all"
        />
      </div>
    </button>
  );
}
