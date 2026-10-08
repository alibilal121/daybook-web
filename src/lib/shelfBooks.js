// Helpers for showing library books on the home page.
const AR = /^(ar|fa|he|ur|ckb|ku)([-_]|$)/i;

/** The book title in the learner's language; the API sends title_ar / title_en, not `title`. */
export function bookTitle(book, locale) {
  if (!book) return '';
  const ar = AR.test(locale || '');
  return (ar ? (book.title_ar || book.title_en) : (book.title_en || book.title_ar)) || book.title || '';
}

/** Cover images are public under /media; the same file under /api/media answers 401. */
export function coverSrc(url) {
  if (!url) return '';
  const full = /^https?:\/\//i.test(url) ? url : 'https://realtime.erydu.com' + (url.startsWith('/') ? '' : '/') + url;
  return full.replace('/api/media/', '/media/');
}

/** Where a shelf book opens: its page in the learner library. */
export const bookPath = (book) => `/library/${book.id}`;
