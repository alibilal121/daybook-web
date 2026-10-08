import { uiText } from "../lib/uiText.js";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { pagesApi } from '../api/pages';

// Desktop-only footer. Mobile has BottomNav occupying that space.
// Fetches published pages marked show_in_footer=1. Renders nothing if empty.
export default function Footer() {
  const [pages, setPages] = useState([]);

  useEffect(() => {
    let alive = true;
    pagesApi.list({ footer: 1 })
      .then(rows => { if (alive) setPages(Array.isArray(rows) ? rows : []); })
      .catch(() => { /* silent — footer is non-critical */ });
    return () => { alive = false; };
  }, []);

  if (pages.length === 0) return null;

  const lang = (
    localStorage.getItem('lang') ||
    localStorage.getItem('i18nextLng') ||
    'en'
  ).split('-')[0];
  const isAr = lang === 'ar';

  return (
    <footer className="hidden md:block border-t border-line bg-surface">
      <div className="max-w-3xl mx-auto px-4 py-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate">
        <span>© {new Date().getFullYear()}{uiText(" Daybook")}</span>
        {pages.map(p => (
          <Link
            key={p.slug}
            to={`/legal/${p.slug}`}
            className="hover:text-emerald-700 transition-colors"
          >
            {isAr ? (p.title_ar || p.title_en) : p.title_en}
          </Link>
        ))}
      </div>
    </footer>
  );
}
