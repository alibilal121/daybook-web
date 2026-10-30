import SchoolLibraryImport, { useSchoolLibraryImports } from '../../components/school/SchoolLibraryImport';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowLeft, BookOpen, Bookmark, Check, ChevronDown, ExternalLink, FileText, Headphones, Library as LibraryIcon, LockKeyhole, Plus, RotateCcw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import UploadBook from '../../components/reader/UploadBook';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { fill, pick, useLibText } from './libHelpers';
import './library.css';

const mediaUrl = (u) => (!u ? null : /^https?:\/\//i.test(u) ? u : 'https://realtime.erydu.com' + (u.startsWith('/') ? '' : '/') + u);
const percent = (n) => Number.isFinite(Number(n)) ? Math.min(100, Math.max(0, Math.round(Number(n)))) : 0;
const searchText = (s) => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').toLocaleLowerCase();
const LANG_NAMES = { ar: ['Arabic', 'العربية'], en: ['English', 'الإنكليزية'], fr: ['French', 'الفرنسية'], es: ['Spanish', 'الإسبانية'], de: ['German', 'الألمانية'], tr: ['Turkish', 'التركية'], zh: ['Chinese', 'الصينية'], ja: ['Japanese', 'اليابانية'], ko: ['Korean', 'الكورية'], ku: ['Kurdish', 'الكردية'], it: ['Italian', 'الإيطالية'] };
const STAGE_KEYS = { kg: 'stKg', primary: 'stPrimary', middle: 'stMiddle', secondary: 'stSecondary', adult: 'stAdult' };

function Cover({ book, title, small = false }) {
  const url = mediaUrl(book.cover_url);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  return <div className={`library-cover${small ? ' library-cover--small' : ''}`}>
    {url && !failed ? <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} /> :
      <div className="library-cover-fallback" aria-hidden="true"><BookOpen strokeWidth={1.2} /><span dir="auto">{title}</span><i /></div>}
  </div>;
}

function Progress({ value, label }) {
  return <div className="library-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
    <span style={{ width: `${value}%` }} />
  </div>;
}

export default function Library() {
  const { lang } = useLocale();
  const { q } = useLibText();
  const schoolImports = useSchoolLibraryImports();
  const [books, setBooks] = useState(null);
  const [mine, setMine] = useState(null);
  const [progress, setProgress] = useState({});
  const [loadErrors, setLoadErrors] = useState({});
  const [reload, setReload] = useState(0);
  const [actionError, setActionError] = useState(false);
  const [pending, setPending] = useState(null);
  const [adding, setAdding] = useState(false);
  const [shelf, setShelf] = useState('books');
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [flt, setFlt] = useState({ language: '', type: '', stage: '' });
  const [removed, setRemoved] = useState(null);
  const [removedError, setRemovedError] = useState(false);
  const [showRemoved, setShowRemoved] = useState(false);
  useSetPageTitle({ title: q('libTitle'), subtitle: q('libSub') });

  useEffect(() => {
    let alive = true;
    setLoadErrors({});
    api.get('/library/mine').then(r => { if (alive) setMine(Array.isArray(r.data) ? r.data : []); })
      .catch(() => { if (alive) setLoadErrors(e => ({ ...e, files: true })); });
    api.get('/marketplace/my-purchases').then(r => {
      if (!alive) return;
      const list = Array.isArray(r.data) ? r.data : [];
      setBooks(list);
      list.forEach(b => api.get(`/marketplace/books/${b.id}/progress`).then(p => {
        if (alive && p.data && p.data.ok !== false) setProgress(m => ({ ...m, [b.id]: p.data }));
      }).catch(() => {}));
    }).catch(() => { if (alive) setLoadErrors(e => ({ ...e, books: true })); });
    return () => { alive = false; };
  }, [reload]);

  const mutate = async (key, task) => {
    if (pending) return;
    setPending(key); setActionError(false);
    try { await task(); } catch { setActionError(true); }
    finally { setPending(null); }
  };
  const removeMine = b => {
    if (!window.confirm(q('confirmRemove'))) return;
    mutate(`file-${b.id}`, async () => {
      await api.delete(`/library/mine/${b.id}`);
      setMine(m => (m || []).filter(x => x.id !== b.id));
    });
  };
  const hideBook = b => {
    if (!window.confirm(q('confirmHide'))) return;
    mutate(`book-${b.id}`, async () => {
      await api.post(`/marketplace/my-purchases/${b.id}/hide`);
      setBooks(l => (l || []).filter(x => x.id !== b.id));
      setRemoved(l => l ? [b, ...l] : l);
    });
  };
  const loadRemoved = () => {
    setRemovedError(false);
    api.get('/marketplace/my-purchases', { params: { hidden: 1 } })
      .then(r => setRemoved(Array.isArray(r.data) ? r.data : []))
      .catch(() => setRemovedError(true));
  };
  const openRemoved = () => {
    const next = !showRemoved; setShowRemoved(next);
    if (next && removed === null) loadRemoved();
  };
  const restoreBook = b => mutate(`restore-${b.id}`, async () => {
    await api.post(`/marketplace/my-purchases/${b.id}/unhide`);
    setRemoved(l => (l || []).filter(x => x.id !== b.id));
    setBooks(l => [b, ...(l || []).filter(x => x.id !== b.id)]);
  });

  const langName = c => LANG_NAMES[c]?.[lang === 'ar' || lang === 'ku' ? 1 : 0] || c;
  const langsHere = [...new Set((books || []).map(b => b.language).filter(Boolean))];
  const search = searchText(query.trim());
  const matches = b => searchText([b.title, b.title_ar, b.title_en, b.creator_name].filter(Boolean).join(' ')).includes(search);
  const activeFilters = Object.values(flt).filter(Boolean).length;
  const shown = (books || []).filter(b => matches(b) && (!flt.language || b.language === flt.language)
    && (!flt.stage || b.stage === flt.stage) && (!flt.type || (flt.type === 'audio' ? b.has_audio : b.has_text)));
  const shownMine = (mine || []).filter(matches);
  const current = shelf === 'books' ? books : mine;
  const filtered = shelf === 'books' ? shown : shownMine;
  const resume = (books || []).find(b => percent(progress[b.id]?.overall_pct) > 0 && percent(progress[b.id]?.overall_pct) < 100);
  const resumePct = resume ? percent(progress[resume.id]?.overall_pct) : 0;
  const clear = () => { setQuery(''); setFlt({ language: '', type: '', stage: '' }); };
  const bookTitle = b => pick(b, 'title', lang) || b.title || q('bookTitle');

  return <div className="library-page h-full overflow-y-auto">
    <div className="library-shell">
      <section className="library-hero" aria-labelledby="library-heading">
        <div className="library-hero-copy">
          <p className="library-eyebrow"><Bookmark size={15} />{q('shelfEyebrow')}</p>
          <h1 id="library-heading">{q('shelfHero')}</h1>
          <p className="library-intro">{q('shelfIntro')}</p>
          <div className="library-hero-actions">
            <a className="library-button library-button--cream" href="https://marketplace.erydu.com">{q('browse')}<ArrowUpRight size={17} /></a>
            <button type="button" className="library-button library-button--glass" onClick={() => setAdding(true)}><Plus size={17} />{q('addBook')}</button>
          </div>
        </div>
        <div className="library-illustration" aria-hidden="true">
          <span className="library-orbit library-orbit--one" /><span className="library-orbit library-orbit--two" />
          <span className="library-spark library-spark--one">✧</span><span className="library-spark library-spark--two">✧</span>
          <div className="library-art-book library-art-book--back"><i /><span /><span /></div>
          <div className="library-art-book library-art-book--front"><i /><BookOpen strokeWidth={1} /><span /><span /></div>
          <div className="library-art-base" />
        </div>
      </section>

      {resume && <Link to={`/library/${resume.id}`} className="library-resume">
        <div className="library-resume-icon"><BookOpen size={23} /></div>
        <div className="library-resume-copy"><span>{q('shelfResume')}</span><strong dir="auto">{bookTitle(resume)}</strong></div>
        <div className="library-resume-progress"><span>{fill(q('percentRead'), { n: resumePct })}</span><Progress value={resumePct} label={bookTitle(resume)} /></div>
        <span className="library-resume-cta">{q('continueReading')}<ArrowLeft size={18} className="library-direction-arrow" /></span>
      </Link>}

      <section className="library-shelf" aria-labelledby="library-shelf-heading">
        <div className="library-section-heading"><h2 id="library-shelf-heading">{q('shelfTitle')}</h2><span className="library-heading-rule" /><LibraryIcon size={20} /></div>
        <div className="library-tools">
          <div className="library-tabs" role="group" aria-label={q('libTitle')}>
            <button type="button" onClick={() => setShelf('books')} aria-pressed={shelf === 'books'}><BookOpen size={17} />{q('shelfBooks')}<span>{books?.length ?? '—'}</span></button>
            <button type="button" onClick={() => setShelf('files')} aria-pressed={shelf === 'files'}><FileText size={17} />{q('shelfFiles')}<span>{mine?.length ?? '—'}</span></button>
          </div>
          <div className="library-search-tools">
            <div className="library-search"><Search size={18} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={q('shelfSearch')} aria-label={q('shelfSearch')} />{query && <button type="button" onClick={() => setQuery('')} aria-label={q('shelfClearSearch')}><X size={15} /></button>}</div>
            {shelf === 'books' && <button type="button" className={`library-filter-button${activeFilters ? ' is-active' : ''}`} onClick={() => setFiltersOpen(v => !v)} aria-label={q('shelfFilters')} aria-expanded={filtersOpen} aria-controls="library-filters"><SlidersHorizontal size={18} /><span>{q('shelfFilters')}</span>{activeFilters > 0 && <b>{activeFilters}</b>}</button>}
          </div>
        </div>
        {shelf === 'books' && filtersOpen && <div className="library-filters" id="library-filters">
          <label><span>{q('fLanguage')}</span><select value={flt.language} onChange={e => setFlt({ ...flt, language: e.target.value })}><option value="">{q('fAll')}</option>{langsHere.map(c => <option key={c} value={c}>{langName(c)}</option>)}</select></label>
          <label><span>{q('fType')}</span><select value={flt.type} onChange={e => setFlt({ ...flt, type: e.target.value })}><option value="">{q('fAll')}</option><option value="audio">{q('fAudio')}</option><option value="text">{q('fText')}</option></select></label>
          <label><span>{q('fStage')}</span><select value={flt.stage} onChange={e => setFlt({ ...flt, stage: e.target.value })}><option value="">{q('fAll')}</option>{Object.entries(STAGE_KEYS).map(([c, k]) => <option key={c} value={c}>{q(k)}</option>)}</select></label>
          {activeFilters > 0 && <button type="button" className="library-text-button" onClick={() => setFlt({ language: '', type: '', stage: '' })}><X size={14} />{q('shelfClear')}</button>}
        </div>}
        {shelf === 'files' && <p className="library-private-note"><LockKeyhole size={14} />{q('myUploadsSub')}</p>}
        {actionError && <div className="library-error" role="alert">{q('shelfActionError')}<button type="button" onClick={() => setActionError(false)} aria-label={q('close')}><X size={16} /></button></div>}

        {loadErrors[shelf] ? <div className="library-empty"><BookOpen size={32} /><p role="alert">{q('shelfLoadError')}</p><button type="button" className="library-button library-button--pine" onClick={() => setReload(n => n + 1)}><RotateCcw size={16} />{q('shelfRetry')}</button></div> : current === null ?
          <div className="library-grid" role="status" aria-label={q('loading')}><span className="sr-only">{q('loading')}</span>{[0, 1, 2, 3].map(i => <div className="library-skeleton" key={i} aria-hidden="true"><i /><span /><span /></div>)}</div> :
          current.length === 0 ? <div className="library-empty"><div className="library-empty-icon">{shelf === 'books' ? <LibraryIcon size={33} /> : <FileText size={33} />}</div><h3>{q(shelf === 'books' ? 'libEmpty' : 'shelfFilesEmpty')}</h3><p>{q(shelf === 'books' ? 'libEmptySub' : 'shelfFilesHint')}</p>{shelf === 'books' ? <a href="https://marketplace.erydu.com" className="library-button library-button--pine">{q('browse')}<ArrowUpRight size={16} /></a> : <button type="button" onClick={() => setAdding(true)} className="library-button library-button--pine"><Plus size={16} />{q('addBook')}</button>}</div> :
          filtered.length === 0 ? <div className="library-empty library-empty--search"><Search size={30} /><p>{q('noMatch')}</p><button type="button" className="library-text-button" onClick={clear}>{q('shelfClear')}</button></div> :
          <div className={`library-grid${shelf === 'files' ? ' library-grid--files' : ''}`}>
            {shelf === 'books' ? shown.map((b, index) => {
              const pct = percent(progress[b.id]?.overall_pct); const title = bookTitle(b);
              return <article className="library-book" key={b.id} data-tone={index % 4}>
                <div className="library-book-stage">
                  <Link to={`/library/${b.id}`} className="library-cover-link" aria-label={title}><Cover book={b} title={title} /></Link>
                  <button type="button" className="library-remove" onClick={() => hideBook(b)} disabled={!!pending} aria-label={fill(q('shelfRemoveNamed'), { name: title })} title={q('removeBook')}><X size={15} /></button>
                  {b.has_audio ? <span className="library-audio-badge"><Headphones size={13} /><span>{q('audiobook')}</span></span> : null}
                </div>
                <div className="library-book-info">
                  <Link to={`/library/${b.id}`} className="library-book-title" dir="auto">{title}</Link>
                  <p className="library-book-author" dir="auto">{b.creator_name || langName(b.language || '')}</p>
                  <div className="library-book-meta"><span>{pct >= 100 ? <><Check size={13} />{q('shelfFinished')}</> : pct > 0 ? fill(q('percentRead'), { n: pct }) : fill(q('chaptersN'), { n: b.total_lessons || 0 })}</span>{b.language && <span>{langName(b.language)}</span>}</div>
                  <Progress value={pct} label={title} />
                  <Link to={`/library/${b.id}`} className="library-read-link">{pct > 0 ? q('continueReading') : q('startReading')}<ArrowLeft size={16} className="library-direction-arrow" /></Link>
                  <div className="library-school-import"><SchoolLibraryImport bookId={b.id} selection={schoolImports} /></div>
                </div>
              </article>;
            }) : shownMine.map(b => {
              const pct = percent(b.progress_pct);
              return <article key={b.id} className="library-file">
                <Link to={`/library/mine/${b.id}`} className="library-file-main"><div className="library-file-icon"><FileText size={28} strokeWidth={1.5} /><span>{b.kind}</span></div><div className="library-file-copy"><h3 dir="auto">{b.title}</h3><p>{pct > 0 ? fill(q('percentRead'), { n: pct }) : q('startReading')}</p><Progress value={pct} label={b.title} /></div></Link>
                <button type="button" className="library-file-delete" onClick={() => removeMine(b)} disabled={!!pending} aria-label={fill(q('shelfRemoveNamed'), { name: b.title })}><Trash2 size={17} /></button>
              </article>;
            })}
          </div>}
      </section>

      <a className="library-discover" href="https://marketplace.erydu.com"><span className="library-discover-icon"><BookOpen size={25} strokeWidth={1.5} /></span><span><strong>{q('shelfMore')}</strong><small>{q('shelfMoreSub')}</small></span><ArrowUpRight size={24} /></a>

      <section className="library-removed">
        <button type="button" className="library-removed-toggle" onClick={openRemoved} aria-expanded={showRemoved} aria-controls="library-removed-list"><RotateCcw size={15} />{q('removedBooks')}{removed && <span>({removed.length})</span>}<ChevronDown size={15} className={showRemoved ? 'is-open' : ''} /></button>
        {showRemoved && <div id="library-removed-list" className="library-removed-list">{removedError ? <p role="alert">{q('shelfLoadError')}<button type="button" className="library-text-button" onClick={loadRemoved}>{q('shelfRetry')}</button></p> : removed === null ? <p role="status">{q('loading')}</p> : removed.length === 0 ? <p>{q('noRemoved')}</p> : removed.map(b => <div key={b.id}><BookOpen size={18} /><span dir="auto">{bookTitle(b)}</span><button type="button" disabled={!!pending} onClick={() => restoreBook(b)}><RotateCcw size={14} />{q('restore')}</button></div>)}</div>}
      </section>
    </div>
    {adding && <UploadBook onClose={() => setAdding(false)} onAdded={b => { setMine(m => [b, ...(m || [])]); setAdding(false); setShelf('files'); setQuery(''); }} />}
  </div>;
}
