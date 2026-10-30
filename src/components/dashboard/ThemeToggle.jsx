import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocale } from '../../contexts/LocaleContext';

export default function ThemeToggle({ expanded = true }) {
  const { mode, setMode } = useTheme();
  const { lang } = useLocale();
  const ar = lang === 'ar';
  const items = [
    { id: 'dark', Icon: Moon, label: ar ? 'داكن' : 'Dark' },
    { id: 'light', Icon: Sun, label: ar ? 'فاتح' : 'Light' },
    { id: 'system', Icon: Monitor, label: ar ? 'النظام' : 'System' },
  ];
  return <div role="group" aria-label={ar ? 'المظهر' : 'Appearance'}
    className={expanded ? 'flex gap-1 rounded-xl bg-raised p-1' : 'flex flex-col items-center gap-1'}>
    {items.map(({id, Icon, label}) => <button key={id} type="button"
      onClick={() => setMode(id)} aria-pressed={mode === id} aria-label={label} title={label}
      className={`${expanded ? 'min-w-0 flex-1 min-h-11 px-1 text-xs font-semibold' : 'h-11 w-11'} flex items-center justify-center rounded-lg transition-colors ${mode === id ? 'bg-surface text-ink shadow-soft' : 'text-slate hover:bg-raised hover:text-ink'}`}>
      {expanded ? label : <Icon size={17} strokeWidth={1.9} />}
    </button>)}
  </div>;
}
