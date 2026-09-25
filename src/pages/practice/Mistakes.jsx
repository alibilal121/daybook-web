import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useNavigate } from 'react-router-dom';
import { XCircle, CheckCircle, RotateCcw, AlertCircle } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

export default function Mistakes() {
  const { t } = useLocale();
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({
    title: t('auto.mistakes') || 'Mistakes',
    subtitle: `${items.length} to review`,
    backTo: '/practice',
  });

  useEffect(() => {
    api.get('/learning/practice/mistakes')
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
                <RotateCcw size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.review_mistakes') || 'Review mistakes'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.learn_from_errors') || 'Learn from your errors'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.mistakes_banner_desc') || 'Every wrong answer is a chance to improve. Review them here.'}
            </p>

            {items.length > 0 && (
              <div className="mt-4 flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                  <AlertCircle size={13} />
                  <span className="text-sm font-semibold">{items.length}</span>
                  <span className="text-[10px] uppercase tracking-wider opacity-80">
                    {t('auto.to_review') || 'To review'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* ─── Section header ─── */}
          {!loading && items.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.all_mistakes') || 'All mistakes'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {items.length}
              </span>
            </div>
          )}

          {/* ─── List ─── */}
          {loading ? (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-36 bg-white rounded-2xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <CheckCircle size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.all_clear') || 'All clear!'}
              </div>
              <div className="text-sm text-zinc-500 mb-5">
                {t('auto.no_mistakes_to_review_right_now') || 'No mistakes to review right now'}
              </div>
              <button
                onClick={() => nav('/practice')}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
              >
                {t('auto.back_to_practice') || 'Back to practice'}
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {items.map((m, i) => (
                <MistakeCard key={m.id || i} mistake={m} index={i + 1} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function MistakeCard({ mistake, index }) {
  const { t } = useLocale();

  return (
    <div className="group relative w-full overflow-hidden rounded-2xl bg-white border border-zinc-200 p-4 lg:p-5 text-start transition-all hover:border-zinc-300 hover:shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold text-zinc-400 tabular-nums">
            #{String(index).padStart(2, '0')}
          </span>
          {mistake.exercise_type && (
            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
              {mistake.exercise_type}
            </span>
          )}
          {mistake.wrong_count > 1 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
              ×{mistake.wrong_count}
            </span>
          )}
        </div>
        <XCircle size={16} className="text-rose-500 shrink-0" />
      </div>

      {/* Question */}
      <div className="text-[15px] font-bold tracking-tight text-zinc-900 mb-3 leading-snug">
        {mistake.question || t('practice.questionNotAvailable')}
      </div>

      {/* Answers */}
      <div className="space-y-2">
        {/* User answer */}
        <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-100">
          <div className="w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
            ✕
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[9px] font-bold tracking-wider uppercase text-rose-700 mb-0.5">
              {t('auto.your_answer') || 'Your answer'}
            </div>
            <div className="text-sm text-rose-900 truncate">
              {mistake.user_answer || '—'}
            </div>
          </div>
        </div>

        {/* Correct answer */}
        <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
            ✓
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[9px] font-bold tracking-wider uppercase text-emerald-700 mb-0.5">
              {t('auto.correct_answer') || 'Correct answer'}
            </div>
            <div className="text-sm text-emerald-900 font-semibold truncate">
              {mistake.correct_answer || '—'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
