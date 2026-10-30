import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Users, Flame, Star, Gem, Trophy, GraduationCap,
  BookOpen, Award, MessageCircle, Theater, Sparkles,
} from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import { Ban, ShieldOff } from 'lucide-react';

const ROWS = [
  { key: 'totalXp',            get label() { return uiText("Total XP"); },           icon: Star,           color: 'text-amber-500' },
  { key: 'streak',             get label() { return uiText("Current streak"); },     icon: Flame,          color: 'text-orange-500' },
  { key: 'longestStreak',      get label() { return uiText("Longest streak"); },     icon: Trophy,         color: 'text-amber-600' },
  { key: 'lessonsCompleted',   get label() { return uiText("Lessons done"); },       icon: GraduationCap,  color: 'text-emerald-600' },
  { key: 'unitsCompleted',     get label() { return uiText("Units completed"); },    icon: BookOpen,       color: 'text-emerald-600' },
  { key: 'achievementsCount',  get label() { return uiText("Achievements"); },       icon: Award,          color: 'text-violet-600' },
  { key: 'speakingCount',      get label() { return uiText("Speaking practice"); },  icon: MessageCircle,  color: 'text-sky-600' },
  { key: 'roleplayCount',      get label() { return uiText("Roleplay sessions"); },  icon: Theater,        color: 'text-purple-600' },
];

export default function Compare() {
  const { t, lang } = useLocale();
  const { userId } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const [blockBusy, setBlockBusy] = useState(false);

  useSetPageTitle({ title: data?.username || t('auto.compare') });

  useEffect(() => {
    if (!userId) return;
    api.get(`/users/${userId}/is-blocked`)
      .then(r => setBlocked(!!r.data?.blocking))
      .catch(() => {});
  }, [userId]);

  const toggleBlock = async () => {
    setBlockBusy(true);
    try {
      if (blocked) {
        await api.delete(`/users/${userId}/block`);
        setBlocked(false);
        toast.success(t('chat.unblocked'));
      } else {
        if (!confirm(lang === 'ar' ? 'حظر هذا المستخدم؟ لن يتمكن من مراسلتك.' : 'Block this user? They will not be able to message you.')) {
          setBlockBusy(false);
          return;
        }
        await api.post(`/users/${userId}/block`);
        setBlocked(true);
        toast.success(t('common.blocked'));
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally {
      setBlockBusy(false);
    }
  };

  useEffect(() => {
    api.get(`/social/compare/${userId}`)
      .then(r => setData(r.data))
      .catch(err => setError(err.response?.data?.error || t('compare.loadFailed')))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-line border-t-emerald-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Users size={48} className="text-zinc-200 mx-auto mb-4" />
          <p className="text-sm text-slate mb-4">{error || 'Comparison unavailable'}</p>
          <button
            onClick={() => nav('/social/friends')}
            className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium"
          >{t('auto.back_to_friends')}</button>
        </div>
      </div>
    );
  }

  const { me, friend } = data;

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 pt-4 max-w-3xl mx-auto">
          <button
            onClick={() => nav(`/u/${userId}`)}
            className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
          >
            <Sparkles size={14} /> {t('profile.viewProfile') || 'View profile'}
          </button>
        </div>
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-5">

          {/* Versus header */}
          <div className="bg-surface rounded-2xl border border-line p-6">
            <div className="grid grid-cols-3 items-center gap-3">
              {/* Me */}
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold text-xl mb-2">
                  {(me.username?.[0] || '?').toUpperCase()}
                </div>
                <div className="text-sm font-semibold text-ink truncate max-w-full">{t('auto.you')}</div>
                <div className="text-xs text-slate font-medium mt-0.5">
                  {me.username}
                </div>
              </div>

              {/* VS */}
              <div className="flex flex-col items-center">
                <div className="text-2xl font-semibold tracking-tight text-mute">{uiText("vs")}</div>
              </div>

              {/* Friend */}
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-semibold text-xl mb-2">
                  {(friend.username?.[0] || '?').toUpperCase()}
                </div>
                <div className="text-sm font-semibold text-ink truncate max-w-full">
                  {friend.username}
                </div>
                <div className="text-xs text-slate font-medium mt-0.5">{t('auto.friend')}</div>
              </div>
            </div>
          </div>

          {/* Stats rows */}
          <div className="bg-surface rounded-xl border border-line divide-y divide-line overflow-hidden">
            {ROWS.map(row => (
              <CompareRow
                key={row.key}
                row={row}
                me={me[row.key] ?? 0}
                friend={friend[row.key] ?? 0}
              />
            ))}
          </div>

          {/* Summary */}
          {(() => {
            const myWins = ROWS.filter(r => (me[r.key] || 0) > (friend[r.key] || 0)).length;
            const theirWins = ROWS.filter(r => (friend[r.key] || 0) > (me[r.key] || 0)).length;
            const ties = ROWS.length - myWins - theirWins;
            const lead = myWins > theirWins ? 'me' : theirWins > myWins ? 'friend' : 'tie';
            return (
              <div className={`rounded-2xl p-6 ${
                lead === 'me' ? 'bg-emerald-50 border border-emerald-200'
                : lead === 'friend' ? 'bg-paper border border-line'
                : 'bg-amber-50 border border-amber-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    lead === 'me' ? 'bg-emerald-100 text-emerald-700'
                    : lead === 'friend' ? 'bg-raised text-ink'
                    : 'bg-amber-100 text-amber-700'
                  }`}>
                    <Sparkles size={20} />
                  </div>
                  <div className="flex-1">
                    <div className={`text-base font-semibold tracking-tight ${
                      lead === 'me' ? 'text-emerald-900'
                      : lead === 'friend' ? 'text-ink'
                      : 'text-amber-900'
                    }`}>
                      {lead === 'me'
                        ? `You're leading ${myWins} to ${theirWins}`
                        : lead === 'friend'
                        ? `${friend.username} leads ${theirWins} to ${myWins}`
                        : `It's a tie — ${myWins} to ${theirWins}`}
                    </div>
                    <div className="text-xs mt-0.5 opacity-80 text-slate">
                      {ties > 0 ? `${ties} tied stat${ties === 1 ? '' : uiText("s")}` : t('compare.noTies')}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

        </div>
      </main>
    </div>
  );
}

function CompareRow({ row, me, friend }) {
  const Icon = row.icon;
  const iWin = me > friend;
  const theyWin = friend > me;

  return (
    <div className="grid grid-cols-3 items-center gap-3 p-4">
      {/* My value */}
      <div className={`text-right tabular-nums ${
        iWin ? 'text-emerald-700 font-semibold' : 'text-ink'
      }`}>
        <div className="text-base font-semibold tracking-tight inline-flex items-center gap-1">
          {iWin && <span className="text-emerald-500 text-xs">▲</span>}
          {me.toLocaleString()}
        </div>
      </div>

      {/* Label + icon */}
      <div className="flex flex-col items-center text-center">
        <Icon size={16} className={row.color} strokeWidth={1.75} />
        <div className="text-[11px] font-medium tracking-wide uppercase text-slate mt-1">
          {row.label}
        </div>
      </div>

      {/* Friend value */}
      <div className={`tabular-nums ${
        theyWin ? 'text-emerald-700 font-semibold' : 'text-ink'
      }`}>
        <div className="text-base font-semibold tracking-tight inline-flex items-center gap-1">
          {friend.toLocaleString()}
          {theyWin && <span className="text-emerald-500 text-xs">▲</span>}
        </div>
      </div>
    </div>
  );
}
