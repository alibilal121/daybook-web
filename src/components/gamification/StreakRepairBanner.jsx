import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { AlertTriangle, Gem } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';

const REPAIR_COST = 100;

export default function StreakRepairBanner() {
  const { lang } = useLocale();
  const [state, setState] = useState(null);
  const [repairing, setRepairing] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api.get('/gamification/summary')
      .then((r) => setState(r.data))
      .catch(() => {});
  }, []);

  if (!state || dismissed) return null;

  // Only show when streak is broken but they had a real streak before
  const { streak, longestStreak, gems } = state;
  if (streak > 0 || longestStreak < 2) return null;
  if (gems < REPAIR_COST) return null;

  const repair = async () => {
    setRepairing(true);
    try {
      const r = await api.post('/gamification/streak/repair', {});
      toast.success(lang === 'ar' ? `تمت استعادة سلسلتك إلى ${r.data.restoredStreak} أيام!` : `Streak restored to ${r.data.restoredStreak} days!`);
      // Reload the page so all streak widgets update
      setTimeout(() => window.location.reload(), 800);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to repair');
    } finally {
      setRepairing(false);
    }
  };

  return (
    <div className="bg-rose-50 rounded-2xl border-2 border-rose-200 p-4 mb-6 flex items-start gap-3">
      <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-extrabold text-rose-800">{uiText("Lost your ")}{longestStreak}{uiText("-day streak?")}</div>
        <div className="text-xs text-rose-700 font-bold mt-0.5">{uiText("Repair it for ")}{REPAIR_COST}{uiText(" gems and keep your progress.")}</div>
        <div className="flex gap-2 mt-3">
          <button
            onClick={repair}
            disabled={repairing}
            className="h-9 px-4 rounded-lg bg-rose-600 text-white text-xs font-extrabold
                       hover:bg-rose-700 disabled:opacity-60 transition flex items-center gap-1.5"
          >
            <Gem className="w-3.5 h-3.5" />
            {repairing ? uiText("Repairing…") : `Repair for ${REPAIR_COST}`}
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="h-9 px-4 rounded-lg text-rose-700 text-xs font-bold hover:bg-rose-100 transition"
          >{uiText("Dismiss")}</button>
        </div>
      </div>
    </div>
  );
}
