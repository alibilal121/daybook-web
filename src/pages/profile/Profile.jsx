import { uiText } from "../../lib/uiText.js";
import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Zap, CalendarDays, Trophy, GraduationCap, BookOpen, Languages,
  Calendar, Flame, Snowflake, Award, Crown, Radio, WifiOff,
  LogOut, Check, Sparkles, ChevronRight, Settings, ShieldCheck,
  Phone, Users, Mic, Gem,
  Loader2, Camera, Trash2, RefreshCw,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useCoverUpload } from '../../components/profile/useCoverUpload';
import { useProStatus } from '../../lib/pro';
import { mediaUrl } from '../../lib/mediaUrl';
import ContributionProfileCard from '../../components/pro/ContributionProfileCard';

// ── Flutter DayTone palette (exact iOS system tints) ────────────────────
const TONE = {
  blue:   '#3E88F7', sky:   '#32ADE6', teal:  '#30B0C7',
  green:  '#34C759', amber: '#F5A300', orange:'#FF9500',
  red:    '#FF3B30', pink:  '#FF2D55', purple:'#AF52DE',
  indigo: '#5856D6', gray:  '#8E8E93',
};
const hexRgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const AVATAR_RING_EXTRA = 12;

function useBreakpoint() {
  const [bp, setBp] = useState({ lg: false, xl: false });
  useEffect(() => {
    const upd = () => setBp({
      lg: window.matchMedia('(min-width: 1024px)').matches,
      xl: window.matchMedia('(min-width: 1280px)').matches,
    });
    upd();
    window.addEventListener('resize', upd);
    return () => window.removeEventListener('resize', upd);
  }, []);
  return bp;
}

export default function Profile() {
  const { t } = useLocale();
  const { user, logout, updateUser } = useAuth();
  const nav = useNavigate();
  const bp = useBreakpoint();
  const { data: membership, loading: membershipLoading } = useProStatus();
  const coverAllowed = membership?.is_pro === true;
  const cover = useCoverUpload(user?.cover_url, (u) => updateUser?.(u), { canEdit: coverAllowed });

  const COVER_HEIGHT = bp.lg ? 260 : 220;
  const AVATAR_SIZE  = bp.lg ? 112 : 96;
  const AVATAR_RING  = AVATAR_SIZE + AVATAR_RING_EXTRA;
  const AVATAR_TOP   = COVER_HEIGHT - AVATAR_RING / 2;

  const [stats, setStats]       = useState(null);
  const [wins, setWins]         = useState([]);
  const [calendar, setCalendar] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [failed, setFailed]     = useState(false);

  const loadAll = useCallback(async () => {
    setFailed(false);
    try {
      const [statsRes, winsRes, calRes, actRes] = await Promise.allSettled([
        api.get('/learning/profile/stats'),
        api.get('/wins'),
        api.get('/learning/profile/calendar'),
        api.get('/learning/profile/activity'),
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      else setFailed(true);
      if (winsRes.status === 'fulfilled')
        setWins(Array.isArray(winsRes.value.data) ? winsRes.value.data : []);
      if (calRes.status === 'fulfilled')
        setCalendar(Array.isArray(calRes.value.data) ? calRes.value.data : []);
      if (actRes.status === 'fulfilled')
        setActivity(Array.isArray(actRes.value.data) ? actRes.value.data : []);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = () => {
    if (!confirm(t('profile.signOutConfirm'))) return;
    logout();
    nav('/login', { replace: true });
  };

  const s = stats || {};
  const statName = typeof s.username === 'string' ? s.username : '';
  const username = statName || user?.username || 'User';
  // Invalid SQL/legacy account dates must not appear as "undefined NaN".
  // The refreshed /users/me record is a fallback when profile stats lacks it.
  const joined = validProfileDate(s.joinedAt) ||
                 validProfileDate(user?.createdAt || user?.created_at || user?.joinedAt);

  if (loading && !stats) return <ProfileSkeleton lg={bp.lg} />;
  if (failed  && !stats) return <ProfileError onRetry={loadAll} />;

  return (
    <div className="min-h-screen bg-paper">
      <CoverHeader
        coverAllowed={coverAllowed}
        coverChecking={membershipLoading}
        onUpgrade={() => nav('/pro')}
        coverPreview={cover.preview}
        coverUploading={cover.uploading}
        onUpload={cover.upload}
        onRemove={cover.remove}
        avatarUrl={user?.avatar}
        username={username}
        onAvatarUploaded={(u) => updateUser?.(u)}
        coverHeight={COVER_HEIGHT}
        avatarSize={AVATAR_SIZE}
        avatarRing={AVATAR_RING}
        avatarTop={AVATAR_TOP}
      />

      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl xl:max-w-6xl pb-24">

        <IdentityCard
          username={username}
          email={user?.email}
          xp={Number(s.totalXp) || 0}
          league={s.league}
          joined={joined}
          avatarRing={AVATAR_RING}
        />

        <div className="mt-6"><LifetimeStats stats={s} /></div>
        <ContributionProfileCard />

        <div className="mt-6 space-y-6">
          {calendar.length > 0 && <StreakHistory days={calendar} />}
          {wins.length > 0 && <Wins wins={wins} />}
          {activity.length > 0 && <YourActivity items={activity} />}
          <ProfileMenu stats={s} onLogout={handleLogout} />
        </div>

        <div className="mt-6">
          {'Notification' in window && Notification.permission === 'default' && (
            <PushPrompt />
          )}
          <div className="text-center text-xs text-mute pt-6">
            {t('auto.daybook_web_v10')}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Cover ────────────────────────────────────────────────────────────────

function CoverHeader({
  coverPreview, coverUploading, onUpload, onRemove, coverAllowed, coverChecking, onUpgrade,
  avatarUrl, username, onAvatarUploaded,
  coverHeight, avatarSize, avatarRing, avatarTop,
}) {
  const { t } = useLocale();
  const coverFileRef = useRef(null);

  return (
    <div className="relative w-full" style={{ height: coverHeight }}>
      {coverPreview
        ? <img src={mediaUrl(coverPreview)} alt=""
               className="absolute inset-0 w-full h-full object-cover" />
        : <NotebookBackdrop />}

      <div className="absolute bottom-3 end-4 z-20 flex items-center gap-1.5">
        <input ref={coverFileRef} type="file" accept="image/*" disabled={!coverAllowed} className="sr-only"
               onChange={(e) => {
                 const f = e.target.files?.[0];
                 e.target.value = '';
                 if (f && coverAllowed) onUpload(f);
               }} />
        <button type="button" onClick={() => coverAllowed ? coverFileRef.current?.click() : onUpgrade()}
                aria-label={coverAllowed ? (coverPreview ? t('profile.changeCover') : t('profile.uploadCover')) : t('profile.coverPro')}
                disabled={coverUploading || coverChecking}
                className="flex items-center gap-1.5 bg-white/95 hover:bg-white text-zinc-900 text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-md transition disabled:opacity-60">
          {coverUploading ? <Loader2 size={13} className="animate-spin" /> : coverAllowed ? <Camera size={13} /> : <Crown size={13} />}
          <span className={coverAllowed ? "hidden sm:inline" : ""}>
            {coverAllowed ? (coverPreview ? t('profile.changeCover') : t('profile.uploadCover')) : t('profile.coverPro')}
          </span>
        </button>
        {coverPreview && (
          <button type="button" onClick={onRemove} disabled={coverUploading}
                  title={t('profile.removeCover')}
                  className="flex items-center justify-center h-7 w-7 bg-white/95 hover:bg-white text-rose-600 rounded-lg shadow-md transition disabled:opacity-60">
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 z-10" style={{ top: avatarTop }}>
        <UploadRingAvatar current={avatarUrl} username={username}
                          size={avatarSize} ring={avatarRing}
                          onUploaded={onAvatarUploaded} />
      </div>
    </div>
  );
}

function NotebookBackdrop() {
  return (
    <div className="absolute inset-0" aria-hidden="true" style={{
      background: [
        'linear-gradient(to bottom, rgb(var(--c-paper) / 0) 0%, rgb(var(--c-paper) / 0) 45%, rgb(var(--c-paper)) 100%)',
        'linear-gradient(to right, rgb(var(--c-pine) / 0.08) 1px, transparent 1px) 0 0 / 22px 22px',
        'linear-gradient(to bottom, rgb(var(--c-pine) / 0.08) 1px, transparent 1px) 0 0 / 22px 22px',
        'linear-gradient(135deg, rgb(var(--c-pine) / 0.14), rgb(var(--c-violet) / 0.10))',
      ].join(', '),
    }} />
  );
}

function UploadRingAvatar({ current, username, size, ring, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview]     = useState(current || '');
  const [imgFailed, setImgFailed] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => { setPreview(current || ''); setImgFailed(false); }, [current]);

  const initials = (username || '?')
    .split(/\s+/).map((x) => x[0]).filter(Boolean).slice(0, 2)
    .join('').toUpperCase() || '?';

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const up = await api.post('/media/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const r = await api.put('/users/me', { avatar: up.data.url });
      setPreview(r.data.avatar || up.data.url);
      setImgFailed(false);
      onUploaded?.(r.data);
    } catch (err) {
      console.error('avatar upload:', err);
    } finally { setUploading(false); }
  };

  const showImage = preview && !imgFailed;

  return (
    <label htmlFor="profile-avatar-input" className="block cursor-pointer group">
      <input id="profile-avatar-input" ref={fileRef} type="file"
             accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
             className="sr-only" onChange={onFile} />

      <div className="rounded-full" style={{
        padding: 3,
        background: 'linear-gradient(135deg, rgb(var(--c-pine)), rgb(var(--c-violet)))',
        boxShadow: '0 6px 16px rgba(0, 0, 0, 0.10)',
      }}>
        <div className="rounded-full" style={{ padding: 3, backgroundColor: 'rgb(var(--c-paper))' }}>
          <div className="relative rounded-full overflow-hidden flex items-center justify-center"
               style={{ width: size, height: size }}>
            {showImage
              ? <img src={mediaUrl(preview)} alt=""
                     className="w-full h-full object-cover"
                     onError={() => setImgFailed(true)} />
              : <span className="w-full h-full flex items-center justify-center font-bold"
                      style={{
                        backgroundColor: 'rgb(var(--c-pine) / 0.10)',
                        color: 'rgb(var(--c-pine))',
                        fontSize: size * 0.34,
                      }}>{initials}</span>}
            <div className="absolute inset-0 flex items-center justify-center bg-black/40
                            opacity-0 group-hover:opacity-100 transition-opacity">
              {uploading
                ? <Loader2 className="w-6 h-6 animate-spin text-white" />
                : <Camera className="w-6 h-6 text-white" />}
            </div>
          </div>
        </div>
      </div>
    </label>
  );
}

// ── Identity card + Summary with milestone bar ──────────────────────────

function IdentityCard({ username, email, xp, league, joined, avatarRing }) {
  const { t } = useLocale();
  const step     = xp < 1000 ? 250 : (xp < 10000 ? 1000 : 5000);
  const prev     = Math.floor(xp / step) * step;
  const next     = prev + step;
  const progress = Math.max(0, Math.min(1, (xp - prev) / step));

  return (
    <div style={{ paddingTop: avatarRing / 2 + 14 }} className="text-center">
      <h1 className="text-[26px] lg:text-[32px] font-extrabold tracking-[-0.6px] text-ink truncate">
        {username}
      </h1>
      {email && (
        <p className="text-sm lg:text-base text-slate mt-1 truncate">{email}</p>
      )}

      <div className="mt-5 lg:mt-6">
        <Card>
          {/* The API often has no league; don't reserve an empty third cell. */}
          <div className={`grid ${league?.name ? 'grid-cols-3' : 'grid-cols-2'} divide-x divide-line`}>
            <SummaryCell icon={<Zap size={20} />} tone="amber"
                         value={fmtThousands(xp)} label={t('profile.totalXp')} />
            <SummaryCell icon={<CalendarDays size={20} />} tone="sky"
                         value={fmtMonthYear(joined, document.documentElement.lang)} label={t('profile.joined')} />
            {league?.name && (
              <SummaryCell icon={<Trophy size={20} />} tone="indigo"
                           value={league.name} label={t('nav.league')} />
            )}
          </div>

          <div className="px-4 lg:px-6 pb-4 lg:pb-5 pt-3 lg:pt-4 border-t border-line space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-semibold text-slate">
                {t('profile.nextMilestone', { defaultValue: 'Next milestone' })}
              </span>
              <span dir="ltr" className="text-2xs font-bold text-ink tabular-nums whitespace-nowrap">
                {fmtThousands(xp)} / {fmtThousands(next)} XP</span>
            </div>
            <ProgressBar value={progress} />
          </div>
        </Card>
      </div>
    </div>
  );
}

function SummaryCell({ icon, tone, value, label }) {
  return (
    <div className="px-2 py-4 lg:py-6 flex flex-col items-center text-center gap-1.5 lg:gap-2.5 min-w-0">
      <IconTile tone={tone} size={40} circle>{icon}</IconTile>
      <div className="text-base lg:text-2xl font-extrabold text-ink tabular-nums leading-tight truncate max-w-full">
        {value}
      </div>
      <div className="text-2xs font-semibold uppercase tracking-wide text-mute truncate max-w-full">
        {label}
      </div>
    </div>
  );
}

// ── Lifetime stats ──────────────────────────────────────────────────────

function LifetimeStats({ stats: s }) {
  const { t } = useLocale();
  const n = (v) => fmtThousands(Number(v) || 0);

  const tiles = [
    { icon: <GraduationCap size={18} />, tone: 'sky',
      value: n(s.lessonsCompleted), label: t('profile.lessons') },
    { icon: <BookOpen size={18} />, tone: 'teal',
      value: n(s.unitsCompleted), label: t('profile.units') },
    { icon: <Languages size={18} />, tone: 'purple',
      value: n(s.wordsLearned), label: t('profile.wordsLearned') },
    { icon: <Calendar size={18} />, tone: 'green',
      value: n(s.activeDays), label: t('profile.activeDays') },
    { icon: <Flame size={18} />, tone: 'orange',
      value: n(s.longestStreak), label: t('profile.longestStreak') },
    { icon: <Snowflake size={18} />, tone: 'sky',
      value: n(s.streakFreezes), label: t('profile.freezes', { defaultValue: 'Freezes' }) },
    { icon: <Award size={18} />, tone: 'amber',
      value: n(s.achievementsUnlocked), label: t('profile.achievements') },
    { icon: <Crown size={18} />, tone: 'indigo',
      value: n(s.legendaryCompleted), label: t('profile.legendary', { defaultValue: 'Legendary' }) },
    { icon: <Radio size={18} />, tone: 'pink',
      value: n(s.radioCompleted), label: t('profile.radio', { defaultValue: 'Radio' }) },
  ];

  return (
    <Section title={t('profile.stats')}>
      <Card>
        {/* mobile: 3x3 · lg: 3x3 · xl: 9 in a single row */}
        <div className="grid grid-cols-3 xl:grid-cols-9 divide-x divide-y xl:divide-y-0 divide-line">
          {tiles.map((tile, i) => <StatTile key={i} {...tile} />)}
        </div>
      </Card>
    </Section>
  );
}

// ── Streak history ──────────────────────────────────────────────────────

function StreakHistory({ days }) {
  const { t } = useLocale();
  const active  = days.filter((d) => d.active).length;
  const totalXp = days.reduce((a, d) => a + (Number(d.xp) || 0), 0);
  const maxXp   = Math.max(1, ...days.map((d) => Number(d.xp) || 0));
  const levels  = days.map((d) =>
    d.active ? 0.15 + 0.85 * Math.max(0, Math.min(1, (Number(d.xp) || 0) / maxXp)) : 0
  );

  return (
    <Section title={t('profile.streakHistory', { defaultValue: 'Streak history' })}>
      <Card pad>
        <div className="grid grid-cols-2 gap-3">
          <MiniStat icon={<CalendarDays size={17} />} tone="green"
                    value={`${active} / ${days.length}`} label={t('profile.activeDays')} />
          <MiniStat icon={<Zap size={17} />} tone="amber"
                    value={fmtThousands(totalXp)} label={t('profile.totalXp')} />
        </div>
        <div className="mt-4">
          <Heatmap levels={levels}
                   lessLabel={t('profile.less', { defaultValue: 'Less' })}
                   moreLabel={t('profile.more', { defaultValue: 'More' })} />
        </div>
      </Card>
    </Section>
  );
}

function Heatmap({ levels, lessLabel, moreLabel }) {
  const shade = (level) =>
    level <= 0
      ? `rgb(var(--c-pine) / 0.09)`
      : `rgb(var(--c-pine) / ${(0.30 + 0.70 * Math.min(1, level)).toFixed(2)})`;
  return (
    <div>
      <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-[5px]">
        {levels.map((lv, i) => (
          <div key={i} className="aspect-square rounded-[4px]"
               style={{ backgroundColor: shade(lv) }} />
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 mt-2.5">
        <span className="text-2xs text-mute">{lessLabel}</span>
        {[0, 0.35, 0.7, 1].map((l) => (
          <div key={l} className="w-2.5 h-2.5 rounded-[3px]"
               style={{ backgroundColor: shade(l) }} />
        ))}
        <span className="text-2xs text-mute ml-1">{moreLabel}</span>
      </div>
    </div>
  );
}

// ── Wins ────────────────────────────────────────────────────────────────

function Wins({ wins }) {
  const { t } = useLocale();
  const recent = wins.slice(0, 5);
  return (
    <Section title={t('work.recentWins')}>
      <Card>
        {recent.map((w, i) => (
          <div key={w.id || i}
               className={`flex items-start gap-3 px-4 py-3.5 ${i > 0 ? 'border-t border-line' : ''}`}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                 style={{ backgroundColor: hexRgba(TONE.green, 0.14), color: TONE.green }}>
              <Check size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink break-words line-clamp-2">
                {w.text || w.body || ''}
              </div>
              {w.created_at && (
                <div className="text-2xs text-mute mt-0.5">{timeAgo(new Date(w.created_at))}</div>
              )}
            </div>
          </div>
        ))}
      </Card>
    </Section>
  );
}

// ── Activity timeline ───────────────────────────────────────────────────

function YourActivity({ items }) {
  const { t } = useLocale();
  const recent = items.slice(0, 8);
  return (
    <Section title={t('profile.yourActivity', { defaultValue: 'Your activity' })}>
      <Card>
        <div className="px-4 pt-3.5 pb-2">
          {recent.map((a, i) => {
            const meta = activityMeta(a.type);
            return (
              <div key={i} className="flex items-stretch gap-3">
                <div className="w-8 flex flex-col items-center shrink-0">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center"
                       style={{ backgroundColor: hexRgba(meta.hex, 0.14), color: meta.hex }}>
                    {meta.icon}
                  </div>
                  {i < recent.length - 1 && (
                    <div className="flex-1 w-0.5 bg-line my-1 rounded-full" />
                  )}
                  {i === recent.length - 1 && <div className="h-2" />}
                </div>
                <div className="flex-1 min-w-0 pt-1.5 pb-4 flex items-start gap-2">
                  <div className="flex-1 text-sm text-ink line-clamp-2">{activityLabel(t, a)}</div>
                  {a.createdAt && (
                    <div className="text-2xs text-mute shrink-0">{timeAgo(new Date(a.createdAt))}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </Section>
  );
}

function activityMeta(type) {
  switch (type) {
    case 'lesson_complete':
    case 'lesson_completed':
      return { hex: TONE.sky,    icon: <GraduationCap size={16} /> };
    case 'unit_complete':
    case 'unit_completed':
      return { hex: TONE.teal,   icon: <BookOpen size={16} /> };
    case 'achievement':
      return { hex: TONE.amber,  icon: <Award size={16} /> };
    case 'streak_milestone':
      return { hex: TONE.orange, icon: <Flame size={16} /> };
    default:
      return { hex: TONE.purple, icon: <Sparkles size={16} /> };
  }
}

function activityLabel(t, a) {
  if (a.lessonTitle) return `${t('auto.completed_nice_work')} · ${a.lessonTitle}`;
  const txt = (a.type || '').replaceAll('_', ' ').trim();
  if (!txt) return t('profile.activityGeneric', { defaultValue: 'Activity' });
  return txt[0].toUpperCase() + txt.slice(1);
}

// ── Menu ────────────────────────────────────────────────────────────────

function ProfileMenu({ stats, onLogout }) {
  const { t } = useLocale();
  const ach = Number(stats?.achievementsUnlocked) || 0;

  const progressRows = [
    { to: '/learn/achievements',        icon: <Award size={18} />, tone: 'amber',
      label: t('profile.achievements'),
      sub: `${ach} ${t('profile.badgesUnlocked', { defaultValue: 'badges unlocked' })}` },
    { to: '/gamification/leaderboard',  icon: <Trophy size={18} />, tone: 'amber',
      label: t('profile.leaderboard'),  sub: t('profile.subLeaderboard') },
    { to: '/gamification/shop',         icon: <Gem size={18} />, tone: 'pink',
      label: t('dashboard.shop'),       sub: t('dashboard.spendGems') },
    { to: '/practice/speaking/review',  icon: <Mic size={18} />, tone: 'pink',
      label: t('profile.myRecordings'), sub: t('profile.subRecordings') },
    { to: '/social',                    icon: <Users size={18} />, tone: 'green',
      label: t('dashboard.friends'),    sub: t('profile.subFriends') },
  ];

  const accountRows = [
    { to: '/settings',          icon: <Settings size={18} />, tone: 'gray',
      label: t('common.settings'),       sub: t('profile.subSettings') },
  ];

  return (
    <>
      <Section title={t('nav.progress', { defaultValue: 'Progress' })}>
        <MenuGroup rows={progressRows} />
      </Section>
      <Section title={t('profile.account', { defaultValue: 'Account' })}>
        <MenuGroup rows={accountRows} />
      </Section>

      <Card>
        <button type="button" onClick={onLogout}
                className="w-full flex items-center gap-3 px-4 py-4 text-left
                           hover:bg-red-50/60 group transition-colors">
          <IconTile tone="red" size={36}><LogOut size={18} /></IconTile>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-danger">{t('nav.signout')}</div>
            <div className="text-2xs text-mute truncate mt-0.5">
              {t('auto.you_will_be_returned_to_the_login_page')}
            </div>
          </div>
        </button>
      </Card>
    </>
  );
}

function MenuGroup({ rows }) {
  return (
    <Card>
      {rows.map((r, i) => (
        <Link key={i} to={r.to}
              className={`flex items-center gap-3 px-4 py-3.5 hover:bg-raised group transition-colors
                          ${i > 0 ? 'border-t border-line' : ''}`}>
          <IconTile tone={r.tone} size={36}>{r.icon}</IconTile>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-ink truncate">{r.label}</div>
            {r.sub && <div className="text-2xs text-mute truncate mt-0.5">{r.sub}</div>}
          </div>
          <ChevronRight size={16}
                        className="text-mute group-hover:translate-x-0.5 transition-transform shrink-0" />
        </Link>
      ))}
    </Card>
  );
}

// ── Push prompt ─────────────────────────────────────────────────────────

function PushPrompt() {
  const { t } = useLocale();
  return (
    <Card>
      <button type="button"
              onClick={async () => {
                try {
                  const { registerAndGetToken } = await import('../../lib/push/firebase');
                  const token = await registerAndGetToken();
                  if (token) {
                    const apiMod = (await import('../../api/client')).default;
                    await apiMod.post('/learning/push/register', { token, platform: 'web' });
                    localStorage.setItem('daybook:fcm:registered', 'yes');
                    toast.success(t('auto.notifications_enabled'));
                  } else {
                    toast.error(t('auto.permission_denied'));
                  }
                } catch { toast.error(t('auto.failed_to_enable_notifications')); }
              }}
              className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-emerald-50/60 group transition-colors">
        <span className="text-xl">🔔</span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-ink">{t('auto.enable_notifications')}</div>
          <div className="text-2xs text-mute mt-0.5">
            {t('auto.get_push_notifications_for_streaks_lessons_an')}
          </div>
        </div>
      </button>
    </Card>
  );
}

// ── Loading / error ─────────────────────────────────────────────────────

function ProfileSkeleton({ lg }) {
  const coverHeight = lg ? 260 : 220;
  return (
    <div className="min-h-screen bg-paper">
      <div style={{ height: coverHeight }} className="bg-raised animate-pulse" />
      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl xl:max-w-6xl pb-24">
        <div className="text-center space-y-3" style={{ paddingTop: 60 }}>
          <div className="h-7 w-48 bg-raised rounded animate-pulse mx-auto" />
          <div className="h-4 w-56 bg-raised rounded animate-pulse mx-auto" />
        </div>
        <div className="mt-6 h-24 bg-surface rounded-[22px] border border-line animate-pulse" />
        <div className="mt-6 h-32 bg-surface rounded-[22px] border border-line animate-pulse" />
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 lg:gap-6 space-y-6 lg:space-y-0">
          <div className="lg:col-span-5 h-48 bg-surface rounded-[22px] border border-line animate-pulse" />
          <div className="lg:col-span-7 h-48 bg-surface rounded-[22px] border border-line animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function ProfileError({ onRetry }) {
  const { t } = useLocale();
  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-paper">
      <div className="max-w-sm text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-raised flex items-center justify-center mx-auto">
          <WifiOff size={28} className="text-mute" />
        </div>
        <h2 className="text-lg font-semibold text-ink">
          {t('auto.couldnt_load_your_profile', { defaultValue: "Couldn't load your profile" })}
        </h2>
        <p className="text-sm text-slate">
          {t('auto.check_your_connection_and_try_again', { defaultValue: 'Check your connection and try again' })}
        </p>
        <button type="button" onClick={onRetry}
                className="inline-flex items-center gap-2 px-4 py-2 bg-pine text-white rounded-lg text-sm font-semibold hover:opacity-90 transition">
          <RefreshCw size={14} /> {t('common.retry')}
        </button>
      </div>
    </div>
  );
}

// ── Primitives ──────────────────────────────────────────────────────────

function Section({ title, children }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-2xs font-bold uppercase tracking-wider text-mute px-1.5">{title}</h3>
      {children}
    </section>
  );
}

function Card({ children, pad = false }) {
  return (
    <div className={`bg-surface rounded-[22px] border border-line overflow-hidden ${pad ? 'p-5' : ''}`}>
      {children}
    </div>
  );
}

function IconTile({ tone = 'gray', size = 36, circle = false, children }) {
  const color = TONE[tone] || TONE.gray;
  return (
    <div className="flex items-center justify-center shrink-0"
         style={{
           width: size, height: size,
           backgroundColor: hexRgba(color, 0.14),
           color,
           borderRadius: circle ? '50%' : size * 0.3,
         }}>
      {children}
    </div>
  );
}

function StatTile({ icon, tone, value, label }) {
  return (
    <div className="p-4 flex flex-col items-center text-center gap-2">
      <IconTile tone={tone} size={36}>{icon}</IconTile>
      <div className="text-lg font-extrabold text-ink tabular-nums leading-none">{value}</div>
      <div className="text-2xs font-semibold uppercase tracking-wide text-mute">{label}</div>
    </div>
  );
}

function MiniStat({ icon, tone, value, label }) {
  return (
    <div className="flex items-center gap-2.5">
      <IconTile tone={tone} size={36}>{icon}</IconTile>
      <div className="min-w-0">
        <div className="text-sm font-extrabold text-ink tabular-nums leading-tight">{value}</div>
        <div className="text-2xs text-mute truncate">{label}</div>
      </div>
    </div>
  );
}

function ProgressBar({ value }) {
  const pct = Math.max(0, Math.min(1, Number(value) || 0)) * 100;
  return (
    <div className="w-full h-2 rounded-full bg-pine/10 overflow-hidden">
      <div className="h-full bg-pine rounded-full transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function validProfileDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) && date.getFullYear() > 1900 ? date : null;
}
function fmtMonthYear(value, lang = 'ar') {
  const date = validProfileDate(value);
  if (!date) return '—'; // Unknown is better than inventing a join date.
  return new Intl.DateTimeFormat(lang?.startsWith('ar') ? 'ar-IQ' : 'en-US', {
    month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}
function fmtThousands(n) {
  const v = Number(n) || 0;
  return v >= 1000 ? v.toLocaleString('en-US') : String(v);
}
function timeAgo(date) {
  if (!date || isNaN(date)) return '';
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60)     return 'just now';
  if (s < 3600)   return `${Math.floor(s / 60)}m ago`;
  if (s < 86400)  return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}
