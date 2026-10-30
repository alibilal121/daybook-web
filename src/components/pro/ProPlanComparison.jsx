import { useEffect, useState } from 'react';
import { Crown, CheckCircle2 } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import api from '../../api/client';

export default function ProPlanComparison({ isPro, daily }) {
  const { t, lang } = useLocale();
  const [hearts, setHearts] = useState(null);
  useEffect(() => { let live = true; api.get('/learning/progress/hearts').then(({ data }) => { if (live) setHearts(data); }).catch(() => {}); return () => { live = false; }; }, []);
  const text = key => t(`pro.compare.${key}`);
  const number = value => Number(value).toLocaleString(lang === 'ar' ? 'ar-IQ' : 'en-US');
  const validLimit = daily?.limit != null && Number.isFinite(Number(daily.limit)) && Number(daily.limit) >= 0;
  const freeLessons = validLimit ? Number(daily.limit) === 0 ? text('unlimited') : t('pro.compare.lessonCount', { n: number(daily.limit) }) : text('dailyLimit');
  const freeHearts = hearts?.hearts_refill_minutes != null && Number(hearts.hearts_refill_minutes) === 0 ? text('unlimited') : Number(hearts?.hearts_max) > 0 ? t('pro.compare.heartCount', { n: number(hearts.hearts_max) }) : text('regeneratingHearts');
  const rows = [
    ['newLessons', freeLessons, text('unlimited')],
    ['languageHearts', freeHearts, text('unlimited')],
    ['languageOffline', text('purchasedOnly'), text('offlineUnlimited')],
    ['schoolOffline', text('notIncluded'), text('offlineUnlimited')],
    ['mockExams', text('notIncluded'), text('included')],
    ['cover', text('defaultCover'), text('customCover')],
    ['support', text('standardSupport'), text('prioritySupport')],
    ['competitions', text('notLive'), text('comingSoon')],
  ];
  return <section className="pro-plan-comparison" aria-labelledby="pro-comparison-title">
    <header><h2 id="pro-comparison-title">{text('title')}</h2><p>{text('intro')}</p></header>
    <div className="pro-two-plan-grid">
      {[{id:'free',current:!isPro,index:1},{id:'pro',current:isPro,index:2}].map(plan => <article key={plan.id} className="pro-feature-plan" data-plan={plan.id} data-current={plan.current} aria-labelledby={`pro-features-${plan.id}`}>
        <header><h3 id={`pro-features-${plan.id}`}>{plan.id==='pro'&&<Crown size={21} aria-hidden="true"/>}{text(plan.id)}</h3>{plan.current&&<span className="pro-current-pill"><CheckCircle2 size={13} aria-hidden="true"/>{text('current')}</span>}</header>
        <ul>{rows.map(row => <li key={row[0]} data-coming-soon={row[0]==='competitions'}><span>{text(row[0])}</span><strong>{row[plan.index]}</strong></li>)}</ul>
      </article>)}
    </div>
    <p className="pro-shared-features">{text('shared')}</p>
    <p className="pro-comparison-note">{text('note')}</p>
  </section>;
}
