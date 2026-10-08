import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, FileText, Headphones, Library as LibraryIcon, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import UploadBook from '../../components/reader/UploadBook';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { fill, pick, useLibText } from './libHelpers';

const mediaUrl = (u) => (!u ? null : /^https?:\/\//i.test(u) ? u : 'https://realtime.erydu.com' + (u.startsWith('/') ? '' : '/') + u);

/** The learner's books (bought or free) with the reading progress saved for each. Works for everyone, in school or not. */
export default function Library() {
  const { lang } = useLocale();
  const { q } = useLibText();
  const [books, setBooks] = useState(null);
  const [progress, setProgress] = useState({});
  const [mine, setMine] = useState([]);
  const [adding, setAdding] = useState(false);
  const [removed, setRemoved] = useState(null); // books taken off the shelf (null = not opened yet)
  const [showRemoved, setShowRemoved] = useState(false);
  const [flt, setFlt] = useState({ language: '', type: '', stage: '' });

  useSetPageTitle({ title: q('libTitle'), subtitle: q('libSub') });

  useEffect(() => { api.get('/library/mine').then((r) => setMine(Array.isArray(r.data) ? r.data : [])).catch(() => {}); }, []);
  const removeMine = async (b) => {
    if (!window.confirm(q('confirmRemove'))) return;
    try { await api.delete(`/library/mine/${b.id}`); setMine((m) => m.filter((x) => x.id !== b.id)); } catch { /* stays in the list */ }
  };

  const hideBook = async (e, b) => {
    e.preventDefault(); e.stopPropagation();
    if (!window.confirm(q('confirmHide'))) return;
    try {
      await api.post(`/marketplace/my-purchases/${b.id}/hide`);
      setBooks((l) => (l || []).filter((x) => x.id !== b.id));
      setRemoved((l) => (l ? [b, ...l] : l));
    } catch { /* stays on the shelf */ }
  };
  const openRemoved = () => {
    const next = !showRemoved; setShowRemoved(next);
    if (next && removed === null) api.get('/marketplace/my-purchases', { params: { hidden: 1 } }).then((r) => setRemoved(Array.isArray(r.data) ? r.data : [])).catch(() => setRemoved([]));
  };
  const restoreBook = async (b) => {
    try {
      await api.post(`/marketplace/my-purchases/${b.id}/unhide`);
      setRemoved((l) => (l || []).filter((x) => x.id !== b.id));
      setBooks((l) => [b, ...(l || [])]);
    } catch { /* stays removed */ }
  };

  useEffect(() => {
    api.get('/marketplace/my-purchases').then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      setBooks(list);
      list.forEach((b) => api.get(`/marketplace/books/${b.id}/progress`).then((p) => { if (p.data && p.data.ok !== false) setProgress((m) => ({ ...m, [b.id]: p.data })); }).catch(() => {}));
    }).catch(() => setBooks([]));
  }, []);

  const LANG_NAMES = { ar: ['Arabic', 'العربية'], en: ['English', 'الإنكليزية'], fr: ['French', 'الفرنسية'], es: ['Spanish', 'الإسبانية'], de: ['German', 'الألمانية'], tr: ['Turkish', 'التركية'], zh: ['Chinese', 'الصينية'], ja: ['Japanese', 'اليابانية'], ko: ['Korean', 'الكورية'], ku: ['Kurdish', 'الكردية'], it: ['Italian', 'الإيطالية'] };
  const langName = (c) => (LANG_NAMES[c] ? LANG_NAMES[c][lang === 'ar' || lang === 'ku' ? 1 : 0] : c);
  const langsHere = [...new Set((books || []).map((b) => b.language).filter(Boolean))];
  const shown = (books || []).filter((b) => (!flt.language || b.language === flt.language)
    && (!flt.stage || b.stage === flt.stage)
    && (!flt.type || (flt.type === 'audio' ? b.has_audio : b.has_text)));
  const STAGE_KEYS = { kg: 'stKg', primary: 'stPrimary', middle: 'stMiddle', secondary: 'stSecondary', adult: 'stAdult' };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 sm:px-6">
        {/* the learner's own uploads */}
        <section className="mb-10" aria-labelledby="mine-h">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div><h2 id="mine-h" className="text-lg font-extrabold tracking-tight">{q('myUploads')}</h2><p className="text-sm text-zinc-500">{q('myUploadsSub')}</p></div>
            <button type="button" onClick={() => setAdding(true)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700"><Plus size={16} /> {q('addBook')}</button>
          </div>
          {mine.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-center text-sm text-zinc-500">{q('noMine')}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3">
                  <Link to={`/library/mine/${b.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-14 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><FileText size={20} /><span className="mt-0.5 text-[9px] font-extrabold uppercase">{b.kind}</span></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold" dir="auto">{b.title}</span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-zinc-100"><span className="block h-full bg-emerald-500" style={{ width: (b.progress_pct || 0) + '%' }} /></span>
                      <span className="mt-1 block text-xs text-zinc-500" dir="ltr">{b.progress_pct > 0 ? fill(q('percentRead'), { n: b.progress_pct }) : q('startReading')}</span>
                    </span>
                  </Link>
                  <button type="button" onClick={() => removeMine(b)} aria-label={q('remove')} title={q('remove')} className="rounded-lg p-2 text-zinc-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </section>

        {books === null && <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-zinc-200" />)}</div>}

        {books && books.length === 0 && (
          <div className="rounded-3xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <LibraryIcon size={40} className="mx-auto mb-4 text-emerald-600" />
            <h2 className="text-lg font-extrabold">{q('libEmpty')}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">{q('libEmptySub')}</p>
            <a href="https://marketplace.erydu.com" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"><ExternalLink size={15} /> {q('browse')}</a>
          </div>
        )}

        {books && books.length > 0 && (
          <>
            <div className="mb-4 flex flex-wrap gap-2" role="group">
              <select aria-label={q('fLanguage')} value={flt.language} onChange={(e) => setFlt({ ...flt, language: e.target.value })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm">
                <option value="">{q('fLanguage')}: {q('fAll')}</option>{langsHere.map((c) => <option key={c} value={c}>{langName(c)}</option>)}
              </select>
              <select aria-label={q('fType')} value={flt.type} onChange={(e) => setFlt({ ...flt, type: e.target.value })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm">
                <option value="">{q('fType')}: {q('fAll')}</option><option value="audio">{q('fAudio')}</option><option value="text">{q('fText')}</option>
              </select>
              <select aria-label={q('fStage')} value={flt.stage} onChange={(e) => setFlt({ ...flt, stage: e.target.value })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm">
                <option value="">{q('fStage')}: {q('fAll')}</option>{Object.entries(STAGE_KEYS).map(([c, k]) => <option key={c} value={c}>{q(k)}</option>)}
              </select>
            </div>
            {shown.length === 0 && <p className="rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-8 text-center text-sm text-zinc-500">{q('noMatch')}</p>}
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {shown.map((b) => {
                const p = progress[b.id]; const pct = p?.overall_pct || 0; const cover = mediaUrl(b.cover_url);
                return (
                  <Link key={b.id} to={`/library/${b.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:border-emerald-300 hover:shadow-md">
                    <div className="relative aspect-[3/4] bg-gradient-to-br from-emerald-50 to-sky-50">
                      {cover ? <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="flex h-full items-center justify-center text-5xl opacity-40">📚</div>}
                      <button type="button" onClick={(e) => hideBook(e, b)} aria-label={q('removeBook')} title={q('removeBook')} className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-zinc-600 shadow hover:bg-rose-50 hover:text-rose-600"><X size={14} /></button>
                      {b.has_audio ? <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-zinc-900/85 px-2 py-0.5 text-[10px] font-bold text-white"><Headphones size={11} /> {q('audiobook')}</span> : null}
                      {pct > 0 && <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/20"><div className="h-full bg-emerald-500" style={{ width: pct + '%' }} /></div>}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <div className="line-clamp-2 text-sm font-bold leading-snug group-hover:text-emerald-700" dir="auto">{pick(b, 'title', lang)}</div>
                      <div className="mt-1 text-xs text-zinc-500">{fill(q('by'), { name: b.creator_name })}</div>
                      <div className="mt-auto flex items-center justify-between pt-3 text-xs">
                        <span className="text-zinc-500" dir="ltr">{pct > 0 ? fill(q('percentRead'), { n: pct }) : fill(q('chaptersN'), { n: b.total_lessons || 0 })}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700"><BookOpen size={13} /> {pct > 0 ? q('continue') : q('startReading')}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-8 text-center"><a href="https://marketplace.erydu.com" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline"><ExternalLink size={14} /> {q('browse')}</a></div>
          </>
        )}
        <div className="mt-8 border-t border-zinc-200 pt-4">
          <button type="button" onClick={openRemoved} aria-expanded={showRemoved} className="text-sm font-semibold text-zinc-600 hover:text-emerald-700">{q('removedBooks')}{removed ? ` (${removed.length})` : ''}</button>
          {showRemoved && (
            <div className="mt-3 space-y-2">
              {removed === null ? null : removed.length === 0 ? <p className="text-sm text-zinc-500">{q('noRemoved')}</p> : removed.map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold" dir="auto">{pick(b, 'title', lang)}</span>
                  <button type="button" onClick={() => restoreBook(b)} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"><RotateCcw size={13} /> {q('restore')}</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {adding && <UploadBook onClose={() => setAdding(false)} onAdded={(b) => { setMine((m) => [b, ...m]); setAdding(false); }} />}
    </div>
  );
}
