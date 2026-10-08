import { useLocation } from 'react-router-dom';
import TodayTab from '../components/dashboard/TodayTab';
import BodyTab from '../components/dashboard/BodyTab';
import LedgerTab from '../components/dashboard/LedgerTab';
import WorkTab from '../components/dashboard/WorkTab';
import WidgetsTab from '../components/dashboard/WidgetsTab';
import { useLocale } from '../contexts/LocaleContext';
import './Home.css';

const LIFE_PAGES = {
  '/body': { title: 'nav.coherent.health', Component: BodyTab },
  '/ledger': { title: 'nav.coherent.finances', Component: LedgerTab },
  '/work': { title: 'nav.coherent.work', Component: WorkTab },
  '/widgets': { title: 'nav.coherent.tools', Component: WidgetsTab },
};

export default function Home() {
  const { pathname } = useLocation();
  const { t } = useLocale();
  const page = LIFE_PAGES[pathname];
  if (page) {
    const { Component } = page;
    return (
      <div className="life-page">
        <header className="life-page-heading"><h1>{t(page.title)}</h1></header>
        <Component />
      </div>
    );
  }
  return <div className="px-6 lg:px-8 py-8 pb-24"><TodayTab /></div>;
}
