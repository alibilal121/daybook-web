import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight } from 'lucide-react';
import { FLAGS, languageLabel } from '../../i18n/languages';
import { courseLevelCode } from '../../lib/courseGroups';

export function LanguageSection({ group, lang, t }) {
  const label = languageLabel(group.key, lang);
  const headingId = 'language-' + encodeURIComponent(group.key);
  return (
    <section aria-labelledby={headingId} data-language={group.key}
      className={`overflow-hidden rounded-2xl border border-line bg-surface ${group.courses.length > 1 ? 'xl:col-span-2' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-raised/50 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-2xl">
            <span>{FLAGS[group.key] || group.courses[0]?.icon || '🌐'}</span>
          </div>
          <h2 id={headingId} dir="auto" className="text-lg font-bold text-ink">{label}</h2>
        </div>
        <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-slate">
          {lang === 'ar' ? `الدورات المتاحة: ${group.courses.length}` : `${group.courses.length} ${group.courses.length === 1 ? 'course' : 'courses'} available`}
        </span>
      </div>
      <div className={`grid grid-cols-1 gap-3 p-3 sm:p-4 ${group.courses.length > 1 ? 'md:grid-cols-2' : ''}`}>
        {group.courses.map(course => <CourseCard key={course.id} course={course} lang={lang} t={t} />)}
      </div>
    </section>
  );
}

function CourseCard({ course, lang, t }) {
  const code = courseLevelCode(course);
  const levelText = course.level || '';
  const count = Number(course.units_count);
  const unitsLabel = course.units_count == null ? '—' : lang === 'ar'
    ? count === 1 ? 'وحدة واحدة' : count === 2 ? 'وحدتان' : `${count} ${count >= 3 && count <= 10 ? 'وحدات' : 'وحدة'}`
    : `${count} ${count === 1 ? 'unit' : 'units'}`;
  const levelLabel = code && !levelText.toUpperCase().includes(code) ? `${code} · ${levelText}` : levelText || code;
  return (
    <Link to={`/learn/${course.id}`}
      className="group flex min-w-0 flex-col rounded-xl border border-line bg-paper p-4 text-start transition-all hover:border-emerald-500 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span dir="auto" className="max-w-full rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">{levelLabel}</span>
        <BookOpen size={18} aria-hidden="true" className="shrink-0 text-mute" />
      </div>
      <h3 dir="auto" className="break-words text-base font-semibold leading-snug tracking-tight text-ink">{course.name}</h3>
      {course.description && <p dir="auto" className="mb-4 mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate">{course.description}</p>}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate">
          <BookOpen size={13} strokeWidth={1.75} aria-hidden="true" />
          {unitsLabel}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {lang === 'ar' ? 'عرض الدورة' : 'View course'}
          <ChevronRight size={15} aria-hidden="true" className="shrink-0 rtl:rotate-180" />
        </span>
      </div>
    </Link>
  );
}
