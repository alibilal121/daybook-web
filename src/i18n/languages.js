// Learning languages: the English name is the stable key stored on the device and compared in code;
// only the label shown to the learner is translated.
export const LANGUAGE_NAMES = {
  Arabic:     { en: 'Arabic',     ar: 'العربية' },
  Chinese:    { en: 'Chinese',    ar: 'الصينية' },
  Mandarin:   { en: 'Mandarin',   ar: 'الماندرين' },
  English:    { en: 'English',    ar: 'الإنجليزية' },
  French:     { en: 'French',     ar: 'الفرنسية' },
  German:     { en: 'German',     ar: 'الألمانية' },
  Spanish:    { en: 'Spanish',    ar: 'الإسبانية' },
  Turkish:    { en: 'Turkish',    ar: 'التركية' },
  Japanese:   { en: 'Japanese',   ar: 'اليابانية' },
  Korean:     { en: 'Korean',     ar: 'الكورية' },
  Italian:    { en: 'Italian',    ar: 'الإيطالية' },
  Russian:    { en: 'Russian',    ar: 'الروسية' },
  Portuguese: { en: 'Portuguese', ar: 'البرتغالية' },
  Hindi:      { en: 'Hindi',      ar: 'الهندية' },
};

export const FLAGS = {
  Chinese: '🇨🇳', Mandarin: '🇨🇳', Spanish: '🇪🇸', French: '🇫🇷', German: '🇩🇪',
  Italian: '🇮🇹', Japanese: '🇯🇵', Korean: '🇰🇷', Arabic: '🇮🇶', Turkish: '🇹🇷',
  English: '🇬🇧', Russian: '🇷🇺', Portuguese: '🇵🇹', Hindi: '🇮🇳',
};

/** Name of a learning language in the interface language (falls back to what was given). */
export function languageLabel(name, lang = 'ar') {
  if (!name) return '';
  const hit = LANGUAGE_NAMES[name];
  return (hit && (hit[lang] || hit.en)) || name;
}
