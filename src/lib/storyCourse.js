const aliases = {
  en: 'english', english: 'english', 'الإنجليزية': 'english',
  zh: 'chinese', chinese: 'chinese', 'الصينية': 'chinese',
  es: 'spanish', spanish: 'spanish', 'الإسبانية': 'spanish',
  fr: 'french', french: 'french', 'الفرنسية': 'french',
  de: 'german', german: 'german', 'الألمانية': 'german',
  tr: 'turkish', turkish: 'turkish', 'التركية': 'turkish',
  ar: 'arabic', arabic: 'arabic', 'العربية': 'arabic',
  ja: 'japanese', japanese: 'japanese', 'اليابانية': 'japanese',
  ko: 'korean', korean: 'korean', 'الكورية': 'korean',
};
const languageKey = value => aliases[String(value || '').trim().toLowerCase()] || String(value || '').trim().toLowerCase();
export function selectedStoryCourse(courses, courseId, language) {
  courses = courses.filter(c => c.is_published !== 0);
  const cached = courses.find(c => c.id === courseId);
  if (cached && (!language || languageKey(cached.language) === languageKey(language))) return cached;
  return courses.find(c => languageKey(c.language) === languageKey(language)) || null;
}
