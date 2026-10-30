import { LANGUAGE_NAMES } from '../i18n/languages.js';

// API content may arrive in either support language; keep one stable group.
export function courseLanguageKey(value) {
  const name = String(value || '').trim();
  const normalized = name.toLocaleLowerCase();
  return Object.keys(LANGUAGE_NAMES).find(key =>
    [key, ...Object.values(LANGUAGE_NAMES[key])].some(label => label.toLocaleLowerCase() === normalized)
  ) || name;
}
const legacyLevels = {
  'english-essentials': 'A1', 'spanish-explorer': 'A1',
  'arabic-foundations': 'A1', 'turkish-journey': 'A1',
  'chinese-basics': 'HSK 1', 'japanese-n5': 'N5', 'korean-topik1': 'TOPIK 1',
};
export function courseLevelCode(course) {
  if (legacyLevels[course.id]) return legacyLevels[course.id];
  const source = [course.id, course.level].join(' ').toUpperCase();
  const cefr = source.match(/(?:^|[^A-Z0-9])([ABC][12])(?:$|[^A-Z0-9])/);
  if (cefr) return cefr[1];
  const hsk = source.match(/HSK[- ]?(\d+)/);
  if (hsk) return 'HSK ' + hsk[1];
  const jlpt = source.match(/(?:^|[^A-Z0-9])(N[1-5])(?:$|[^A-Z0-9])/);
  if (jlpt) return jlpt[1];
  const topik = source.match(/TOPIK[- ]?(\d+)/);
  return topik ? 'TOPIK ' + topik[1] : '';
}
function levelOrder(course) {
  const code = courseLevelCode(course);
  const cefr = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].indexOf(code);
  if (cefr >= 0) return cefr;
  if (/^N[1-5]$/.test(code)) return 5 - Number(code[1]);
  const number = code.match(/\d+/);
  return number ? Number(number[0]) : 100;
}
export function groupLanguageCourses(courses, lang = 'en') {
  const groups = new Map();
  for (const course of courses) {
    if (!course || course.id === 'school' || course.is_published === 0 || course.is_published === false || course.is_published === '0') continue;
    const key = courseLanguageKey(course.language);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { key, courses: [] });
    groups.get(key).courses.push(course);
  }
  const label = key => LANGUAGE_NAMES[key]?.[lang] || key;
  return [...groups.values()]
    .sort((a, b) => label(a.key).localeCompare(label(b.key), lang))
    .map(group => ({ ...group, courses: [...group.courses].sort((a, b) =>
      levelOrder(a) - levelOrder(b) || String(a.name).localeCompare(String(b.name), lang)
    ) }));
}
