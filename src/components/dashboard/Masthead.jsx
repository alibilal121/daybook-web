import { Link } from 'react-router-dom';

import { useLocale } from '../../contexts/LocaleContext';
export default function Masthead({ links, scrolled }) {
  const { t } = useLocale();
  return (
    <div className="sticky top-0 z-30 bg-zinc-50">
      {/* Top bar */}
      <div className="h-16 flex items-center justify-between px-4">
        <div
          className={`text-[17px] font-semibold tracking-tight text-zinc-900 transition-opacity duration-200 ${
            scrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >{t('auto.daybook')}</div>

        <div className="flex items-center gap-0.5 ml-auto">
          {links.map((l) => (
            <Link
              key={l.route}
              to={l.route}
              title={l.label}
              className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
            >
              <l.Icon size={20} strokeWidth={1.75} />
            </Link>
          ))}
        </div>
      </div>

      {/* Expanding masthead */}
      <div
        className={`overflow-hidden transition-all duration-200 ${
          scrolled ? 'h-0 opacity-0' : 'opacity-100'
        }`}
        style={{ paddingBottom: scrolled ? 0 : 16 }}
      >
        <div className="px-4">
          <div className="text-[10.5px] font-medium tracking-[0.18em] text-zinc-400 uppercase">
            {dateLine()}
          </div>
          <div className="text-[32px] leading-none font-bold tracking-[-0.03em] text-zinc-900 mt-1.5">{t('auto.daybook')}</div>
        </div>
      </div>

      {/* Divider (visible when collapsed) */}
      <div
        className={`h-px bg-zinc-200 transition-opacity duration-200 ${
          scrolled ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

function dateLine() {
  const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const d = new Date();
  return `${days[d.getDay() === 0 ? 6 : d.getDay() - 1]} · ${d.getDate()} ${months[d.getMonth()]}`;
}
