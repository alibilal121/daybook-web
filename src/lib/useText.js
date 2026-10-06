import { useLocale } from '../contexts/LocaleContext';

/**
 * Page-level copy with English + Arabic fallbacks.
 * Server translations (`<prefix>.<id>`) win; LocaleContext's t() returns the key itself when a
 * string is missing, so a missing key falls back to the table instead of showing the key.
 */
export function makeUseText(table, prefix) {
  return function useText() {
    const { t, locale } = useLocale();
    const isAr = (locale || '').startsWith('ar');
    const q = (id) => {
      const [en, ar] = table[id];
      const key = `${prefix}.${id}`;
      const out = t(key);
      return out && out !== key ? out : (isAr ? ar : en);
    };
    return { q, isAr };
  };
}
