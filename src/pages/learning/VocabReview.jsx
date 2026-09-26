import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RotateCcw, CheckCircle } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { Challenge } from '../../components/lesson/Challenge';
import { SlowAudioButton } from '../../components/lesson/SlowAudioButton';
import { sounds } from '../../lib/sounds';
import { cn } from '../../lib/utils';
import HearItButton from '../../components/clips/HearItButton';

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
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };

  useEffect(() => {
    setLoading(true);
    api.get('/learning/review/due', { params: { courseId: courseId || undefined, limit: 20 } })
      .then((r) => setCards(r.data?.cards || []))
      .catch(() => setCards([]))
      .finally(() => setLoading(false));
  }, [courseId]);

  const card = cards[i];
  const options = (card?.options || []).map((text, id) => ({ id, text }));

  const check = async () => {
    if (status !== 'none') {
      setSelected(null);
      setStatus('none');
      setI(i + 1);
      return;
    }
    if (selected === null) return;
    const correct = options[selected]?.text === card.correct_answer;
    setStatus(correct ? 'correct' : 'wrong');
    correct ? sounds.correct() : sounds.wrong();
    try {
      const r = await api.post(`/learning/review/${encodeURIComponent(card.vocab_id)}`, { correct });
      setStats((s) => ({ right: s.right + (correct ? 1 : 0), xp: s.xp + (Number(r.data?.xp) || 0) }));
    } catch {
      setStats((s) => ({ ...s, right: s.right + (correct ? 1 : 0) }));
    }
  };

  if (loading) {
    return <div className="py-16 flex justify-center"><div className="w-8 h-8 border-4 border-line border-t-emerald-500 rounded-full animate-spin" /></div>;
  }

  if (!cards.length || i >= cards.length) {
    const done = cards.length > 0;
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <CheckCircle className="mx-auto mb-4 text-emerald-500" size={56} />
        <h2 className="text-2xl font-extrabold text-ink mb-2">
          {done ? tr('review.sessionDone', 'Review complete') : tr('review.nothingDue', 'Nothing to review right now')}
        </h2>
        <p className="font-bold text-slate mb-6">
          {done
            ? `${stats.right}/${cards.length} ${tr('review.correct', 'correct')} · +${stats.xp} XP`
            : tr('review.nothingDueHint', 'Words you learn in lessons come back here when it is time to practise them.')}
        </p>
        {!embedded && (
          <button onClick={() => nav(-1)} className="h-12 px-8 rounded-2xl bg-emerald-600 text-white font-extrabold uppercase tracking-wide shadow-[0_4px_0_0_#047857] hover:bg-emerald-700">
            {tr('auto.continue', 'Continue')}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-6">
      <div className="mb-4 flex items-center justify-between text-xs font-extrabold uppercase tracking-widest text-slate">
        <span className="inline-flex items-center gap-2"><RotateCcw size={14} /> {tr('review.words', 'Word review')}</span>
        <span>{i + 1} / {cards.length}</span>
      </div>
      <div className="mb-6 h-2 rounded-full bg-zinc-100">
        <div className="h-2 rounded-full bg-emerald-500 transition-all" style={{ width: `${(i / cards.length) * 100}%` }} />
      </div>

      {card.mode === 'listening' ? (
        <div className="mb-6 text-center">
          <p className="mb-3 font-extrabold text-ink">{tr('review.listenPick', 'Listen and pick the word')}</p>
          <SlowAudioButton audioUrl={card.audio_url} />
        </div>
      ) : (
        <div className="mb-6 text-center">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-slate">{tr('review.whatMeans', 'What does this mean?')}</p>
          <div className="text-5xl font-extrabold text-ink">{card.word}</div>
          {status !== 'none' && card.pronunciation && <div className="mt-2 font-bold text-slate">{card.pronunciation}</div>}
          {card.audio_url && <div className="mt-3"><SlowAudioButton audioUrl={card.audio_url} /></div>}
        </div>
      )}

      <Challenge
        options={options}
        onSelect={(id) => status === 'none' && setSelected(id)}
        status={status}
        selectedOption={selected}
        disabled={status !== 'none'}
        type="SELECT"
      />

      {status === 'wrong' && (
        <p className="mt-4 text-center font-bold text-rose-700">
          {card.word} = {card.translation} {card.pronunciation ? `(${card.pronunciation})` : ''}
        </p>
      )}
      {status !== 'none' && (
        <div className="mt-3 flex justify-center">
          <HearItButton word={card.word} lang={learningLang} />
        </div>
      )}

      <button
        type="button"
        onClick={check}
        disabled={status === 'none' && selected === null}
        className={cn(
          'mt-6 h-14 w-full rounded-2xl font-extrabold uppercase tracking-wide text-white transition disabled:opacity-50',
          status === 'wrong' ? 'bg-rose-500 shadow-[0_4px_0_0_#be123c]' : 'bg-emerald-600 shadow-[0_4px_0_0_#047857] hover:bg-emerald-700',
        )}
      >
        {status === 'none' ? tr('lesson.check', 'Check') : tr('auto.continue', 'Continue')}
      </button>
    </div>
  );
}

export default function VocabReview() {
  const { t } = useLocale();
  const [params] = useSearchParams();
  useSetPageTitle({ title: t('review.words') !== 'review.words' ? t('review.words') : 'Word review', backTo: '/learn' });
  return (
    <div className="h-full overflow-y-auto bg-white pb-24">
      <VocabReviewPanel courseId={params.get('courseId')} />
    </div>
  );
}
