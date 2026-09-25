import { useLocale } from '../contexts/LocaleContext';
const TRACKS = [
  { label: 'Learn',  color: '#7A5AF8' },
  { label: 'Work',   color: '#2B6E63' },
  { label: 'Health', color: '#3E9AD8' },
  { label: 'Move',   color: '#E8A33D' },
];

export default function DaybookTracks({ rowGap = 15, animate = true }) {
  const { t } = useLocale();
  return (
    <div
      role="list"
      aria-label={t('auto.daybook_tracks_learn_work_health_move')}
    >
      {TRACKS.map((t, i) => (
        <div
          key={t.label}
          role="listitem"
          className="flex items-center"
          style={{ marginBottom: i === TRACKS.length - 1 ? 0 : rowGap }}
        >
          {/* Colored dot */}
          <div
            className="rounded-full shrink-0"
            style={{ width: 7, height: 7, background: t.color }}
          />

          <div style={{ width: 11 }} />

          {/* Label */}
          <div
            className="shrink-0"
            style={{
              width: 66,
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: 1.6,
              color: '#6B7C76',
            }}
          >
            {t.label.toUpperCase()}
          </div>

          {/* Animated line */}
          <div
            className="flex-1 relative overflow-hidden"
            style={{ height: 1, background: '#DCE4DE' }}
          >
            <div
              style={{
                height: '100%',
                background: t.color,
                opacity: 0.5,
                animation: animate
                  ? `revealLine 0.5s cubic-bezier(0.33, 1, 0.68, 1) ${
                      (0.14 + i * 0.09) * 950
                    }ms both`
                  : 'none',
                width: animate ? 0 : '100%',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
