import { uiText } from "../../lib/uiText.js";
import { useState, useEffect } from 'react';
import { useRewards } from '../../hooks/useRewards';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
import { CourseListSkeleton, UnitPathSkeleton } from '../../components/ui/Shimmer';
export default function CourseView() {
  const rewards = useRewards();
  const { t } = useLocale();
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get(`/learning/courses/${courseId}`),
      api.get(`/learning/courses/${courseId}/units`),
    ]).then(([cRes, uRes]) => {
      setCourse(cRes.data);
      setUnits(uRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [courseId]);

  if (loading) return <UnitPathSkeleton lessonCount={6} />;
  if (!course) return <div>{t('learn.courseNotFound')}</div>;

  return (
    <div>
      <Link to="/learning" className="text-pine text-sm hover:underline mb-4 inline-block">{uiText("← Back to Learning")}</Link>

      <div className="card mb-6 bg-gradient-to-br from-pine to-emerald-700 text-white">
        <div className="flex items-center gap-4">
          <div className="text-6xl">{course.icon}</div>
          <div>
            <h1 className="text-3xl font-bold">{course.name}</h1>
            <div className="opacity-90">{course.language} · {course.level}</div>
            <div className="opacity-80 text-sm mt-2">{course.description}</div>
          </div>
        </div>
      </div>

      <h2 className="font-bold text-xl mb-3">{t('learn.units')}</h2>
      <div className="space-y-3">
        {units.map(u => (
          <UnitCard key={u.id} unit={u} />
        ))}
        {units.length === 0 && (
          <div className="card text-center py-8 text-slate">{t('learn.noUnits')}</div>
        )}
      </div>
    </div>
  );
}

function UnitCard({ unit }) {
  const rewards = useRewards();
  const { t } = useLocale();
  const [lessons, setLessons] = useState([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    if (lessons.length > 0) return;
    try {
      const res = await api.get(`/learning/units/${unit.id}/lessons`);
      setLessons(res.data);
    } catch {}
  };

  return (
    <div className="card">
      <button onClick={() => { setOpen(!open); load(); }}
        className="w-full flex items-center gap-4 text-left">
        <div className="w-12 h-12 rounded-full bg-pine text-white flex items-center justify-center font-bold text-lg">
          {unit.order_number}
        </div>
        <div className="flex-1">
          <div className="font-bold">{unit.title}</div>
          <div className="text-sm text-slate">{unit.description}</div>
        </div>
        <span className="text-2xl">{open ? '▾' : '▸'}</span>
      </button>

      {open && (
        <div className="mt-4 pt-4 border-t border-line space-y-2">
          {lessons.map(l => (
            <Link key={l.id} to={`/learning/lesson/${l.id}`}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-paper transition">
              <span className="text-2xl">{l.type === 'checkpoint' ? '🚩' : '📖'}</span>
              <div className="flex-1">
                <div className="font-medium text-sm">{l.title}</div>
                <div className="text-xs text-slate">{rewards.get('lesson_complete', l.xp_reward)}{uiText(" XP · ")}{l.estimated_time}{uiText(" min")}</div>
              </div>
              <span className="text-pine">→</span>
            </Link>
          ))}
          {lessons.length === 0 && <UnitPathSkeleton lessonCount={6} />}
        </div>
      )}
    </div>
  );
}
