import { DayError, DayLoading } from "../daybook/DaybookUI";
import { useEffect, useState } from "react";
import { useLocale } from "../../contexts/LocaleContext";
import { toast } from "react-toastify";
import { Plus, Target, Sparkles, Trash2 } from "lucide-react";
import api from "../../api/client";

export default function WorkTab() {
  const { t } = useLocale();
  const [error, setError] = useState(false);
  const [wins, setWins] = useState([]);
  const [newWin, setNewWin] = useState("");
  const [tomorrow, setTomorrow] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      const [winsRes, settingsRes] = await Promise.all([
        api.get("/wins"),
        api.get("/settings"),
      ]);
      setWins(winsRes.data || []);
      setTomorrow(settingsRes.data?.tomorrow_priority || "");
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addWin = async (e) => {
    e.preventDefault();
    if (!newWin.trim()) return;
    try {
      await api.post("/wins", { text: newWin.trim() });
      setNewWin("");
      toast.success(t("work.winLogged"));
      const r = await api.get("/wins");
      setWins(r.data || []);
    } catch {
      toast.error(t("work.winFailed"));
    }
  };

  const deleteWin = async (id) => {
    if (!confirm(t("work.deleteConfirm"))) return;
    try {
      await api.delete(`/wins/${id}`);
      setWins(wins.filter((w) => w.id !== id));
    } catch {
      toast.error(t("work.deleteFailed"));
    }
  };

  const savePriority = async () => {
    setSaving(true);
    try {
      await api.post("/settings", {
        key: "tomorrow_priority",
        value: tomorrow,
      });
      toast.success(t("work.prioritySaved"));
    } catch {
      toast.error(t("work.priorityFailed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DayLoading />;
  if (error) return <DayError onRetry={load} />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Why card */}
      <div className="lg:col-span-2 bg-emerald-600 rounded-[20px] p-6 text-white">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} />
          <span className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
            {t("auto.why_im_here")}
          </span>
        </div>
        <p className="text-[17px] leading-relaxed font-medium max-w-2xl">
          {t("work.whyBody")}
        </p>
      </div>

      {/* Log a win */}
      <div className="bg-surface rounded-[20px] border border-line p-5">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles size={16} className="text-amber-500" />
          <h3 className="text-sm font-semibold tracking-tight text-ink">
            {t("auto.log_a_small_win")}
          </h3>
        </div>
        <p className="text-xs text-slate font-medium mb-4">
          {t("auto.small_moments_add_up")}
        </p>

        <form onSubmit={addWin} className="flex gap-2">
          <input
            type="text"
            aria-label={t("work.whatWentWell")}
            value={newWin}
            onChange={(e) => setNewWin(e.target.value)}
            placeholder={t("work.whatWentWell")}
            className="flex-1 h-11 px-4 rounded-lg border border-line text-sm text-ink placeholder:text-mute focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <button
            type="submit"
            aria-label={t("work.logWin")}
            disabled={!newWin.trim()}
            className="px-4 h-11 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition disabled:opacity-40 disabled:pointer-events-none shrink-0"
          >
            <Plus size={18} strokeWidth={2.2} />
          </button>
        </form>
      </div>

      {/* Tomorrow's priority */}
      <div className="bg-surface rounded-[20px] border border-line p-5">
        <div className="flex items-center gap-2 mb-1">
          <Target size={16} className="text-pine" />
          <h3 className="text-sm font-semibold tracking-tight text-ink">
            {t("auto.tomorrows_one_priority")}
          </h3>
        </div>
        <p className="text-xs text-slate font-medium mb-4">
          {t("auto.focus_on_what_matters_most")}
        </p>

        <input
          type="text"
          aria-label={t("work.tomorrowPriority")}
          value={tomorrow}
          onChange={(e) => setTomorrow(e.target.value)}
          placeholder={t("work.whatMattersTomorrow")}
          className="w-full h-11 px-4 mb-3 rounded-lg border border-line text-sm text-ink placeholder:text-mute focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
        <button
          onClick={savePriority}
          disabled={saving}
          className="w-full h-11 rounded-lg border border-line text-slate text-sm font-medium hover:bg-paper transition disabled:opacity-50"
        >
          {saving ? t("work.saving") : t("work.savePriority")}
        </button>
      </div>

      {/* Recent wins */}
      <div className="lg:col-span-2 bg-surface rounded-[20px] border border-line">
        <div className="px-5 py-4 border-b border-line flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-tight text-ink">
            {t("auto.recent_wins")}
          </h3>
          <span className="text-xs font-medium text-mute tabular-nums">
            {wins.length}
          </span>
        </div>

        {loading ? (
          <div className="p-5 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-paper rounded animate-pulse" />
            ))}
          </div>
        ) : wins.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="text-3xl mb-2">✨</div>
            <p className="text-sm text-slate">{t("work.noWins")}</p>
            <p className="text-xs text-mute mt-1">
              {t("auto.add_your_first_one_above")}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {wins.slice(0, 10).map((w) => (
              <li
                key={w.id}
                className="px-5 py-3.5 flex items-start gap-3 group"
              >
                <div className="w-6 h-6 rounded-full bg-pine/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[10px] text-pine font-bold">✓</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink">{w.text || w.body}</div>
                  {w.created_at && (
                    <div className="text-[11px] text-mute mt-0.5">
                      {new Date(w.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </div>
                  )}
                </div>
                <button
                  aria-label={t("common.delete")}
                  onClick={() => deleteWin(w.id)}
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 rounded-lg p-2 text-mute hover:text-rose-600 transition shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
