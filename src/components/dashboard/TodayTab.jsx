import { uiText } from "../../lib/uiText.js";
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  ArrowRight, ArrowUpRight, Award, BookOpen, Check,
  CheckCircle2, ChevronRight, ClipboardList, Crosshair,
  Droplet, Ear, Flame, Footprints, Gem, GraduationCap, Heart,
  Languages, Leaf, Mic, Pill, Play, Plus, Radio, RotateCcw,
  Shuffle, Sparkles, Target, TrendingUp, Users, Drama, Flag, Zap, Star,
} from 'lucide-react';
import api from '../../api/client';
import StreakWagerCard from '../gamification/StreakWagerCard';
import StreakRepairBanner from '../gamification/StreakRepairBanner';
import { bookPath, bookTitle, coverSrc } from '../../lib/shelfBooks';
import { drawBroomrider } from '../../pages/adventure/engine/broomrider.js';
import ContinueReading from './ContinueReading';
import './TodayTab.css';

const clamp = (n) => Math.max(0, Math.min(1, Number(n) || 0));
const number = (n) => Math.max(0, Number(n) || 0);
const array = (value, key) => Array.isArray(value) ? value : Array.isArray(value?.[key]) ? value[key] : [];
const MED_KEYS = ['magnesium', 'vitaminD', 'multivitamin', 'melatonin'];
const WATER_GOAL = 5;
const STEP_GOAL = 8000;

function useCopy() {
  const { t } = useLocale();
  return useCallback((key, fallback, vars) => {
    const value = t(key, vars);
    return typeof value === 'string' && value.trim() && value !== key ? value : fallback;
  }, [t]);
}

// Preserve each independent response when a background refresh partially fails.
// The active effect owns its requests, so old locale responses cannot overwrite new ones.
function useTodayData(locale) {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [wagerPending, setWagerPending] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const hasSummary = useRef(false);
  const reload = useCallback(() => setRevision((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    async function load() {
      if (inFlight) return;
      inFlight = true;
      if (!hasSummary.current) setLoading(true);
      setRefreshing(true);
      const resources = [
        ['summary', '/home-summary'],
        ['wallet', '/gamification/summary'],
        ['wager', '/gamification/wager/today'],
        ['school', '/school/continue-lesson', { params: { lang: locale || 'en' } }],
        ['quests', '/gamification/quests'],
        ['words', '/learning/review/due', { params: { limit: 20 } }],
        ['mistakes', '/practice/mistakes'],
        ['schoolReview', '/school/review/count'],
        ['mastery', '/school/me/mastery'],
        ['settings', '/settings'],
        ['league', '/gamification/league'],
        ['adventure', '/adventure/world-tree'],
        ['purchases', '/marketplace/my-purchases'],
      ];
      await Promise.allSettled(resources.map(async ([key, path, options]) => {
        const requestedAt = Date.now();
        try {
          const result = await api.get(path, options);
          if (!active) return;
          if (result.data != null) {
            if (key === 'summary') { hasSummary.current = true; setError(false); }
            setData((previous) => ({ ...previous, [key]: result.data,
              ...(key === 'settings' ? { settingsRequestedAt: requestedAt } : {}),
            }));
          } else if (key === 'summary') setError(!hasSummary.current);
        } catch {
          if (active && key === 'summary') setError(!hasSummary.current);
        } finally {
          if (active && key === 'summary') setLoading(false);
          if (active && key === 'wager') setWagerPending(false);
        }
      }));
      if (!active) return;
      setRefreshing(false);
      inFlight = false;
    }
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') load();
    }, 60_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [locale, revision]);

  return { data, loading, wagerPending, refreshing, error, reload };
}

export default function TodayTab() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const c = useCopy();
  const { data, loading, wagerPending, error, reload } = useTodayData(locale);
  const dir = /^(ar|fa|he|ur|ckb)([-_]|$)/i.test(locale || '') ? 'rtl' : undefined;
  if (loading) return <TodaySkeleton dir={dir} />;
  if (error || !data.summary) return <TodayError onRetry={reload} dir={dir} />;

  const summary = data.summary;
  const lesson = summary.continueLesson;
  const school = data.school;
  const languageNext = lesson ? {
    type: 'language', title: lesson.title || lesson.name || c('auto.continue_learning', 'Continue learning'),
    subject: lesson.courseName || c('nav.languages', 'Languages'),
    subtitle: c('today.calm.languageSubtitle', 'A new conversation starts with a little practice.'),
    progress: clamp(lesson.progress), to: lesson.id ? `/lesson/${lesson.id}` : '/learn', Icon: Languages,
  } : null;
  const schoolNext = school && !['not_enrolled', 'all_complete'].includes(school.kind) && school.lesson_id != null ? {
    type: 'school', title: school.lesson_title || c('auto.continue_lesson', 'Continue lesson'),
    subject: school.subject_name || c('today.examPrep', 'Exam prep'),
    subtitle: school.unit_title || c('today.calm.schoolSubtitle', 'Build your understanding, one idea at a time.'),
    progress: 0, to: `/school/lessons/${school.lesson_id}`, Icon: GraduationCap,
  } : null;
  const primary = languageNext?.progress > 0 ? languageNext : schoolNext || languageNext;
  const secondary = primary === languageNext ? schoolNext : languageNext;
  const quests = array(data.quests, 'quests');

  return (
    <div className="today" dir={dir}>
      <Header progress={{ ...(summary.progress || {}), ...(data.wallet?.gems != null ? { gems: data.wallet.gems } : {}) }} username={user?.username || ''} />
      <div className="today-notices"><StreakRepairBanner /><StreakWagerCard data={data.wager} pending={wagerPending} onReload={reload} /></div>
      <div className="today-layout">
        <div className="today-main">
          <section className="today-learning" aria-label={c('today.continue', 'Continue learning')}>
            <LessonHero next={primary} />
            {secondary && <SecondaryLesson next={secondary} />}
            <ContinueReading />
          </section>
          <div className="today-study-tools">
            <ReviewCard data={data} />
            <ExamCard mastery={data.mastery} />
          </div>
          <Shortcuts pendingRequests={number(summary.pendingRequests)} />
          <Explore adventure={data.adventure} purchases={data.purchases} />
        </div>
        <aside className="today-aside" aria-label={c('today.calm.dailyOverview', 'Your daily overview')}>
          <GoalCard goal={summary.goal || {}} quests={quests} />
          <Wellbeing settings={data.settings} requestedAt={data.settingsRequestedAt} />
          <League data={data.league} />
          <Activity items={array(summary.feed)} locale={locale} />
        </aside>
      </div>
      <footer className="today-footer"><Leaf size={14} aria-hidden="true" />{c('today.calm.footer', 'A little better, a little further. At your own pace.')}</footer>
    </div>
  );
}

function Header({ progress, username }) {
  const c = useCopy();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? c('today.goodMorning', 'Good morning') : hour < 18 ? c('today.goodAfternoon', 'Good afternoon') : c('today.goodEvening', 'Good evening');
  const name = username.trim().split(/\s+/)[0];
  const stats = [
    { Icon: Flame, color: 'clay', value: number(progress.streak), label: c('game.streak', 'Day streak'), to: '/profile' },
    { Icon: Gem, color: 'sage', value: compact(progress.gems), label: c('game.gems', 'Gems'), to: '/gamification/shop' },
    { Icon: Heart, color: 'rose', value: `${number(progress.hearts)}/${progress.hearts_max == null ? 5 : number(progress.hearts_max)}`, label: c('game.hearts', 'Hearts'), to: '/gamification/shop' },
  ];
  return (
    <header className="today-header">
      <div>
        <h1>{greeting}{name ? <>, <span>{name}.</span></> : '.'}</h1>
        <p>{c('today.calm.greeting', 'Make a little room for something new.')}</p>
      </div>
      <div className="today-header-actions">
        <div className="today-stats">
          {stats.map(({ Icon, color, value, label, to }) => (
            <Link key={label} to={to} className={`today-stat today-tone-${color}`} aria-label={`${label}: ${value}`}>
              <Icon size={20} aria-hidden="true" /><span><strong>{value}</strong><small>{label}</small></span>
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}

function Panel({ title, eyebrow, action, to, href, className = '', children }) {
  return <section className={`today-panel ${className}`}>
    <header className="today-panel-heading">
      <div>{eyebrow && <span className="today-eyebrow">{eyebrow}</span>}<h2>{title}</h2></div>
      {action && href && <a href={href} target="_blank" rel="noopener noreferrer" className="today-text-link">{action}<ArrowUpRight size={14} aria-hidden="true" /></a>}
      {action && !href && to && <Link to={to} className="today-text-link">{action}<ArrowUpRight size={14} aria-hidden="true" /></Link>}
    </header>
    {children}
  </section>;
}

function IconBox({ Icon, tone = 'sage', small = false }) {
  return <span className={`today-icon-box today-tone-${tone}${small ? ' today-icon-box-small' : ''}`}><Icon size={small ? 18 : 21} strokeWidth={1.65} aria-hidden="true" /></span>;
}
function Bar({ value, label, tone = 'sage' }) {
  const percent = Math.round(clamp(value) * 100);
  return <div className={`today-bar today-tone-${tone}`} role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div>;
}

function LessonHero({ next }) {
  const c = useCopy();
  const Icon = next?.Icon || BookOpen;
  return (
    <div className="today-hero">
      <div className="today-hero-content">
        <div className="today-hero-kicker"><span />{next ? c('today.calm.upNext', 'YOUR NEXT CHAPTER') : c('today.calm.newStart', 'A FRESH START')}</div>
        <span className="today-hero-subject"><Icon size={15} aria-hidden="true" />{next?.subject || c('today.calm.yourJourney', 'Your learning journey')}</span>
        <h2>{next?.title || c('today.calm.beginTitle', 'Good things begin with curiosity.')}</h2>
        <p>{next?.subtitle || c('today.calm.beginSubtitle', 'Find a course you love and take your first small step.')}</p>
        <Link className="today-primary-button" to={next?.to || '/learn'}><Play size={14} fill="currentColor" aria-hidden="true" />{next?.progress > 0 ? c('auto.continue_lesson', 'Continue lesson') : c('today.calm.startLearning', 'Start learning')}<ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <StudyIllustration />
      <div className="today-hero-footer">
        {next?.progress > 0 ? <><span>{Math.round(next.progress * 100)}% {c('today.complete', 'complete')}</span><Bar value={next.progress} label={c('today.calm.lessonProgress', 'Lesson progress')} /></> : <><span className="today-hero-footer-icon"><Leaf size={14} aria-hidden="true" />{c('today.calm.oneStep', 'One lesson. One step forward.')}</span><span className="today-hero-mark">{uiText("Erydu / ")}{String(new Date().getFullYear()).slice(-2)}</span></>}
      </div>
    </div>
  );
}

function StudyIllustration() {
  return <svg className="today-study-illustration" viewBox="0 0 300 280" fill="none" aria-hidden="true">
    <circle cx="158" cy="122" r="100" stroke="#F5F0DA" strokeOpacity=".12" />
    <circle cx="158" cy="122" r="77" stroke="#F5F0DA" strokeOpacity=".09" />
    <circle cx="173" cy="64" r="27" fill="#D5DFA9" />
    <path d="M174 18V10M212 29L218 22M221 65H231M137 29L130 22M126 64H116" stroke="#D5DFA9" strokeOpacity=".5" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M58 212H260" stroke="#F4EFDE" strokeOpacity=".22" strokeLinecap="round" />
    <ellipse cx="166" cy="221" rx="107" ry="9" fill="#132F28" fillOpacity=".28" />
    <path d="M218 184C220 154 215 128 220 111M219 158C202 150 190 137 187 120C207 122 218 132 219 149M219 140C237 133 246 118 245 103C228 105 219 118 219 140M220 121C208 114 204 103 207 91C220 97 222 106 220 121" stroke="#B9C89C" strokeWidth="2" strokeLinejoin="round" />
    <path d="M200 174H239L233 207H206L200 174Z" fill="#D3B99A" />
    <path d="M197 174H242" stroke="#EDD9C0" strokeWidth="5" strokeLinecap="round" />
    <path d="M53 184L149 169L189 190L95 209L53 184Z" fill="#B5BF9E" />
    <path d="M53 184V195L95 219L189 200V190L95 209L53 184Z" fill="#E1DCCA" />
    <path d="M58 191L95 212L184 195M95 209V219" stroke="#A1A990" strokeWidth="1.4" />
    <path d="M58 182L106 168L153 183L106 199L58 182Z" fill="#D2AB7E" />
    <path d="M62 166L109 154L155 178L106 190L62 166Z" fill="#F3EFDD" />
    <path d="M62 166V179L105 202V190L62 166Z" fill="#E1D9BD" />
    <path d="M105 190L155 178V191L105 202V190Z" fill="#D0C5A6" />
    <path d="M67 169L100 187M68 175L100 192" stroke="#BFB598" strokeWidth="1.4" />
    <path d="M76 154C100 146 124 147 144 159L178 142C156 128 132 128 111 136L76 154Z" fill="#F7F2DE" />
    <path d="M144 159L142 183C124 169 100 166 75 176L76 154C101 146 124 148 144 159Z" fill="#EAE3C9" />
    <path d="M144 159L178 142L177 165L142 183L144 159Z" fill="#D4D7B7" />
    <path d="M86 159C103 155 120 157 133 163M86 165C103 161 118 164 130 170M151 154L167 146" stroke="#ABA98C" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M118 150L111 153L113 175L120 171L118 150Z" fill="#A77858" />
    <path d="M53 113L56 121L64 124L56 127L53 135L50 127L42 124L50 121L53 113Z" fill="#D5DFA9" fillOpacity=".75" />
    <circle cx="244" cy="71" r="2" fill="#D5DFA9" fillOpacity=".6" />
    <circle cx="87" cy="85" r="2" fill="#D5DFA9" fillOpacity=".5" />
  </svg>;
}

function SecondaryLesson({ next }) {
  const c = useCopy();
  return <Link to={next.to} className="today-secondary-lesson">
    <IconBox Icon={next.Icon} tone="sand" />
    <div><span className="today-eyebrow">{c('today.calm.alsoLearning', 'ALSO ON YOUR PATH')} · {next.subject}</span><h3>{next.title}</h3></div>
    <ArrowUpRight size={20} aria-hidden="true" />
  </Link>;
}

function GoalCard({ goal, quests }) {
  const c = useCopy();
  const done = number(goal.lessonsToday ?? goal.done);
  const target = number(goal.targetLessons ?? goal.target);
  const complete = target > 0 && done >= target;
  const ratio = target ? clamp(done / target) : 0;
  const completedQuests = quests.filter((q) => q.completed).length;
  return <Panel title={c('home.todayGoal', "Today's intention")} eyebrow={c('today.calm.steady', 'SLOW & STEADY')} action={c('today.calm.edit', 'Edit')} to="/profile/goal" className="today-goal-panel">
    <Link to="/profile/goal" className="today-goal-summary">
      <div className="today-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="today-ring-track" cx="50" cy="50" r="43" /><circle className="today-ring-value" cx="50" cy="50" r="43" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - ratio * 100} /></svg>
        <span>{complete ? <Check size={29} /> : <><strong>{done}</strong><small>/ {target || '—'}</small></>}</span>
      </div>
      <div><strong>{complete ? c('auto.completed_nice_work', 'Beautifully done.') : target ? c('today.calm.littleCloser', 'A little closer.') : c('today.calm.setGoal', 'Find your rhythm.')}</strong><p>{complete ? c('today.calm.goalDone', "You showed up for yourself today.") : target ? c('today.lessonsLeft', `${Math.max(0, target - done)} more lesson(s) to go`, { n: Math.max(0, target - done) }) : c('today.calm.chooseGoal', 'Set a small, achievable daily goal.')}</p><span className="today-goal-caption">{c('today.calm.yourPace', 'Your pace is a good pace.')}<Leaf size={12} aria-hidden="true" /></span></div>
    </Link>
    {quests.length > 0 && <div className="today-quests">
      <div className="today-quests-heading"><h3>{c('auto.daily_quests', 'Daily quests')}</h3><span>{completedQuests}/{quests.length} {c('today.calm.done', 'done')}</span></div>
      {quests.slice(0, 3).map((quest, i) => <Quest key={quest.id ?? i} quest={quest} />)}
      <Link className="today-quiet-link" to="/gamification/quests">{c('today.calm.allQuests', 'See all quests')}<ArrowRight size={14} aria-hidden="true" /></Link>
    </div>}
  </Panel>;
}
function Quest({ quest }) {
  const c = useCopy();
  const current = number(quest.currentValue ?? quest.current);
  const target = number(quest.targetValue ?? quest.target ?? 1);
  const progress = quest.completed ? 1 : quest.progress != null ? clamp(quest.progress) : target ? current / target : 0;
  return <div className={`today-quest${quest.completed ? ' is-complete' : ''}`}>
    <span className="today-quest-check" aria-hidden="true">{quest.completed ? <Check size={14} /> : <Zap size={14} />}</span>
    <div><div className="today-quest-title"><span>{quest.title}</span><small>{quest.completed ? c('today.calm.done', 'Done') : `${current}/${target}`}</small></div><Bar value={progress} label={quest.title || c('auto.daily_quests', 'Daily quests')} /></div>
  </div>;
}

function ReviewCard({ data }) {
  const c = useCopy();
  const words = array(data.words, 'cards').length;
  const mistakes = array(data.mistakes, 'mistakes').length;
  const school = number(data.schoolReview?.count);
  if (data.words == null && data.mistakes == null && data.schoolReview == null) return null;
  const rows = [
    words > 0 && { Icon: Languages, label: c('review.words', 'Words'), count: words >= 20 ? '20+' : words, to: '/learn/review', tone: 'sage' },
    school > 0 && { Icon: GraduationCap, label: c('review.school', 'School skills'), count: school, to: '/school/review', tone: 'sand' },
    mistakes > 0 && { Icon: RotateCcw, label: c('page.mistakes', 'Mistakes'), count: mistakes, to: '/review?tab=mistakes', tone: 'clay' },
  ].filter(Boolean);
  return <Panel title={c('today.reviewDue', 'A little refresher')} eyebrow={c('today.calm.recall', 'KEEP IT FRESH')} action={c('today.calm.all', 'View all')} to="/review" className="today-review-panel">
    {rows.length ? <div className="today-review-rows">{rows.map((row) => <Link className="today-list-row" to={row.to} key={row.to}><IconBox Icon={row.Icon} tone={row.tone} small /><span>{row.label}</span><span className="today-count">{row.count}</span><ChevronRight size={15} aria-hidden="true" /></Link>)}</div> : <div className="today-empty-small"><CheckCircle2 size={25} /><strong>{c('today.calm.allCaughtUp', "You're all caught up.")}</strong><p>{c('today.calm.reviewClear', 'A clear mind for your next chapter.')}</p></div>}
  </Panel>;
}
function ExamCard({ mastery }) {
  const c = useCopy();
  if (mastery == null) return null;
  const weakest = array(mastery, 'skills').filter((item) => number(item.evidence) > 0 && item.state !== 'mastered').sort((a, b) => number(a.score) - number(b.score))[0];
  return <Panel title={c('today.examPrep', 'Build your confidence')} eyebrow={c('today.calm.examEyebrow', 'EXAM PREP')} action={c('auto.my_mastery', 'Mastery')} to="/school/mastery" className="today-exam-panel">
    <Link to="/school/mock-exams" className="today-exam-link"><IconBox Icon={ClipboardList} tone="sand" /><div><h3>{c('page.mockExams', 'Mock exams')}</h3><p>{c('auto.timed_exams_like_the_ministerial_format', 'Timed exams like the ministerial format')}</p></div><ArrowUpRight size={17} aria-hidden="true" /></Link>
    {weakest ? <Link to="/school/mastery" className="today-mastery"><span className="today-mastery-label"><Target size={13} aria-hidden="true" />{c('today.focusNext', 'Focus next')}</span><div><strong>{weakest.title}</strong><span>{Math.round(clamp(weakest.score) * 100)}%</span></div><Bar value={weakest.score} label={weakest.title || c('auto.my_mastery', 'My mastery')} tone="sand" /></Link> : <Link className="today-quiet-link" to="/school/mastery">{c('today.calm.exploreSkills', 'Explore your skills')}<ArrowRight size={14} aria-hidden="true" /></Link>}
  </Panel>;
}

function Wellbeing({ settings, requestedAt }) {
  const c = useCopy();
  const [water, setWater] = useState(number(settings?.water));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const lock = useRef(false);
  const lastMutation = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!lock.current && (!lastMutation.current || requestedAt > lastMutation.current)) setWater(number(settings?.water));
  }, [settings, requestedAt]);
  async function addWater() {
    if (lock.current || water >= WATER_GOAL) return;
    lock.current = true;
    lastMutation.current = Date.now();
    setPending(true);
    setError(false);
    const before = water;
    setWater(before + 1);
    try { await api.post('/settings', { key: 'water', value: before + 1 }); }
    catch { if (mounted.current) { setWater(before); setError(true); } }
    finally { lastMutation.current = Date.now(); lock.current = false; if (mounted.current) setPending(false); }
  }
  if (!settings || typeof settings !== 'object') return null;
  const steps = number(settings.steps);
  const taken = MED_KEYS.filter((key) => settings.meds?.[key] === true).length;
  const focus = String(settings.tomorrow_priority || '').trim();
  return <Panel title={c('today.yourDay', 'Look after you')} eyebrow={c('today.calm.wellbeing', 'MIND & BODY')} action={c('today.calm.view', 'View')} to="/body" className="today-wellbeing-panel">
    <div className="today-wellbeing-grid">
      <div className="today-health-tile today-tone-blue"><div className="today-health-top"><Droplet size={19} aria-hidden="true" /><button type="button" className="today-water-add" onClick={addWater} disabled={pending || water >= WATER_GOAL} aria-label={c('today.calm.addWater', 'Add one glass of water')} title={c('today.calm.addWater', 'Add one glass of water')}>{water >= WATER_GOAL ? <Check size={13} /> : <Plus size={13} />}</button></div><Link to="/body"><strong>{water}<small>/{WATER_GOAL}</small></strong><span>{c('body.water', 'Water')}</span></Link><Bar value={water / WATER_GOAL} label={c('body.water', 'Water')} tone="blue" /></div>
      <HealthTile Icon={Footprints} value={compact(steps)} label={c('body.steps', 'Steps')} progress={steps / STEP_GOAL} tone="sand" />
      <HealthTile Icon={Pill} value={taken} suffix={`/${MED_KEYS.length}`} label={c('body.medications', 'Meds')} progress={taken / MED_KEYS.length} tone="sage" />
    </div>
    <span className="today-sr-only" role="status">{pending ? c('today.calm.savingWater', 'Saving water…') : `${c('body.water', 'Water')}: ${water}/${WATER_GOAL}`}</span>
    {error && <p className="today-inline-error" role="alert">{c('today.calm.waterError', "Couldn't save your water. Please try again.")}</p>}
    {focus && <Link to="/work" className="today-focus"><Crosshair size={17} aria-hidden="true" /><div><span>{c('today.focus', "Today's focus")}</span><strong>{focus}</strong></div><ChevronRight size={15} aria-hidden="true" /></Link>}
  </Panel>;
}
function HealthTile({ Icon, value, suffix, label, progress, tone }) {
  return <Link to="/body" className={`today-health-tile today-tone-${tone}`}><div className="today-health-top"><Icon size={19} aria-hidden="true" />{progress >= 1 && <Check size={13} aria-hidden="true" />}</div><strong>{value}{suffix && <small>{suffix}</small>}</strong><span>{label}</span><Bar value={progress} label={label} tone={tone} /></Link>;
}

const LEAGUE_COLORS = { Bronze: 'clay', Silver: 'blue', Gold: 'sand', Sapphire: 'blue', Ruby: 'rose', Emerald: 'sage', Diamond: 'lavender' };
function League({ data }) {
  const c = useCopy();
  if (!data || !Array.isArray(data.standings) || !data.standings.length) return null;
  const rank = number(data.myRank);
  const xp = number(data.weeklyXp);
  const promo = rank > 0 && rank <= (number(data.promotionCutoff) || 3);
  const demo = rank > (number(data.demotionCutoff) || 20);
  const above = data.standings.find((entry) => Number(entry.rank) === rank - 1);
  const gap = above ? Math.max(0, number(above.weeklyXp) - xp + 1) : 0;
  return <section className="today-league"><Link to="/gamification/leaderboard">
    <IconBox Icon={Award} tone={LEAGUE_COLORS[data.league] || 'sage'} />
    <div className="today-league-info"><span className="today-eyebrow">{c('nav.league', 'YOUR LEAGUE')}</span><h2>{data.league || 'Bronze'}</h2><p>{compact(xp)}{uiText(" XP · ")}{c('leaderboard.thisWeek', 'this week')}</p></div>
    <div className="today-league-rank"><strong>#{rank || '—'}</strong><span className={demo ? 'today-rank-warning' : ''}>{promo ? c('today.promotionZone', 'Promotion zone') : demo ? c('today.demotionZone', 'Danger zone') : c('today.safeZone', 'Keep going')}</span></div>
    {gap > 0 && <div className="today-league-note"><TrendingUp size={14} aria-hidden="true" />{gap}{uiText(" XP ")}{c('today.toPass', 'to pass')} {above.username}<ArrowUpRight size={13} aria-hidden="true" /></div>}
  </Link></section>;
}

function Shortcuts({ pendingRequests }) {
  const c = useCopy();
  const links = [
    { to: '/practice/quests', Icon: Target, tone: 'sage', label: c('today.practice', 'Practice'), sub: c('today.calm.practiceSub', 'Make it stick') },
    { to: '/practice/roleplay', Icon: Drama, tone: 'clay', label: c('today.roleplay', 'Roleplay'), sub: c('today.calm.roleplaySub', 'Find your voice') },
    { to: '/learn/stories', Icon: BookOpen, tone: 'sand', label: c('dashboard.stories', 'Stories'), sub: c('today.calm.storiesSub', 'Turn a new page') },
    { to: '/social/friends', Icon: Users, tone: 'lavender', label: c('dashboard.friends', 'Friends'), sub: c('today.calm.friendsSub', 'Grow together'), badge: pendingRequests },
  ];
  const picks = [
    { Icon: Ear, label: c('nav.hearIt', 'Hear it'), to: '/learn/hear-it' },
    { Icon: Shuffle, label: c('page.match', 'Match'), to: '/practice/match' },
    { Icon: Radio, label: c('page.radio', 'Radio'), to: '/practice/radio' },
    { Icon: Mic, label: c('auto.speaking', 'Speaking'), to: '/practice/speaking' },
    { Icon: Flag, label: c('nav.challenges', 'Challenges'), to: '/practice/quests' },
  ];
  return <Panel title={c('auto.jump_to', 'Follow your curiosity')} eyebrow={c('today.calm.moreWays', 'A CHANGE OF PACE')} className="today-shortcuts-panel">
    <div className="today-shortcuts">
      {links.map((link) => <Link to={link.to} key={link.to}><span className="today-shortcut-icon"><IconBox Icon={link.Icon} tone={link.tone} />{link.badge > 0 && <span className="today-badge" aria-label={`${link.badge} ${c('today.calm.pendingRequests', 'pending friend requests')}`}>{link.badge > 99 ? '99+' : link.badge}</span>}</span><strong>{link.label}</strong><small>{link.sub}</small><ArrowUpRight size={15} aria-hidden="true" /></Link>)}
    </div>
    <div className="today-activities-heading">{c('today.tryToday', 'Try today')}</div>
    <div className="today-shortcuts today-all-activities">
      {picks.map((pick) => <Link to={pick.to} key={pick.to} className="today-activity-link"><span className="today-shortcut-icon"><IconBox Icon={pick.Icon} tone="sage" /></span><strong>{pick.label}</strong><ArrowUpRight size={15} aria-hidden="true" /></Link>)}
    </div>
  </Panel>;
}

// Mirrors Flutter Home: always begin with the actual Adventure rider,
// follow it with rated Marketplace books, then show owned books separately.
function AdventureRiderArtwork() {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return undefined;
    const paint = () => {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(box.width * dpr);
      el.height = Math.round(box.height * dpr);
      const ctx = el.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.save();
      ctx.translate(box.width / 2, box.height * .88);
      const scale = Math.min(box.height / 105, box.width / 100);
      ctx.scale(scale, scale);
      let variant = 'seeker';
      try {
        variant = localStorage.getItem('adventure_rider') || 'seeker';
      } catch { /* Seeker is the built-in default */ }
      drawBroomrider(ctx, 0, 0, 0, 0, .35, [], { variant });
      ctx.restore();
    };
    paint();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(paint) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, []);
  return <canvas ref={canvas} className="today-adventure-character" aria-hidden="true" />;
}

function ShelfBookCover({ book, featured = false, c }) {
  const src = coverSrc(book.cover_url || book.cover || book.image);
  return <div className="today-shelf-cover">
    <span className="today-shelf-placeholder" aria-hidden="true"><BookOpen size={32} strokeWidth={1.35} /></span>
    {src && <img src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
    {featured && <span className="today-shelf-featured">{c('marketplace.featured', 'Featured')}</span>}
  </div>;
}

function MarketplaceRecommendation({ book, locale, c }) {
  const title = bookTitle(book, locale);
  const count = Number(book.rating_count) || 0;
  const rating = Number(book.rating_avg) || 0;
  const hasRating = count > 0 && rating > 0;
  const lessons = Number(book.total_lessons) || 0;
  const free = book.is_free === true || Number(book.is_free) === 1 || Number(book.price) === 0;
  const price = free ? c('marketplace.free', 'Free') : [book.price, book.currency].filter(Boolean).join(' ');
  return <Link key={book.id} to={bookPath(book)} className="today-shelf-item today-market-book" aria-label={title}>
    <ShelfBookCover book={book} featured={Boolean(Number(book.is_featured))} c={c} />
    <h3 dir="auto" title={title}>{title}</h3>
    <div className="today-market-stars" dir="ltr" aria-label={hasRating ? `${rating.toFixed(1)} / 5, ${count} reviews` : c('marketplace.new', 'New')}>
      <span className="today-market-star-icons" aria-hidden="true">{Array.from({ length: 5 }, (_, i) =>
        <Star key={i} size={12} strokeWidth={1.8} fill={hasRating && i < Math.round(rating) ? 'currentColor' : 'none'} className={hasRating && i < Math.round(rating) ? 'is-filled' : ''} />
      )}</span>
      <span>{hasRating ? `${rating.toFixed(1)} (${count})` : c('marketplace.new', 'New')}</span>
    </div>
    <div className="today-market-meta">
      <strong className={free ? 'is-free' : ''} dir="auto">{price}</strong>
      {lessons > 0 && <small><BookOpen size={11} aria-hidden="true" />{lessons} {c('marketplace.lessons', 'lessons')}</small>}
    </div>
  </Link>;
}

function OwnedBook({ book, locale }) {
  const title = bookTitle(book, locale);
  return <Link to={bookPath(book)} className="today-shelf-item today-owned-book" aria-label={title}>
    <ShelfBookCover book={book} />
    <h3 dir="auto" title={title}>{title}</h3>
  </Link>;
}

function Explore({ adventure, purchases }) {
  const c = useCopy();
  const { locale } = useLocale();
  const [discoveries, setDiscoveries] = useState([]);
  const adventureBooks = array(adventure, 'books');
  const current = adventureBooks.find((item) => item.is_balance_target) || adventureBooks.find((item) => item.gates?.length) || adventureBooks[0];
  const gates = array(current?.gates);
  const passed = gates.filter((gate) => gate.passed).length;
  const owned = array(purchases, 'books').slice(0, 6);
  const purchasedIds = new Set(owned.map((item) => String(item.id)));

  useEffect(() => {
    let active = true;
    async function load() {
      const [featured, catalog] = await Promise.all([
        api.get('/marketplace/books/featured', { params: { limit: 4 } }).then((r) => array(r.data, 'books')).catch(() => []),
        api.get('/marketplace/books', { params: { limit: 20 } }).then((r) => array(r.data, 'books')).catch(() => []),
      ]);
      const byId = new Map(catalog.map((b) => [String(b.id), b]));
      const seen = new Set();
      const results = [];
      for (const book of [...featured, ...catalog]) {
        if (book?.id == null || seen.has(String(book.id))) continue;
        seen.add(String(book.id));
        results.push({ ...book, ...(byId.get(String(book.id)) || {}) });
        if (results.length === 4) break;
      }
      await Promise.all(results.map(async (book) => {
        if (book.rating_avg != null && book.rating_count != null && book.total_lessons != null) return;
        try {
          const response = await api.get(`/marketplace/books/${encodeURIComponent(book.id)}`);
          Object.assign(book, response.data?.book || response.data || {});
        } catch { /* Keep known details, never invent a star rating. */ }
      }));
      if (active) setDiscoveries(results);
    }
    load();
    return () => { active = false; };
  }, []);

  const recommended = [
    ...discoveries.filter((b) => !purchasedIds.has(String(b.id))),
    ...discoveries.filter((b) => purchasedIds.has(String(b.id))),
  ].slice(0, 4);
  const isArabic = /^(ar|ku|ckb)([-_]|$)/i.test(locale || '');

  return <>
    <Panel
      title={c('today.keepExploring', 'Keep exploring')}
      eyebrow={c('today.calm.bookshelf', 'EXPLORE MORE')}
      action={isArabic ? 'سوق الكتب' : 'Book marketplace'}
      href="https://marketplace.erydu.com"
      className="today-explore-panel"
    >
      <div className="today-books today-discovery-books">
        <Link to="/adventure" className="today-adventure" aria-label={c('nav.adventure', 'Adventure')}>
          <AdventureRiderArtwork />
          <div className="today-adventure-footer">
            <h3>{c('nav.adventure', 'Adventure')}</h3>
            <p>{gates.length ? `${passed} ${c('today.of', 'of')} ${gates.length} ${c('today.gates', 'gates')}` : (isArabic ? 'ابدأ رحلتك' : 'Explore your world')}</p>
            <Bar value={gates.length ? passed / gates.length : 0} label={c('nav.adventure', 'Adventure')} />
          </div>
        </Link>
        {recommended.map((book) => <MarketplaceRecommendation key={book.id} book={book} locale={locale} c={c} />)}
      </div>
    </Panel>
    {owned.length > 0 && <Panel
      title={isArabic ? 'مكتبتي' : 'My library'}
      action={isArabic ? 'عرض مكتبتي' : 'View library'}
      to="/library"
      className="today-library-panel"
    >
      <div className="today-books today-library-books">
        {owned.map((book) => <OwnedBook key={book.id} book={book} locale={locale} />)}
      </div>
    </Panel>}
  </>;
}

function Activity({ items, locale }) {
  const c = useCopy();
  return <Panel title={c('home.recentActivity', 'Growing together')} eyebrow={c('today.calm.community', 'AROUND YOU')} action={c('home.viewAll', 'View all')} to="/social/feed" className="today-activity-panel">
    {items.length ? <div className="today-activity-list">{items.slice(0, 3).map((item, i) => <div className="today-activity-item" key={item.id ?? i}><span className={`today-avatar today-avatar-${i % 3}`} aria-hidden="true">{item.icon || String(item.username || '?').slice(0, 1).toUpperCase()}</span><div><p><strong>{item.username}</strong> {uiText(item.title)}</p>{item.subtitle && <small>{uiText(item.subtitle)}</small>}{item.createdAt && <time dateTime={item.createdAt}>{timeAgo(item.createdAt, locale, c)}</time>}</div></div>)}</div> : <div className="today-empty-small"><Users size={24} /><strong>{c('auto.no_activity_yet', 'Your circle starts here.')}</strong><p>{c('auto.complete_a_lesson_to_appear_in_the_feed', 'Complete a lesson to appear in the feed.')}</p><Link to="/social/friends" className="today-quiet-link">{c('dashboard.friends', 'Friends')}<ArrowRight size={14} /></Link></div>}
  </Panel>;
}

function TodaySkeleton({ dir }) {
  const c = useCopy();
  return <div className="today today-loading" dir={dir} role="status" aria-label={c('today.calm.loading', 'Loading your day')} aria-busy="true"><span className="today-sr-only">{c('today.calm.loading', 'Loading your day')}</span><div className="today-skeleton-header"><i /><i /><i /></div><div className="today-layout"><div className="today-main"><div className="today-skeleton-block today-skeleton-hero" /><div className="today-skeleton-block" /><div className="today-skeleton-block" /></div><div className="today-aside"><div className="today-skeleton-block today-skeleton-goal" /><div className="today-skeleton-block" /></div></div></div>;
}
function TodayError({ onRetry, dir }) {
  const c = useCopy();
  return <div className="today" dir={dir}><div className="today-error" role="alert"><IconBox Icon={Leaf} /><span className="today-eyebrow">{uiText("Erydu")}</span><h1>{c('auto.couldnt_load_your_day', "Couldn't load your day")}</h1><p>{c('auto.check_your_connection_and_try_again', 'Check your connection and try again.')}</p><button type="button" onClick={onRetry} className="today-primary-button"><RotateCcw size={16} />{c('common.retry', 'Try again')}</button></div></div>;
}
function compact(n) {
  const value = number(n);
  return value >= 1000000 ? `${(value / 1000000).toFixed(1)}M` : value >= 10000 ? `${(value / 1000).toFixed(value < 100000 ? 1 : 0)}K` : value.toLocaleString('en-US');
}
function formatDate(date, locale, options) {
  try { return date.toLocaleDateString(locale?.replace('_', '-') || undefined, options); }
  catch { return date.toLocaleDateString(undefined, options); }
}
function timeAgo(value, locale, c) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return c('today.calm.justNow', 'Just now');
  const [amount, unit] = seconds < 3600 ? [Math.floor(seconds / 60), 'minute'] : seconds < 86400 ? [Math.floor(seconds / 3600), 'hour'] : [Math.floor(seconds / 86400), 'day'];
  if (amount >= 7 && unit === 'day') return formatDate(date, locale, { day: 'numeric', month: 'short' });
  try { return new Intl.RelativeTimeFormat(locale?.replace('_', '-') || 'en', { numeric: 'auto' }).format(-amount, unit); }
  catch { return `${amount}${unit === 'minute' ? 'm' : unit === 'hour' ? 'h' : 'd'}`; }
}
