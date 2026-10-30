export default function TrackNavBar({ destinations, selectedIndex, onSelect }) {
  return (
    <nav className="calm-mobile-nav bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]">
      <div className="h-[62px] flex">
        {destinations.map((d, i) => {
          const selected = i === selectedIndex;
          const Icon = selected ? d.ActiveIcon : d.Icon;
          return (
            <button
              key={d.id}
              onClick={() => onSelect(i)}
              aria-label={d.label}
              aria-current={selected ? 'page' : undefined}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors"
            >
              <span
                className={`flex items-center justify-center transition-colors ${
                  selected ? 'text-ink' : 'text-mute'
                }`}
              >
                <Icon size={22} strokeWidth={selected ? 2.2 : 1.75} />
              </span>
              <span
                className={`text-[10.5px] font-medium tracking-tight transition-colors ${
                  selected ? 'text-ink' : 'text-mute'
                }`}
              >
                {d.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
