import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Flame, Star, Users } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const { t } = useLocale();
  const nav = useNavigate();
  useSetPageTitle({ title: t('auto.leaderboard') || 'Leaderboard', icon: '🏆' });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/learning/league')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const entries = data?.leaderboard || [];
  const daysLeft = data?.daysLeft ?? 5;
  const leagueName = t('leaderboard.bronze') || data?.league?.name || 'Bronze';

  const leagueLine = (t('leaderboard.leagueLine') || '{name} League').replace('{name}', leagueName);
  const daysLeftText = daysLeft === 1
    ? (t('leaderboard.daysLeftOne') || '1 day left')
    : (t('leaderboard.daysLeft') || '{n} days left').replace('{n}', daysLeft);
  const advanceText = t('leaderboard.topAdvance') || 'Top 3 advance';

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Trophy size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.current_league') || 'Current league'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {leagueLine}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {daysLeftText} · {advanceText}
            </p>

            {entries.length > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                <Users size={13} />
                <span className="text-sm font-semibold tabular-nums">{entries.length}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">
                  {t('auto.players') || 'Players'}
                </span>
              </div>
            )}
          </div>

          {/* ─── Top 3 podium ─── */}
          {!loading && entries.length >= 3 && (
            <div className="flex items-end justify-center gap-3 pt-2 pb-6">
              {[1, 0, 2].map((idx, i) => {
                const e = entries[idx];
                if (!e) return null;
                const heights = ['h-24', 'h-32', 'h-20'];
                const colors = [
                  'from-emerald-100 to-emerald-200',
                  'from-emerald-200 to-emerald-300',
                  'from-emerald-50 to-emerald-100',
                ];
                return (
                  <div key={idx} className="flex flex-col items-center flex-1 max-w-[160px]">
                    <div className={`w-14 h-14 rounded-full bg-white border-2 border-emerald-200 flex items-center justify-center font-semibold text-lg shrink-0 text-emerald-700`}>
                      {(e.username?.[0] || '?').toUpperCase()}
                    </div>
                    <div className="text-xs font-semibold text-zinc-900 mt-2 truncate max-w-full px-1">
                      {e.username}
                    </div>
                    <div className={`w-full ${heights[i]} mt-2 rounded-t-xl bg-gradient-to-b ${colors[i]} flex items-start justify-center pt-2`}>
                      <span className="text-2xl">{MEDALS[idx]}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ─── Section header ─── */}
          {!loading && entries.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.rankings') || 'Rankings'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {entries.length}
              </span>
            </div>
          )}

          {/* ─── Ranking list ─── */}
          {loading ? (
            <div className="grid gap-2 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-16 bg-white rounded-2xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Users size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.no_rankings_yet') || 'No rankings yet'}
              </div>
              <div className="text-sm text-zinc-500">
                {t('auto.complete_a_lesson_to_join_the_leaderboard') || 'Complete a lesson to join the leaderboard.'}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100 overflow-hidden">
              {entries.map((e, idx) => (
                <RankRow key={e.user_id ?? idx} entry={e} rank={idx + 1} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function RankRow({ entry, rank }) {
  const { t } = useLocale();
  const isTop3 = rank <= 3;
  const medal = isTop3 ? MEDALS[rank - 1] : null;
  const streak = entry.streak || 0;
  const streakText = streak === 1
    ? (t('leaderboard.dayStreakOne') || '1 day streak')
    : (t('leaderboard.dayStreak') || '{n} day streak').replace('{n}', streak);

  return (
    <div className={`flex items-center gap-3 p-4 transition ${
      isTop3 ? 'bg-emerald-50/40' : 'hover:bg-zinc-50'
    }`}>
      {/* Rank */}
      <div className="w-8 text-center shrink-0">
        {medal ? (
          <span className="text-xl">{medal}</span>
        ) : (
          <span className="text-sm font-semibold tabular-nums text-zinc-400">
            {rank}
          </span>
        )}
      </div>

      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold text-sm shrink-0">
        {(entry.username?.[0] || '?').toUpperCase()}
      </div>

      {/* Name + streak */}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900 truncate">
          {entry.username}
        </div>
        <div className="text-xs text-zinc-500 font-medium mt-0.5 flex items-center gap-1">
          <Flame size={11} className="text-emerald-600" />
          {streakText}
        </div>
      </div>

      {/* XP */}
      <div className="text-right shrink-0">
        <div className="text-base font-semibold tracking-tight text-emerald-700 tabular-nums flex items-center gap-1 justify-end">
          <Star size={13} className="fill-emerald-500 text-emerald-500" />
          {(entry.xp || 0).toLocaleString()}
        </div>
        <div className="text-[10px] font-medium tracking-wide uppercase text-zinc-400 mt-0.5">
          {t('auto.xp') || 'XP'}
        </div>
      </div>
    </div>
  );
}
