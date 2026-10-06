import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import api from '../../api/client';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useLocale } from '../../contexts/LocaleContext';

export default function SideQuestPlay() {
  const { questId } = useParams();
  const nav = useNavigate();
  const { t } = useLocale();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(null);
  const correct = useRef(0);
  const finished = useRef(false);
  const timeLeftRef = useRef(0);

  useSetPageTitle({
    title: session?.quest?.title || t('auto.side_quests') || 'Side quests',
    backTo: '/practice/quests',
  });

  useEffect(() => {
    api.post(`/side-quests/${questId}/start`, {})
      .then(r => {
        setSession(r.data);
        const ms = (r.data.quest?.timeLimitSeconds || 90) * 1000;
        timeLeftRef.current = ms;
        setTimeLeft(ms);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [questId]);

  const finish = async () => {
    if (finished.current || !session) return;
    finished.current = true;
    const total = session.exercises.length;
    try {
      const r = await api.post(`/side-quests/${questId}/submit`, {
        correctCount: correct.current,
        totalCount: total,
        timeLeftMs: timeLeftRef.current,
      });
      setResult({ ...r.data, correct: correct.current, total });
    } catch {
      setResult({ xpEarned: 0, correct: correct.current, total });
    }
  };

  useEffect(() => {
    if (!session || result) return;
    const id = setInterval(() => {
      timeLeftRef.current = Math.max(0, timeLeftRef.current - 200);
      setTimeLeft(timeLeftRef.current);
      if (timeLeftRef.current <= 0) { clearInterval(id); finish(); }
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, result]);

  const pick = (opt) => {
    if (feedback || finished.current) return;
    const ex = session.exercises[index];
    const ok = opt === ex.correctAnswer;
    setSelected(opt);
    setFeedback(ok ? 'right' : 'wrong');
    if (ok) correct.current += 1;
    setTimeout(() => {
      if (index < session.exercises.length - 1) {
        setIndex(i => i + 1);
        setSelected(null);
        setFeedback(null);
      } else {
        finish();
      }
    }, 700);
  };

  const shell = (children) => (
    <div className="h-full overflow-y-auto bg-zinc-50">
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">{children}</div>
    </div>
  );

  if (loading) return shell(<div className="h-48 bg-white rounded-2xl border border-zinc-200 animate-pulse" />);

  if (!session || !session.exercises?.length) {
    return shell(
      <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
        <div className="text-base font-bold text-zinc-900 mb-4">
          {t('auto.no_exercises_available') || 'No exercises available'}
        </div>
        <button onClick={() => nav('/practice/quests')}
          className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold">
          {t('common.back') || 'Back'}
        </button>
      </div>
    );
  }

  if (result) {
    return shell(
      <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-12 text-center">
        <div className="text-4xl mb-3">{result.correct === result.total ? '🏆' : '🎯'}</div>
        <div className="text-2xl font-bold text-zinc-900 mb-1">{result.correct}/{result.total}</div>
        <div className="inline-flex items-center gap-1 text-emerald-700 font-semibold mb-6">
          <Sparkles size={16} /> +{result.xpEarned || 0} XP
        </div>
        <div className="flex gap-3 justify-center">
          <button onClick={() => window.location.reload()}
            className="px-4 h-10 rounded-lg border border-zinc-200 text-sm font-semibold">
            {t('common.retry') || 'Try again'}
          </button>
          <button onClick={() => nav('/practice/quests')}
            className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold">
            {t('common.done') || 'Done'}
          </button>
        </div>
      </div>
    );
  }

  const ex = session.exercises[index];
  const total = (session.quest.timeLimitSeconds || 90) * 1000;
  return shell(
    <>
      <div className="flex items-center gap-3 mb-2">
        <div className="flex-1 h-2.5 rounded-full bg-zinc-200 overflow-hidden">
          <div className="h-full bg-amber-400" style={{ width: `${((index + 1) / session.exercises.length) * 100}%` }} />
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
          <Clock size={14} /> {Math.ceil(timeLeft / 1000)}s
        </span>
      </div>
      <div className="h-1 rounded-full bg-zinc-200 overflow-hidden mb-6">
        <div className="h-full bg-emerald-500" style={{ width: `${(timeLeft / total) * 100}%` }} />
      </div>
      <h2 className="text-xl font-bold text-zinc-900 mb-4">{ex.question}</h2>
      {ex.imageUrl && <img src={ex.imageUrl} alt="" className="w-48 h-48 object-cover rounded-xl mx-auto mb-4" />}
      <div className="grid gap-2.5">
        {ex.options.map(opt => {
          const isCorrect = opt === ex.correctAnswer;
          let cls = 'bg-white border-zinc-200 hover:border-zinc-300';
          if (feedback && isCorrect) cls = 'bg-emerald-50 border-emerald-500';
          else if (feedback && selected === opt) cls = 'bg-red-50 border-red-500';
          return (
            <button key={opt} onClick={() => pick(opt)} disabled={!!feedback}
              className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-start font-bold text-zinc-900 transition ${cls}`}>
              <span>{opt}</span>
              {feedback && isCorrect && <CheckCircle2 size={20} className="text-emerald-600" />}
              {feedback && selected === opt && !isCorrect && <XCircle size={20} className="text-red-600" />}
            </button>
          );
        })}
      </div>
    </>
  );
}
