import { lazy, Suspense } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { BookOpenCheck, FileWarning } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { VocabReviewPanel } from '../learning/VocabReview';
import { cn } from '../../lib/utils';

// Mistakes now exports a panel (no page title / back link) for embedding here.
const MistakesPanel = lazy(() =>
  import('../practice/Mistakes').then((m) => ({ default: m.MistakesPanel })),
);

const TABS = [
  { id: 'words',    labelKey: 'review.words',  label: 'Words',    icon: BookOpenCheck },
  { id: 'mistakes', labelKey: 'page.mistakes', label: 'Mistakes', icon: FileWarning },
];

/**
 * Language review: words (spaced repetition) and recent mistakes.
 * School skills are reviewed under School (/school/review).
 */
export default function ReviewHub() {
  const { t } = useLocale();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'words';
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };

  useSetPageTitle({ title: tr('page.review', 'Review') });

  // Do not conditionally skip hooks when an old school-review link is opened.
  if (params.get('tab') === 'school') return <Navigate to="/school/review" replace />;

  const changeTab = (nextTab) => {
    const next = new URLSearchParams(params);
    if (nextTab === 'words') next.delete('tab');
    else next.set('tab', nextTab);
    setParams(next, { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-paper">
      <div className="shrink-0 border-b border-line bg-surface px-4 py-3 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1400px] items-center">
          {/* Segmented control: one clear "you are here" state */}
          <div
            role="tablist"
            aria-label={tr('page.review', 'Review')}
            className="flex w-full gap-1 rounded-2xl bg-raised p-1 sm:w-auto"
          >
            {TABS.map((x) => {
              const Icon = x.icon;
              const active = tab === x.id;
              return (
                <button
                  key={x.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => changeTab(x.id)}
                  className={cn(
                    'inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold transition sm:flex-none sm:px-6',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2',
                    active
                      ? 'bg-surface text-pine shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-slate hover:text-ink',
                  )}
                >
                  <Icon size={16} aria-hidden="true" />
                  {tr(x.labelKey, x.label)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <Suspense fallback={null}>
          {tab === 'words' && <VocabReviewPanel courseId={params.get('courseId')} embedded />}
          {tab === 'mistakes' && <MistakesPanel />}
        </Suspense>
      </div>
    </div>
  );
}
