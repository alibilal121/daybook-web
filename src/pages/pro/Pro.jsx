import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { proText, fill } from '../../lib/pro';
import ManualPay from '../../components/pro/ManualPay';

export default function Pro() {
  const { lang } = useLocale();
  const tx = proText(lang);
  const location = useLocation();
  const [me, setMe] = useState(null);
  const [plans, setPlans] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/subscriptions/me').then((r) => r.data).catch(() => null),
      api.get('/subscriptions/plans').then((r) => r.data.plans).catch(() => []),
    ]).then(([m, p]) => { if (active) { setMe(m); setPlans(p); } });
    return () => { active = false; };
  }, []);

  const go = async (path, body, key) => {
    setBusy(key); setError('');
    try {
      const { data } = await api.post(path, body);
      if (data?.url) window.location.href = data.url; else throw new Error('no url');
    } catch (e) {
      setError(e.response?.data?.error || tx.failed);
      setBusy('');
    }
  };

  const date = (iso) => new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar' : undefined);
  const name = (p) => (lang === 'ar' && p.name_ar) || p.name_en;
  const desc = (p) => (lang === 'ar' && p.description_ar) || p.description_en;

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="text-center mb-8">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 mb-3"><Sparkles /></div>
        <h1 className="text-3xl font-extrabold text-ink">{tx.title}</h1>
        <p className="text-slate mt-1">{tx.subtitle}</p>
      </div>

      {new URLSearchParams(location.search).get('pro') && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 mb-6 font-bold">{tx.paidThanks}</div>
      )}

      {!me || plans === null ? <p className="text-center text-slate">{tx.loading}</p> : (
        <>
          <div className="rounded-2xl border border-line bg-surface p-4 mb-6">
            <div className="font-extrabold text-ink">{me.is_pro ? tx.pro : tx.free}</div>
            {me.is_pro && me.current_period_end && (
              <div className="text-sm text-slate mt-1">
                {fill(me.cancel_at_period_end ? tx.cancelsAt : tx.proUntil, { date: date(me.current_period_end) })}
              </div>
            )}
            {me.past_due && <div className="text-sm text-rose-700 font-bold mt-1">{tx.pastDue}</div>}
            {!me.is_pro && me.daily && !me.daily.unlimited && me.daily.limit > 0 && (
              <div className="text-sm text-slate mt-1">{fill(tx.usedToday, { used: me.daily.used, limit: me.daily.limit })}</div>
            )}
            {me.source === 'stripe' && (
              <button onClick={() => go('/subscriptions/portal', {}, 'portal')} disabled={busy === 'portal'}
                className="mt-3 h-10 px-4 rounded-xl border-2 border-line font-extrabold text-ink disabled:opacity-50">{tx.manage}</button>
            )}
          </div>

          {!me.is_pro && (plans.length === 0 ? (
            <p className="text-center text-slate">{tx.none}</p>
          ) : plans.map((p) => (
            <div key={p.code} className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-5 mb-4">
              <div className="flex items-baseline justify-between gap-3">
                <div className="text-lg font-extrabold text-ink">{name(p)}</div>
                <div className="font-extrabold text-amber-800">
                  <bdi>{Number(p.price).toLocaleString(undefined, { maximumFractionDigits: 2 })} {p.currency}</bdi>
                  <span className="text-sm font-bold"> {tx.per} {p.billing_interval === 'year' ? tx.year : tx.month}</span>
                </div>
              </div>
              {desc(p) && <p className="text-sm text-slate mt-1">{desc(p)}</p>}
              {p.stripe_ok !== false && (
                <button onClick={() => go('/subscriptions/checkout', { plan_code: p.code }, p.code)} disabled={!!busy}
                  className="mt-4 w-full h-12 rounded-2xl bg-amber-500 text-white font-extrabold uppercase tracking-wide shadow-[0_4px_0_0_#b45309] active:translate-y-[4px] active:shadow-none transition disabled:opacity-50">
                  {tx.subscribe}
                </button>
              )}
              <ManualPay item={{ plan_code: p.code }} />
            </div>
          )))}
          {error && <p className="text-center text-rose-700 font-bold mt-2" role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}
