import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Eye, ListTree, Type } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { fill, useLibText } from '../../pages/library/libHelpers';
import './reader.css';

const SIZES = [15, 16, 17.5, 19, 21];
const LEVELS = [{ id: 'lvSoft', b: 0.9, s: 0.2 }, { id: 'lvSofter', b: 0.8, s: 0.32 }, { id: 'lvSoftest', b: 0.7, s: 0.45 }];
const BREAK_EVERY = 25 * 60;
const pref = (k, d) => { try { return localStorage.getItem('reader_' + k) ?? d; } catch { return d; } };
const setPref = (k, v) => { try { localStorage.setItem('reader_' + k, String(v)); } catch { /* private mode */ } };
const today = () => new Date().toISOString().slice(0, 10);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * The reading environment shared by library books, marketplace chapters and personal uploads:
 * top bar, text/theme settings, optional contents drawer, progress bar and Study mode
 * (soft warm light, quiet screen, study timer, eye-rest reminders).
 * `toc` and `children` may be functions receiving { closeToc }.
 */
export default function ReaderShell({ backTo, title, subtitle, pct = 0, toc = null, scrollerRef, onScroll, wide = false, toast: outerToast = '', children }) {
  const { isRtl } = useLocale();
  const { q } = useLibText();
  const [tocOpen, setTocOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState(() => pref('theme', 'light'));
  const [size, setSize] = useState(() => Number(pref('size', 2)));
  const [font, setFont] = useState(() => pref('font', 'serif'));
  const [study, setStudy] = useState(() => pref('study', '0') === '1');
  const [level, setLevel] = useState(() => Math.min(2, Number(pref('level', 0))));
  const [studySec, setStudySec] = useState(() => Number(pref('study_' + today(), 0)));
  const [breakDue, setBreakDue] = useState(false);
  const [breakLeft, setBreakLeft] = useState(0);
  const [toast, setToast] = useState('');
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;
  const closeToc = useCallback(() => setTocOpen(false), []);

  // study timer: counts only while the tab is visible; a rest reminder every 25 minutes
  useEffect(() => {
    if (!study) return undefined;
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setStudySec((s) => {
        const n = s + 1;
        if (n % 10 === 0) setPref('study_' + today(), n);
        if (n % BREAK_EVERY === 0) setBreakDue(true);
        return n;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [study]);
  useEffect(() => {
    if (breakLeft <= 0) return undefined;
    const t = setTimeout(() => { setBreakLeft((n) => n - 1); if (breakLeft === 1) { setToast(q('breakOver')); setTimeout(() => setToast(''), 3000); } }, 1000);
    return () => clearTimeout(t);
  }, [breakLeft]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleStudy = useCallback(() => setStudy((v) => { setPref('study', v ? 0 : 1); if (v) { setBreakDue(false); setBreakLeft(0); } return !v; }), []);
  useEffect(() => {
    const key = (e) => { if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !/input|textarea|select/i.test(e.target.tagName)) toggleStudy(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [toggleStudy]);

  const lv = LEVELS[level];
  const style = { '--reader-size': SIZES[size] + 'px', '--sb': lv.b, '--ss': lv.s };
  const shownToast = toast || outerToast;
  const api = { closeToc };

  return (
    <div className={`reader reader-${theme} ${font === 'serif' ? 'reader-serif' : 'reader-sans'} ${study ? 'reader-study' : ''}`} style={style}>
      <header className="reader-top">
        <Link to={backTo} className="reader-icon" aria-label={q('backToBook')}><BackIcon size={18} /></Link>
        <div className="min-w-0 flex-1">
          <div className="reader-top-book">{title}</div>
          <div className="reader-top-lesson">{subtitle}</div>
        </div>
        {study && <span className="reader-timer" title={q('studyTime')} dir="ltr"><Clock size={13} /> {mmss(studySec % 6000)}</span>}
        <button type="button" className={`reader-icon ${study ? 'is-on' : ''}`} onClick={toggleStudy} aria-pressed={study} aria-label={q('studyMode')} title={`${q('studyMode')} (S)`}><Eye size={18} /></button>
        <button type="button" className="reader-icon" onClick={() => { setMenu((v) => !v); setTocOpen(false); }} aria-label={q('readingSettings')} aria-expanded={menu}><Type size={18} /></button>
        {toc && <button type="button" className="reader-icon" onClick={() => { setTocOpen((v) => !v); setMenu(false); }} aria-label={q('contents')}><ListTree size={18} /></button>}
        <div className="reader-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div style={{ width: pct + '%' }} /></div>
      </header>

      {menu && (
        <div className="reader-menu" role="dialog" aria-label={q('readingSettings')}>
          <div className="reader-menu-row"><span>{q('textSize')}</span>
            <div className="reader-seg">
              <button type="button" onClick={() => { const v = Math.max(0, size - 1); setSize(v); setPref('size', v); }} disabled={size === 0} aria-label={q('smaller')}>A−</button>
              <button type="button" onClick={() => { const v = Math.min(SIZES.length - 1, size + 1); setSize(v); setPref('size', v); }} disabled={size === SIZES.length - 1} aria-label={q('larger')}>A+</button>
            </div></div>
          <div className="reader-menu-row"><span>{q('font')}</span>
            <div className="reader-seg">{['serif', 'sans'].map((k) => <button key={k} type="button" aria-pressed={font === k} onClick={() => { setFont(k); setPref('font', k); }}>{q(k)}</button>)}</div></div>
          <div className="reader-menu-row"><span>{q('theme')}</span>
            <div className="reader-seg">{['light', 'sepia', 'dark'].map((k) => <button key={k} type="button" aria-pressed={theme === k} onClick={() => { setTheme(k); setPref('theme', k); }}>{q(k)}</button>)}</div></div>
          <div className="reader-menu-sep" />
          <div className="reader-menu-row"><span>{q('studyMode')} <kbd className="reader-kbd">S</kbd></span>
            <button type="button" role="switch" aria-checked={study} onClick={toggleStudy} className="reader-switch"><span /></button></div>
          <p className="reader-menu-hint">{q('studyHint')}</p>
          {study && (
            <div className="reader-menu-row"><span>{q('studyLevel')}</span>
              <div className="reader-seg">{LEVELS.map((l, i) => <button key={l.id} type="button" aria-pressed={level === i} onClick={() => { setLevel(i); setPref('level', i); }}>{q(l.id)}</button>)}</div></div>
          )}
        </div>
      )}

      <div className="reader-body">
        {toc && (
          <aside className={`reader-toc ${tocOpen ? 'is-open' : ''}`} aria-label={q('contents')}>
            <div className="reader-toc-head"><span>{q('contents')}</span></div>
            {typeof toc === 'function' ? toc(api) : toc}
          </aside>
        )}
        {toc && tocOpen && <button type="button" className="reader-scrim" onClick={() => setTocOpen(false)} aria-label={q('close')} />}

        <main ref={scrollerRef} onScroll={onScroll} className="reader-scroll" onClick={() => menu && setMenu(false)}>
          <div className={`reader-page ${wide ? 'reader-page-wide' : ''}`}>{typeof children === 'function' ? children(api) : children}</div>
        </main>
      </div>

      {study && <div className="reader-vignette" aria-hidden="true" />}
      {shownToast && <div className="reader-toast" role="status">{shownToast}</div>}
      {study && breakDue && breakLeft === 0 && (
        <div className="reader-break" role="alertdialog" aria-label={q('breakTitle')}>
          <strong>{q('breakTitle')}</strong>
          <p>{q('breakBody')}</p>
          <div className="reader-break-actions">
            <button type="button" className="reader-btn reader-btn-primary" onClick={() => { setBreakDue(false); setBreakLeft(20); }}>{q('breakStart')}</button>
            <button type="button" className="reader-btn" onClick={() => setBreakDue(false)}>{q('breakKeep')}</button>
          </div>
        </div>
      )}
      {breakLeft > 0 && <div className="reader-rest" role="status"><span>{fill(q('breakRunning'), { n: breakLeft })}</span></div>}
    </div>
  );
}
