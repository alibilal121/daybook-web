import { useLocation } from 'react-router-dom';
import TodayTab  from '../components/dashboard/TodayTab';
import BodyTab   from '../components/dashboard/BodyTab';
import LedgerTab from '../components/dashboard/LedgerTab';
import WorkTab   from '../components/dashboard/WorkTab';
import WidgetsTab from '../components/dashboard/WidgetsTab';

import { useLocale } from '../contexts/LocaleContext';
export default function Home() {
  const { pathname } = useLocation();

  return (
    <div className="px-6 lg:px-8 py-8 pb-24">
      {pathname === '/'         && <TodayTab />}
      {pathname === '/body'     && <BodyTab />}
      {pathname === '/ledger'   && <LedgerTab />}
      {pathname === '/work'     && <WorkTab />}
      {pathname === '/widgets'  && <WidgetsTab />}
    </div>
  );
}
