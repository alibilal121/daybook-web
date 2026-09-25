import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Flame, Star, Gem, Heart, Trophy,
  GraduationCap, BookOpen, MessageSquare, Award,
  Calendar, TrendingUp, Users, Activity,
  Settings, LogOut, ChevronRight, BookMarked, Mic, ShieldCheck, Phone } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import AvatarUploader from '../../components/profile/AvatarUploader';
import { useCoverUpload } from '../../components/profile/useCoverUpload';
import { mediaUrl } from '../../lib/mediaUrl';

export default function Profile() {
  const { t } = useLocale();
  const { user, logout, updateUser } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [wins, setWins] = useState([]);
  const [loading, setLoading] = useState(true);
  const cover = useCoverUpload(user?.cover_url, (u) => updateUser?.(u));
  const coverFileRef = useRef(null);

  useEffect(() => {
    api.get('/learning/profile/stats')
      .then(r => setStats(r.data))
      .catch(() => toast.error(t('profile.failedLoad')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get('/wins')
      .then(r => setWins(Array.isArray(r.data) ? r.data : []))
      .catch(() => setWins([]));
  }, []);

  const handleLogout = () => {
    if (!confirm(t('profile.signOutConfirm'))) return;
    logout();
    nav('/login', { replace: true });
  };

  const s = stats || {};
  const initials = (user?.username || 'A')[0].toUpperCase();
  const joinedDate = s.joinedAt ? fmtDate(s.joinedAt) : null;

  return (
    <div className="h-full flex flex-col">

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 space-y-6">

          {loading ? (
            <div className="space-y-4">
              <div className="h-32 bg-white rounded-xl border border-zinc-200 animate-pulse" />
              <div className="h-24 bg-white rounded-xl border border-zinc-200 animate-pulse" />
            </div>
          ) : (
            <>
              {/* ═══════════ User card with cover background ═══════════ */}
              <div
                className="rounded-xl border border-zinc-200 overflow-hidden relative"
                style={cover.preview ? {
                  backgroundImage: `url(${mediaUrl(cover.preview)})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                } : undefined}
              >
                {/* Readability overlay (only when a cover exists) */}
                <div
                  className={`absolute inset-0 ${cover.preview ? 'bg-white/85 backdrop-blur-[1px]' : 'bg-gradient-to-br from-emerald-50 via-white to-cyan-50'}`}
                  aria-hidden="true"
                />

                {/* Visible empty-state hint: makes it clear this is clickable */}
                {!cover.preview && (
                  <div className="pointer-events-none absolute inset-0 rounded-xl border-2 border-dashed border-emerald-200/60" aria-hidden="true" />
                )}

                {/* Always-visible cover controls — top corner, above everything */}
                <div className="absolute top-3 end-3 z-20 flex items-center gap-1.5">
                  {/* Hidden file input — id referenced by the label */}
                  <input
                    id="cover-file-input"
                    ref={coverFileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) cover.upload(f);
                    }}
                  />

                  {/* Label-as-button: native browser triggers the input on click */}
                  <label
                    htmlFor="cover-file-input"
                    className="flex items-center gap-1.5 bg-white hover:bg-zinc-50 text-zinc-900 text-xs font-bold px-2.5 py-1.5 rounded-lg border border-zinc-200 shadow-sm transition cursor-pointer select-none"
                    style={{ cursor: cover.uploading ? 'wait' : 'pointer' }}
                  >
                    <span aria-hidden="true">📷</span>
                    <span>{cover.preview ? t('profile.changeCover') : t('profile.uploadCover')}</span>
                  </label>

                  {cover.preview && (
                    <button
                      type="button"
                      onClick={cover.remove}
                      disabled={cover.uploading}
                      title={t('profile.removeCover')}
                      className="flex items-center justify-center h-7 w-7 bg-white hover:bg-rose-50 text-rose-600 rounded-lg border border-zinc-200 shadow-sm transition disabled:opacity-60"
                    >
                      <span aria-hidden="true">🗑</span>
                    </button>
                  )}
                </div>

                {/* Content on top of the overlay */}
                <div className="relative p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                  {/* Avatar */}
                  <AvatarUploader
                    current={user?.avatar}
                    name={user?.username}
                    onUploaded={(u) => updateUser?.(u)}
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 truncate">
                      {user?.username || 'User'}
                    </h2>
                    {user?.email && (
                      <p className="text-sm text-zinc-500 truncate mt-0.5">
                        {user.email}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {s.league?.name && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                          <Trophy size={12} strokeWidth={2} />
                          {s.league.name} League
                        </span>
                      )}
                      {joinedDate && (
                        <span className="text-xs font-medium text-zinc-500">
                          Joined {joinedDate}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Big XP on desktop */}
                  <div className="hidden sm:block text-right shrink-0">
                    <div className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400">{t('auto.total_xp')}</div>
                    <div className="text-3xl font-semibold tracking-tight text-zinc-900 mt-1 tabular-nums">
                      {(s.totalXp || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
                </div>
              </div>

              {/* ═══════════ Stats strip ═══════════ */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard
                  icon={<Flame size={16} className="text-orange-500" />}
                  label={t('profile.streak')}
                  value={t(s.streak === 1 ? 'common.dayCount' : 'common.daysCount', { n: s.streak || 0 })}
                />
                <StatCard
                  icon={<Star size={16} className="text-amber-500" />}
                  label={t('profile.totalXp')}
                  value={(s.totalXp || 0).toLocaleString()}
                />
                <StatCard
                  icon={<Gem size={16} className="text-sky-500" />}
                  label={t('profile.gems')}
                  value={(s.gems || 0).toLocaleString()}
                />
                <StatCard
                  icon={<Heart size={16} className="text-rose-500" />}
                  label={t('profile.hearts')}
                  value={`${s.hearts ?? s.hearts_max ?? 0} / ${s.hearts_max ?? 5}`}
                />
              </div>

              {/* ═══════════ Recent wins ═══════════ */}
              {wins.length > 0 && (
                <div className="bg-white rounded-xl border border-zinc-200">
                  <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
                    <h3 className="text-sm font-semibold tracking-tight text-zinc-900">{t('work.recentWins')}</h3>
                    <Trophy size={16} className="text-zinc-400" />
                  </div>
                  <ul className="divide-y divide-zinc-100">
                    {wins.slice(0, 5).map((w, i) => (
                      <li key={w.id || i} className="flex items-start gap-3 p-4">
                        <span className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 mt-0.5 text-emerald-600 text-xs">✓</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-zinc-800 break-words">{w.text || w.body || ''}</div>
                          {w.created_at && (
                            <div className="text-[10px] text-zinc-400 mt-0.5">
                              {new Date(w.created_at).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ═══════════ Detailed statistics ═══════════ */}
              <div className="bg-white rounded-xl border border-zinc-200">
                <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
                  <h3 className="text-sm font-semibold tracking-tight text-zinc-900">{t('auto.statistics')}</h3>
                  <TrendingUp size={16} className="text-zinc-400" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 divide-x divide-y divide-zinc-100">
                  <DetailStat
                    icon={<GraduationCap size={18} className="text-emerald-600" />}
                    label={t('profile.lessons')}
                    value={s.lessonsCompleted || 0}
                  />
                  <DetailStat
                    icon={<BookOpen size={18} className="text-emerald-600" />}
                    label={t('profile.units')}
                    value={s.unitsCompleted || 0}
                  />
                  <DetailStat
                    icon={<MessageSquare size={18} className="text-emerald-600" />}
                    label={t('profile.wordsLearned')}
                    value={s.wordsLearned || 0}
                  />
                  <DetailStat
                    icon={<Award size={18} className="text-emerald-600" />}
                    label={t('profile.achievements')}
                    value={s.achievementsUnlocked || 0}
                  />
                  <DetailStat
                    icon={<Flame size={18} className="text-emerald-600" />}
                    label={t('profile.longestStreak')}
                    value={s.longestStreak || 0}
                  />
                  <DetailStat
                    icon={<Calendar size={18} className="text-emerald-600" />}
                    label={t('profile.activeDays')}
                    value={s.activeDays || 0}
                  />
                </div>
              </div>

              {/* ═══════════ Quick links ═══════════ */}
              <div className="bg-white rounded-xl border border-zinc-200">
                <div className="px-5 py-4 border-b border-zinc-100">
                  <h3 className="text-sm font-semibold tracking-tight text-zinc-900">{t('auto.explore')}</h3>
                </div>
                <ul className="divide-y divide-zinc-100">
                  <NavRow
                    to="/learn/vocabulary"
                    icon={<BookMarked size={18} className="text-zinc-400" />}
                    label={t('profile.vocabulary')}
                    sub={t('profile.vocabDesc')}
                  />
                  <NavRow
                    to="/learn/stories"
                    icon={<BookOpen size={18} className="text-zinc-400" />}
                    label={t('dashboard.stories')}
                    sub={t('dashboard.readAndListen')}
                  />
                  <NavRow
                    to="/learn/achievements"
                    icon={<Award size={18} className="text-zinc-400" />}
                    label={t('profile.achievements')}
                    sub={`${s.achievementsUnlocked || 0} badges unlocked`}
                  />
                  <NavRow
                    to="/gamification/leaderboard"
                    icon={<Trophy size={18} className="text-zinc-400" />}
                    label={t('profile.leaderboard')}
                    sub={t('profile.subLeaderboard')}
                  />
                  <NavRow
                    to="/gamification/shop"
                    icon={<Gem size={18} className="text-zinc-400" />}
                    label={t('dashboard.shop')}
                    sub={t('dashboard.spendGems')}
                  />
                  <NavRow
                    to="/practice/speaking/review"
                    icon={<Mic size={18} className="text-zinc-400" />}
                    label={t('profile.myRecordings')}
                    sub={t('profile.subRecordings')}
                  />
                  <NavRow
                    to="/social"
                    icon={<Users size={18} className="text-zinc-400" />}
                    label={t('dashboard.friends')}
                    sub={t('profile.subFriends')}
                  />
                  <NavRow
                    to="/social/feed"
                    icon={<Activity size={18} className="text-zinc-400" />}
                    label={t('profile.activityFeed')}
                    sub={t('profile.subActivity')}
                  />
                  <NavRow
                    to="/settings"
                    icon={<Settings size={18} className="text-zinc-400" />}
                    label={t('common.settings')}
                    sub={t('profile.subSettings')}
                  />

                  <NavRow
                    to="/profile/security"
                    icon={<ShieldCheck size={18} className="text-zinc-400" />}
                    label={t('profile.twoFactorAuth')}
                    sub={t('profile.sub2FA')}
                  />

                  <NavRow
                    to="/profile/phone"
                    icon={<Phone size={18} className="text-zinc-400" />}
                    label={t('profile.phoneNumber')}
                    sub={t('profile.subPhone')}
                  />
                </ul>
              </div>

              {/* ═══════════ Sign out ═══════════ */}
              <div className="bg-white rounded-xl border border-zinc-200">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left rounded-xl transition-colors hover:bg-red-50 group"
                >
                  <LogOut
                    size={18}
                    strokeWidth={1.75}
                    className="text-zinc-400 group-hover:text-red-600 transition-colors"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-zinc-700 group-hover:text-red-700 transition-colors">{t('auto.sign_out')}</div>
                    <div className="text-xs text-zinc-400">{t('auto.youll_be_returned_to_the_login_page')}</div>
                  </div>
                </button>
              </div>

              {/* Enable push notifications */}
              {'Notification' in window && Notification.permission === 'default' && (
                <div className="bg-white rounded-xl border border-zinc-200">
                  <button
                    onClick={async () => {
                      try {
                        const { registerAndGetToken } = await import('../../lib/push/firebase');
                        const t = await registerAndGetToken();
                        if (t) {
                          const api = (await import('../../api/client')).default;
                          await api.post('/learning/push/register', { token: t, platform: 'web' });
                          localStorage.setItem('daybook:fcm:registered', 'yes');
                          toast.success(t('auto.notifications_enabled'));
                        } else {
                          toast.error(t('auto.permission_denied'));
                        }
                      } catch (e) {
                        toast.error(t('auto.failed_to_enable_notifications'));
                      }
                    }}
                    className="w-full flex items-center gap-3 px-5 py-4 text-left rounded-xl transition-colors hover:bg-emerald-50 group"
                  >
                    <span className="text-xl">🔔</span>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-zinc-700 group-hover:text-emerald-700">{t('auto.enable_notifications')}</div>
                      <div className="text-xs text-zinc-400">{t('auto.get_push_notifications_for_streaks_lessons_an')}</div>
                    </div>
                  </button>
                </div>
              )}

              {/* Footer */}
              <div className="text-center text-xs text-zinc-400 pt-2">{t('auto.daybook_web_v10')}</div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Sub-components
// ═══════════════════════════════════════════════════════

function StatCard({ icon, label, value }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-4">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[11px] font-medium tracking-wide uppercase text-zinc-400">
          {label}
        </span>
      </div>
      <div className="text-xl font-semibold tracking-tight text-zinc-900 mt-2 tabular-nums">
        {value}
      </div>
    </div>
  );
}

function DetailStat({ icon, label, value }) {
  return (
    <div className="p-5 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xl font-semibold tracking-tight text-zinc-900 tabular-nums leading-none">
          {value}
        </div>
        <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-400 mt-1">
          {label}
        </div>
      </div>
    </div>
  );
}

function NavRow({ to, icon, label, sub }) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 px-5 py-4 hover:bg-zinc-50 transition-colors group"
      >
        <div className="w-9 h-9 rounded-lg bg-zinc-50 group-hover:bg-white flex items-center justify-center shrink-0 transition-colors">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-zinc-900">{label}</div>
          <div className="text-xs text-zinc-500 truncate mt-0.5">{sub}</div>
        </div>
        <ChevronRight
          size={16}
          className="text-zinc-300 group-hover:text-zinc-500 group-hover:translate-x-0.5 transition-all shrink-0"
        />
      </Link>
    </li>
  );
}

// ═══════════════════════════════════════════════════════
//  Helpers
// ═══════════════════════════════════════════════════════

function dateShort() {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const d = new Date();
  return `${days[d.getDay()]} · ${d.getDate()} ${months[d.getMonth()]}`;
}

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return '';
  }
}
