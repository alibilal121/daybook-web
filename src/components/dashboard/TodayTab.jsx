import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Flame,
  Gem,
  Heart,
  BookOpen,
  GraduationCap,
  ChevronRight,
  RefreshCw,
  Droplets,
  Footprints,
  Pill,
  Target,
  Trophy,
  RotateCcw,
  CircleAlert,
  Mic,
  Shuffle,
  Radio,
  Compass,
  Users,
  MessageCircle,
  Sparkles,
  Ear,
  Flag,
  Drama,
  Dumbbell,
} from "lucide-react";
import { toast } from "react-toastify";
import api from "../../api/client";
import { useLocale } from "../../contexts/LocaleContext";
import { useAuth } from "../../contexts/AuthContext";
import {
  DaySection,
  DaySurface,
  DayRow,
  DayLoading,
  DayError,
  useDayLabel,
} from "../daybook/DaybookUI";
import StreakWagerCard from "../gamification/StreakWagerCard";
import StreakRepairBanner from "../gamification/StreakRepairBanner";
import {
  list,
  count,
  normalizeGoal,
  nextLessons,
  questProgress,
  weakestSkill,
  adventureProgress,
  leagueSummary,
} from "./todayModel";

const optionalEndpoints = {
  quests: "/learning/gamification/quests",
  words: "/learning/review/due?limit=200",
  mistakes: "/learning/practice/mistakes",
  curriculum: "/school/me/curriculum",
  schoolReview: "/school/review/count",
  mastery: "/school/me/mastery",
  settings: "/settings",
  league: "/learning/league",
  world: "/adventure/world-tree",
  books: "/marketplace/my-purchases",
  prefs: "/user/prefs",
};
export default function TodayTab() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const label = useDayLabel();
  const [data, setData] = useState(null),
    [extras, setExtras] = useState({});
  const [school, setSchool] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false),
    [waterSaving, setWaterSaving] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false),
    [goalSaving, setGoalSaving] = useState(false);
  const request = useRef(0),
    loaded = useRef(false);
  const load = useCallback(async () => {
    const ticket = ++request.current;
    if (!loaded.current) setLoading(true);
    setRefreshing(true);
    const results = await Promise.allSettled([
      api.get("/home-summary", { params: { lang: locale } }),
      api.get("/school/continue-lesson", { params: { lang: locale } }),
      ...Object.values(optionalEndpoints).map((url) =>
        api.get(url, { params: { lang: locale } }),
      ),
    ]);
    if (ticket !== request.current) return;
    if (results[0].status === "fulfilled") {
      setData(results[0].value.data);
      loaded.current = true;
      setError(false);
    } else {
      setError(true);
    }
    if (results[1].status === "fulfilled") setSchool(results[1].value.data);
    const next = {};
    Object.keys(optionalEndpoints).forEach((key, i) => {
      if (results[i + 2].status === "fulfilled")
        next[key] = results[i + 2].value.data;
    });
    setExtras((previous) =>
      results[0].status === "rejected" ? { ...previous, ...next } : next,
    );
    setLoading(false);
    setRefreshing(false);
  }, [locale]);
  useEffect(() => {
    loaded.current = false;
    setData(null);
    setSchool(null);
    setExtras({});
    load();
    return () => {
      request.current++;
    };
  }, [load]);
  const addWater = async () => {
    if (waterSaving || count(extras.settings?.water) >= 5) return;
    const previous = count(extras.settings?.water);
    setWaterSaving(true);
    setExtras((v) => ({
      ...v,
      settings: { ...v.settings, water: previous + 1 },
    }));
    try {
      await api.post("/settings", { key: "water", value: previous + 1 });
    } catch {
      setExtras((v) => ({
        ...v,
        settings: { ...v.settings, water: previous },
      }));
      toast.error(label("auto.failed_to_save", "Could not save", "تعذر الحفظ"));
    } finally {
      setWaterSaving(false);
    }
  };
  const saveGoal = async (minutes) => {
    setGoalSaving(true);
    try {
      await api.post("/user/prefs/daily-goal", { minutes });
      setEditingGoal(false);
      await load();
    } catch {
      toast.error(
        label(
          "auto.could_not_save_try_again",
          "Could not save. Try again.",
          "تعذر الحفظ. حاول مجدداً.",
        ),
      );
    } finally {
      setGoalSaving(false);
    }
  };
  if (loading) return <DayLoading />;
  if (!data) return <DayError onRetry={load} />;
  const p = data.progress || {},
    goal = normalizeGoal(data.goal),
    next = nextLessons(data.continueLesson, school);
  const quests = list(extras.quests, "quests"),
    words = list(extras.words, "cards").length,
    mistakes = list(extras.mistakes, "mistakes").length;
  const schoolDue = extras.curriculum?.grade_id
    ? count(extras.schoolReview?.due)
    : 0;
  const weakest = weakestSkill(extras.mastery),
    league = extras.league;
  const leagueState = leagueSummary(league || {});
  const books = list(extras.books, "books").length
    ? list(extras.books, "books")
    : list(extras.books, "purchases");
  const adventure = adventureProgress(extras.world),
    settings = extras.settings;
  const picks = [
    [Ear, "nav.hearIt", "Hear it", "اسمعها", "/learn/hear-it"],
    [Shuffle, "page.match", "Match", "المطابقة", "/practice/match"],
    [Radio, "page.radio", "Radio", "الراديو", "/practice/radio"],
    [Mic, "page.speaking", "Speaking", "التحدث", "/practice/speaking"],
    [Flag, "nav.challenges", "Challenges", "التحديات", "/practice/quests"],
  ];
  const now = new Date(),
    dayOfYear = Math.floor(
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.UTC(now.getFullYear(), 0, 1)) /
        86400000,
    );
  const [PickIcon, pickKey, pickEn, pickAr, pickTo] =
    picks[dayOfYear % picks.length];
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? label("today.goodMorning", "Good morning", "صباح الخير")
      : hour < 18
        ? label("today.goodAfternoon", "Good afternoon", "طاب يومك")
        : label("today.goodEvening", "Good evening", "مساء الخير");
  const viewAll = label("home.viewAll", "View all", "عرض الكل");
  return (
    <div className="mx-auto max-w-[760px] space-y-[18px]">
      <header className="flex items-start justify-between gap-3 px-1">
        <div>
          <p className="text-xs font-semibold text-mute">
            {new Date().toLocaleDateString(locale, { dateStyle: "full" })}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-ink">
            {greeting}
            {user?.username &&
              `${locale === "ar" ? "،" : ","} ${user.username.trim().split(/\s+/)[0]}`}
          </h1>
          <div className="mt-3 flex flex-wrap gap-2">
            <PillStat
              icon={Flame}
              value={count(p.streak)}
              label={label("profile.streak", "Streak", "السلسلة")}
            />
            <PillStat
              icon={Gem}
              value={count(p.gems)}
              label={label("profile.gems", "Gems", "الجواهر")}
            />
            <PillStat
              icon={Heart}
              value={`${count(p.hearts)}/${p.hearts_max ?? 5}`}
              label={label("profile.hearts", "Hearts", "القلوب")}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={refreshing}
          aria-label={label("common.refresh", "Refresh", "تحديث")}
          className="rounded-xl border border-line bg-surface p-2.5 text-pine disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={refreshing ? "motion-safe:animate-spin" : ""}
          />
        </button>
      </header>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {label(
            "today.refreshFailed",
            "Could not refresh. Showing your last loaded day.",
            "تعذر التحديث. نعرض آخر بيانات محملة.",
          )}
        </p>
      )}
      <StreakRepairBanner />
      <StreakWagerCard />
      {next.length ? (
        <section className="space-y-2.5">
          {next.map((lesson, i) => (
            <NextLesson
              key={lesson.to}
              lesson={lesson}
              primary={i === 0}
              label={label}
            />
          ))}
        </section>
      ) : (
        <Link
          to="/learn"
          className="flex items-center gap-4 rounded-[22px] bg-pine p-5 text-surface"
        >
          <BookOpen size={28} />
          <div className="flex-1">
            <p className="text-xs opacity-80">
              {label("auto.get_started", "Get started", "ابدأ الآن")}
            </p>
            <h2 className="font-extrabold">
              {label(
                "auto.start_your_first_lesson",
                "Start your first lesson",
                "ابدأ درسك الأول",
              )}
            </h2>
          </div>
          <ChevronRight className="rtl:rotate-180" />
        </Link>
      )}
      <DaySection title={label("today.today", "Today", "اليوم")}>
        <DaySurface>
          <button
            type="button"
            onClick={() => setEditingGoal((v) => !v)}
            className="flex w-full items-center gap-4 p-4 text-start hover:bg-raised"
          >
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[5px] border-pine/20 font-extrabold text-pine"
              style={{
                background: `conic-gradient(rgb(var(--c-pine) / .12) ${goal.target ? Math.min(100, (goal.done / goal.target) * 100) : 0}%, transparent 0)`,
              }}
            >
              {goal.done}/{goal.target}
            </span>
            <span className="flex-1">
              <span className="block font-extrabold text-ink">
                {label("auto.todays_goal", "Today's goal", "هدف اليوم")}
              </span>
              <span className="text-xs text-slate">
                {count(extras.prefs?.dailyGoalMinutes) || 10}{" "}
                {label("today.minutesPerDay", "minutes / day", "دقائق يومياً")}
              </span>
            </span>
            <Target size={20} className="text-pine" />
          </button>
          {editingGoal && (
            <fieldset className="border-t border-line p-4">
              <legend className="text-sm font-bold text-ink">
                {label(
                  "today.chooseGoal",
                  "Choose your daily goal",
                  "اختر هدفك اليومي",
                )}
              </legend>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 20, 30].map((minutes) => (
                  <button
                    type="button"
                    key={minutes}
                    disabled={goalSaving}
                    onClick={() => saveGoal(minutes)}
                    aria-pressed={extras.prefs?.dailyGoalMinutes === minutes}
                    className="rounded-xl border border-line px-3 py-2 text-sm font-bold text-pine hover:bg-raised disabled:opacity-50"
                  >
                    {minutes} {label("today.minutes", "min", "دقيقة")}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {quests.length > 0 && (
            <div className="border-t border-line">
              <DayRow
                icon={Target}
                label={label(
                  "auto.daily_quests",
                  "Daily quests",
                  "المهام اليومية",
                )}
                to="/gamification/quests"
                value={`${quests.filter((q) => questProgress(q).completed).length}/${quests.length}`}
              />
              {quests.slice(0, 3).map((q) => {
                const x = questProgress(q);
                return (
                  <div key={q.id} className="px-4 pb-3">
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate text-slate">{q.title}</span>
                      <span className="tabular-nums text-pine">
                        {x.done}/{x.target}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={q.title}
                      aria-valuenow={Math.round(x.percent)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-1.5 overflow-hidden rounded-full bg-raised"
                    >
                      <div
                        className="h-full rounded-full bg-pine"
                        style={{ width: `${x.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DaySurface>
      </DaySection>
      {words + schoolDue + mistakes > 0 && (
        <DaySection
          title={label("today.reviewDue", "Due for review", "حان وقت المراجعة")}
          to="/review"
          action={label("today.reviewAll", "Review all", "مراجعة الكل")}
        >
          <DaySurface>
            {words > 0 && (
              <DayRow
                icon={BookOpen}
                label={label("review.words", "Words", "الكلمات")}
                value={words}
                to="/review"
              />
            )}
            {schoolDue > 0 && (
              <DayRow
                icon={GraduationCap}
                label={label(
                  "review.school",
                  "School skills",
                  "المهارات المدرسية",
                )}
                value={schoolDue}
                to="/review?tab=school"
              />
            )}
            {mistakes > 0 && (
              <DayRow
                icon={CircleAlert}
                label={label("page.mistakes", "Mistakes", "الأخطاء")}
                value={mistakes}
                to="/review?tab=mistakes"
              />
            )}
          </DaySurface>
        </DaySection>
      )}
      {extras.curriculum?.grade_id && (
        <DaySection
          title={label("today.examPrep", "Exam prep", "الاستعداد للاختبار")}
        >
          <DaySurface>
            <DayRow
              icon={GraduationCap}
              label={label(
                "page.mockExams",
                "Mock exams",
                "الاختبارات التجريبية",
              )}
              to="/school/mock-exams"
            />
            {weakest && (
              <DayRow
                icon={Target}
                label={
                  weakest.title ||
                  weakest.name ||
                  label("today.focusNext", "Focus next", "ركز على التالي")
                }
                value={`${Math.round(Math.min(1, count(weakest.score)) * 100)}%`}
                to="/school/mastery"
              />
            )}
          </DaySurface>
        </DaySection>
      )}
      {settings && (
        <DaySection
          title={label("today.yourDay", "Your day", "يومك")}
          to="/body"
          action={viewAll}
        >
          <DaySurface>
            <div className="grid grid-cols-3 gap-2 p-4">
              <SmallStat
                icon={Droplets}
                label={label("body.water", "Water", "الماء")}
                value={`${count(settings.water)}/5`}
              >
                <button
                  type="button"
                  onClick={addWater}
                  disabled={waterSaving || count(settings.water) >= 5}
                  aria-label={label(
                    "today.addWater",
                    "Add one glass of water",
                    "أضف كوب ماء",
                  )}
                  className="mt-2 rounded-lg bg-pine/10 px-3 py-1 font-bold text-pine disabled:opacity-40"
                >
                  +1
                </button>
              </SmallStat>
              <SmallStat
                icon={Footprints}
                label={label("body.steps", "Steps", "الخطوات")}
                value={count(settings.steps).toLocaleString(locale)}
              />
              <SmallStat
                icon={Pill}
                label={label("body.medications", "Medications", "الأدوية")}
                value={`${["magnesium", "vitaminD", "multivitamin", "melatonin"].filter((k) => settings.meds?.[k] === true).length}/4`}
              />
            </div>
            {settings.tomorrow_priority && (
              <DayRow
                icon={Target}
                label={settings.tomorrow_priority}
                to="/work"
              />
            )}
          </DaySurface>
        </DaySection>
      )}
      {list(league?.standings).length > 0 && (
        <DaySection
          title={label("profile.leaderboard", "League", "الدوري")}
          to="/gamification/leaderboard"
          action={viewAll}
        >
          <DaySurface>
            <DayRow
              icon={Trophy}
              label={league.league}
              value={`#${count(league.myRank)}`}
              to="/gamification/leaderboard"
            >
              <span className="text-xs text-slate">
                {count(league.weeklyXp).toLocaleString(locale)} XP ·{" "}
                {leagueState.status === "promotion"
                  ? label(
                      "today.promotionZone",
                      "Promotion zone",
                      "منطقة الترقية",
                    )
                  : leagueState.status === "demotion"
                    ? label("today.demotionZone", "Danger zone", "منطقة الخطر")
                    : label("today.safeZone", "Keep going", "واصل التقدم")}
              </span>
            </DayRow>
            {leagueState.gap > 0 && (
              <p className="mx-4 mb-4 rounded-xl bg-raised p-3 text-xs text-slate">
                {label(
                  "today.xpToPass",
                  "XP to pass the next person",
                  "نقاط لتجاوز المتعلم التالي",
                )}
                : <b className="text-pine">{leagueState.gap} XP</b>
              </p>
            )}
          </DaySurface>
        </DaySection>
      )}
      <DaySection title={label("auto.jump_to", "Explore", "استكشف")}>
        <DaySurface>
          <Link
            to={pickTo}
            className="flex items-center gap-3 border-b border-line p-4 hover:bg-raised"
          >
            <span className="rounded-xl bg-pine/10 p-3 text-pine">
              <PickIcon size={24} />
            </span>
            <span className="flex-1">
              <span className="block text-xs font-bold text-pine">
                {label("today.tryToday", "Try today", "جرب اليوم")}
              </span>
              <span className="font-extrabold text-ink">
                {label(pickKey, pickEn, pickAr)}
              </span>
            </span>
            <ChevronRight size={18} className="text-mute rtl:rotate-180" />
          </Link>
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
            {[
              [Dumbbell, "page.practice", "Practice", "التدريب", "/practice"],
              [
                Drama,
                "page.roleplay",
                "Roleplay",
                "تمثيل الأدوار",
                "/practice/roleplay",
              ],
              [BookOpen, "page.stories", "Stories", "القصص", "/learn/stories"],
              [Users, "page.friends", "Friends", "الأصدقاء", "/social/friends"],
            ].map(([Icon, k, en, ar, to]) => (
              <Link
                key={to}
                to={to}
                className="rounded-[18px] bg-raised p-4 text-center hover:bg-pine/10"
              >
                <Icon size={24} className="mx-auto mb-2 text-pine" />
                <span className="text-sm font-bold text-ink">
                  {label(k, en, ar)}
                </span>
                {to === "/social/friends" &&
                  count(data.pendingRequests) > 0 && (
                    <span className="ms-1 text-xs text-pine">
                      {count(data.pendingRequests)}
                    </span>
                  )}
              </Link>
            ))}
          </div>
        </DaySurface>
      </DaySection>
      {(adventure.total > 0 || books.length > 0) && (
        <DaySection
          title={label(
            "today.keepExploring",
            "Keep exploring",
            "واصل الاستكشاف",
          )}
        >
          <DaySurface>
            {adventure.total > 0 && (
              <DayRow
                icon={Compass}
                label={label("nav.adventure", "Adventure", "المغامرة")}
                value={`${adventure.passed}/${adventure.total}`}
                to="/adventure"
              />
            )}
            {books.slice(0, 6).map((b) => (
              <DayRow
                key={b.id || b.book_id}
                icon={BookOpen}
                label={
                  (locale === "ar" ? b.title_ar : b.title_en) ||
                  b.title ||
                  b.title_en ||
                  b.title_ar
                }
                to={`/school/books/${encodeURIComponent(b.id || b.book_id)}`}
              />
            ))}
          </DaySurface>
        </DaySection>
      )}
      {list(data.feed).length > 0 && (
        <DaySection
          title={label(
            "today.friendsActivity",
            "Friends' activity",
            "نشاط الأصدقاء",
          )}
          to="/social/feed"
          action={viewAll}
        >
          <DaySurface>
            {data.feed.slice(0, 5).map((f) => (
              <DayRow
                key={f.id}
                icon={Sparkles}
                label={f.title}
                to={f.userId ? `/u/${f.userId}` : "/social/feed"}
              >
                <span className="text-xs text-slate">
                  {f.username} · {f.subtitle}
                </span>
              </DayRow>
            ))}
          </DaySurface>
        </DaySection>
      )}
      {list(data.chats).length > 0 && (
        <DaySection
          title={label(
            "auto.recent_chats",
            "Recent chats",
            "المحادثات الأخيرة",
          )}
          to="/chat"
          action={viewAll}
        >
          <DaySurface>
            {data.chats.map((c) => (
              <DayRow
                key={c.id}
                icon={MessageCircle}
                label={c.title}
                to={`/chat/${c.id}`}
              >
                <span className="block truncate text-xs text-slate">
                  {c.lastMessagePreview}
                </span>
              </DayRow>
            ))}
          </DaySurface>
        </DaySection>
      )}
    </div>
  );
}
function PillStat({ icon: Icon, value, label }) {
  return (
    <span
      title={label}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-bold text-ink"
    >
      <Icon size={16} className="text-pine" aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      {value}
    </span>
  );
}
function SmallStat({ icon: Icon, label, value, children }) {
  return (
    <div className="rounded-xl bg-raised p-3 text-center">
      <Icon size={22} className="mx-auto mb-2 text-pine" aria-hidden="true" />
      <p className="text-lg font-extrabold tabular-nums text-ink">{value}</p>
      <p className="text-xs text-slate">{label}</p>
      {children}
    </div>
  );
}
function NextLesson({ lesson, primary, label }) {
  const Icon = lesson.kind === "school" ? GraduationCap : BookOpen;
  return (
    <Link
      to={lesson.to}
      className={`flex items-center gap-4 rounded-[22px] p-5 text-start transition ${primary ? "bg-pine text-surface hover:opacity-95" : "border border-line bg-surface text-ink hover:bg-raised"}`}
    >
      <Icon size={primary ? 28 : 22} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold opacity-80">
          {lesson.kind === "school"
            ? label(
                "today.continueSchool",
                "Continue school",
                "تابع دروس المدرسة",
              )
            : label("today.continue", "Continue", "تابع")}
        </p>
        <h2 className="mt-1 truncate font-extrabold">{lesson.lesson_title}</h2>
        <p className="mt-1 truncate text-xs opacity-80">
          {lesson.course_name || lesson.subject_name} · {lesson.unit_title}
        </p>
      </div>
      <ChevronRight size={20} className="shrink-0 rtl:rotate-180" />
    </Link>
  );
}
