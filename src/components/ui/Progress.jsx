export function Progress({ value = 0, className = '' }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      className={`flex-1 h-4 rounded-full overflow-hidden bg-line ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
