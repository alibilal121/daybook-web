import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Ear } from 'lucide-react';
import HearItPanel from '../../components/clips/HearItPanel';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { clipLanguages, LANGUAGE_NAMES, RTL_LANGS, toLangCode } from '../../lib/clips';

/**
 * Hear it — search a word or phrase and watch real people say it.
 * State lives in the URL (?q=&lang=) so results can be shared and the
 * back button works.
 */
export default function HearIt() {
  const { t, learningLang } = useLocale();
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const lang = toLangCode(params.get('lang') || learningLang);
  const [draft, setDraft] = useState(q);
  const [langs, setLangs] = useState([]);

  useSetPageTitle({ title: tr('hearIt.title', 'Hear it') });
  useEffect(() => { setDraft(q); }, [q]);
  useEffect(() => { clipLanguages().then(setLangs).catch(() => setLangs([])); }, []);

  const submit = (e) => {
    e.preventDefault();
    const next = draft.trim();
    setParams(next ? { q: next, lang } : { lang }, { replace: false });
    // Leave the text box so the player's keyboard shortcuts work straight away
    // (and the phone keyboard closes).
    if (next) document.activeElement?.blur?.();
  };

  const options = langs.some((l) => l.lang === lang) || !lang ? langs : [{ lang, lines: 0 }, ...langs];

  return (
    <div className="h-full overflow-y-auto bg-paper pb-24">
      <div className="mx-auto w-full max-w-[860px] px-4 py-6">
        <form onSubmit={submit} className="mb-6 grid grid-cols-[1fr_auto] gap-2 sm:flex" role="search">
          <label className="relative col-span-2 flex-1">
            <span className="sr-only">{tr('hearIt.searchLabel', 'Word or phrase')}</span>
            <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-slate" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              dir={RTL_LANGS.has(lang) ? 'rtl' : 'auto'}
              placeholder={tr('hearIt.placeholder', 'Type a word or phrase…')}
              enterKeyHint="search"
              maxLength={100}
              className="h-14 w-full rounded-2xl border-2 border-line bg-surface ps-11 pe-4 text-lg font-bold text-ink outline-none focus:border-emerald-500"
            />
          </label>
          <select
            value={lang}
            onChange={(e) => setParams(q ? { q, lang: e.target.value } : { lang: e.target.value })}
            aria-label={tr('hearIt.language', 'Language')}
            className="h-14 min-w-0 rounded-2xl border-2 border-line bg-surface px-4 font-bold text-ink"
          >
            {options.map((l) => (
              <option key={l.lang} value={l.lang}>{LANGUAGE_NAMES[l.lang] || l.lang}</option>
            ))}
          </select>
          <button type="submit" className="h-14 rounded-2xl bg-emerald-600 px-6 font-extrabold uppercase tracking-wide text-white shadow-[0_4px_0_0_#047857] hover:bg-emerald-700 active:translate-y-[2px] active:shadow-none">
            {tr('hearIt.search', 'Search')}
          </button>
        </form>

        {q ? (
          <HearItPanel query={q} lang={lang} />
        ) : (
          <div className="py-12 text-center">
            <Ear size={56} className="mx-auto mb-4 text-sky-500" />
            <h1 className="text-2xl font-extrabold text-ink">{tr('hearIt.title', 'Hear it')}</h1>
            <p className="mx-auto mt-2 max-w-md font-bold text-slate">
              {tr('hearIt.intro', 'Hear how real people say any word or phrase — in real sentences, at natural speed.')}
            </p>
            <p className="mt-4 text-xs font-bold text-slate">{tr('hearIt.shortcuts', 'Tip: Space = replay · ← → = previous / next · S = slow')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
