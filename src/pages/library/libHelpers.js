// Small helpers shared by the library, book page and reader.
import { makeUseText } from '../../lib/useText';
import { LIBRARY_TEXT } from './libraryText';

export const useLibText = makeUseText(LIBRARY_TEXT, 'library');

/** "{n} chapters" → "12 chapters" */
export const fill = (s, vars = {}) => Object.entries(vars).reduce((o, [k, v]) => o.split(`{${k}}`).join(v), s);

/** A record's text in the reader's language, falling back to the other: pick(book, 'title', 'ar'). */
export function pick(o, base, lang) {
  const ar = o?.[base + '_ar']; const en = o?.[base + '_en'];
  return lang === 'en' ? (en || ar || '') : (ar || en || '');
}
/** The other language's text for a subtitle; empty when missing or identical. */
export function pickAlt(o, base, lang) {
  const ar = o?.[base + '_ar']; const en = o?.[base + '_en'];
  const alt = lang === 'en' ? ar : en;
  return alt && alt !== pick(o, base, lang) ? alt : '';
}

// "…\n\nSource: https://…\nLicense: CC BY-SA 4.0. Authors." (also the Arabic labels) → { text, source, license }
export function splitCredit(desc) {
  const s = desc || '';
  const m = s.match(/\n*\s*(?:Source|المصدر):\s*(\S+)\s*\n\s*(?:License|الترخيص):\s*([^\n]+)\s*$/);
  if (!m) return { text: s.trim(), source: null, license: null };
  return { text: s.slice(0, m.index).trim(), source: m[1], license: m[2].trim() };
}

export const TEXT_BLOCKS = new Set(['heading', 'paragraph', 'text', 'bulletList', 'bullet_list', 'list', 'code', 'file', 'audio']);
/** True when every block can be read in the reader (otherwise the chapter has exercises and opens in the lesson player). */
export const isReadable = (content) => Array.isArray(content?.blocks) && content.blocks.every((b) => TEXT_BLOCKS.has(b.type));
export const audioBlockOf = (content) => (content?.blocks || []).find((b) => b.type === 'audio' && Array.isArray(b.props?.tracks) && b.props.tracks.length) || null;
export const fileBlockOf = (content) => (content?.blocks || []).find((b) => b.type === 'file') || null;
