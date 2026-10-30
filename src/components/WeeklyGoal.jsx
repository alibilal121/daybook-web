import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../api/client';
import { makeUseText } from '../lib/useText';
import { SETUP_TEXT } from '../pages/onboarding/setupText';
import { useSetupStatus, patchSetupStatus } from '../lib/setupStatus';

const useText = makeUseText(SETUP_TEXT, 'setup');
const GOALS = [25, 50, 100, 200, 300];
const fill = (s, vars = {}) => Object.entries(vars).reduce((o, [k, v]) => o.split(`{${k}}`).join(v), s);

/** Weekly new-word goal: a progress bar, and (editable) the size picker. */
export default function WeeklyGoal({ editable = false, layout }) {
  const { q } = useText();
  const status = useSetupStatus();
  const [saving, setSaving] = useState(false);
  if (!status?.weeklyWordGoal && !editable) return null;
  const goal = status?.weeklyWordGoal || 0;
  const done = status?.wordsThisWeek || 0;
  const pct = goal ? Math.min(100, Math.round((done / goal) * 100)) : 0;

  const pick = async (n) => {
    if (n === goal || saving) return;
    setSaving(true);
    try { await api.post('/onboarding/weekly-goal', { words: n }); patchSetupStatus({ weeklyWordGoal: n }); }
    catch { toast.error(q('failed')); }
    finally { setSaving(false); }
  };

  if (editable && layout === 'settings') {
    return <div className="settings-row">
      <div className="settings-row-label"><span className="settings-icon" aria-hidden="true"><BookOpen size={18} /></span><span>{q('weeklyGoalLabel')}</span></div>
      <div className="settings-description">{goal > 0 ? fill(q('weeklyProgress'), { done, goal }) : null}</div>
      <div className="settings-row-control">
        <div className="settings-segments settings-number-segments" role="group" aria-label={q('weeklyGoalLabel')}>
          {GOALS.map(n => <button type="button" key={n} onClick={() => pick(n)} disabled={saving} aria-pressed={goal === n}>{n}</button>)}
        </div>
      </div>
    </div>;
  }

  return (
    <div className="p-4">
      <div className="text-sm font-semibold text-zinc-900">{q('weeklyGoalLabel')}</div>
      {goal > 0 && <>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={goal}>
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 text-xs text-zinc-500">{fill(q('weeklyProgress'), { done, goal })}</div>
      </>}
      {editable && (
        <div className="mt-3 flex items-center gap-2">
          {GOALS.map((n) => (
            <button key={n} onClick={() => pick(n)} disabled={saving} aria-pressed={goal === n}
              className={`h-10 flex-1 rounded-lg border-2 text-sm font-semibold transition ${goal === n ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'}`}>{n}</button>
          ))}
        </div>
      )}
    </div>
  );
}

