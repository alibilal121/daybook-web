import { arabicText } from '../i18n/ar-ui.js';
/** Translate app-owned UI copy; never transform course content or user messages. */
export function uiText(text, lang = typeof document === 'undefined' ? 'en' : document.documentElement.lang) {
  if (typeof text !== 'string' || !/^ar(?:-|$)/i.test(lang || '')) return text;
  const value = text.trim();
  if (Object.hasOwn(arabicText, value)) return text.replace(value, () => arabicText[value]);
  // App-generated captions may contain numbers or a quoted lesson title.
  const countLabels = { story: 'قصص', stories: 'قصص', event: 'أنشطة', events: 'أنشطة', friend: 'أصدقاء', friends: 'أصدقاء', episode: 'حلقات', episodes: 'حلقات', prompt: 'تمارين', prompts: 'تمارين', available: 'متاحة', 'to review': 'للمراجعة', total: 'إجمالًا' };
  const patterns = [
    [/^(\d+) (story|stories|event|events|friend|friends|episode|episodes|prompt|prompts|available|to review|total)$/, (_, count, label) => `${count} ${countLabels[label]}`],
    [/^(\d+)s$/, (_, count) => `${count} ثانية`],
    [/^Bet (\d+) gems — win (\d+)$/, (_, bet, win) => `راهن بـ ${bet} جوهرة واربح ${win}`],
    [/^Wager placed! Bet (\d+) gems$/, (_, bet) => `تم بدء التحدّي بـ ${bet} جوهرة`],
    [/^Earned (\d+) XP$/, (_, xp) => `حصل على ${xp} نقطة خبرة`],
    [/^Completed "(.+)"$/, (_, title) => `أكمل «${title}»`],
    [/^Notifications(?: \((\d+) unread\))?$/, (_, count) => count ? `الإشعارات (${count} غير مقروءة)` : 'الإشعارات'],
  ];
  for (const [pattern, translate] of patterns) if (pattern.test(value)) return text.replace(value, () => value.replace(pattern, translate));
  return text;
}
