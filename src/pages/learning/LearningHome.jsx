import { EryduArt, EryduBadgeIcon } from '../../components/ui/EryduArt';
import { uiText } from "../../lib/uiText.js";
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
import { CourseListSkeleton } from '../../components/ui/Shimmer';
export default function LearningHome() {
  const { t } = useLocale();
  const [courses, setCourses] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/learning/courses'),
      api.get('/learning/progress').catch(() => ({ data: null })),
    ]).then(([cRes, pRes]) => {
      setCourses(cRes.data);
      setProgress(pRes.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">{uiText("🎓 Learning")}</h1>

      {progress && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="card text-center">
            <div className="text-2xl font-bold text-purple-600">{progress.total_xp || 0}</div>
            <div className="text-xs text-slate">{uiText("XP")}</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-orange-500">{progress.streak || 0} <EryduArt name="flame" size={25} /></div>
            <div className="text-xs text-slate">{t('profile.streak')}</div>
          </div>
          <div className="card text-center">
            <div className="text-2xl font-bold text-red-500">{progress.hearts ?? progress.hearts_max ?? 0} / {progress.hearts_max ?? 5} <EryduArt name="heart" size={25} /></div>
            <div className="text-xs text-slate">{t('profile.hearts')}</div>
          </div>
        </div>
      )}

      <h2 className="font-bold text-xl mb-3">{t('learn.availableCourses')}</h2>
      {loading ? <CourseListSkeleton count={4} /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map(c => (
            <Link key={c.id} to={`/learning/course/${c.id}`}
              className="card hover:shadow-lg transition group">
              <div className="flex items-center gap-4">
                <div className="text-5xl"><EryduBadgeIcon emoji={c.icon || '📚'} size={48} /></div>
                <div className="flex-1">
                  <div className="font-bold text-lg group-hover:text-pine">{c.name}</div>
                  <div className="text-sm text-slate">{c.language} · {c.level}</div>
                  <div className="text-xs text-slate mt-1 line-clamp-2">{c.description}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
