import { uiText } from "../../lib/uiText.js";
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRewards } from '../../hooks/useRewards';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  CircleCheck,
  CircleX,
  Compass,
  Construction,
  Gem,
  Inbox,
  LoaderCircle,
  MapPin,
  RotateCw,
  ScrollText,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { schoolApi } from '../../api/school';
import { getRenderer } from '../../components/school/renderers/registry';
import BlockRenderer from '../../components/lesson-renderer/BlockRenderer';
import LessonLayoutRenderer from '../../components/lesson-renderer/LessonLayoutRenderer';
import { SingleBlock } from '../../components/lesson-renderer/BlockRenderer';
import { useLocale } from '../../contexts/LocaleContext';

const cx = (...classes) => classes.filter(Boolean).join(' ');

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600';

const INTERACTIVE_TYPES = new Set([
  'custom.exercise',
  'custom.trueFalse',
  'custom.matching',
  'custom.quiz',
]);

/* ------------------------------------------------------------------ */
/* Shell pieces                                                       */
/* ------------------------------------------------------------------ */

/** Full-width app bar: close, title, progress. Sticks while the lesson scrolls. */
function TopBar({ onClose, title, pct, current, total, rtl, isAr, isEmbed }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl lg:max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        {!isEmbed && (
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق الدرس' : uiText("Close lesson")}
            className={cx(
              '-ms-1.5 flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-mute transition-colors hover:bg-raised hover:text-ink',
              focusRing,
            )}
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{title}</p>
          <div
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={isAr ? 'تقدم الدرس' : uiText("Lesson progress")}
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-raised"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 motion-reduce:transition-none"
              style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
            />
          </div>
        </div>

        {total > 0 && (
          <span className="shrink-0 text-sm font-medium tabular-nums text-slate">
            {current}<span className="text-mute"> / </span>{total}
          </span>
        )}
      </div>
    </header>
  );
}

/** Centred message used for the not-published, empty and not-found screens. */
function Notice({ icon: Icon, title, body, action, rtl }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6 py-12" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-sm rounded-xl border border-line bg-surface p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-raised text-slate">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <p className="mt-4 font-medium text-ink">{title}</p>
        {body && <p className="mt-1 text-sm text-slate">{body}</p>}
        {action}
      </div>
    </div>
  );
}

function PrimaryButton({ children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60',
        focusRing,
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, className, ...rest }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-paper',
        focusRing,
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Bottom bar that appears once the lesson can be completed. */
function FinishBar({ label, onFinish, finishing, error, isAr }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 py-3 sm:px-6">
        {error && (
          <p className="mb-2 text-center text-xs text-rose-700" role="alert">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium text-ink">
            <CircleCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">{label}</span>
          </p>
          <PrimaryButton onClick={onFinish} disabled={finishing}>
            {finishing && (
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            )}
            {isAr ? 'إنهاء الدرس' : uiText("Finish lesson")}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reward screen                                                      */
/* ------------------------------------------------------------------ */
function RewardScreen({ result, onMap, onSubjects, onNext, onRetryWrong, onReview, rtl, isAr }) {
  const rewards = useRewards();
  const adv = result.adventure || {};
  const quests = adv.quests_claimed || [];
  const steps = adv.steps_within_segment;

  const nextLesson = result.next_lesson;
  const unitSummary = result.unit_summary;
  const score = result.score ?? 1;
  const correct = result.stats?.all_time_correct ?? 0;
  const total = result.stats?.all_time_total ?? 0;
  const scorePct = Math.round(score * 100);
  const isPerfect = total > 0 && correct === total;
  const missedCount = Math.max(0, total - correct);
  const isUnitComplete = unitSummary?.is_complete === true;

  const nextTitle = nextLesson?.title_ar || nextLesson?.title_en || nextLesson?.id;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="w-full max-w-lg">
        <div className="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <Trophy aria-hidden="true" className="h-7 w-7" />
          </span>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
            {isUnitComplete
              ? (isAr ? '\u{1F389} \u0627\u0643\u062A\u0645\u0644\u062A \u0627\u0644\u0648\u062D\u062F\u0629!' : uiText("🎉 Unit complete!"))
              : (isAr ? '\u0623\u062D\u0633\u0646\u062A! \u0627\u0643\u062A\u0645\u0644 \u0627\u0644\u062F\u0631\u0633' : uiText("Lesson complete"))}
          </h1>

          {total > 0 && (
            <p className="mt-2 text-sm text-slate">
              {isAr ? '\u0627\u0644\u0646\u062A\u064A\u062C\u0629:' : uiText("Score:")}{' '}
              <span className={
                'font-semibold ' +
                (isPerfect ? 'text-emerald-700' : scorePct >= 70 ? 'text-amber-700' : 'text-rose-700')
              }>
                {correct}/{total} ({scorePct}%)
              </span>
              {isPerfect && <span className="ms-2">\u2B50</span>}
            </p>
          )}

          {isUnitComplete && unitSummary && (
            <p className="mt-1 text-sm font-medium text-emerald-700">
              {isAr
                ? '\u0623\u0643\u0645\u0644\u062A ' + unitSummary.done + ' \u0645\u0646 ' + unitSummary.total + ' \u062F\u0631\u0648\u0633'
                : 'You finished ' + unitSummary.done + ' of ' + unitSummary.total + ' lessons'}
            </p>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-800">
                <Zap aria-hidden="true" className="h-3.5 w-3.5" />
                {isAr ? '\u0646\u0642\u0627\u0637 \u0627\u0644\u062E\u0628\u0631\u0629' : uiText("XP earned")}
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums text-emerald-900">
                +{result.xp_earned}
              </div>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
              <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-sky-800">
                <Gem aria-hidden="true" className="h-3.5 w-3.5" />
                {isAr ? '\u0627\u0644\u062C\u0648\u0627\u0647\u0631' : uiText("Gems")}
              </div>
              <div className="mt-1 text-3xl font-semibold tabular-nums text-sky-900">
                +{result.gems_earned}
              </div>
            </div>
          </div>

          {quests.length > 0 && (
            <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50 p-4 text-start">
              <div className="flex items-center gap-2 text-sm font-medium text-violet-900">
                <ScrollText aria-hidden="true" className="h-4 w-4" />
                {isAr
                  ? (quests.length > 1 ? '\u0645\u0647\u0627\u0645 \u0645\u0643\u062A\u0645\u0644\u0629' : '\u0645\u0647\u0645\u0629 \u0645\u0643\u062A\u0645\u0644\u0629')
                  : ('Quest' + (quests.length > 1 ? uiText("s") : '') + ' complete')}
              </div>
              <ul className="mt-2 space-y-1.5">
                {quests.map((q) => (
                  <li key={q.quest_id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-violet-900">{q.title_en}</span>
                    <span className="flex shrink-0 items-center gap-1 text-xs tabular-nums text-violet-700">
                      +{rewards.get('school_exercise_correct', q.reward_xp)} XP \u00B7 +{rewards.get('school_gems_per_3', 1)} <Gem aria-hidden="true" className="h-3 w-3" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {adv.just_unlocked && adv.location_reward && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-center gap-2 text-sm font-medium text-amber-900">
                <MapPin aria-hidden="true" className="h-4 w-4" />
                {isAr ? '\u062A\u0645 \u0641\u062A\u062D \u0645\u0648\u0642\u0639 \u062C\u062F\u064A\u062F!' : uiText("New location unlocked")}
              </div>
              <p className="mt-1 text-xs tabular-nums text-amber-800">
                +{adv.location_reward.xp} XP \u00B7 +{adv.location_reward.gems} {isAr ? '\u062C\u0648\u0647\u0631\u0629' : uiText("gems")}
              </p>
            </div>
          )}

          {typeof steps === 'number' && (
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate">
              <span className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={'h-1.5 w-5 rounded-full ' + (i < steps ? 'bg-emerald-500' : 'bg-line')}
                  />
                ))}
              </span>
              {isAr ? steps + '/3 \u062E\u0637\u0648\u0627\u062A \u062D\u062A\u0649 \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u062A\u0627\u0644\u064A' : steps + '/3 steps to the next location'}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {nextLesson && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
              <span>{isAr ? '\u0627\u0644\u062F\u0631\u0633 \u0627\u0644\u062A\u0627\u0644\u064A:' : uiText("Next lesson:")}</span>
              <span className="mx-1 truncate">{nextTitle}</span>
            </button>
          )}

          {isUnitComplete && !nextLesson && (
            <button
              type="button"
              onClick={onSubjects}
              className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-base font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Trophy aria-hidden="true" className="h-5 w-5" />
              {isAr ? '\u0623\u0646\u0647\u064A\u062A \u0627\u0644\u0648\u062D\u062F\u0629 \u2014 \u0639\u062F \u0625\u0644\u0649 \u0627\u0644\u0645\u0648\u0627\u062F' : uiText("Unit done — back to subjects")}
            </button>
          )}

          {missedCount > 0 && (
            <button
              type="button"
              onClick={onReview}
              className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-line bg-surface text-sm font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400"
            >
              <CircleX aria-hidden="true" className="h-4 w-4 text-rose-600" />
              {isAr ? 'راجع إجاباتك (' + missedCount + ')' : 'Review your answers (' + missedCount + ')'}
            </button>
          )}

          {missedCount > 0 && (
            <button
              type="button"
              onClick={onRetryWrong}
              className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-amber-300 bg-amber-50 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <RotateCw aria-hidden="true" className="h-4 w-4" />
              {isAr
                ? '\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0639\u0644\u0649 ' + missedCount + ' \u0633\u0624\u0627\u0644'
                : 'Try ' + missedCount + ' missed question' + (missedCount > 1 ? uiText("s") : '')}
            </button>
          )}

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={onMap}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-paper sm:flex-1"
            >
              <Compass aria-hidden="true" className="h-4 w-4" />
              {isAr ? '\u0627\u0644\u062E\u0631\u064A\u0637\u0629' : uiText("Map")}
            </button>
            <button
              type="button"
              onClick={onSubjects}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-paper sm:flex-1"
            >
              {isAr ? '\u0627\u0644\u0645\u0648\u0627\u062F' : uiText("Subjects")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */
function formatUserAnswer(block, ans, isAr) {
  if (!ans) return isAr ? 'لم تُجب' : 'Not answered';
  if (block.type === 'custom.quiz') return block.props?.options?.[ans.picked] || ('#' + ans.picked);
  if (block.type === 'custom.trueFalse') return ans.picked ? (isAr ? 'صحيح' : 'True') : (isAr ? 'خطأ' : 'False');
  if (block.type === 'custom.matching') {
    const m = ans.matched || {};
    const n = Object.keys(m).length;
    return isAr ? (n + ' زوج') : (n + ' pair' + (n === 1 ? '' : 's'));
  }
  if (block.type === 'custom.writing') return ans.text || (isAr ? '(فارغ)' : '(empty)');
  return JSON.stringify(ans);
}

function formatCorrectAnswer(block, isAr) {
  if (block.type === 'custom.quiz') return block.props?.options?.[block.props?.answerIndex] || '—';
  if (block.type === 'custom.trueFalse') return block.props?.answer ? (isAr ? 'صحيح' : 'True') : (isAr ? 'خطأ' : 'False');
  if (block.type === 'custom.matching') return (block.props?.pairs || []).map(p => p.left + ' → ' + p.right).join(' · ');
  if (block.type === 'custom.writing') return block.props?.sample || '—';
  return '—';
}

function getQuestion(block, isAr) {
  return block.props?.question || block.props?.prompt || block.props?.title || block.id;
}

function ReviewPanel({ blocks, answeredMap, onTryRetry, onBack, isAr, rtl }) {
  const { t } = useLocale();
  const [showOnlyWrong, setShowOnlyWrong] = useState(true);
  const INTERACTIVE = ['custom.exercise', 'custom.trueFalse', 'custom.matching', 'custom.quiz', 'custom.writing'];
  const interactive = blocks.filter(b => INTERACTIVE.includes(b.type));

  const items = interactive.map(b => {
    const key = b.type === 'custom.exercise' ? (b.props?.exercise_id || b.id) : b.id;
    const saved = answeredMap[key];
    return { block: b, key, answered: !!saved, isCorrect: saved?.is_correct === true, userAnswer: saved?.answer_json || null };
  });

  const total = items.length;
  const correct = items.filter(x => x.isCorrect).length;
  const wrong = total - correct;
  const pct = total === 0 ? 100 : Math.round((correct / total) * 100);
  const display = showOnlyWrong ? items.filter(x => !x.isCorrect) : items;

  return (
    <div className="min-h-screen bg-paper pb-24" dir={rtl ? 'rtl' : 'ltr'}>
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl lg:max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={onBack} className="-ms-1.5 flex items-center justify-center rounded-lg p-1.5 text-mute hover:bg-raised hover:text-ink" aria-label={t('chat.back')}>
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">
              {isAr ? 'مراجعة الأخطاء' : uiText("Mistake review")}
            </p>
            <p className="text-xs text-slate tabular-nums">
              {correct}/{total} {isAr ? 'صحيح' : uiText("correct")} · {pct}%
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 py-6 sm:px-6">
        <div className={
          'rounded-2xl border p-5 ' +
          (pct >= 100 ? 'border-emerald-200 bg-emerald-50' : pct >= 70 ? 'border-amber-200 bg-amber-50' : 'border-rose-200 bg-rose-50')
        }>
          <div className="flex items-center gap-3">
            <span className={
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white ' +
              (pct >= 100 ? 'bg-emerald-600' : pct >= 70 ? 'bg-amber-500' : 'bg-rose-500')
            }>
              {pct >= 100 ? <Trophy className="h-6 w-6" /> : <Target className="h-6 w-6" />}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-ink">
                {pct >= 100
                  ? (isAr ? 'ممتاز! كل الإجابات صحيحة' : uiText("Perfect! All correct"))
                  : (isAr ? wrong + ' سؤال بحاجة إلى مراجعة' : wrong + ' question' + (wrong > 1 ? uiText("s") : '') + ' to review')}
              </p>
              <p className="text-xs text-slate">
                {isAr ? 'النتيجة: ' + correct + ' من ' + total : 'Score: ' + correct + ' of ' + total}
              </p>
            </div>
          </div>
        </div>

        {total > 0 && wrong > 0 && (
          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={() => setShowOnlyWrong(v => !v)} className="text-xs font-medium text-slate hover:text-ink">
              {showOnlyWrong ? (isAr ? 'عرض كل الأسئلة' : 'Show all ' + total) : (isAr ? 'عرض الأخطاء فقط' : 'Show only wrong (' + wrong + ')')}
            </button>
            <button type="button" onClick={onTryRetry} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-4 text-xs font-semibold text-white hover:bg-amber-600">
              <RotateCw className="h-3.5 w-3.5" />
              {isAr ? 'أعد المحاولة' : uiText("Retry these")}
            </button>
          </div>
        )}

        <div className="mt-4 space-y-3">
          {display.length === 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
              <div className="text-3xl mb-2">✅</div>
              <p className="font-medium text-emerald-900">{isAr ? 'لا توجد أخطاء!' : uiText("No mistakes!")}</p>
            </div>
          )}

          {display.map(({ block, isCorrect, answered, userAnswer }) => (
            <div key={block.id} className={
              'rounded-xl border p-4 ' +
              (isCorrect ? 'border-emerald-200 bg-surface' : 'border-rose-200 bg-surface')
            }>
              <div className="flex items-start gap-3">
                <span className={
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ' +
                  (isCorrect ? 'bg-emerald-500' : 'bg-rose-500')
                }>
                  {isCorrect ? <CircleCheck className="h-4 w-4" /> : <CircleX className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-mute mb-1">{block.id}</p>
                  <p className="text-sm font-medium text-ink">{getQuestion(block, isAr)}</p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className={
                      'rounded-lg border p-2.5 ' +
                      (isCorrect ? 'border-emerald-100 bg-emerald-50/40' : 'border-rose-100 bg-rose-50/40')
                    }>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate mb-1">
                        {isAr ? 'إجابتك' : uiText("Your answer")}
                      </div>
                      <div className="text-sm text-ink break-words">
                        {formatUserAnswer(block, userAnswer, isAr)}
                      </div>
                    </div>
                    {!isCorrect && (
                      <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-2.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                          {isAr ? 'الإجابة الصحيحة' : uiText("Correct answer")}
                        </div>
                        <div className="text-sm text-emerald-900 break-words">
                          {formatCorrectAnswer(block, isAr)}
                        </div>
                      </div>
                    )}
                  </div>

                  {!isCorrect && block.props?.explanation && (
                    <div className="mt-2 rounded-lg bg-paper p-2.5 text-xs text-ink">
                      <span className="font-semibold text-ink">{isAr ? 'الشرح:' : uiText("Explanation:")}</span>{' '}
                      {block.props.explanation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
          {wrong > 0 && (
            <button type="button" onClick={onTryRetry} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 text-sm font-semibold text-white hover:bg-amber-600 sm:flex-1">
              <RotateCw className="h-4 w-4" />
              {isAr ? 'أعد المحاولة على ' + wrong + ' سؤال' : 'Retry ' + wrong + ' question' + (wrong > 1 ? uiText("s") : '')}
            </button>
          )}
          <button type="button" onClick={onBack} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-ink hover:bg-paper sm:flex-1">
            {isAr ? 'عد إلى الدرس' : uiText("Back to lesson")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Lesson() {
  const rewards = useRewards();
  const { lessonId } = useParams();
  const { lang: locale } = useLocale();  // context exposes `lang`; alias for legacy code
  const nav = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isRetryMode = searchParams.get('mode') === 'retry';
  const isReviewMode = searchParams.get('mode') === 'review';
  const isEmbedMode = searchParams.get('embed') === '1';

  // ── Gate mode ─────────────────────────────────────────────────────────
  // When the student arrives from an Adventure BookMap tile the URL carries
  // ?gate=1&book=<bookId>. That makes this lesson the TEACHING half of a
  // mastery gate: on finish we hand straight over to the arcade round, which
  // is the CHECK half, instead of showing the ordinary reward screen. The two
  // halves are one flow — the student should never see them as two systems.
  const isGateMode = searchParams.get('gate') === '1';
  const gateBookId = searchParams.get('book') || null;

  // Go back exactly one step. If the student arrived via a link (real history key),
  // use the browser back button. If they opened the URL directly, fall back to /school.
  function goBack() {
    if (location.key && location.key !== 'default') {
      nav(-1);
    } else {
      nav('/school');
    }
  }

  const [lesson, setLesson] = useState(null);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState(null); // {is_correct, score, answer_json}
  const [finishResult, setFinishResult] = useState(null);
  const [answeredMap, setAnsweredMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState(null);
  const startedAt = useRef(Date.now());

  const rtl = locale === 'ar' || locale === 'ku';
  const isAr = rtl;

  useEffect(() => {
    let cancelled = false;
    // Reset per-lesson state so switching lessons never shows the previous one.
    setLoading(true);
    setLesson(null);
    setIndex(0);
    setFeedback(null);
    setFinishResult(null);
    setFinishError(null);
    setAnsweredMap({});
    startedAt.current = Date.now();

    Promise.all([
      schoolApi.getLesson(lessonId, locale).catch(e => { console.error(e); return null; }),
      schoolApi.getBlockAnswers(lessonId).catch(() => []),
    ])
      .then(([lessonData, blockAnswers]) => {
        if (cancelled) return;
        setLesson(lessonData);
        // Hydrate answers into a map: { [blockId]: { is_correct, answer_json } }
        const map = {};
        (blockAnswers || []).forEach(a => {
          map[a.block_id] = { is_correct: a.is_correct, answer_json: a.answer_json };
        });
        setAnsweredMap(map);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [lessonId, locale]);

  // Parse the published block content, if any. Falls back to null.
  const publishedContent = useMemo(() => {
    const raw = lesson?.content_json_published;
    if (!raw) return null;
    try {
      return typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch { return null; }
  }, [lesson]);

  const hasBlocks = Array.isArray(publishedContent?.blocks) && publishedContent.blocks.length > 0;

  // Memoised so the renderers don't see a new Map on every keystroke.
  const itemsById = useMemo(
    () => new Map((lesson?.items || []).map(i => [i.id, i])),
    [lesson],
  );

  const finish = async () => {
    if (finishing) return;
    setFinishing(true);
    setFinishError(null);
    try {
      const result = await schoolApi.finishLesson(lessonId);

      // Gate mode: the lesson taught, now the arcade round checks. Carry the
      // lesson's own score across so the gate can blend the two halves, and
      // replace history so Back from the arcade returns to the map, not into
      // a finished lesson.
      if (isGateMode) {
        const q = new URLSearchParams();
        if (gateBookId) q.set('book', gateBookId);
        if (typeof result?.score === 'number') q.set('lessonScore', String(result.score));
        nav(`/adventure/gate/${lessonId}?${q.toString()}`, { replace: true });
        return;
      }

      setFinishResult(result);
    } catch (e) {
      console.error('finish failed', e);
      setFinishError(
        isAr
          ? 'تعذّر إنهاء الدرس. تحقّق من اتصالك وحاول مرة أخرى.'
          : 'Couldn’t finish the lesson. Check your connection and try again.',
      );
    } finally {
      setFinishing(false);
    }
  };

  /* ---------------- loading ---------------- */
  if (loading) {
    return (
      <div dir={rtl ? 'rtl' : 'ltr'}>
        <div className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-2xl lg:max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
            <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-raised motion-reduce:animate-none" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-40 animate-pulse rounded bg-line motion-reduce:animate-none" />
              <div className="h-1.5 w-full animate-pulse rounded-full bg-raised motion-reduce:animate-none" />
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 py-6 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl bg-surface motion-reduce:animate-none" />
        </div>
        <p className="sr-only" aria-live="polite">{isAr ? 'جارِ تحميل الدرس' : uiText("Loading lesson")}</p>
      </div>
    );
  }

  /* ---------------- not found ---------------- */
  if (!lesson) {
    return (
      <Notice
        rtl={rtl}
        icon={CircleX}
        title={isAr ? 'لم يتم العثور على الدرس' : uiText("Lesson not found")}
        body={isAr ? 'قد يكون الرابط قديماً.' : 'This link may be out of date.'}
        action={
          <SecondaryButton onClick={goBack} className="mt-5">
            {isAr ? 'العودة إلى المواد' : uiText("Back to subjects")}
          </SecondaryButton>
        }
      />
    );
  }

  /* ---------------- not published ---------------- */
  if (lesson.not_published) {
    return (
      <Notice
        rtl={rtl}
        icon={Construction}
        title={isAr ? 'قريباً' : uiText("Coming soon")}
        body={isAr ? 'لم يُنشر هذا الدرس بعد.' : 'This lesson isn’t published yet.'}
        action={
          <PrimaryButton onClick={goBack} className="mt-5">
            {isAr ? 'العودة إلى المواد' : uiText("Back to subjects")}
          </PrimaryButton>
        }
      />
    );
  }

  /* ---------------- finish / reward screen ---------------- */
  // Checked before the block branch below, so block lessons reach it too.
  if (finishResult) {
    return (
      <RewardScreen
        result={finishResult}
        onMap={() => nav('/adventure')}
        onSubjects={() => nav('/school')}
        onNext={() => {
          const nextId = finishResult?.next_lesson?.id;
          if (!nextId) return;
          setFinishResult(null);
          setAnsweredMap({});
          setFeedback(null);
          setIndex(0);
          setLesson(null);
          setLoading(true);
          nav('/school/lessons/' + nextId, { replace: true });
        }}
        onRetryWrong={() => {
          setFinishResult(null);
          setAnsweredMap({});
          setFeedback(null);
          setIndex(0);
          nav('/school/lessons/' + lessonId + '?mode=retry', { replace: true });
        }}
        onReview={() => {
          setFinishResult(null);
          setFeedback(null);
          setIndex(0);
          nav('/school/lessons/' + lessonId + '?mode=review', { replace: true });
        }}
        rtl={rtl}
        isAr={isAr}
      />
    );
  }

  /* ---------------- review mode ---------------- */
  if (isReviewMode && hasBlocks) {
    return (
      <ReviewPanel
        blocks={publishedContent.blocks}
        answeredMap={answeredMap}
        isAr={isAr}
        rtl={rtl}
        onBack={() => nav('/school/lessons/' + lessonId, { replace: true })}
        onTryRetry={() => nav('/school/lessons/' + lessonId + '?mode=retry', { replace: true })}
      />
    );
  }

  /* ---------------- block-based lesson (authored in the studio) ---------------- */
  if (hasBlocks) {
    const allBlocks = publishedContent.blocks;
    const INTERACTIVE_SET = new Set(['custom.exercise','custom.trueFalse','custom.matching','custom.quiz','custom.writing']);
    const blocks = isRetryMode
      ? allBlocks.filter(b => {
          if (!INTERACTIVE_SET.has(b.type)) return false;
          const key = b.type === 'custom.exercise' ? (b.props?.exercise_id || b.id) : b.id;
          const saved = answeredMap[key];
          return saved && saved.is_correct === false;
        })
      : allBlocks;

    // If retrying but no wrong blocks, show a friendly exit
    if (isRetryMode && blocks.length === 0) {
      return (
        <div className="flex min-h-screen items-center justify-center px-4" dir={rtl ? 'rtl' : 'ltr'}>
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
            <div className="text-4xl mb-3">🎉</div>
            <h2 className="text-xl font-semibold text-emerald-900 mb-2">
              {isAr ? 'لا توجد أخطاء!' : uiText("No mistakes!")}
            </h2>
            <p className="text-sm text-emerald-700 mb-6">
              {isAr ? 'لقد أجبت على كل الأسئلة بشكل صحيح.' : uiText("You got every question right.")}
            </p>
            <button
              onClick={() => nav('/school/lessons/' + lessonId)}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {isAr ? 'عد إلى الدرس' : uiText("Back to lesson")}
            </button>
          </div>
        </div>
      );
    }
    const interactiveBlocks = blocks.filter(b => INTERACTIVE_TYPES.has(b.type));
    const keyOf = (b) =>
      b.type === 'custom.exercise' ? (b.props?.exercise_id || b.id) : b.id;
    const answeredCount = interactiveBlocks.filter(b => answeredMap[keyOf(b)]).length;
    const blockProgress = interactiveBlocks.length === 0 ? 100
      : Math.round((answeredCount / interactiveBlocks.length) * 100);
    // A reading-only lesson has nothing to answer, so it can be finished straight away.
    const canFinish = interactiveBlocks.length === 0 || answeredCount >= interactiveBlocks.length;

    const handleBlockAnswer = async (blockOrItemId, ans) => {
      // Two kinds of IDs come through here:
      //   - an exercise item ID (looks up in itemsById)
      //   - a block ID from an interactive block (quiz/matching/truefalse)
      //   We store both — the first logs a formal attempt; the second
      //   saves progress so refresh keeps the answer.
      setAnsweredMap(prev => ({ ...prev, [blockOrItemId]: ans }));
      const duration_ms = Date.now() - startedAt.current;
      const item = itemsById.get(blockOrItemId);

      try {
        if (item) {
          // Exercise block — log a real attempt (feeds XP formula)
          await schoolApi.logAttempt({
            item_id: item.id,
            template_code: item.template_code,
            is_correct: ans.is_correct,
            score: ans.score,
            answer_json: ans.answer_json,
            duration_ms,
            difficulty_at_time: item.difficulty,
          });
          // Also persist to lesson_block_answers so exercises hydrate on reload
          await schoolApi.saveBlockAnswer(lessonId, item.id, {
            is_correct: ans.is_correct,
            answer_json: ans.answer_json,
          });
        } else {
          // Interactive block — persist so reload shows the answer
          await schoolApi.saveBlockAnswer(lessonId, blockOrItemId, {
            is_correct: ans.is_correct,
            answer_json: ans.answer_json,
          });
        }
      } catch (e) {
        console.error('answer save failed', e);
      }
      startedAt.current = Date.now();
    };

    const article = (
      <article className="rounded-2xl border border-line bg-surface p-5 sm:p-8">
        <BlockRenderer
          blocks={blocks}
          itemsById={itemsById}
          answered={answeredMap}
          onExerciseAnswer={handleBlockAnswer}
          locale={locale}
        />
      </article>
    );

    return (
      <div dir={rtl ? 'rtl' : 'ltr'}>
        <TopBar
          onClose={goBack}
          title={lesson.title}
          pct={blockProgress}
          isEmbed={isEmbedMode}
          current={answeredCount}
          total={interactiveBlocks.length}
          rtl={rtl}
          isAr={isAr}
        />

        {isRetryMode && (
          <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 pt-6 sm:px-6">
            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <RotateCw className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-amber-900 text-sm">
                    {isAr ? 'وضع المراجعة' : uiText("Review mode")}
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    {isAr
                      ? 'أعد المحاولة على ' + blocks.length + ' سؤال أخطأت فيها'
                      : 'Retry ' + blocks.length + ' question' + (blocks.length > 1 ? uiText("s") : '') + ' you got wrong'}
                  </p>
                </div>
                <button
                  onClick={() => nav('/school/lessons/' + lessonId)}
                  className="shrink-0 rounded-lg border border-amber-400 bg-surface px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  {isAr ? 'إلغاء' : uiText("Cancel")}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 pb-32 pt-6 sm:px-6">
          {/* Author-supplied layout wins; the plain stack is the fallback. */}
          {publishedContent.layout?.html ? (
            <LessonLayoutRenderer
              html={publishedContent.layout.html}
              css={publishedContent.layout.css}
              blocks={blocks}
              renderBlock={(b) => (
                <SingleBlock
                  key={b.id}
                  block={b}
                  itemsById={itemsById}
                  answered={answeredMap}
                  onExerciseAnswer={handleBlockAnswer}
                  locale={locale}
                />
              )}
              fallback={() => article}
            />
          ) : (
            article
          )}
        </div>

        {canFinish && (
          <FinishBar
            isAr={isAr}
            finishing={finishing}
            error={finishError}
            onFinish={finish}
            label={
              interactiveBlocks.length === 0
                ? (isAr ? 'وصلت إلى نهاية الدرس' : 'You’ve reached the end')
                : (isAr ? 'أكملت جميع التمارين' : 'All exercises complete')
            }
          />
        )}
      </div>
    );
  }

  /* ---------------- no items ---------------- */
  if (!lesson.items || lesson.items.length === 0) {
    return (
      <Notice
        rtl={rtl}
        icon={Inbox}
        title={isAr ? 'لا توجد أسئلة بعد' : uiText("No items yet")}
        body={isAr ? 'لا يحتوي هذا الدرس على أسئلة منشورة.' : 'This lesson has no published questions.'}
        action={
          <SecondaryButton onClick={goBack} className="mt-5">
            {isAr ? 'رجوع' : uiText("Back")}
          </SecondaryButton>
        }
      />
    );
  }

  /* ---------------- item-by-item lesson ---------------- */
  const item = lesson.items[index];
  const Renderer = getRenderer(item.template_code);
  const isLocked = feedback !== null;
  const isLast = index === lesson.items.length - 1;

  const handleAnswer = async (ans) => {
    const duration_ms = Date.now() - startedAt.current;
    setFeedback(ans);
    try {
      await schoolApi.logAttempt({
        item_id: item.id,
        template_code: item.template_code,
        is_correct: ans.is_correct,
        score: ans.score,
        answer_json: ans.answer_json,
        duration_ms,
        difficulty_at_time: item.difficulty,
      });
    } catch (e) {
      console.error('log attempt failed', e);
    }
  };

  const next = async () => {
    if (isLast) {
      await finish();
      return;
    }
    setIndex(index + 1);
    setFeedback(null);
    startedAt.current = Date.now();
  };

  const pct = ((index + (isLocked ? 1 : 0)) / lesson.items.length) * 100;

  return (
    <div dir={rtl ? 'rtl' : 'ltr'}>
      <TopBar
        onClose={goBack}
        title={lesson.title}
        pct={pct}
        isEmbed={isEmbedMode}
        current={index + 1}
        total={lesson.items.length}
        rtl={rtl}
        isAr={isAr}
      />

      <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 pb-32 pt-6 sm:px-6">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          {Renderer ? (
            <Renderer
              key={item.id + index}
              payload={item.payload}
              lang={locale}
              onAnswer={handleAnswer}
              locked={isLocked}
            />
          ) : (
            <div className="py-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-raised text-slate">
                <Sparkles aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="mt-4 font-medium text-ink">
                {isAr ? 'هذا النوع من الأسئلة غير جاهز بعد' : uiText("This question type isn’t built yet")}
              </p>
              <p className="mt-1 text-sm text-slate">
                <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-xs">
                  {item.template_code}
                </code>
              </p>
              <SecondaryButton
                onClick={() => handleAnswer({ is_correct: true, score: 1, answer_json: {} })}
                className="mt-5"
              >
                {isAr ? 'تخطّي' : uiText("Skip")}
              </SecondaryButton>
            </div>
          )}
        </div>
      </div>

      {/* Feedback bar */}
      {isLocked && (
        <div
          className={cx(
            'fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)]',
            feedback.is_correct ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50',
          )}
        >
          <div className="mx-auto max-w-2xl lg:max-w-7xl px-4 py-3 sm:px-6">
            {finishError && (
              <p className="mb-2 text-center text-xs text-rose-700" role="alert">
                {finishError}
              </p>
            )}
            <div className="flex items-center gap-3">
              <p
                className={cx(
                  'flex min-w-0 flex-1 items-center gap-2 font-semibold',
                  feedback.is_correct ? 'text-emerald-800' : 'text-rose-800',
                )}
                role="status"
              >
                {feedback.is_correct ? (
                  <CircleCheck aria-hidden="true" className="h-5 w-5 shrink-0" />
                ) : (
                  <CircleX aria-hidden="true" className="h-5 w-5 shrink-0" />
                )}
                <span className="truncate">
                  {feedback.is_correct
                    ? (isAr ? 'إجابة صحيحة!' : uiText("Correct!"))
                    : (isAr ? 'ليست صحيحة' : uiText("Not quite"))}
                </span>
              </p>
              <button
                type="button"
                onClick={next}
                disabled={finishing}
                className={cx(
                  'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                  focusRing,
                  feedback.is_correct
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700',
                )}
              >
                {finishing && (
                  <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                )}
                {isLast ? (isAr ? 'إنهاء' : uiText("Finish")) : (isAr ? 'متابعة' : uiText("Continue"))}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}