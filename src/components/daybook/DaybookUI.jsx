import { Link } from "react-router-dom";
import { ChevronRight, RefreshCw } from "lucide-react";
import { useLocale } from "../../contexts/LocaleContext";

export function useDayLabel() {
  const { t, locale } = useLocale();
  return (key, en, ar, vars) => {
    const value = t(key, vars);
    return value && value !== key ? value : locale === "ar" ? ar : en;
  };
}
export function DaySection({ title, to, action, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-base font-extrabold text-ink">{title}</h2>
        {to && (
          <Link to={to} className="text-sm font-bold text-pine hover:underline">
            {action}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
export function DaySurface({ children, className = "" }) {
  return (
    <div
      className={`overflow-hidden rounded-[22px] border border-line bg-surface shadow-soft ${className}`}
    >
      {children}
    </div>
  );
}
export function DayRow({ icon: Icon, label, value, to, children }) {
  const content = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine/10 text-pine">
        {Icon && <Icon size={20} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-ink">{label}</span>
        {children}
      </span>
      {value != null && (
        <span className="font-extrabold tabular-nums text-pine">{value}</span>
      )}
      {to && (
        <ChevronRight
          size={17}
          className="shrink-0 text-mute rtl:rotate-180"
          aria-hidden="true"
        />
      )}
    </>
  );
  const cls = "flex items-center gap-3 px-4 py-3 text-start";
  return to ? (
    <Link to={to} className={`${cls} hover:bg-raised transition-colors`}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}
export function DayLoading() {
  const label = useDayLabel();
  return (
    <div
      role="status"
      aria-label={label("common.loading", "Loading", "جارٍ التحميل")}
      className="space-y-4"
    >
      {[96, 180, 140].map((height, i) => (
        <div
          key={i}
          style={{ height }}
          className="rounded-[22px] border border-line bg-surface motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}
export function DayError({ onRetry }) {
  const label = useDayLabel();
  return (
    <DaySurface className="p-8 text-center">
      <p role="alert" className="text-slate">
        {label(
          "auto.check_your_connection_and_try_again",
          "Check your connection and try again.",
          "تحقق من اتصالك وحاول مجدداً.",
        )}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2 font-bold text-surface"
      >
        <RefreshCw size={16} />
        {label("common.retry", "Retry", "إعادة المحاولة")}
      </button>
    </DaySurface>
  );
}
