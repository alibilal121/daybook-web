import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Star,
  Flame,
  Calendar,
  GraduationCap,
  BookOpen,
  Award,
  Trophy,
  Mic,
  Settings,
  LogOut,
  ShieldCheck,
  Phone,
  Camera,
  Trash2,
  RefreshCw,
  Bell,
  Activity,
} from "lucide-react";
import api from "../../api/client";
import { useAuth } from "../../contexts/AuthContext";
import { useLocale } from "../../contexts/LocaleContext";
import AvatarUploader from "../../components/profile/AvatarUploader";
import { useCoverUpload } from "../../components/profile/useCoverUpload";
import {
  ProfileCover,
  ProfileAvatarRing,
} from "../../components/profile/ProfileParts";
import {
  DaySection,
  DaySurface,
  DayRow,
  DayLoading,
  DayError,
  useDayLabel,
} from "../../components/daybook/DaybookUI";
import { list, count } from "../../components/dashboard/todayModel";

export default function Profile() {
  const { user, logout, updateUser } = useAuth(),
    { locale } = useLocale();
  const label = useDayLabel(),
    nav = useNavigate();
  const [stats, setStats] = useState(null),
    [wins, setWins] = useState([]),
    [calendar, setCalendar] = useState([]),
    [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [refreshing, setRefreshing] = useState(false);
  const cover = useCoverUpload(user?.cover_url, (u) => updateUser?.(u));
  const ticket = useRef(0),
    loaded = useRef(false);
  const load = useCallback(async () => {
    const id = ++ticket.current;
    if (!loaded.current) setLoading(true);
    setRefreshing(true);
    const r = await Promise.allSettled(
      [
        "/learning/profile/stats",
        "/wins",
        "/learning/profile/streak-calendar?days=30",
        "/learning/profile/activity?limit=20",
      ].map((url) => api.get(url)),
    );
    if (id !== ticket.current) return;
    if (r[0].status === "fulfilled") {
      setStats(r[0].value.data);
      setError(false);
      loaded.current = true;
    } else setError(true);
    if (r[1].status === "fulfilled") setWins(list(r[1].value.data));
    if (r[2].status === "fulfilled") setCalendar(list(r[2].value.data));
    if (r[3].status === "fulfilled") setActivity(list(r[3].value.data));
    setLoading(false);
    setRefreshing(false);
  }, [locale]);
  useEffect(() => {
    load();
    return () => {
      ticket.current++;
    };
  }, [load]);
  if (loading)
    return (
      <div className="mx-auto max-w-[760px] p-4">
        <DayLoading />
      </div>
    );
  if (!stats)
    return (
      <div className="mx-auto max-w-[760px] p-4">
        <DayError onRetry={load} />
      </div>
    );
  const xp = count(stats.totalXp),
    step = xp < 1000 ? 250 : xp < 10000 ? 1000 : 5000,
    next = (Math.floor(xp / step) + 1) * step;
  const statItems = [
    [
      GraduationCap,
      "profile.lessons",
      "Lessons",
      "الدروس",
      stats.lessonsCompleted,
    ],
    [BookOpen, "profile.units", "Units", "الوحدات", stats.unitsCompleted],
    [
      BookOpen,
      "profile.wordsLearned",
      "Words learned",
      "الكلمات المتعلمة",
      stats.wordsLearned,
    ],
    [
      Award,
      "profile.achievements",
      "Achievements",
      "الإنجازات",
      stats.achievementsUnlocked,
    ],
    [
      Flame,
      "profile.longestStreak",
      "Longest streak",
      "أطول سلسلة",
      stats.longestStreak,
    ],
    [
      Calendar,
      "profile.activeDays",
      "Active days",
      "أيام النشاط",
      stats.activeDays,
    ],
  ];
  const progressLinks = [
    [
      Trophy,
      "profile.leaderboard",
      "League",
      "الدوري",
      "/gamification/leaderboard",
    ],
    [
      Award,
      "profile.achievements",
      "Achievements",
      "الإنجازات",
      "/learn/achievements",
    ],
    [
      Mic,
      "profile.myRecordings",
      "My recordings",
      "تسجيلاتي",
      "/practice/speaking/review",
    ],
  ];
  const accountLinks = [
    [Settings, "common.settings", "Settings", "الإعدادات", "/settings"],
    [
      ShieldCheck,
      "profile.twoFactorAuth",
      "Two-factor authentication",
      "المصادقة الثنائية",
      "/profile/security",
    ],
    [
      Phone,
      "profile.phoneNumber",
      "Phone number",
      "رقم الهاتف",
      "/profile/phone",
    ],
  ];
  return (
    <div className="pb-24">
      <ProfileCover key={cover.preview} url={cover.preview}>
        <button
          type="button"
          onClick={load}
          disabled={refreshing}
          aria-label={label("common.refresh", "Refresh", "تحديث")}
          className="absolute start-4 top-4 rounded-xl border border-line bg-surface/95 p-2 text-pine"
        >
          <RefreshCw
            size={18}
            className={refreshing ? "motion-safe:animate-spin" : ""}
          />
        </button>
        <div className="absolute bottom-4 end-4 z-10 flex gap-2">
          <input
            id="cover-file-input"
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={cover.uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) cover.upload(file);
            }}
          />
          <label
            htmlFor="cover-file-input"
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-surface/95 px-3 py-2 text-xs font-bold text-ink ${cover.uploading ? "pointer-events-none opacity-50" : ""}`}
          >
            <Camera size={16} />
            {cover.preview
              ? label("profile.changeCover", "Change cover", "تغيير الغلاف")
              : label("profile.uploadCover", "Upload cover", "رفع الغلاف")}
          </label>
          {cover.preview && (
            <button
              type="button"
              disabled={cover.uploading}
              onClick={cover.remove}
              aria-label={label(
                "profile.removeCover",
                "Remove cover",
                "إزالة الغلاف",
              )}
              className="rounded-xl border border-line bg-surface/95 p-2 text-danger"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </ProfileCover>
      <div className="relative mx-auto -mt-12 max-w-[760px] space-y-[18px] px-4 sm:px-6">
        <div className="flex justify-center">
          <ProfileAvatarRing>
            <AvatarUploader
              current={user?.avatar}
              name={user?.username}
              onUploaded={(u) => updateUser?.(u)}
              size="profile"
              showActions={false}
            />
          </ProfileAvatarRing>
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-ink">
            {user?.username || stats.username}
          </h1>
          {user?.email && (
            <p className="mt-1 break-all text-sm text-slate">{user.email}</p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-danger">
            {label(
              "today.refreshFailed",
              "Could not refresh. Showing your last loaded data.",
              "تعذر التحديث. نعرض آخر بيانات محملة.",
            )}
          </p>
        )}
        <DaySurface>
          <div className="grid grid-cols-3 divide-x divide-line rtl:divide-x-reverse">
            {[
              [
                Star,
                label("profile.totalXp", "Total XP", "مجموع النقاط"),
                xp.toLocaleString(locale),
              ],
              [
                Calendar,
                label("profile.joined", "Joined", "تاريخ الانضمام"),
                formatDate(stats.joinedAt, locale),
              ],
              [
                Trophy,
                label("profile.leaderboard", "League", "الدوري"),
                stats.league?.name || "—",
              ],
            ].map(([Icon, text, value]) => (
              <div key={text} className="p-3 text-center">
                <Icon size={18} className="mx-auto mb-2 text-pine" />
                <p className="truncate text-sm font-extrabold text-ink">
                  {value}
                </p>
                <p className="mt-1 text-xs text-mute">{text}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-line px-4 py-3">
            <div className="mb-2 flex justify-between text-xs text-slate">
              <span>{xp.toLocaleString(locale)} XP</span>
              <span>{next.toLocaleString(locale)} XP</span>
            </div>
            <div
              role="progressbar"
              aria-label={label("profile.totalXp", "Total XP", "مجموع النقاط")}
              aria-valuenow={xp % step}
              aria-valuemin={0}
              aria-valuemax={step}
              className="h-1.5 rounded-full bg-raised"
            >
              <div
                className="h-full rounded-full bg-pine"
                style={{ width: `${((xp % step) / step) * 100}%` }}
              />
            </div>
          </div>
        </DaySurface>
        <DaySection
          title={label(
            "profile.lifetimeStats",
            "Lifetime statistics",
            "إحصاءات إجمالية",
          )}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {statItems.map(([Icon, key, en, ar, value]) => (
              <DaySurface key={key} className="p-4">
                <Icon size={20} className="mb-3 text-pine" />
                <p className="text-2xl font-extrabold tabular-nums text-ink">
                  {count(value).toLocaleString(locale)}
                </p>
                <p className="mt-1 text-xs text-slate">{label(key, en, ar)}</p>
              </DaySurface>
            ))}
          </div>
        </DaySection>
        {calendar.length > 0 && (
          <DaySection
            title={label(
              "profile.streakHistory",
              "Streak history",
              "سجل السلسلة",
            )}
          >
            <DaySurface className="p-4">
              <div className="grid grid-cols-10 gap-2">
                {calendar.map((d) => (
                  <span
                    key={d.date}
                    title={`${d.date} · ${count(d.xp)} XP`}
                    aria-label={`${d.date}: ${count(d.xp)} XP`}
                    className={`aspect-square rounded-md ${d.active ? "bg-pine" : "bg-raised"}`}
                  />
                ))}
              </div>
            </DaySurface>
          </DaySection>
        )}
        {wins.length > 0 && (
          <DaySection
            title={label("work.recentWins", "Recent wins", "الإنجازات الأخيرة")}
          >
            <DaySurface>
              {wins.slice(0, 5).map((w) => (
                <DayRow key={w.id} icon={Trophy} label={w.text || w.body}>
                  <span className="text-xs text-mute">
                    {formatDate(w.created_at, locale)}
                  </span>
                </DayRow>
              ))}
            </DaySurface>
          </DaySection>
        )}
        {activity.length > 0 && (
          <DaySection
            title={label("profile.yourActivity", "Your activity", "نشاطك")}
          >
            <DaySurface>
              {activity.slice(0, 8).map((a, i) => (
                <DayRow
                  key={a.id ?? i}
                  icon={Activity}
                  label={
                    a.lessonTitle ||
                    a.lesson_title ||
                    label(`profile.activity.${a.type}`, "Activity", "نشاط")
                  }
                >
                  <span className="text-xs text-mute">
                    {formatDate(a.createdAt || a.created_at, locale)}
                  </span>
                </DayRow>
              ))}
            </DaySurface>
          </DaySection>
        )}
        <DaySection title={label("nav.progress", "Progress", "التقدم")}>
          <DaySurface>
            {progressLinks.map(([Icon, key, en, ar, to]) => (
              <DayRow key={to} icon={Icon} label={label(key, en, ar)} to={to} />
            ))}
          </DaySurface>
        </DaySection>
        <DaySection title={label("profile.account", "Account", "الحساب")}>
          <DaySurface>
            {accountLinks.map(([Icon, key, en, ar, to]) => (
              <DayRow key={to} icon={Icon} label={label(key, en, ar)} to={to} />
            ))}
          </DaySurface>
        </DaySection>
        <DaySurface>
          <button
            type="button"
            onClick={() => {
              if (
                !confirm(
                  label(
                    "profile.signOutConfirm",
                    "Sign out?",
                    "هل تريد تسجيل الخروج؟",
                  ),
                )
              )
                return;
              logout();
              nav("/login", { replace: true });
            }}
            className="flex w-full items-center gap-3 p-4 text-start font-bold text-danger hover:bg-danger/5"
          >
            <LogOut size={20} />
            {label("nav.signout", "Sign out", "تسجيل الخروج")}
          </button>
        </DaySurface>
        {"Notification" in window && Notification.permission === "default" && (
          <DaySurface>
            <button
              type="button"
              onClick={async () => {
                try {
                  const { registerAndGetToken } = await import(
                    "../../lib/push/firebase"
                  );
                  const token = await registerAndGetToken();
                  if (!token) return;
                  await api.post("/learning/push/register", {
                    token,
                    platform: "web",
                  });
                  localStorage.setItem("daybook:fcm:registered", "yes");
                  toast.success(
                    label(
                      "auto.notifications_enabled",
                      "Notifications enabled",
                      "تم تفعيل الإشعارات",
                    ),
                  );
                } catch {
                  toast.error(
                    label(
                      "auto.failed_to_enable_notifications",
                      "Could not enable notifications",
                      "تعذر تفعيل الإشعارات",
                    ),
                  );
                }
              }}
              className="flex w-full items-center gap-3 p-4 text-start font-bold text-pine"
            >
              <Bell size={20} />
              {label(
                "auto.enable_notifications",
                "Enable notifications",
                "تفعيل الإشعارات",
              )}
            </button>
          </DaySurface>
        )}
      </div>
    </div>
  );
}
function formatDate(value, locale) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}
