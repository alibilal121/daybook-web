import { clampWager, wagerLimits } from '../../lib/wagerLimits.js';
import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Flame, Gem, TrendingUp, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../api/client';
import { cn } from '../../lib/utils';
import { useLocale } from '../../contexts/LocaleContext';

export default function StreakWagerCard({ data, pending = false, onReload } = {}) {
  const { t } = useLocale();
  const [loading, setLoading] = useState(true);
  const [localState, setState] = useState(null);
  const state = onReload ? data : localState;
  const isLoading = onReload ? pending : loading;
  const [bet, setBet] = useState(50);
  const [placing, setPlacing] = useState(false);

  const limits = wagerLimits(state?.gems, state?.minBet, state?.maxBet);
  const selectedBet = clampWager(bet, limits);

  const load = () => {
    if (onReload) { onReload(); return; }
    api.get('/gamification/wager/today')
      .then((r) => setState(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (!onReload) load(); }, [onReload]);

  const place = async () => {
    if (!limits.canBet || placing) return;
    setPlacing(true);
    try {
      const r = await api.post('/gamification/wager/place', { bet: selectedBet, goalLessons: 1 });
      toast.success(uiText(`Wager placed! Bet ${r.data.bet} gems`));
      load();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to place wager');
    } finally {
      setPlacing(false);
    }
  };

  if (isLoading && !state) {
    return <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl border-2 border-amber-200 p-5 mb-6" role="status" aria-busy="true" aria-label={t('wager.title')}>
      <div className="flex items-center gap-2 mb-3"><TrendingUp className="w-5 h-5 text-amber-600" /><span className="text-sm font-extrabold text-amber-900">{t('wager.title')}</span></div>
      <div className="h-4 w-3/4 rounded bg-amber-200/40 mb-4" />
      <div className="h-5 rounded bg-amber-200/40 mb-4" />
      <div className="h-11 rounded-xl bg-amber-200/40" />
    </div>;
  }
  if (!state) return null;

  const { gems, wager, dailyGoal, lessonsDone, minBet, maxBet } = state;

  // ── Active wager ───────────────────────
  if (wager && wager.status === 'active') {
    const pct = Math.min(100, (lessonsDone / wager.goal_lessons) * 100);
    return (
      <div className="bg-surface rounded-2xl border-2 border-amber-200 p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-500" />
            <span className="text-sm font-extrabold text-ink">{t('game.streakWager')}</span>
          </div>
          <div className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
            {wager.bet_gems}{uiText(" 💎 riding")}</div>
        </div>
        <div className="mb-3">
          <div className="flex justify-between text-xs font-bold text-slate mb-1.5">
            <span>{lessonsDone} / {wager.goal_lessons}{uiText(" lessons")}</span>
            <span>{uiText("Win ")}{wager.bet_gems * 2} 💎</span>
          </div>
          <div className="h-2 rounded-full bg-raised overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <p className="text-xs text-slate font-bold">{uiText("Complete ")}{wager.goal_lessons}{uiText(" lesson")}{wager.goal_lessons > 1 ? uiText("s") : ''}{uiText(" today to win your bet back doubled.")}</p>
      </div>
    );
  }

  // ── Wager won ──────────────────────────
  if (wager && wager.status === 'won') {
    return (
      <div className="bg-emerald-50 rounded-2xl border-2 border-emerald-300 p-5 mb-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          <div>
            <div className="text-sm font-extrabold text-emerald-800">{uiText("Wager won!")}</div>
            <div className="text-xs text-emerald-700 font-bold">{uiText("You earned ")}{wager.bet_gems * 2}{uiText(" gems. Come back tomorrow for a new one.")}</div>
          </div>
        </div>
      </div>
    );
  }

  // ── Wager lost ─────────────────────────
  if (wager && wager.status === 'lost') {
    return (
      <div className="bg-rose-50 rounded-2xl border-2 border-rose-200 p-5 mb-6">
        <div className="flex items-center gap-3">
          <XCircle className="w-8 h-8 text-rose-600" />
          <div>
            <div className="text-sm font-extrabold text-rose-800">{t('game.wagerLost')}</div>
            <div className="text-xs text-rose-700 font-bold">{uiText("Try again tomorrow — smaller bet, bigger chance.")}</div>
          </div>
        </div>
      </div>
    );
  }

  // ── No wager yet — place one ──────────
  return (
    <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl border-2 border-amber-200 p-5 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-5 h-5 text-amber-600" />
        <span className="text-sm font-extrabold text-amber-900">
          {t('wager.title')}
        </span>
        <span className="ml-auto text-xs font-bold text-amber-700 flex items-center gap-1">
          <Gem className="w-3.5 h-3.5" /> {gems}
        </span>
      </div>

      <p className="text-xs text-amber-800 font-bold mb-4">
        {dailyGoal > 1 ? t('wager.description', { n: dailyGoal }) : t('wager.descriptionOne')}
      </p>

      <div className="flex items-center gap-3 mb-4">
        <input
          type="range"
          min={limits.min}
          max={Math.max(limits.min, limits.max)}
          step={10}
          value={limits.canBet ? selectedBet : limits.min}
          onChange={(e) => setBet(Number(e.target.value))}
          className="flex-1 accent-amber-600"
          disabled={!limits.canBet}
        />
        <div className="text-sm font-extrabold text-amber-900 whitespace-nowrap">
          {limits.canBet ? selectedBet : limits.min} 💎
        </div>
      </div>

      {!limits.canBet ? (
        <p className="text-xs text-rose-600 font-bold">
          {t('wager.minGems', { n: limits.min })}
        </p>
      ) : (
        <button
          onClick={place}
          disabled={placing || !limits.canBet}
          className={cn(
            'w-full h-11 rounded-xl font-extrabold text-sm transition',
            'bg-amber-500 hover:bg-amber-600 text-white shadow-[0_3px_0_0_#B45309]',
            'active:translate-y-[3px] active:shadow-none disabled:opacity-60'
          )}
        >
          {placing ? uiText("Placing…") : uiText(`Bet ${selectedBet} gems — win ${selectedBet * 2}`)}
        </button>
      )}
    </div>
  );
}
