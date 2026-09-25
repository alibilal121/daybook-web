import { Trophy, BookOpen, Flame, Award, ExternalLink } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

const ICONS = { quiz: Trophy, lesson: BookOpen, achievement: Award, streak: Flame };

const TONES = {
  quiz:        { bg: 'bg-amber-50',   ring: 'ring-amber-200',   text: 'text-amber-800',   bar: 'bg-amber-500'   },
  lesson:      { bg: 'bg-blue-50',    ring: 'ring-blue-200',    text: 'text-blue-800',    bar: 'bg-blue-500'    },
  achievement: { bg: 'bg-purple-50',  ring: 'ring-purple-200',  text: 'text-purple-800',  bar: 'bg-purple-500'  },
  streak:      { bg: 'bg-rose-50',    ring: 'ring-rose-200',    text: 'text-rose-800',    bar: 'bg-rose-500'    },
};

export default function ResultCard({ metadata }) {
  const { t } = useLocale();
  if (!metadata) return null;

  const Icon = ICONS[metadata.kind] || Trophy;
  const tone = TONES[metadata.kind] || TONES.quiz;
  const hasScore = metadata.score != null && metadata.total != null;
  const pct = hasScore ? Math.min(100, Math.round((metadata.score / metadata.total) * 100)) : 0;

  const onClick = () => {
    const url = metadata.url;
    if (!url) return;
    if (url.startsWith('http')) window.open(url, '_blank', 'noopener');
    else window.location.href = url;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full max-w-[280px] rounded-lg border border-zinc-200 bg-white p-3.5 text-left transition-all hover:border-zinc-300 hover:shadow-sm ${tone.bg} ring-1 ring-inset ${tone.ring}`}
    >
      <div className="mb-2.5 flex items-center gap-2.5">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white ${tone.text}`}>
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className={`text-[10px] font-semibold uppercase tracking-wider ${tone.text} opacity-80`}>
            {metadata.kind || 'result'}
          </div>
          <div className="truncate text-sm font-semibold text-zinc-900">
            {metadata.title || 'Untitled'}
          </div>
        </div>
      </div>

      {hasScore && (
        <div className="mb-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tabular-nums text-zinc-900">{metadata.score}</span>
            <span className="text-sm font-medium text-zinc-400">/ {metadata.total}</span>
            <span className="ml-auto text-xs font-semibold text-zinc-500">{pct}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
            <div className={`h-full rounded-full ${tone.bar} transition-all`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-zinc-500">
        <span>{t('chat.tapToView')}</span>
        <ExternalLink className="h-3 w-3" />
      </div>
    </button>
  );
}
