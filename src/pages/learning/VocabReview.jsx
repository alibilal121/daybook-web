import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Headphones, Sparkles } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { Challenge } from '../../components/lesson/Challenge';
import { SlowAudioButton } from '../../components/lesson/SlowAudioButton';
import { sounds } from '../../lib/sounds';
import { cn } from '../../lib/utils';
import HearItButton from '../../components/clips/HearItButton';

/** One segment per card: done = solid, current = half, upcoming = empty. */
function SessionProgress({ total, index }) {
  return (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={index}
    >
      {Array.from({ length: total }, (_, n) => (
        <span
          key={n}
          className={cn(
            'h-1.5 flex-1 rounded-full transition-colors duration-300',
            n < index ? 'bg-emerald-500' : n === index ? 'bg-emerald-300' : 'bg-raised',
          )}
        />
      ))}
    </div>
  );
}

/** A flashcard: two offset sheets underneath make it read as a deck. */
function CardStack({ remaining, children }) {
  return (
    <div className="relative pb-3">
      {remaining > 1 && (
        <span aria-hidden="true" className="absolute inset-x-6 bottom-0 top-3 rounded-3xl border border-line bg-surface" />
      )}
      {remaining > 2 && (
        <span aria-hidden="true" className="absolute inset-x-3 bottom-1.5 top-1.5 rounded-3xl border border-line bg-surface" />
      )}
      <div className="relative rounded-3xl border border-line bg-surface px-6 py-10 text-center shadow-[0_2px_0_0_rgba(0,0,0,0.04)] sm:py-12">
        {children}
      </div>
    </div>
  );
}

/**
 * Spaced-repetition review of course vocabulary.
 * GET /learning/review/due → cards; POST /learning/review/:vocabId { correct }.
 * `embedded` renders without setting the page title (used inside the Review hub).
 */
export function VocabReviewPanel({ courseId = null, embedded = false }) {
  const { t, learningLang } = useLocale();
  const nav = useNavigate();
  const [cards, setCards] = useState([]);
  const [i, setI] = useState(0);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('none');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ right: 0, xp: 0 });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const sessionRef = useRef(0);
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };

  useEffect(() => {
    const sessionId = ++sessionRef.current;
    let active = true;
    setLoading(true);
    setCards([]);
    setI(0);
    setSelected(null);
    setStatus('none');
    setStats({ right: 0, xp: 0 });
    setSaving(false);
    setSaveError(false);
    api.get('/learning/review/due', { params: { courseId: courseId || undefined, limit: 20 } })
      .then((r) => {
        if (active && sessionId === sessionRef.current) setCards(r.data?.cards || []);
      })
      .catch(() => { if (active && sessionId === sessionRef.current) setCards([]); })
      .finally(() => {
        if (active && sessionId === sessionRef.current) setLoading(false);
      });
    return () => { active = false; sessionRef.current += 1; };
  }, [courseId]);

  const card = cards[i];
  const options = (card?.options || []).map((text, id) => ({ id, text }));
  const correctOption = options.find((o) => o.text === card?.correct_answer)?.id ?? null;

  const check = async () => {
    if (saving || !card) return;
    if (status !== 'none' && !saveError) {
      setSelected(null);
      setStatus('none');
      setSaveError(false);
      setI((index) => index + 1);
      return;
    }
    if (status === 'none' && selected === null) return;
    const correct = options[selected]?.text === card.correct_answer;
    const firstAttempt = status === 'none';
    if (firstAttempt) {
      setStatus(correct ? 'correct' : 'wrong');
      correct ? sounds.correct() : sounds.wrong();
    }
    setSaving(true);
    setSaveError(false);
    const sessionId = sessionRef.current;
    try {
      const r = await api.post(`/learning/review/${encodeURIComponent(card.vocab_id)}`, { correct });
      if (sessionId === sessionRef.current) {
        setStats((prev) => ({
          right: prev.right + (correct ? 1 : 0),
          xp: prev.xp + (Number(r.data?.xp) || 0),
        }));
      }
    } catch {
      if (sessionId === sessionRef.current) setSaveError(true);
    } finally {
      if (sessionId === sessionRef.current) setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20" role="status" aria-label={tr('auto.loading', 'Loading')}>
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-emerald-500" />
      </div>
    );
  }

  /* ─── Finished, or nothing due ─── */
  if (!cards.length || i >= cards.length) {
    const done = cards.length > 0;
    const pct = done ? Math.round((stats.right / cards.length) * 100) : 0;
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className={cn(
          'mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl',
          done ? 'bg-emerald-100 dark:bg-emerald-900/50 text-pine' : 'bg-raised text-slate',
        )}>
          <CheckCircle2 size={40} aria-hidden="true" />
        </div>

        <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-ink">
          {done ? tr('review.sessionDone', 'Review complete') : tr('review.nothingDue', 'Nothing to review right now')}
        </h2>

        {done ? (
          <>
            <p className="text-5xl font-extrabold tabular-nums tracking-tight text-pine">
              {stats.right}<span className="text-slate">/{cards.length}</span>
            </p>
            <p className="mt-1 font-bold text-slate">{tr('review.correct', 'correct')}</p>
            <div className="mx-auto mt-6 h-2 max-w-[260px] overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-900/30 px-4 py-1.5 text-sm font-extrabold text-ink">
              <Sparkles size={16} aria-hidden="true" /> +{stats.xp} XP
            </p>
          </>
        ) : (
          <p className="font-bold text-slate">
            {tr('review.nothingDueHint', 'Words you learn in lessons come back here when it is time to practise them.')}
          </p>
        )}

        {!embedded && (
          <button
            onClick={() => nav(-1)}
            className="mt-8 h-12 rounded-2xl bg-emerald-600 px-8 font-extrabold text-white shadow-[0_4px_0_0_#047857] transition hover:bg-emerald-700 active:translate-y-[2px] active:shadow-[0_2px_0_0_#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            {tr('auto.continue', 'Continue')}
          </button>
        )}
      </div>
    );
  }

  /* ─── Active card ─── */
  const isListening = card.mode === 'listening';

  return (
    <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col px-4 pt-6">
      <div className="mb-6">
        <div className="mb-2 flex items-baseline justify-between text-sm font-bold text-slate">
          <span>{tr('review.words', 'Word review')}</span>
          <span className="tabular-nums">{i + 1} / {cards.length}</span>
        </div>
        <SessionProgress total={cards.length} index={i} />
      </div>

      <CardStack remaining={cards.length - i}>
        {isListening ? (
          <>
            <p className="mb-5 text-lg font-extrabold text-ink">
              {tr('review.listenPick', 'Listen and pick the word')}
            </p>
            <div className="inline-flex items-center gap-3">
              <Headphones size={20} className="text-emerald-600" aria-hidden="true" />
              <SlowAudioButton audioUrl={card.audio_url} />
            </div>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm font-bold text-slate">{tr('review.whatMeans', 'What does this mean?')}</p>
            <div className="break-words text-5xl font-extrabold leading-tight tracking-tight text-ink sm:text-6xl" dir="auto">
              {card.word}
            </div>
            <div className="mt-3 min-h-[1.75rem] text-lg font-bold text-slate">
              {status !== 'none' && card.pronunciation ? card.pronunciation : null}
            </div>
            {card.audio_url && <div className="mt-4"><SlowAudioButton audioUrl={card.audio_url} /></div>}
          </>
        )}
      </CardStack>

      <div className="mt-6">
        <Challenge
          options={options}
          onSelect={(id) => status === 'none' && setSelected(id)}
          status={status}
          selectedOption={selected}
          correctOption={correctOption}
          disabled={status !== 'none'}
          type="SELECT"
        />
      </div>

      {/* Feedback: says what happened and what the answer was */}
      <div aria-live="polite" className="mt-4 min-h-[3.5rem]">
        {status === 'correct' && (
          <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center font-extrabold text-pine">
            {tr('lesson.correct', 'Correct')}
          </p>
        )}
        {status === 'wrong' && (
          <p className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-center font-bold text-ink">
            <span className="font-extrabold" dir="auto">{card.word}</span> = {card.correct_answer || card.translation}
            {card.pronunciation ? ` (${card.pronunciation})` : ''}
          </p>
        )}
        {saveError && (
          <p role="alert" className="mt-2 text-center text-sm font-bold text-rose-600">
            {tr('review.saveFailed', 'Could not save this answer. Check your connection and retry.')}
          </p>
        )}
        {status !== 'none' && (
          <div className="mt-2 flex justify-center">
            <HearItButton word={card.word} lang={learningLang} />
          </div>
        )}
      </div>

      {/* Sticky action bar keeps the primary button in thumb reach on phones */}
      <div className="sticky bottom-0 -mx-4 mt-auto bg-paper/90 px-4 pb-6 pt-3 backdrop-blur">
        <button
          type="button"
          onClick={check}
          disabled={saving || (status === 'none' && selected === null)}
          className={cn(
            'h-14 w-full rounded-2xl font-extrabold text-white transition',
            'active:translate-y-[2px] disabled:opacity-50 disabled:active:translate-y-0',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
            status === 'wrong'
              ? 'bg-rose-500 shadow-[0_4px_0_0_#be123c] hover:bg-rose-600 focus-visible:ring-rose-500'
              : 'bg-emerald-600 shadow-[0_4px_0_0_#047857] hover:bg-emerald-700 focus-visible:ring-emerald-500',
          )}
        >
          {saving ? tr('auto.loading', 'Saving…') : saveError ? tr('auto.retry', 'Retry') : status === 'none' ? tr('lesson.check', 'Check') : tr('auto.continue', 'Continue')}
        </button>
      </div>
    </div>
  );
}

export default function VocabReview() {
  const { t } = useLocale();
  const [params] = useSearchParams();
  useSetPageTitle({ title: t('review.words') !== 'review.words' ? t('review.words') : 'Word review', backTo: '/learn' });
  return (
    <div className="h-full overflow-y-auto bg-paper">
      <VocabReviewPanel courseId={params.get('courseId')} />
    </div>
  );
}
