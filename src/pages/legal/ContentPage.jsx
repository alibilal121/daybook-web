import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { pagesApi } from '../../api/pages';
import MarkdownPreview from '../../components/pages/MarkdownPreview';
import './ContentPage.css';

function currentLang() {
  return (
    localStorage.getItem('lang') ||
    localStorage.getItem('i18nextLng') ||
    (document.documentElement.lang || '').split('-')[0] ||
    'en'
  );
}

export default function ContentPage() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(true);
  const lang = currentLang();
  const isAr = lang === 'ar';

  useEffect(() => {
    let alive = true;
    setLoading(true); setErr(null); setPage(null);
    (async () => {
      try {
        const data = await pagesApi.getBySlug(slug);
        if (alive) setPage(data);
      } catch (e) {
        if (alive) setErr(e.response?.status === 404 ? 'notfound' : 'error');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [slug]);

  const wrapDir = isAr ? 'rtl' : 'ltr';

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-slate" dir={wrapDir}>
        {isAr ? 'جارٍ التحميل…' : uiText("Loading…")}
      </div>
    );
  }

  if (err === 'notfound') {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16" dir={wrapDir}>
        <h1 className="text-2xl font-semibold text-ink">
          {isAr ? 'الصفحة غير موجودة' : uiText("Page not found")}
        </h1>
        <p className="mt-2 text-sm text-slate">
          {isAr ? 'لم نتمكن من العثور على الصفحة المطلوبة.' : uiText("We couldn't find that page.")}
        </p>
        <Link to="/" className="mt-6 inline-block text-sm font-medium text-emerald-700 hover:underline">
          {isAr ? '← العودة إلى الرئيسية' : uiText("← Back to home")}
        </Link>
      </div>
    );
  }

  if (err || !page) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16" dir={wrapDir}>
        <h1 className="text-2xl font-semibold text-ink">
          {isAr ? 'حدث خطأ' : uiText("Something went wrong")}
        </h1>
        <p className="mt-2 text-sm text-slate">
          {isAr ? 'تعذّر تحميل الصفحة. حاول مرة أخرى.' : uiText("Could not load the page. Try again.")}
        </p>
      </div>
    );
  }

  const title = isAr ? (page.title_ar || page.title_en) : (page.title_en || page.title_ar);
  const body  = isAr ? (page.body_ar  || page.body_en ) : (page.body_en  || page.body_ar );

  // The CMS body may repeat the page title and its authored update date.
  // Present those once, without changing the stored policy wording.
  const lines = String(body || '').split('\n');
  const first = lines.findIndex(line => line.trim());
  if (first >= 0 && lines[first].trim().replace(/^#\s+/, '') === title) lines.splice(first, 1);
  const dateIndex = lines.findIndex(line => line.trim());
  const dateLine = dateIndex >= 0 ? lines[dateIndex].trim().replace(/^\*\*|\*\*$/g, '') : '';
  const authoredDate = /^(Last updated|آخر تحديث)\s*:/i.test(dateLine) ? dateLine : null;
  if (authoredDate) lines.splice(dateIndex, 1);
  const displayBody = lines.join('\n').trim();

  return (
    <article className="legal-page" dir={wrapDir}>
      <Link
        to="/"
        className="legal-home-link"
      >
        {isAr ? 'الرئيسية' : uiText("Home")}
      </Link>
      <h1 className={
        'text-3xl font-semibold tracking-tight text-ink ' +
        (isAr ? 'text-right' : 'text-left')
      }>
        {title}
      </h1>
      {(authoredDate || page.updated_at) && (
        <p className="legal-updated">
          {authoredDate || (isAr
            ? `آخر تحديث: ${new Date(page.updated_at).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' })}`
            : `Last updated: ${new Date(page.updated_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' })}`)}
        </p>
      )}
      <div className="legal-content">
        <MarkdownPreview text={displayBody} />
      </div>
    </article>
  );
}
