export const recitationWords = text => String(text || '').replace(/[﴿﴾]/g, '').trim().split(/\s+/).filter(Boolean).reduce((words, token) => { if (/^[\u0610-\u061a\u06d6-\u06ed]+$/.test(token) && words.length) words[words.length-1] += ' ' + token; else words.push(token); return words; }, []);
export function parseTimings(value, count) {
  try {
    const rows = typeof value === 'string' ? JSON.parse(value || '[]') : value || [];
    if (!Array.isArray(rows)) return [];
    if (!rows.length) return [];
    let previous = -1;
    if (!rows.every(r => Array.isArray(r) && r.length === 3 && Number.isInteger(r[0]) && r[0] >= 1 && r[0] <= count && Number.isFinite(r[1]) && Number.isFinite(r[2]) && r[1] >= 0 && r[2] > r[1] && r[1] >= previous && (previous = r[1]) >= 0)) return [];
    return rows;
  } catch { return []; }
}
export const safeAudioUrl = value => { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
export const activeWordAt = (rows, ms) => rows.find(r => ms >= r[1] && ms < r[2])?.[0] || 0;

export const normalizeQuranWord = word => word.normalize('NFKC').replace(/\u0670/g, 'ا').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '').replace(/ءا/g, 'ا').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s/g, '');
export const matchingWords = (left, right) => left.length === right.length && left.every((w,i) => normalizeQuranWord(w) === normalizeQuranWord(right[i]));
