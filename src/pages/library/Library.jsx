import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, Library as LibraryIcon } from 'lucide-react';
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

  useSetPageTitle({ title: q('libTitle'), subtitle: q('libSub') });

  useEffect(() => {
    api.get('/marketplace/my-purchases').then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      setBooks(list);
      list.forEach((b) => api.get(`/marketplace/books/${b.id}/progress`).then((p) => { if (p.data && p.data.ok !== false) setProgress((m) => ({ ...m, [b.id]: p.data })); }).catch(() => {}));
    }).catch(() => setBooks([]));
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 sm:px-6">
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
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {books.map((b) => {
                const p = progress[b.id]; const pct = p?.overall_pct || 0; const cover = mediaUrl(b.cover_url);
                return (
                  <Link key={b.id} to={`/library/${b.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:border-emerald-300 hover:shadow-md">
                    <div className="relative aspect-[3/4] bg-gradient-to-br from-emerald-50 to-sky-50">
                      {cover ? <img src={cover} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="flex h-full items-center justify-center text-5xl opacity-40">📚</div>}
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
      </div>
    </div>
  );
}
