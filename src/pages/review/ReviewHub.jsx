import { uiText } from "../../lib/uiText.js";
import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { VocabReviewPanel } from '../learning/VocabReview';
import { cn } from '../../lib/utils';

const SchoolReview = lazy(() => import('../school/ReviewQueue'));
const Mistakes = lazy(() => import('../practice/Mistakes'));

const TABS = [
  { id: 'words',    labelKey: 'review.words',    get label() { return uiText("Words"); } },
  { id: 'school',   labelKey: 'review.school',   get label() { return uiText("School"); } },
  { id: 'mistakes', labelKey: 'page.mistakes',   get label() { return uiText("Mistakes"); } },
];

/**
 * One place for everything due for review: language words (spaced
 * repetition), school skills (school SRS) and recent mistakes.
 * Replaces the separate /school/review and /practice/mistakes nav items.
 */
export default function ReviewHub() {
  const { t } = useLocale();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'words';
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };

  useSetPageTitle({ title: tr('page.review', 'Review') });

  return (
    <div className="flex h-full flex-col bg-paper">
      <div className="shrink-0 border-b border-line bg-surface px-4">
        <div role="tablist" className="mx-auto flex max-w-[640px] gap-1">
          {TABS.map((x) => (
            <button
              key={x.id}
              role="tab"
              aria-selected={tab === x.id}
              onClick={() => setParams(x.id === 'words' ? {} : { tab: x.id }, { replace: true })}
              className={cn(
                'flex-1 border-b-2 px-3 py-3 text-sm font-extrabold transition',
                tab === x.id ? 'border-emerald-500 text-emerald-700' : 'border-transparent text-slate hover:text-ink',
              )}
            >
              {tr(x.labelKey, x.label)}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Suspense fallback={null}>
          {tab === 'words' && <VocabReviewPanel courseId={params.get('courseId')} embedded />}
          {tab === 'school' && <SchoolReview />}
          {tab === 'mistakes' && <Mistakes />}
        </Suspense>
      </div>
    </div>
  );
}
