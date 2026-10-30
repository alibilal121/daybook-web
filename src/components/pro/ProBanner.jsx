import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { useProStatus, proText, fill } from '../../lib/pro';
import '../../pages/pro/pro.css';

/** Daily free-lesson count with the same pine/gold visual style as the Pro page. */
export default function ProBanner() {
  const { lang } = useLocale();
  const { data } = useProStatus();
  const tx = proText(lang);
  const daily = data?.daily;

  if (!data || data.is_pro || !daily || daily.unlimited || !(Number(daily.limit) > 0)) return null;

  return (
    <div className="pro-scope mx-auto mb-6 w-full max-w-md px-4 sm:px-6">
      <Link to="/pro" className="pro-banner font-extrabold">
        <span className="min-w-0 flex-1 text-sm text-ink">
          {fill(tx.usedToday, { used: daily.used, limit: daily.limit })}
        </span>
        <span className="pro-pill-go inline-flex items-center gap-1">
          <Sparkles size={14} aria-hidden="true" />{tx.goPro}
        </span>
      </Link>
    </div>
  );
}
