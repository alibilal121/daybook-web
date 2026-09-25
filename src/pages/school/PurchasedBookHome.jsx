import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, BookOpen } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

export default function PurchasedBookHome() {
  const { bookId } = useParams();
  const { locale } = useLocale();
  const isAr = locale === 'ar' || locale === 'ku';
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/marketplace/books/${bookId}`)
      .then(r => setBook(r.data))
      .catch(() => setBook(null))
      .finally(() => setLoading(false));
  }, [bookId]);

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-12 text-zinc-400">Loading…</div>;
  if (!book) return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link to="/school" className="text-sm text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1">
        <ArrowLeft size={14} /> {isAr ? 'العودة' : 'Back'}
      </Link>
      <div className="mt-6 text-rose-600">{isAr ? 'لم يتم العثور على الكتاب' : 'Book not found'}</div>
    </div>
  );

  const lessons = (book.units || []).flatMap(u => u.lessons || []);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <Link to="/school" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 mb-4">
        <ArrowLeft size={14} /> {isAr ? 'المدرسة' : 'School'}
      </Link>

      <div className="flex items-start gap-4 mb-6">
        <div className="w-20 h-28 rounded-lg bg-gradient-to-br from-emerald-50 to-sky-50 border border-zinc-200 flex items-center justify-center text-3xl shrink-0 overflow-hidden">
          {book.cover_url ? <img src={book.cover_url} alt="" className="w-full h-full object-cover" /> : '📚'}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold tracking-tight">{book.title_ar}</h1>
          {book.title_en && <div className="text-sm text-zinc-500 mt-1">{book.title_en}</div>}
          <div className="text-xs text-zinc-400 mt-2">{isAr ? 'من' : 'by'} {book.creator_name}</div>
          <div className="text-xs text-zinc-500 mt-2">
            {book.units?.length || 0} {isAr ? 'وحدة' : 'units'} · {lessons.length} {isAr ? 'درس' : 'lessons'}
          </div>
        </div>
      </div>

      {(book.units || []).map(u => (
        <section key={u.id} className="mb-6">
          <h2 className="text-sm font-semibold text-zinc-900 mb-2">{u.rank_order}. {u.title_ar}</h2>
          <div className="space-y-1">
            {(u.lessons || []).map(l => (
              <Link key={l.id} to={`/school/lessons/${l.id}`}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-zinc-200 hover:border-emerald-300 hover:bg-emerald-50/40 transition group">
                <BookOpen size={16} className="text-emerald-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{l.title_ar || l.title_en}</div>
                  {l.title_en && l.title_ar && <div className="text-xs text-zinc-400">{l.title_en}</div>}
                </div>
                <ChevronRight size={14} className="text-zinc-300 group-hover:text-emerald-600 shrink-0" />
              </Link>
            ))}
            {(!u.lessons || u.lessons.length === 0) && (
              <div className="text-xs text-zinc-400 italic px-3 py-2">{isAr ? 'لا توجد دروس' : 'No lessons'}</div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
