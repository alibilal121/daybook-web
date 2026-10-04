import {
  ProfileCover,
  ProfileAvatarRing,
} from "../../components/profile/ProfileParts";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  MessageCircle,
  UserPlus,
  Users,
  Check,
  Ban,
  Flame,
  Star,
  Gem,
  Award,
  Trophy,
  Calendar,
  BookOpen,
  Mic,
  Theater,
  Lock,
  TrendingUp,
  GraduationCap,
  Target,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../api/client";
import { useLocale } from "../../contexts/LocaleContext";
import { useSetPageTitle } from "../../contexts/PageTitleContext";
import { mediaUrl } from "../../lib/mediaUrl";

export default function UserProfile() {
  const { userId } = useParams();
  const nav = useNavigate();
  const { t, lang } = useLocale();
  const isAr = lang === "ar";

  const [p, setP] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Show username + back arrow in the global AppBar
  useSetPageTitle({
    title: p?.username ? `@${p.username}` : "",
    icon: "👤",
    backTo: "/social/friends",
  });

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    api
      .get(`/social/user/${userId}`)
      .then((r) => {
        setP(r.data);
        setError(null);
      })
      .catch((e) =>
        setError(e.response?.data?.error || "Could not load profile"),
      )
      .finally(() => setLoading(false));
  }, [userId]);

  const sendRequest = async () => {
    setBusy(true);
    try {
      await api.post("/social/requests", { toUserId: p.id });
      toast.success(t("auto.request_sent"));
      const r = await api.get(`/social/user/${userId}`);
      setP(r.data);
    } catch (e) {
      toast.error(e.response?.data?.error || t("auto.failed_to_send_code"));
    } finally {
      setBusy(false);
    }
  };

  const startChat = async () => {
    setBusy(true);
    try {
      const r = await api.post("/chat/conversations", {
        type: "direct",
        participantIds: [p.id],
      });
      nav(`/chat/${r.data.id}`);
    } catch (e) {
      const msg = e.response?.data?.error;
      toast.error(msg || t("auto.couldnt_start_chat_try_again"));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-line border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !p) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-sm text-slate">{error || "User not found"}</p>
        <button
          onClick={() => nav(-1)}
          className="text-sm font-medium text-emerald-600 hover:underline"
        >
          {isAr ? "رجوع" : "Go back"}
        </button>
      </div>
    );
  }

  const initial = (p.username || "?")[0].toUpperCase();
  const avatarSrc = p.avatar ? mediaUrl(p.avatar) : null;
  const coverSrc = p.coverUrl ? mediaUrl(p.coverUrl) : null;

  return (
    <div className="h-full flex flex-col" dir={isAr ? "rtl" : "ltr"}>
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6 pb-24 space-y-5">
          {/* ═══ User card ═══ */}
          <div className="bg-surface rounded-[20px] border border-line overflow-hidden">
            <ProfileCover key={coverSrc} url={coverSrc} />
            <div className="px-5 pt-3 pb-5 relative">
              <div className="flex items-end gap-4 -mt-12 mb-3">
                <ProfileAvatarRing>
                  <div className="h-24 w-24 overflow-hidden rounded-full bg-pine/10">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-emerald-700 text-2xl font-bold">
                        {initial}
                      </div>
                    )}
                  </div>
                </ProfileAvatarRing>
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-ink truncate">
                      @{p.username}
                    </h2>
                    {p.isFriend && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <Users size={10} /> {t("auto.friends")}
                      </span>
                    )}
                    {p.streak > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                        <Flame size={10} /> {p.streak}
                      </span>
                    )}
                  </div>
                  {p.memberSince && (
                    <div className="text-xs text-slate mt-0.5">
                      {isAr ? "انضم" : "Joined"}{" "}
                      {new Date(p.memberSince).toLocaleDateString(
                        isAr ? "ar" : "en",
                        { month: "short", year: "numeric" },
                      )}
                    </div>
                  )}
                </div>
              </div>

              {!p.isSelf && (
                <div className="flex gap-2">
                  {p.canMessage !== false && !p.isBlocked && (
                    <button
                      onClick={startChat}
                      disabled={busy}
                      className="flex-1 h-10 rounded-lg border-2 border-emerald-600 text-emerald-700 text-sm font-semibold hover:bg-emerald-50 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={16} /> {isAr ? "رسالة" : "Message"}
                    </button>
                  )}
                  {p.isFriend ? (
                    <button
                      disabled
                      className="flex-1 h-10 rounded-lg bg-raised text-slate text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Check size={16} /> {t("auto.friends")}
                    </button>
                  ) : p.alreadyRequested ? (
                    <button
                      disabled
                      className="flex-1 h-10 rounded-lg bg-raised text-slate text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <Check size={16} /> {t("auto.request_sent")}
                    </button>
                  ) : (
                    <button
                      onClick={sendRequest}
                      disabled={busy}
                      className="flex-1 h-10 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      <UserPlus size={16} /> {t("auto.add_a_friend")}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ═══ Stats visibility ═══ */}
          {!p.statsVisible ? (
            <div className="bg-surface rounded-[20px] border border-line p-8 flex flex-col items-center text-center">
              <Lock size={32} className="text-mute mb-3" />
              <div className="text-sm font-semibold text-ink mb-1">
                {t("profile.statsHidden")}
              </div>
              <div className="text-xs text-slate">
                {t("profile.statsHiddenSub")}
              </div>
            </div>
          ) : (
            <>
              {/* Stat strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard
                  icon={Flame}
                  color="text-orange-500"
                  label={t("profile.streak")}
                  value={p.streak}
                />
                <StatCard
                  icon={Star}
                  color="text-amber-500"
                  label={t("profile.totalXp")}
                  value={fmtNum(p.totalXp)}
                />
                <StatCard
                  icon={Gem}
                  color="text-sky-500"
                  label={t("profile.gems")}
                  value={fmtNum(p.gems)}
                />
                <StatCard
                  icon={Award}
                  color="text-violet-500"
                  label={t("profile.achievements")}
                  value={p.achievementsCount}
                />
              </div>

              {/* Streak calendar */}
              {p.streakCalendar?.length > 0 && (
                <Card title={t("profile.streak")} icon={Flame}>
                  <div className="text-sm font-semibold text-ink mb-1">
                    {p.streakCalendar.filter((d) => d.active).length} /{" "}
                    {p.streakCalendar.length}
                  </div>
                  <div className="text-xs text-slate mb-4">
                    {t("profile.activeDays")}
                  </div>
                  <Heatmap days={p.streakCalendar} />
                </Card>
              )}

              {/* School */}
              {p.school?.activeSubjects?.length > 0 ||
              p.school?.lessonsTotal > 0 ? (
                <Card title={t("nav.school")} icon={GraduationCap}>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <MiniStat
                      icon={BookOpen}
                      value={`${p.school.lessonsPassed}/${p.school.lessonsTotal}`}
                      label={t("profile.lessons")}
                    />
                    <MiniStat
                      icon={Target}
                      value={p.school.assessmentsTaken}
                      label={t("profile.stats")}
                    />
                  </div>
                  {p.school.lessonsAvgScore != null && (
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-slate mb-1">
                        <span>{t("auto.accuracy")}</span>
                        <span className="font-semibold text-zinc-800">
                          {Math.round(p.school.lessonsAvgScore * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-raised overflow-hidden">
                        <div
                          className="h-full bg-emerald-600"
                          style={{
                            width: `${Math.min(100, p.school.lessonsAvgScore * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                  {p.school.activeSubjects.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {p.school.activeSubjects.map((s) => (
                        <span
                          key={s.id}
                          className="text-xs font-medium text-slate bg-emerald-50 px-2.5 py-1 rounded-lg"
                        >
                          {isAr && s.nameAr ? s.nameAr : s.nameEn}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              ) : null}

              {/* Language */}
              {(p.language?.coursesActive > 0 ||
                p.language?.coursesCompleted > 0 ||
                p.unitsCompleted > 0) && (
                <Card title={t("nav.learn")} icon={BookOpen}>
                  <div className="grid grid-cols-3 gap-3">
                    <MiniStat
                      icon={BookOpen}
                      value={p.language.coursesActive}
                      label={t("learning.active")}
                    />
                    <MiniStat
                      icon={Check}
                      value={p.language.coursesCompleted}
                      label={t("auto.completed_nice_work")}
                    />
                    <MiniStat
                      icon={Award}
                      value={p.unitsCompleted}
                      label={t("profile.units")}
                    />
                  </div>
                </Card>
              )}

              {/* Activity */}
              {(p.activity?.speakingGraded > 0 ||
                p.activity?.roleplayTotal > 0) && (
                <Card title={t("profile.stats")} icon={TrendingUp}>
                  <div className="grid grid-cols-3 gap-3">
                    <MiniStat
                      icon={Mic}
                      value={p.activity.speakingGraded}
                      label={t("practice.speaking")}
                    />
                    <MiniStat
                      icon={Theater}
                      value={`${p.activity.roleplayCompleted}/${p.activity.roleplayTotal}`}
                      label={t("practice.roleplay")}
                    />
                    <MiniStat
                      icon={Calendar}
                      value={p.activeDays}
                      label={t("profile.activeDays")}
                    />
                  </div>
                </Card>
              )}

              {/* Achievements */}
              {p.recentAchievements?.length > 0 && (
                <Card title={t("profile.achievements")} icon={Award}>
                  <div className="flex flex-wrap gap-3">
                    {p.recentAchievements.map((a) => (
                      <div
                        key={a.id}
                        title={a.name}
                        className="w-14 h-14 rounded-lg bg-paper border border-line flex items-center justify-center text-2xl"
                      >
                        {a.icon}
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Detail stats */}
              <Card title={t("profile.stats")} icon={TrendingUp}>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <DetailStat
                    icon={GraduationCap}
                    value={p.lessonsCompleted}
                    label={t("profile.lessons")}
                  />
                  <DetailStat
                    icon={BookOpen}
                    value={p.unitsCompleted}
                    label={t("profile.units")}
                  />
                  <DetailStat
                    icon={Award}
                    value={p.achievementsCount}
                    label={t("profile.achievements")}
                  />
                  <DetailStat
                    icon={Trophy}
                    value={p.longestStreak}
                    label={t("profile.longestStreak")}
                  />
                  <DetailStat
                    icon={Flame}
                    value={p.streak}
                    label={t("profile.streak")}
                  />
                  <DetailStat
                    icon={Calendar}
                    value={p.activeDays}
                    label={t("profile.activeDays")}
                  />
                </div>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function Card({ title, icon: Icon, children }) {
  return (
    <div className="bg-surface rounded-[20px] border border-line overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-line">
        <div className="text-sm font-semibold text-ink flex-1">{title}</div>
        {Icon && <Icon size={16} className="text-mute" />}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function StatCard({ icon: Icon, color, label, value }) {
  return (
    <div className="bg-surface rounded-[20px] border border-line p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={16} className={color} />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate truncate">
          {label}
        </span>
      </div>
      <div className="text-xl font-bold text-ink truncate">{value}</div>
    </div>
  );
}

function MiniStat({ icon: Icon, value, label }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 mb-0.5">
        <Icon size={14} className="text-emerald-600 shrink-0" />
        <span className="text-sm font-semibold text-ink truncate">{value}</span>
      </div>
      <div className="text-xs text-slate truncate">{label}</div>
    </div>
  );
}

function DetailStat({ icon: Icon, value, label }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
        <Icon size={18} className="text-emerald-600" />
      </div>
      <div className="min-w-0">
        <div className="text-base font-bold text-ink">{value}</div>
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate truncate">
          {label}
        </div>
      </div>
    </div>
  );
}

function Heatmap({ days }) {
  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: "repeat(15, minmax(0, 1fr))" }}
    >
      {days.map((d, i) => (
        <div
          key={i}
          title={d.date}
          className={`aspect-square rounded-sm border ${d.active ? "bg-emerald-500 border-emerald-500" : "bg-emerald-500/10 border-line"}`}
        />
      ))}
    </div>
  );
}

function fmtNum(n) {
  return (n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
