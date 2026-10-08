import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { toast } from 'react-toastify';

import { useLocale } from '../../contexts/LocaleContext';
export default function LessonView() {
  const { t, lang } = useLocale();
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [xpEarned, setXpEarned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get(`/learning/lessons/${lessonId}`),
      api.get(`/learning/lessons/${lessonId}/exercises`),
    ]).then(([lRes, eRes]) => {
      setLesson(lRes.data);
      setExercises(eRes.data);
    }).finally(() => setLoading(false));
  }, [lessonId]);

  const submit = async () => {
    const ex = exercises[current];
    try {
      const res = await api.post(`/learning/exercises/${ex.id}/submit`, { answer });
      setFeedback(res.data);
      if (res.data.correct) {
        setXpEarned(xpEarned + res.data.xpReward);
        toast.success(`✅ +${res.data.xpReward} ${lang === 'ar' ? 'نقطة خبرة' : 'XP'}`);
      } else {
        toast.error(t('auto.incorrect')));
      }
    } catch { toast.error(t('auto.submit_failed')); }
  };

  const next = async () => {
    setFeedback(null);
    setAnswer('');
    if (current < exercises.length - 1) {
      setCurrent(current + 1);
    } else {
      try {
        await api.post(`/learning/progress/lesson/${lessonId}`, {});
        setComplete(true);
      } catch {}
    }
  };

  if (loading) return <div className="text-slate">{t('auto.loading')}</div>;
  if (!lesson) return <div>{t('auto.lesson_not_found')}</div>;

  if (complete) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="text-6xl mb-4">🎉</div>
        <h1 className="text-3xl font-bold mb-2">{t('auto.lesson_complete')}</h1>
        <p className="text-slate mb-6">You earned {xpEarned} XP</p>
        <button onClick={() => navigate(-1)} className="btn-primary">{t('auto.back_to_course')}</button>
      </div>
    );
  }

  const ex = exercises[current];
  if (!ex) return <div>{t('auto.no_exercises_in_this_lesson')}</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex justify-between mb-4 text-sm">
        <span className="text-slate">Exercise {current + 1} of {exercises.length}</span>
        <span className="font-semibold text-purple-600">{xpEarned} XP earned</span>
      </div>

      <div className="h-2 bg-line rounded-full overflow-hidden mb-6">
        <div className="h-full bg-pine transition-all"
          style={{ width: `${((current + 1) / exercises.length) * 100}%` }} />
      </div>

      <div className="card mb-4">
        <div className="text-xs text-slate uppercase tracking-wider mb-2">{ex.type}</div>
        <h2 className="text-xl font-semibold">{ex.question}</h2>
      </div>

      {ex.options && Array.isArray(ex.options) ? (
        <div className="space-y-2 mb-4">
          {ex.options.map((opt, i) => (
            <button key={i} onClick={() => setAnswer(opt)}
              className={`w-full text-left p-4 rounded-xl border-2 transition ${
                answer === opt ? 'border-pine bg-emerald-50' : 'border-line bg-surface hover:border-pine'
              }`}>
              {opt}
            </button>
          ))}
        </div>
      ) : ex.type === 'true-false' ? (
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button onClick={() => setAnswer('true')}
            className={`p-4 rounded-xl border-2 ${answer === 'true' ? 'border-pine bg-emerald-50' : 'border-line'}`}>{t('auto.true')}</button>
          <button onClick={() => setAnswer('false')}
            className={`p-4 rounded-xl border-2 ${answer === 'false' ? 'border-pine bg-emerald-50' : 'border-line'}`}>{t('auto.false')}</button>
        </div>
      ) : (
        <input value={answer} onChange={e => setAnswer(e.target.value)}
          placeholder={t('auto.type_your_answer')} className="input-field mb-4" />
      )}

      {feedback && (
        <div className={`card mb-4 ${feedback.correct ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          {feedback.correct ? (
            <div>✅ {lang === 'ar' ? 'أحسنت!' : 'Correct!'} +{feedback.xpReward} {lang === 'ar' ? 'نقطة خبرة' : 'XP'}</div>
          ) : (
            <div>
              ❌ Incorrect. The answer is: <strong>{feedback.correctAnswer}</strong>
            </div>
          )}
        </div>
      )}

      {!feedback ? (
        <button onClick={submit} disabled={!answer} className="btn-primary w-full py-3">{t('auto.submit')}</button>
      ) : (
        <button onClick={next} className="btn-primary w-full py-3">{t('auto.continue')}</button>
      )}
    </div>
  );
}
