import { DayError } from "../daybook/DaybookUI";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Pill, Droplets, Footprints, Moon, Check } from "lucide-react";
import api from "../../api/client";

import { useLocale } from "../../contexts/LocaleContext";
const MEDS = [
  { key: "magnesium", labelKey: "body.medMagnesium", timeKey: "body.timeAM" },
  { key: "vitaminD", labelKey: "body.medVitaminD", timeKey: "body.timeAM" },
  {
    key: "multivitamin",
    labelKey: "body.medMultivitamin",
    timeKey: "body.timeLunch",
  },
  {
    key: "melatonin",
    labelKey: "body.medMelatonin",
    timeKey: "body.timeNight",
  },
];

export default function BodyTab() {
  const { t } = useLocale();
  const [meds, setMeds] = useState({});
  const [water, setWater] = useState(0);
  const [steps, setSteps] = useState(0);
  const [hoursSlept, setHoursSlept] = useState("");
  const [sleepQuality, setSleepQuality] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setError(false);
    api
      .get("/settings")
      .then((r) => {
        const s = r.data || {};
        setMeds(s.meds || {});
        setWater(s.water || 0);
        setSteps(s.steps || 0);
        setHoursSlept(s.hoursSlept || "");
        setSleepQuality(s.sleepQuality || 0);
      })
      .catch(() => setError(true))
      .finally(() => setLoaded(true));
  }, [reload]);

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all([
        api.post("/settings", { key: "meds", value: meds }),
        api.post("/settings", { key: "water", value: water }),
        api.post("/settings", { key: "steps", value: steps }),
        api.post("/settings", { key: "hoursSlept", value: hoursSlept }),
        api.post("/settings", { key: "sleepQuality", value: sleepQuality }),
      ]);
      toast.success(t("auto.saved"));
    } catch {
      toast.error(t("auto.failed_to_save"));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-40 bg-surface rounded-[20px] border border-line animate-pulse"
          />
        ))}
      </div>
    );
  }

  const waterPct = Math.min(100, (water / 5) * 100);
  const stepsPct = Math.min(100, (steps / 8000) * 100);
  if (error) return <DayError onRetry={() => setReload((n) => n + 1)} />;

  const medsDone = MEDS.filter((m) => meds[m.key]).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Medications */}
      <Card
        icon={<Pill size={18} className="text-pine" />}
        title={t("auto.medications")}
        subtitle={`${medsDone} ${t("body.of")} ${MEDS.length} ${t("body.taken")}`}
      >
        <div className="space-y-1">
          {MEDS.map((m) => {
            const on = !!meds[m.key];
            return (
              <button
                key={m.key}
                onClick={() => setMeds({ ...meds, [m.key]: !on })}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all ${
                  on
                    ? "border-emerald-200 bg-pine/10"
                    : "border-line bg-surface hover:bg-paper"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition shrink-0 ${
                    on ? "bg-emerald-600 border-emerald-600" : "border-zinc-300"
                  }`}
                >
                  {on && (
                    <Check size={12} strokeWidth={3} className="text-white" />
                  )}
                </div>
                <div className="flex-1 text-start">
                  <div
                    className={`text-sm font-medium ${on ? "text-emerald-900 line-through" : "text-ink"}`}
                  >
                    {t(m.labelKey)}
                  </div>
                </div>
                <span className="text-[10px] font-medium text-mute uppercase tracking-wide">
                  {t(m.timeKey)}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Water */}
      <Card
        icon={<Droplets size={18} className="text-sky-500" />}
        title={t("auto.water")}
        subtitle={`${water} / 5 ${t("body.glasses")}`}
      >
        <div className="grid grid-cols-5 gap-2 mb-4">
          {[0, 1, 2, 3, 4].map((i) => {
            const on = i < water;
            return (
              <button
                key={i}
                aria-label={`${i + 1} ${t("body.glasses")}`}
                aria-pressed={on}
                onClick={() => setWater(i + 1 === water ? i : i + 1)}
                className={`h-16 rounded-[20px] border-2 flex items-center justify-center transition-all ${
                  on
                    ? "border-sky-300 bg-sky-50"
                    : "border-line bg-surface hover:bg-paper"
                }`}
              >
                <Droplets
                  size={22}
                  className={on ? "text-sky-500 fill-sky-500" : "text-mute"}
                  strokeWidth={on ? 2 : 1.75}
                />
              </button>
            );
          })}
        </div>
        <div className="h-2 bg-raised rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-500 transition-all duration-500 rounded-full"
            style={{ width: `${waterPct}%` }}
          />
        </div>
      </Card>

      {/* Steps */}
      <Card
        icon={<Footprints size={18} className="text-violet-600" />}
        title={t("auto.movement")}
        subtitle={`${steps.toLocaleString()} / 8,000 ${t("body.steps")}`}
      >
        <div className="flex items-baseline gap-2 mb-4">
          <input
            type="number"
            min={0}
            aria-label={t("body.steps")}
            value={steps || ""}
            onChange={(e) => setSteps(+e.target.value || 0)}
            placeholder="0"
            className="w-32 px-4 py-3 rounded-lg border border-line text-2xl font-semibold tracking-tight text-ink tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <span className="text-sm text-slate font-medium">
            {t("body.steps")}
          </span>
        </div>
        <div className="h-2 bg-raised rounded-full overflow-hidden">
          <div
            className="h-full bg-violet-600 transition-all duration-500 rounded-full"
            style={{ width: `${stepsPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between mt-2 text-xs font-medium text-slate">
          <span>0</span>
          <span className="tabular-nums">{Math.round(stepsPct)}%</span>
          <span>8,000</span>
        </div>
      </Card>

      {/* Sleep */}
      <Card
        icon={<Moon size={18} className="text-indigo-600" />}
        title={t("auto.sleep")}
        subtitle={t("auto.last_night")}
      >
        <div className="flex items-baseline gap-2 mb-4">
          <input
            type="number"
            step="0.5"
            min="0"
            max="24"
            aria-label={t("auto.sleep")}
            value={hoursSlept}
            onChange={(e) => setHoursSlept(e.target.value)}
            placeholder="0"
            className="w-32 px-4 py-3 rounded-lg border border-line text-2xl font-semibold tracking-tight text-ink tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <span className="text-sm text-slate font-medium">
            {t("body.hours")}
          </span>
        </div>
        <div className="text-xs font-medium text-slate mb-2">
          {t("auto.quality")}
        </div>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              onClick={() => setSleepQuality(i)}
              className={`flex-1 h-9 rounded-lg border-2 text-sm font-semibold transition-all ${
                sleepQuality >= i
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-line bg-surface text-mute"
              }`}
            >
              {i}
            </button>
          ))}
        </div>
      </Card>

      {/* Save button — full width below */}
      <div className="lg:col-span-2">
        <button
          onClick={save}
          disabled={saving}
          className="w-full h-12 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-60"
        >
          {saving ? t("settings.saving") : t("body.saveHealthLog")}
        </button>
      </div>
    </div>
  );
}

function Card({ icon, title, subtitle, children }) {
  return (
    <div className="bg-surface rounded-[20px] border border-line p-5">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <h3 className="text-sm font-semibold tracking-tight text-ink">
          {title}
        </h3>
      </div>
      {subtitle && (
        <div className="text-xs text-slate font-medium mb-4">{subtitle}</div>
      )}
      {children}
    </div>
  );
}
