import { useLocale } from '../contexts/LocaleContext';
export function daybookDateLine() {
  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const months = ['January','February','March','April','May','June',
    'July','August','September','October','November','December'];
  const now = new Date();
  const weekday = days[(now.getDay() + 6) % 7];
  return `${weekday} · ${now.getDate()} ${months[now.getMonth()]}`.toUpperCase();
}

export default function DaybookMasthead({ size = 46 }) {
  const { t } = useLocale();
  return (
    <div>
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: 2.2,
          color: 'rgb(var(--c-slate))',
        }}
      >
        {daybookDateLine()}
      </div>
      <div
        style={{
          fontSize: size,
          lineHeight: 1,
          fontWeight: 400,
          fontFamily: 'var(--calm-serif)',
          letterSpacing: size > 50 ? -2.2 : -1.6,
          color: 'rgb(var(--c-ink))',
          marginTop: 14,
        }}
      >{t('auto.daybook')}</div>
    </div>
  );
}
