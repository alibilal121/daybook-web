import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Plus, Check, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { FLAGS, languageLabel } from '../../i18n/languages';

/** Account-level enrollments, shared by Flutter and web. Never infer an
 * enrollment from the public catalog or overwrite it with browser storage. */
export default function SavedCoursesMenu({ activeCourse }) {
  const { lang, setLearningLang, setLearningCourseId } = useLocale();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState([]);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(activeCourse?.language || null);
  const root = useRef(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api.get('/enrollment/enrolled').then(({ data }) => {
      if (!cancelled) setEntries(Array.isArray(data?.enrolled) ? data.enrolled : []);
    }).catch(() => { if (!cancelled) setEntries([]); });
    const close = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    const esc = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      cancelled = true;
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const choose = async (course) => {
    if (busy || !course?.course_id) return;
    setBusy(true);
    try {
      await api.post('/enrollment/activate', { courseId: course.course_id });
      if (course.language) setLearningLang(course.language);
      setLearningCourseId(course.course_id);
      setOpen(false);
      nav(`/learn/${encodeURIComponent(course.course_id)}`);
    } catch (error) {
      console.error('Could not activate enrolled course', error);
    } finally { setBusy(false); }
  };

  const remove = async (course) => {
    if (busy || !course?.course_id) return;
    const label = course.name || course.course_id;
    if (!window.confirm(lang === 'ar'
      ? `إزالة «${label}» من الدورات المحفوظة؟ سيبقى تقدمك في الدروس محفوظًا.`
      : `Remove “${label}” from saved courses? Your lesson progress will be kept.`)) return;
    setBusy(true);
    try {
      const { data } = await api.delete(`/enrollment/enroll/${encodeURIComponent(course.course_id)}`);
      const { data: refreshed } = await api.get('/enrollment/enrolled');
      setEntries(Array.isArray(refreshed?.enrolled) ? refreshed.enrolled : []);
      if (course.course_id === activeCourse?.id) {
        const next = refreshed?.active;
        if (next?.language) setLearningLang(next.language);
        if (next?.course_id) {
          setLearningCourseId(next.course_id);
          nav(`/learn/${encodeURIComponent(next.course_id)}`);
        } else {
          setLearningCourseId(null);
          setLearningLang(null);
          nav('/learn?browse=1');
        }
      }
    } catch (error) {
      console.error('Could not remove saved course', error);
      window.alert(lang === 'ar' ? 'تعذر إزالة الدورة. حاول مرة أخرى.' : 'Could not remove the course. Please try again.');
    } finally { setBusy(false); }
  };

  const groups = [...new Set(entries.map((item) => item.language).filter(Boolean))];
  return (
    <div className="relative" ref={root}>
      <button type="button" onClick={() => setOpen((v) => !v)}
        aria-expanded={open} aria-haspopup="menu"
        aria-label={lang === 'ar' ? 'اللغات المحفوظة' : 'Saved languages'}
        className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-emerald-500">
        <span className="text-xl">{activeCourse?.icon || '🌐'}</span><ChevronDown size={15}/>
      </button>
      {open && <div role="menu" className="absolute start-0 top-full z-50 mt-2 w-72 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-xl">
        <div className="px-3 py-2 text-xs font-bold text-slate">{lang === 'ar' ? 'اللغات المحفوظة' : 'Your saved languages'}</div>
        {groups.map((language) => <div key={language}>
          <button type="button" role="menuitem" aria-expanded={expanded === language}
            onClick={() => setExpanded((current) => current === language ? null : language)}
            className="flex w-full items-center justify-between rounded-lg px-3 pt-3 pb-2 text-start text-sm font-semibold text-slate hover:bg-raised">
            <span>{FLAGS[language] || '🌐'} {languageLabel(language, lang)}</span>
            <ChevronDown size={14} className={expanded === language ? 'rotate-180' : ''}/>
          </button>
          {expanded === language && entries.filter((entry) => entry.language === language).map((entry) => <div key={entry.course_id}
            className="flex w-full items-center rounded-lg hover:bg-raised">
            <button role="menuitem" type="button" disabled={busy} onClick={() => choose(entry)}
              className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-start text-sm disabled:opacity-60">
              <span className="flex-1 truncate">{entry.name}</span>
              {entry.course_id === activeCourse?.id && <Check size={16} className="text-emerald-600"/>}
            </button>
            <button type="button" disabled={busy} onClick={() => remove(entry)}
              aria-label={`${lang === 'ar' ? 'إزالة' : 'Remove'} ${entry.name}`}
              title={lang === 'ar' ? 'إزالة من المحفوظات' : 'Remove from saved'}
              className="shrink-0 rounded-lg p-2 text-slate hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-500">
              <Trash2 size={16}/>
            </button>
          </div>)}
        </div>)}
        {!groups.length && <p className="px-3 py-3 text-sm text-mute">{lang === 'ar' ? 'لم تُحفظ دورات بعد' : 'No saved courses yet'}</p>}
        <Link role="menuitem" to="/learn?browse=1" onClick={() => setOpen(false)}
          className="mt-2 flex items-center gap-2 border-t border-line px-3 py-3 text-sm font-bold text-emerald-700"><Plus size={17}/>{lang === 'ar' ? 'إضافة دورة' : 'Add a course'}</Link>
      </div>}
    </div>
  );
}
