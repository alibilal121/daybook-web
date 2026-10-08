export default function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="text-5xl mb-3">{icon}</div>
      <div className="font-bold text-lg text-ink">{title}</div>
      {subtitle && <div className="text-sm text-slate font-medium mt-1 max-w-xs">{subtitle}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
