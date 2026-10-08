import { uiText } from "../../lib/uiText.js";
import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  MessageCircle, UserPlus, Users, Check, Ban,
  Flame, Zap, Gem, Award, Trophy, Calendar, BookOpen, Mic,
  Theater, Lock, GraduationCap, Target,
  CalendarDays, WifiOff, RefreshCw, Loader2,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { mediaUrl } from '../../lib/mediaUrl';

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

// ── Responsive geometry ─────────────────────────────────────────────────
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

export default function UserProfile() {
  const { userId } = useParams();
  const nav = useNavigate();
  const { t, lang } = useLocale();
  const isAr = lang === 'ar';
  const bp = useBreakpoint();

  const COVER_HEIGHT = bp.lg ? 260 : 170;
  const AVATAR_SIZE  = bp.lg ? 112 : 96;
  const AVATAR_RING  = AVATAR_SIZE + AVATAR_RING_EXTRA;
  const AVATAR_TOP   = COVER_HEIGHT - AVATAR_RING / 2;

  const [p, setP] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useSetPageTitle({ title: p?.username || '', icon: '👤', backTo: '/social/friends' });

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const r = await api.get(`/social/user/${userId}`);
      setP(r.data); setError(null);
    } catch (e) {
      setError(e.response?.data?.error || 'Could not load profile');
    } finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const sendRequest = async () => {
    setBusy(true);
    try {
      await api.post('/social/requests', { toUserId: p.id });
      toast.success(t('auto.request_sent'));
      await load();
    } catch (e) {
      toast.error(e.response?.data?.error || t('auto.failed_to_send_code'));
    } finally { setBusy(false); }
  };

  const startChat = async () => {
    setBusy(true);
    try {
      const r = await api.post('/chat/conversations', {
        type: 'direct', participantIds: [p.id],
      });
      nav(`/chat/${r.data.id}`);
    } catch (e) {
      toast.error(e.response?.data?.error || t('auto.couldnt_start_chat_try_again'));
    } finally { setBusy(false); }
  };

  if (loading && !p) return <UserProfileSkeleton lg={bp.lg} />;
  if (error || !p)    return <UserProfileError onRetry={load} message={error} />;

  const visible   = p.statsVisible;
  const initial   = (p.username || '?')[0].toUpperCase();
  const coverSrc  = p.coverUrl ? mediaUrl(p.coverUrl) : null;
  const avatarSrc = p.avatar   ? mediaUrl(p.avatar)   : null;
  const joined    = p.memberSince ? new Date(p.memberSince) : null;

  return (
    <div className="min-h-screen bg-paper" dir={isAr ? 'rtl' : 'ltr'}>
      <CoverHeader coverSrc={coverSrc} avatarSrc={avatarSrc} initial={initial}
                   coverHeight={COVER_HEIGHT} avatarSize={AVATAR_SIZE}
                   avatarRing={AVATAR_RING} avatarTop={AVATAR_TOP} />

      <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 pb-24">

        {/* Identity hero — centered on mobile, wider centered row on desktop */}
        <Identity username={p.username} joined={joined}
                  isFriend={!!p.isFriend} avatarRing={AVATAR_RING} />

        {!p.isSelf && (
          <Actions profile={p} busy={busy} onMessage={startChat} onAddFriend={sendRequest} />
        )}

        <div className="mt-6">
          {visible ? <Summary profile={p} /> : <HiddenStats />}
        </div>

        {visible && (
          <div className="mt-6 space-y-6">
            <div className="space-y-6">
              {p.streakCalendar?.length > 0 && <StreakCard days={p.streakCalendar} />}
              {(p.language?.coursesActive > 0 ||
                p.language?.coursesCompleted > 0 ||
                p.unitsCompleted > 0) && <LanguageCard profile={p} />}
              {p.activity &&
               (p.activity.speakingGraded > 0 || p.activity.roleplayTotal > 0) && (
                <ActivityCard activity={p.activity} />
              )}
            </div>

            <div className="space-y-6">
              {p.school &&
               (p.school.activeSubjects?.length > 0 || p.school.lessonsTotal > 0) && (
                <SchoolCard school={p.school} isAr={isAr} />
              )}
              {p.recentAchievements?.length > 0 && (
                <AchievementsCard items={p.recentAchievements} />
              )}
              <DetailStats profile={p} />
            </div>
          </div>
        )}

        {!p.isSelf && (
          <div className="mt-8">
            <BlockButton userId={p.id} username={p.username}
                         isBlocked={!!p.isBlocked} onToggled={load} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Cover ────────────────────────────────────────────────────────────────

function CoverHeader({ coverSrc, avatarSrc, initial,
                       coverHeight, avatarSize, avatarRing, avatarTop }) {
  return (
    <div className="relative w-full" style={{ height: coverHeight }}>
      {coverSrc
        ? <img src={coverSrc} alt=""
               className="absolute inset-0 w-full h-full object-cover" />
        : <NotebookBackdrop />}

      <div className="absolute left-1/2 -translate-x-1/2 z-10" style={{ top: avatarTop }}>
        <AvatarRing src={avatarSrc} initial={initial} size={avatarSize} ring={avatarRing} />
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

function AvatarRing({ src, initial, size, ring }) {
  return (
    <div className="rounded-full" style={{
      padding: 3,
      background: 'linear-gradient(135deg, rgb(var(--c-pine)), rgb(var(--c-violet)))',
      boxShadow: '0 6px 16px rgba(0, 0, 0, 0.10)',
    }}>
      <div className="rounded-full" style={{
        padding: 3, backgroundColor: 'rgb(var(--c-paper))',
      }}>
        <div className="rounded-full overflow-hidden flex items-center justify-center"
             style={{ width: size, height: size }}>
          {src
            ? <img src={src} alt="" className="w-full h-full object-cover" />
            : <span className="w-full h-full flex items-center justify-center font-bold"
                    style={{
                      backgroundColor: hexRgba(TONE.pine || '#2B6E63', 0.10),
                      color: 'rgb(var(--c-pine))',
                      fontSize: size * 0.36,
                    }}>{initial}</span>}
        </div>
      </div>
    </div>
  );
}

// ── Identity ─────────────────────────────────────────────────────────────

function Identity({ username, joined, isFriend, avatarRing }) {
  const { t } = useLocale();
  return (
    <div style={{ paddingTop: avatarRing / 2 + 14 }} className="text-center">
      <h1 className="text-[26px] lg:text-[32px] font-extrabold tracking-[-0.6px] text-ink truncate">
        {username}
      </h1>
      {joined && (
        <p className="text-sm lg:text-base text-slate mt-1">
          {t('profile.joined')} {fmtMonthYear(joined)}
        </p>
      )}
      {isFriend && (
        <div className="mt-3 inline-flex items-center gap-1.5 text-2xs font-bold uppercase
                        tracking-wider text-pine bg-pine/10 px-3 py-1 rounded-full">
          <Users size={12} /> {t('auto.friends')}
        </div>
      )}
    </div>
  );
}

// ── Action buttons ───────────────────────────────────────────────────────

function Actions({ profile: p, busy, onMessage, onAddFriend }) {
  const { t } = useLocale();
  const canMessage = p.canMessage !== false && !p.isBlocked;
  if (!canMessage && (p.isFriend || p.alreadyRequested || p.isBlocked)) return null;

  return (
    <div className="mt-5 flex gap-2.5 max-w-md lg:max-w-lg mx-auto">
      {canMessage && (
        <ActionButton label={t('chat.title')}
                      icon={<MessageCircle size={18} />}
                      loading={busy} onClick={onMessage} />
      )}
      {p.isFriend ? (
        <ActionButton label={t('auto.friends')} icon={<Check size={18} />} disabled />
      ) : p.alreadyRequested ? (
        <ActionButton label={t('auto.request_sent')} icon={<Check size={18} />}
                      loading={busy} disabled />
      ) : (
        <ActionButton label={t('auto.add_a_friend')} icon={<UserPlus size={18} />}
                      loading={busy} primary onClick={onAddFriend} />
      )}
    </div>
  );
}

function ActionButton({ label, icon, onClick, loading, disabled, primary }) {
  const base = 'flex-1 h-12 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 transition disabled:opacity-60';
  const variant = primary
    ? 'bg-pine text-white hover:bg-pine/90'
    : disabled
      ? 'bg-pine/10 text-pine/70 cursor-default'
      : 'bg-pine/10 text-pine hover:bg-pine/15';
  return (
    <button type="button" onClick={onClick} disabled={disabled || loading}
            className={`${base} ${variant}`}>
      {loading ? <Loader2 size={18} className="animate-spin" /> : icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

// ── Block button ─────────────────────────────────────────────────────────

function BlockButton({ userId, username, isBlocked, onToggled }) {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    const verb = isBlocked ? 'unblock' : 'block';
    if (!confirm(`${verb} @${username}?`)) return;
    setBusy(true);
    try {
      if (isBlocked) await api.delete(`/users/${userId}/block`);
      else           await api.post(`/users/${userId}/block`);
      toast.success(isBlocked ? 'Unblocked' : 'Blocked');
      onToggled?.();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed');
    } finally { setBusy(false); }
  };
  return (
    <div className="flex justify-center">
      <button type="button" onClick={toggle} disabled={busy}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold
                   text-danger bg-danger/10 hover:bg-danger/15 transition disabled:opacity-60">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />}
        {isBlocked
          ? t('settings.blocked.unblock', { defaultValue: 'Unblock' })
          : t('settings.blocked.block',   { defaultValue: 'Block user' })}
      </button>
    </div>
  );
}

// ── Summary ──────────────────────────────────────────────────────────────

function Summary({ profile: p }) {
  const { t } = useLocale();
  return (
    <Card>
      <div className="grid grid-cols-4 divide-x divide-line">
        <SummaryCell icon={<Flame size={20} />} tone="orange"
                     value={String(p.streak ?? 0)}      label={t('profile.streak')} />
        <SummaryCell icon={<Zap size={20} />}   tone="amber"
                     value={fmtThousands(p.totalXp)}    label={t('profile.totalXp')} />
        <SummaryCell icon={<Gem size={20} />}   tone="sky"
                     value={fmtThousands(p.gems)}       label={t('profile.gems')} />
        <SummaryCell icon={<Award size={20} />} tone="violet"
                     value={String(p.achievementsCount ?? 0)} label={t('profile.achievements')} />
      </div>
    </Card>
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

function HiddenStats() {
  const { t } = useLocale();
  return (
    <Card>
      <div className="px-6 py-10 lg:py-14 flex flex-col items-center text-center">
        <IconTile tone="gray" size={56} circle><Lock size={26} /></IconTile>
        <div className="text-base lg:text-lg font-bold text-ink mt-3">{t('profile.statsHidden')}</div>
        <div className="text-sm text-slate mt-1">{t('profile.statsHiddenSub')}</div>
      </div>
    </Card>
  );
}

// ── Streak / School / Language / Activity / Achievements / Detail ───────

function StreakCard({ days }) {
  const { t } = useLocale();
  const active = days.filter((d) => d.active).length;
  return (
    <Section title={t('profile.streak')}>
      <Card pad>
        <MiniStat icon={<CalendarDays size={17} />} tone="green"
                  value={`${active} / ${days.length}`} label={t('profile.activeDays')} />
        <div className="mt-4"><Heatmap days={days} /></div>
      </Card>
    </Section>
  );
}

function Heatmap({ days }) {
  const shade = (level) =>
    level <= 0
      ? `rgb(var(--c-pine) / 0.09)`
      : `rgb(var(--c-pine) / ${(0.30 + 0.70 * Math.min(1, level)).toFixed(2)})`;
  return (
    <div>
      <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-[5px]">
        {days.map((d, i) => (
          <div key={i} title={d.date} className="aspect-square rounded-[4px]"
               style={{ backgroundColor: shade(d.active ? 1.0 : 0) }} />
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 mt-2.5">
        <span className="text-2xs text-mute">{uiText("Less")}</span>
        {[0, 0.35, 0.7, 1].map((l) => (
          <div key={l} className="w-2.5 h-2.5 rounded-[3px]"
               style={{ backgroundColor: shade(l) }} />
        ))}
        <span className="text-2xs text-mute ml-1">{uiText("More")}</span>
      </div>
    </div>
  );
}

function SchoolCard({ school: s, isAr }) {
  const { t } = useLocale();
  return (
    <Section title={t('nav.school')}>
      <Card pad>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
          <MiniStat icon={<BookOpen size={17} />} tone="sky"
                    value={`${s.lessonsPassed}/${s.lessonsTotal}`} label={t('profile.lessons')} />
          <MiniStat icon={<Target size={17} />} tone="red"
                    value={String(s.assessmentsTaken)} label={t('profile.stats')} />
          {s.lessonsAvgScore != null && (
            <div className="col-span-2 lg:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-semibold text-slate">{t('auto.accuracy')}</span>
                <span className="text-2xs font-bold text-ink tabular-nums">
                  {Math.round(s.lessonsAvgScore * 100)}%
                </span>
              </div>
              <ProgressBar value={s.lessonsAvgScore} />
            </div>
          )}
        </div>
        {s.activeSubjects?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-line space-y-2">
            <div className="text-2xs font-bold uppercase tracking-wider text-mute">
              {t('school.subjects')}
            </div>
            <div className="flex flex-wrap gap-2">
              {s.activeSubjects.map((sub) => (
                <span key={sub.id}
                      className="text-xs font-semibold text-ink bg-pine/10 px-3 py-1 rounded-full">
                  {isAr && sub.nameAr ? sub.nameAr : sub.nameEn}
                </span>
              ))}
            </div>
          </div>
        )}
      </Card>
    </Section>
  );
}

function LanguageCard({ profile: p }) {
  const { t } = useLocale();
  const l = p.language || {};
  return (
    <Section title={t('nav.learn')}>
      <Card>
        <div className="grid grid-cols-3 divide-x divide-line">
          <StatTile icon={<BookOpen size={18} />} tone="sky"
                    value={String(l.coursesActive ?? 0)} label={t('learning.active')} />
          <StatTile icon={<Check size={18} />} tone="green"
                    value={String(l.coursesCompleted ?? 0)} label={t('auto.completed_nice_work')} />
          <StatTile icon={<Award size={18} />} tone="teal"
                    value={String(p.unitsCompleted ?? 0)} label={t('profile.units')} />
        </div>
      </Card>
    </Section>
  );
}

function ActivityCard({ activity: a }) {
  const { t } = useLocale();
  return (
    <Section title={t('profile.stats')}>
      <Card>
        <div className="grid grid-cols-2 divide-x divide-line">
          <StatTile icon={<Mic size={18} />} tone="pink"
                    value={String(a.speakingGraded ?? 0)} label={t('practice.speaking')} />
          <StatTile icon={<Theater size={18} />} tone="purple"
                    value={`${a.roleplayCompleted ?? 0}/${a.roleplayTotal ?? 0}`}
                    label={t('practice.roleplay')} />
        </div>
      </Card>
    </Section>
  );
}

function AchievementsCard({ items }) {
  const { t } = useLocale();
  return (
    <Section title={t('profile.achievements')}>
      <Card pad>
        <div className="flex flex-wrap gap-3 lg:gap-4">
          {items.map((a) => (
            <div key={a.id} title={a.name} className="w-16">
              <div className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-2xl"
                   style={{ backgroundColor: hexRgba(TONE.amber, 0.12),
                            border: `1px solid ${hexRgba(TONE.amber, 0.28)}` }}>
                {a.icon}
              </div>
              <div className="text-2xs text-mute text-center truncate mt-1.5">{a.name}</div>
            </div>
          ))}
        </div>
      </Card>
    </Section>
  );
}

function DetailStats({ profile: p }) {
  const { t } = useLocale();
  return (
    <Section title={t('profile.stats')}>
      <Card>
        <div className="grid grid-cols-3 divide-x divide-y divide-line">
          <StatTile icon={<GraduationCap size={18} />} tone="sky"
                    value={String(p.lessonsCompleted ?? 0)} label={t('profile.lessons')} />
          <StatTile icon={<BookOpen size={18} />} tone="teal"
                    value={String(p.unitsCompleted ?? 0)} label={t('profile.units')} />
          <StatTile icon={<Award size={18} />} tone="amber"
                    value={String(p.achievementsCount ?? 0)} label={t('profile.achievements')} />
          <StatTile icon={<Trophy size={18} />} tone="orange"
                    value={String(p.longestStreak ?? 0)} label={t('profile.longestStreak')} />
          <StatTile icon={<Flame size={18} />} tone="orange"
                    value={String(p.streak ?? 0)} label={t('profile.streak')} />
          <StatTile icon={<Calendar size={18} />} tone="green"
                    value={String(p.activeDays ?? 0)} label={t('profile.activeDays')} />
        </div>
      </Card>
    </Section>
  );
}

// ── Loading / error ──────────────────────────────────────────────────────

function UserProfileSkeleton({ lg }) {
  const coverHeight = lg ? 260 : 170;
  return (
    <div className="min-h-screen bg-paper">
      <div style={{ height: coverHeight }} className="bg-raised animate-pulse" />
      <div className="mx-auto w-full px-4 sm:px-6 lg:px-8 pb-24">
        <div className="text-center space-y-3" style={{ paddingTop: 60 }}>
          <div className="h-7 w-40 bg-raised rounded animate-pulse mx-auto" />
          <div className="h-4 w-32 bg-raised rounded animate-pulse mx-auto" />
        </div>
        <div className="mt-6 h-24 bg-surface rounded-[22px] border border-line animate-pulse" />
        <div className="mt-6 space-y-6">
          <div className="h-48 bg-surface rounded-[22px] border border-line animate-pulse" />
          <div className="h-48 bg-surface rounded-[22px] border border-line animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function UserProfileError({ onRetry, message }) {
  const { t } = useLocale();
  return (
    <div className="min-h-screen flex items-center justify-center px-6 bg-paper">
      <div className="max-w-sm text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-raised flex items-center justify-center mx-auto">
          <WifiOff size={28} className="text-mute" />
        </div>
        <h2 className="text-lg font-semibold text-ink">{t('auto.no_users_found')}</h2>
        <p className="text-sm text-slate">{message || t('auto.check_your_connection_and_try_again')}</p>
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
    <div className="p-4 lg:p-5 flex flex-col items-center text-center gap-2">
      <IconTile tone={tone} size={40}>{icon}</IconTile>
      <div className="text-lg lg:text-xl font-extrabold text-ink tabular-nums leading-none">{value}</div>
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
function fmtMonthYear(d) { return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function fmtThousands(n) {
  const v = Number(n) || 0;
  return v >= 1000 ? v.toLocaleString('en-US') : String(v);
}
