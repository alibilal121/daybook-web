import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Clock, ExternalLink, Layers, Lock, Play, Scale, Headphones } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { fill, pick, pickAlt, splitCredit, useLibText } from './libHelpers';

const MARKET = 'https://marketplace.erydu.com';
const mediaUrl = (u) => (!u ? null : /^https?:\/\//i.test(u) ? u : 'https://realtime.erydu.com' + (u.startsWith('/') ? '' : '/') + u);

function Stat({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
      <Icon size={18} className="shrink-0 text-emerald-200" />
      <div className="leading-tight"><div className="text-base font-bold text-white" dir="ltr">{value}</div><div className="text-[11px] text-white/70">{label}</div></div>
    </div>
  );
}

/** One book in the learner app: hero, stats, continue button, contents with progress, license. */
export default function BookPage() {
  const { bookId } = useParams();
  const nav = useNavigate();
  const { lang, isRtl } = useLocale();
  const { q } = useLibText();
  const [book, setBook] = useState(null);
  const [owned, setOwned] = useState(false);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('contents');
  const [open, setOpen] = useState({});

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/marketplace/books/${bookId}`).then((r) => r.data).catch(() => null),
      api.get('/marketplace/my-purchases').then((r) => r.data).catch(() => []),
      api.get(`/marketplace/books/${bookId}/progress`).then((r) => r.data).catch(() => null),
    ]).then(([b, mine, p]) => {
      setBook(b); setOwned(Array.isArray(mine) && mine.some((x) => x.id === bookId)); setProgress(p && p.ok !== false ? p : null);
      if (b?.units?.[0]) setOpen({ [b.units[0].id]: true });
    }).finally(() => setLoading(false));
  }, [bookId]);

  useSetPageTitle(book ? { title: pick(book, 'title', lang), backTo: '/library' } : null);

  const lessons = useMemo(() => (book?.units || []).flatMap((u) => u.lessons || []), [book]);
  const minutes = useMemo(() => lessons.reduce((n, l) => n + (Number(l.estimated_minutes) || 0), 0), [lessons]);
  const credit = useMemo(() => splitCredit(pick(book || {}, 'description', lang)), [book, lang]);
  const doneMap = useMemo(() => new Map((progress?.per_lesson || []).map((p) => [p.lesson_id, p.progress_pct])), [progress]);

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-zinc-200" /></div>;
  if (!book) return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link to="/library" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft size={14} className="rtl:rotate-180" /> {q('back')}</Link>
      <div className="mt-6 text-rose-600">{q('notFound')}</div>
    </div>
  );

  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const cover = mediaUrl(book.cover_url);
  const subject = lang === 'ar' ? book.subject_name_ar || book.subject_name : book.subject_name || book.subject_name_ar;
  const isFree = book.is_free || Number(book.price) === 0;
  const pct = progress?.overall_pct || 0;
  const hasSample = lessons.some((l) => l.is_preview);
  const tabs = [['contents', q('contents')], ['overview', q('overview')]];

  return (
    <div className="pb-16">
      <section className="relative overflow-hidden text-white" style={{ background: '#0f172a' }}>
        {cover && <img src={cover} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-2xl" />}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(15,23,42,.45), rgba(15,23,42,.78) 60%, #0f172a)' }} />
        <div className="relative mx-auto max-w-5xl px-4 py-8 md:py-12">
          <div className="grid items-start gap-8 md:grid-cols-[15rem_1fr] md:gap-10">
            <div className="mx-auto w-44 md:w-full">
              <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-zinc-800 shadow-2xl shadow-black/50 ring-1 ring-white/20">
                {cover ? <img src={cover} alt={pick(book, 'title', lang)} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-6xl opacity-40">📚</div>}
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {isFree && <span className="rounded-full bg-emerald-400 px-3 py-1 text-xs font-extrabold text-emerald-950">{q('free')}</span>}
                {book.has_audio ? <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-zinc-900"><Headphones size={12} /> {q('audiobook')}</span> : null}
                {subject && <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20">{subject}</span>}
                {credit.license && <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20"><Scale size={12} /> {credit.license.split('.')[0]}</span>}
              </div>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl" dir="auto">{pick(book, 'title', lang)}</h1>
              {pickAlt(book, 'title', lang) && <p className="mt-2 text-lg text-white/70" dir="auto">{pickAlt(book, 'title', lang)}</p>}
              <p className="mt-3 text-sm text-white/70">{fill(q('by'), { name: book.creator_name })}</p>

              <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
                <Stat icon={Layers} value={lessons.length} label={q('chapters')} />
                <Stat icon={Clock} value={minutes ? `~${minutes}` : '—'} label={q('minutesToRead')} />
                <Stat icon={BookOpen} value={(book.units || []).length} label={q('sections')} />
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {owned ? (
                  <Link to={`/library/${bookId}/read`} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-7 py-3.5 text-base font-extrabold text-emerald-950 shadow-lg shadow-emerald-900/30 hover:bg-emerald-300">
                    <BookOpen size={18} /> {pct > 0 ? q('continueReading') : q('startReading')} <Arrow size={16} />
                  </Link>
                ) : (
                  <>
                    <a href={`${MARKET}/books/${bookId}`} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-7 py-3.5 text-base font-extrabold text-emerald-950 shadow-lg shadow-emerald-900/30 hover:bg-emerald-300">
                      <ExternalLink size={16} /> {q('getBook')}
                    </a>
                    {hasSample && <Link to={`/library/${bookId}/read`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3.5 text-sm font-bold ring-1 ring-white/25 hover:bg-white/20"><Play size={15} /> {q('readSample')}</Link>}
                  </>
                )}
              </div>
              {!owned && <p className="mt-3 max-w-xl text-sm text-white/70">{q('getBookSub')}</p>}
              {owned && progress && lessons.length > 0 && (
                <div className="mt-6 max-w-xl">
                  <div className="flex items-center justify-between text-xs text-white/70">
                    <span>{fill(q('chaptersDone'), { done: progress.lessons_completed || 0, total: lessons.length })}</span><span dir="ltr">{pct}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: pct + '%' }} /></div>
                  {progress.last_lesson_title && <p className="mt-2 text-xs text-white/60">{progress.last_lesson_title}</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl gap-1 px-4" role="tablist">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`relative px-4 py-3.5 text-sm font-semibold transition ${tab === k ? 'text-emerald-700' : 'text-zinc-500 hover:text-zinc-900'}`}>
              {label}{tab === k && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-emerald-600" />}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8">
        {tab === 'overview' && (
          <div className="grid gap-8 lg:grid-cols-[1fr_18rem]">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">{q('about')}</h2>
              <div className="mt-3 whitespace-pre-wrap text-[15px] leading-8 text-zinc-700" dir="auto">{credit.text || <span className="italic text-zinc-400">{q('noDesc')}</span>}</div>
            </div>
            {credit.source && (
              <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5">
                <div className="flex items-center gap-2 text-sm font-bold"><Scale size={16} className="text-emerald-600" /> {q('openLicense')}</div>
                <p className="mt-2 text-sm text-zinc-600" dir="ltr">{credit.license}</p>
                <a href={credit.source} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"><ExternalLink size={14} /> {q('originalSource')}</a>
                <p className="mt-3 text-xs leading-5 text-zinc-500">{q('licenseNote')}</p>
              </aside>
            )}
          </div>
        )}

        {tab === 'contents' && (
          <div className="mx-auto max-w-3xl space-y-3">
            {(book.units || []).map((u) => {
              const isOpen = open[u.id] !== undefined ? open[u.id] : (book.units || []).length === 1;
              return (
                <section key={u.id} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
                  <button onClick={() => setOpen((o) => ({ ...o, [u.id]: !isOpen }))} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-5 py-4 text-start hover:bg-zinc-50">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white" dir="ltr">{u.rank_order}</span>
                    <span className="min-w-0 flex-1 truncate font-bold" dir="auto">{pick(u, 'title', lang)}</span>
                    <span className="text-xs text-zinc-500">{fill(q('chaptersN'), { n: (u.lessons || []).length })}</span>
                    <ChevronDown size={18} className={`text-zinc-400 transition ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <ol className="divide-y divide-zinc-100 border-t border-zinc-100">
                      {(u.lessons || []).map((l, i) => {
                        const canRead = owned || !!l.is_preview; const p = doneMap.get(l.id) || 0;
                        const inner = (
                          <>
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${p >= 100 ? 'bg-emerald-600 text-white' : 'bg-zinc-100 text-zinc-500'}`} dir="ltr">{p >= 100 ? <Check size={13} /> : i + 1}</span>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">{pick(l, 'title', lang)}</span>
                            {p > 0 && p < 100 && <span className="text-xs font-semibold text-emerald-700" dir="ltr">{p}%</span>}
                            {l.estimated_minutes ? <span className="shrink-0 text-xs text-zinc-400" dir="ltr">{l.estimated_minutes} {q('min')}</span> : null}
                            {!owned && l.is_preview && <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">{q('sample')}</span>}
                            {!canRead && <Lock size={14} className="shrink-0 text-zinc-300" />}
                          </>
                        );
                        return (
                          <li key={l.id}>
                            {canRead ? <Link to={`/library/${bookId}/read/${l.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-emerald-50/60">{inner}</Link>
                              : <div className="flex items-center gap-3 px-5 py-3 opacity-70" title={q('lockedHint')}>{inner}</div>}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
