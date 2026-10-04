import { DayError } from "../daybook/DaybookUI";
import { useEffect, useState } from "react";
import { useLocale } from "../../contexts/LocaleContext";
import {
  Star,
  Flame,
  GraduationCap,
  BookOpen,
  Trophy,
  Target,
} from "lucide-react";
import api from "../../api/client";

export default function LedgerTab() {
  const { t } = useLocale();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError(false);
    api
      .get("/learning/profile/stats")
      .then((r) => setStats(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [reload]);

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="h-28 bg-surface rounded-[20px] border border-line animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (error) return <DayError onRetry={() => setReload((n) => n + 1)} />;
  const s = stats || {};

  return (
    <div className="space-y-6">
      {/* Top row — big stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <BigStat
          icon={<Star size={20} className="text-amber-500" />}
          label={t("profile.totalXp")}
          value={(s.totalXp || 0).toLocaleString()}
        />
        <BigStat
          icon={<Flame size={20} className="text-orange-500" />}
          label={t("ledger.currentStreak")}
          value={t(s.streak === 1 ? "common.dayCount" : "common.daysCount", {
            n: s.streak || 0,
          })}
        />
        <BigStat
          icon={<Trophy size={20} className="text-amber-600" />}
          label={t("profile.longestStreak")}
          value={s.longestStreak || 0}
        />
        <BigStat
          icon={<Target size={20} className="text-pine" />}
          label={t("profile.activeDays")}
          value={s.activeDays || 0}
        />
      </div>

      {/* Breakdown */}
      <div className="bg-surface rounded-[20px] border border-line">
        <div className="px-5 py-4 border-b border-line">
          <h3 className="text-sm font-semibold tracking-tight text-ink">
            {t("auto.activity_breakdown")}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
          <div className="p-5 space-y-4">
            <Row
              icon={<GraduationCap size={16} className="text-pine" />}
              label={t("ledger.lessonsCompleted")}
              value={s.lessonsCompleted || 0}
            />
            <Row
              icon={<BookOpen size={16} className="text-pine" />}
              label={t("ledger.unitsCompleted")}
              value={s.unitsCompleted || 0}
            />
          </div>
          <div className="p-5 space-y-4">
            <Row
              icon={<Star size={16} className="text-amber-500" />}
              label={t("profile.wordsLearned")}
              value={s.wordsLearned || 0}
            />
            <Row
              icon={<Trophy size={16} className="text-amber-600" />}
              label={t("ledger.achievementsUnlocked")}
              value={s.achievementsUnlocked || 0}
            />
          </div>
        </div>
      </div>

      {/* League */}
      {s.league?.name && (
        <div className="bg-gradient-to-br from-amber-400 to-amber-500 rounded-[20px] p-6 text-white">
          <div className="flex items-center gap-3">
            <Trophy size={28} />
            <div>
              <div className="text-xs font-medium uppercase tracking-wider opacity-80">
                {t("auto.current_league")}
              </div>
              <div className="text-xl font-semibold tracking-tight">
                {s.league.name}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BigStat({ icon, label, value }) {
  return (
    <div className="bg-surface rounded-[20px] border border-line p-4">
      <div className="w-9 h-9 rounded-lg bg-paper flex items-center justify-center mb-3">
        {icon}
      </div>
      <div className="text-2xl font-semibold tracking-tight text-ink tabular-nums leading-none">
        {value}
      </div>
      <div className="text-[11px] font-medium tracking-wide uppercase text-mute mt-2">
        {label}
      </div>
    </div>
  );
}

function Row({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        {icon}
        <span className="text-sm text-slate">{label}</span>
      </div>
      <span className="text-base font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </span>
    </div>
  );
}
