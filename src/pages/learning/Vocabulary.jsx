import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookMarked, Search, Volume2, RotateCcw, CheckCircle2, CircleDashed, Clock } from 'lucide-react';
import WeeklyGoal from '../../components/WeeklyGoal';
import api from '../../api/client';
import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { useLocale } from '../../contexts/LocaleContext';
import HearItButton from '../../components/clips/HearItButton';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useVocabText } from './vocabText';

const PAGE = 60;

export default function Vocabulary() {
  const { learningLang, learningCourseId } = useLocale();
  const { q, isAr } = useVocabText();
  const nav = useNavigate();
  const recordings = useRecordedAudio('vocabulary');
  const [scope, setScope] = useState('learned'); // learned | course
  const [words, setWords] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('all');
  const [visible, setVisible] = useState(PAGE);
  const [learnedCount, setLearnedCount] = useState(null);

  useSetPageTitle({ title: q('title'), icon: '📖' });

  const load = useCallback(() => {
    setStatus('loading');
    const params = scope === 'course' ? { scope: 'course', ...(learningCourseId ? { course_id: learningCourseId } : {}) } : {};
    api.get('/learning/vocabulary', { params })
      .then((r) => {
        const list = Array.isArray(r.data) ? r.data : [];
        setWords(list);
        // Open on the language being studied; "All courses" is one click away.
        setCourse(scope === 'learned' && learningCourseId && list.some((w) => w.course_id === learningCourseId) ? learningCourseId : 'all');
        if (scope === 'learned') setLearnedCount(list.length);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [scope, learningCourseId]);
  useEffect(() => { setVisible(PAGE); load(); }, [load]);

  const courses = useMemo(() => {
    const m = new Map();
    for (const w of words) if (w.course_id && !m.has(w.course_id)) m.set(w.course_id, w.course_name || w.course_id);
    return [...m.entries()];
  }, [words]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return words.filter((w) =>
      (course === 'all' || w.course_id === course) &&
      (!s || (w.word || '').toLowerCase().includes(s) || (w.translation || '').toLowerCase().includes(s) || (w.pronunciation || '').toLowerCase().includes(s)));
  }, [words, search, course]);

  const dueCount = useMemo(() => words.filter((w) => w.learned && w.due_at && new Date(w.due_at) <= new Date()).length, [words]);
  const learnedInView = words.filter((w) => w.learned).length;

  return (
    <div className="h-full overflow-y-auto bg-zinc-50">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-10">

        <div className="mb-4 overflow-hidden rounded-2xl border border-zinc-200 bg-white"><WeeklyGoal /></div>

        <div className="mb-6 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 text-white lg:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><BookMarked size={22} /></span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-80">{q('heroTag')}</span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight lg:text-2xl">{q('heroTitle')}</h2>
              <p className="mt-1 text-sm opacity-90 lg:text-base">{q('heroDesc')}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <Stat label={q('learned')} value={learnedCount ?? learnedInView} />
              <Stat label={q('dueNow')} value={dueCount} />
            </dl>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div role="tablist" className="inline-flex rounded-xl bg-zinc-200/70 p-1 text-sm font-semibold">
            {[['learned', 'myWords'], ['course', 'allWords']].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={scope === k} onClick={() => setScope(k)}
                className={`rounded-lg px-4 py-1.5 transition ${scope === k ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800'}`}>{q(label)}</button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 sm:max-w-md">
            <Search size={16} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setVisible(PAGE); }} placeholder={q('search')} aria-label={q('search')}
              className="h-11 w-full rounded-lg border border-zinc-200 bg-white ps-10 pe-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20" />
          </div>

          {courses.length > 1 && (
            <select value={course} onChange={(e) => { setCourse(e.target.value); setVisible(PAGE); }} aria-label={q('courses')}
              className="h-11 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-800 focus:border-emerald-600 focus:outline-none">
              <option value="all">{q('allCourses')}</option>
              {courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          )}

          {status === 'ready' && words.length > 0 && (
            <span className="ms-auto text-xs tabular-nums text-zinc-500" dir="ltr">{Math.min(visible, filtered.length)} / {filtered.length} {q('words')}</span>
          )}
        </div>

        {recordings.failed && <p role="status" className="mb-4 text-sm text-zinc-500">{q('audioFailed')}</p>}

        {status === 'loading' ? (
          <Grid>{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl border border-zinc-200 bg-white motion-reduce:animate-none" />)}</Grid>
        ) : status === 'error' ? (
          <Notice icon={RotateCcw} title={q('loadFailed')}>
            <button onClick={load} className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('retry')}</button>
          </Notice>
        ) : words.length === 0 ? (
          <Notice icon={BookMarked} title={scope === 'learned' ? q('empty') : q('emptyCourse')} sub={scope === 'learned' ? q('emptyDesc') : undefined}>
            <button onClick={() => nav('/learn')} className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700">{q('goLearn')}</button>
          </Notice>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-zinc-500">{q('noMatch')}</p>
        ) : (
          <>
            <Grid>
              {filtered.slice(0, visible).map((w) => (
                <WordCard key={w.id} word={w} q={q} isAr={isAr} showState={scope === 'course'} showCourse={course === 'all' && courses.length > 1}
                  fallbackLang={learningLang}
                  canSpeak={recordings.allowed && !!recordingUrl(w.audio_url)} onSpeak={() => recordings.play(w.audio_url)} />
              ))}
            </Grid>
            {visible < filtered.length && (
              <div className="mt-6 flex justify-center">
                <button onClick={() => setVisible((v) => v + PAGE)} className="h-11 rounded-lg border border-zinc-200 bg-white px-6 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">{q('showMore')}</button>
              </div>
            )}
          </>
        )}
        {scope === 'learned' && words.length > 0 && (
          <div className="mt-8 text-center"><Link to="/review" className="text-sm font-semibold text-emerald-700 hover:underline">{q('review')} →</Link></div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/15 px-4 py-3">
      <dt className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{label}</dt>
      <dd className="mt-0.5 text-2xl font-bold tabular-nums" dir="ltr">{value}</dd>
    </div>
  );
}

function Grid({ children }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{children}</div>;
}

function Notice({ icon: Icon, title, sub, children }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50"><Icon size={28} className="text-emerald-600" /></div>
      <div className="mb-1 text-base font-bold text-zinc-900">{title}</div>
      {sub && <div className="text-sm text-zinc-500">{sub}</div>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

function WordCard({ word: w, q, showState, showCourse, fallbackLang, canSpeak, onSpeak }) {
  const due = w.learned && w.due_at && new Date(w.due_at) <= new Date();
  return (
    <article className={`flex flex-col rounded-2xl border bg-white p-5 transition hover:shadow-sm ${showState && !w.learned ? 'border-dashed border-zinc-300' : 'border-zinc-200 hover:border-zinc-300'}`}>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div dir="auto" className="break-words text-2xl font-semibold tracking-tight text-zinc-900">{w.word}</div>
          {w.pronunciation && <div dir="ltr" className="mt-0.5 text-sm font-medium text-emerald-700">{w.pronunciation}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" disabled={!canSpeak} onClick={onSpeak} aria-label={q('listen')} title={q('listen')}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 disabled:cursor-default disabled:opacity-40">
            <Volume2 size={16} strokeWidth={2} />
          </button>
          <HearItButton word={w.word} lang={w.language || fallbackLang} variant="icon" className="shrink-0" />
        </div>
      </div>

      <div dir="auto" className="flex-1 text-[15px] font-medium text-zinc-700">{w.translation}</div>

      {w.example_sentence && (
        <div className="mt-3 border-t border-zinc-100 pt-3">
          <div dir="auto" className="text-sm text-zinc-700">{w.example_sentence}</div>
          {w.example_translation && <div dir="auto" className="mt-0.5 text-xs text-zinc-500">{w.example_translation}</div>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
        {w.part_of_speech && <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-600">{w.part_of_speech}</span>}
        {showCourse && w.course_name && <span className="rounded-md bg-info/10 px-2 py-0.5 text-ink" dir="auto">{w.course_name}</span>}
        {showState && (w.learned
          ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700"><CheckCircle2 size={11} /> {q('learned')}</span>
          : <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-500"><CircleDashed size={11} /> {q('notLearned')}</span>)}
        {due && <span className="inline-flex items-center gap-1 rounded-md bg-warning/10 px-2 py-0.5 text-ink"><Clock size={11} /> {q('dueNow')}</span>}
      </div>
    </article>
  );
}
