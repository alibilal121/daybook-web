import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { useProStatus, proText, fill } from '../../lib/pro';

/** Small strip on the course path: shows today's free-lesson count for free learners. Hidden for Pro / no limit. */
export default function ProBanner() {
  const { lang } = useLocale();
  const { data } = useProStatus();
  const tx = proText(lang);
  const d = data?.daily;
  if (!data || data.is_pro || !d || d.unlimited || !d.limit) return null;
  return (
    <div className="max-w-md mx-auto px-6 mb-6">
      <Link
        to="/pro"
        className="flex items-center justify-between gap-3 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-3 font-extrabold text-amber-800 hover:bg-amber-100 transition"
      >
        <span>{fill(tx.usedToday, { used: d.used, limit: d.limit })}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-sm text-white"><Sparkles size={14} /> {tx.goPro}</span>
      </Link>
    </div>
  );
}
