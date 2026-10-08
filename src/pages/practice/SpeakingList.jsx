import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Mic, ChevronRight, CheckCircle2, Target, Sparkles,
  ArrowRight, Headphones,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

export default function SpeakingList() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const nav = useNavigate();
  const [prompts, setPrompts] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.speaking') || 'Speaking',
    subtitle: `${prompts.length} ${prompts.length === 1 ? 'prompt' : 'prompts'}`,
    backTo: '/practice',
  });

  useEffect(() => {
    Promise.all([
      api.get('/learning/speaking/prompts').catch(() => ({ data: [] })),
      api.get('/learning/speaking/submissions').catch(() => ({ data: [] })),
    ]).then(([pRes, sRes]) => {
      setPrompts(pRes.data || []);
      setSubmissions(sRes.data || []);
    }).finally(() => setLoading(false));
  }, []);

  const submittedIds = new Set(submissions.map(s => s.prompt_id));
  const pendingCount = prompts.filter(p => !submittedIds.has(p.id)).length;
  const doneCount = prompts.length - pendingCount;

  return (
    <div className="h-full flex flex-col bg-paper">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Mic size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.speaking_practice') || 'Speaking practice'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.practice_pronunciation') || 'Practice pronunciation'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.record_yourself_get_scored_by_our_team') || 'Record yourself and get scored.'}
            </p>

            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                <Mic size={13} />
                <span className="text-sm font-semibold">{pendingCount}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">{t('practice.pending') || 'Pending'}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                <CheckCircle2 size={13} />
                <span className="text-sm font-semibold">{doneCount}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">{t('practice.done') || 'Done'}</span>
              </div>
              <Link
                to="/practice/speaking/review"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-sm font-semibold hover:bg-white/25 transition"
              >
                <Headphones size={13} />
                {t('auto.my_recordings') || 'My recordings'}
                <ArrowRight size={12} className="rtl:rotate-180" />
              </Link>
            </div>
          </div>

          {/* ─── Section header ─── */}
          {!loading && prompts.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate">
                {t('practice.all') || 'All prompts'}
              </h3>
              <span className="text-xs font-semibold text-mute tabular-nums">
                {prompts.length}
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
          ) : prompts.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-line px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Mic size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-ink mb-1">
                {t('auto.no_prompts_yet') || 'No prompts yet'}
              </div>
              <div className="text-sm text-slate">
                {t('auto.check_back_soon') || 'Check back soon'}
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {prompts.map((p, i) => (
                <PromptCard
                  key={p.id}
                  prompt={p}
                  index={i + 1}
                  isAr={isAr}
                  submitted={submittedIds.has(p.id)}
                  onClick={() => nav(`/practice/speaking/${p.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function PromptCard({ prompt, submitted, index, isAr, onClick }) {
  const { t } = useLocale();

  // Real field names from speaking_prompts table
  const target = prompt.target_text || '';       // Chinese text
  const translation = isAr && prompt.translation_ar
    ? prompt.translation_ar
    : prompt.translation || '';
  const pinyin = prompt.pronunciation_hint || '';

  return (
    <button
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl bg-surface border border-line p-4 lg:p-5 text-start transition-all hover:border-line hover:shadow-sm"
    >
      <div className="flex items-center gap-4">
        {/* Icon tile */}
        <div className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
          submitted
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-emerald-50 text-emerald-600'
        }`}>
          <Mic size={24} strokeWidth={2.25} />
          {submitted && (
            <span className="absolute -top-1 -end-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface ring-2 ring-emerald-500">
              <CheckCircle2 size={12} className="text-emerald-600" strokeWidth={3} />
            </span>
          )}
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold text-mute tabular-nums">
              #{String(index).padStart(2, '0')}
            </span>
            {submitted && (
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                {t('practice.done') || 'Done'}
              </span>
            )}
          </div>

          {/* Main line: Chinese target */}
          <div className="truncate text-base font-bold tracking-tight text-ink mb-0.5">
            {target}
          </div>

          {/* Secondary: translation (EN or AR) */}
          {translation && (
            <div className="truncate text-xs text-slate mb-1">
              {translation}
            </div>
          )}

          {/* Pinyin hint */}
          {pinyin && (
            <div className="truncate text-[11px] font-medium text-emerald-600 mb-2">
              {pinyin}
            </div>
          )}

          {/* Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            {prompt.difficulty && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Target size={10} strokeWidth={2.5} />
                {'L' + prompt.difficulty}
              </span>
            )}
            {prompt.xp_reward > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Sparkles size={10} strokeWidth={2.5} />
                +{prompt.xp_reward}{uiText(" XP")}</span>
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
