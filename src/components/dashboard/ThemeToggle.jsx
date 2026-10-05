import { uiText } from "../../lib/uiText.js";
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

export default function ThemeToggle({ expanded = true }) {
  const { mode, setMode } = useTheme();

  const items = [
    { id: 'light',  Icon: Sun,     get label() { return uiText("Light"); } },
    { id: 'dark',   Icon: Moon,    get label() { return uiText("Dark"); } },
    { id: 'system', Icon: Monitor, get label() { return uiText("System"); } },
  ];

  if (!expanded) {
    // Collapsed — single button that cycles
    const current = items.find(i => i.id === mode) || items[2];
    const Icon = current.Icon;
    return (
      <button
        onClick={() => {
          const idx = items.findIndex(i => i.id === mode);
          setMode(items[(idx + 1) % items.length].id);
        }}
        title={`Theme: ${current.label}`}
        className="w-full flex justify-center py-2.5 rounded-lg text-mute hover:bg-raised hover:text-ink transition-colors"
      >
        <Icon size={18} strokeWidth={1.75} />
      </button>
    );
  }

  return (
    <div className="px-1.5 pb-2">
      <div className="flex items-center gap-1 rounded-lg bg-raised p-0.5">
        {items.map(({ id, Icon, label }) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            title={label}
            className={`flex-1 flex items-center justify-center py-1.5 rounded-md transition-colors ${
              mode === id
                ? 'bg-surface text-ink shadow-sm'
                : 'text-mute hover:text-slate'
            }`}
          >
            <Icon size={15} strokeWidth={1.75} />
          </button>
        ))}
      </div>
    </div>
  );
}
