import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, HeartPulse, TrendingUp, Leaf, LayoutGrid } from 'lucide-react';
import TodayTab from '../components/dashboard/TodayTab';
import BodyTab from '../components/dashboard/BodyTab';
import LedgerTab from '../components/dashboard/LedgerTab';
import WorkTab from '../components/dashboard/WorkTab';
import WidgetsTab from '../components/dashboard/WidgetsTab';
import { useLocale } from '../contexts/LocaleContext';

const TABS = [
  { to: '/', key: 'page.today', fallback: 'Today', Icon: CalendarDays },
  { to: '/body', key: 'page.body', fallback: 'Body', Icon: HeartPulse },
  { to: '/ledger', key: 'page.ledger', fallback: 'Progress', Icon: TrendingUp },
  { to: '/work', key: 'page.work', fallback: 'Focus', Icon: Leaf },
  { to: '/widgets', key: 'page.widgets', fallback: 'Widgets', Icon: LayoutGrid },
];
const DESCRIPTIONS = {
  en: { body: 'A little care goes a long way.', ledger: 'Every small step is part of your story.', work: 'Make space for what matters.', widgets: 'Little tools for your everyday rhythm.', eyebrow: 'YOUR DAILY SPACE' },
  ar: { body: 'القليل من العناية يصنع فرقًا كبيرًا.', ledger: 'كل خطوة صغيرة جزء من رحلتك.', work: 'امنح ما يهمك مساحة في يومك.', widgets: 'أدوات صغيرة تجعل يومك أسهل.', eyebrow: 'مساحتك اليومية' },
  tr: { body: 'Biraz özen büyük bir fark yaratır.', ledger: 'Her küçük adım hikâyenin bir parçası.', work: 'Önemli olana yer aç.', widgets: 'Günlük ritmin için küçük araçlar.', eyebrow: 'GÜNLÜK ALANIN' },
};
export default function Home() {
  const { pathname } = useLocation();
  const { t, lang, locale } = useLocale();
  const label = (key, fallback) => { const value = t(key); return value && value !== key ? value : fallback; };
  const copy = DESCRIPTIONS[(lang || locale || 'en').split(/[-_]/)[0]] || DESCRIPTIONS.en;
  const selected = TABS.find((tab) => tab.to === pathname) || TABS[0];
  const Icon = selected.Icon;
  return <div className="calm-home">
    <nav className="calm-home-tabs" aria-label={label('nav.life', 'Your day')}>
      {TABS.map(({ to, key, fallback, Icon: TabIcon }) => <Link key={to} to={to} aria-current={pathname === to ? 'page' : undefined}><TabIcon size={15} aria-hidden="true" />{label(key, fallback)}</Link>)}
    </nav>
    {pathname !== '/' && <header className="calm-tab-heading"><div><span className="calm-eyebrow">{label('calm.dailySpace', copy.eyebrow)}</span><h1>{label(selected.key, selected.fallback)}</h1><p>{label(`calm.${pathname.slice(1)}Description`, copy[pathname.slice(1)])}</p></div><span aria-hidden="true"><Icon size={25} strokeWidth={1.4} /></span></header>}
    {pathname === '/' && <TodayTab />}
    {pathname === '/body' && <BodyTab />}
    {pathname === '/ledger' && <LedgerTab />}
    {pathname === '/work' && <WorkTab />}
    {pathname === '/widgets' && <WidgetsTab />}
  </div>;
}
