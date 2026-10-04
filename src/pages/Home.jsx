import { useLocation } from "react-router-dom";
import TodayTab from "../components/dashboard/TodayTab";
import BodyTab from "../components/dashboard/BodyTab";
import LedgerTab from "../components/dashboard/LedgerTab";
import WorkTab from "../components/dashboard/WorkTab";
import WidgetsTab from "../components/dashboard/WidgetsTab";

export default function Home() {
  const { pathname } = useLocation();

  return (
    <div className="mx-auto max-w-[808px] px-4 sm:px-6 py-6 pb-24">
      {pathname === "/" && <TodayTab />}
      {pathname === "/body" && <BodyTab />}
      {pathname === "/ledger" && <LedgerTab />}
      {pathname === "/work" && <WorkTab />}
      {pathname === "/widgets" && <WidgetsTab />}
    </div>
  );
}
