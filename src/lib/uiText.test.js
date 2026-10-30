import test from 'node:test';
import assert from 'node:assert/strict';
import { uiText } from './uiText.js';
import { arabicUi } from '../i18n/ar-ui.js';

test('app UI switches language without changing course text, names or identifiers', () => {
  assert.equal(uiText('Loading…', 'ar'), 'جارٍ التحميل…');
  assert.equal(uiText('Loading…', 'en'), 'Loading…');
  assert.equal(uiText('Loading…', 'tr'), 'Loading…');
  for (const content of ['hola', 'Hello, I am Ali', 'user-42', 'River']) {
    assert.equal(uiText(content, 'ar'), content);
  }
});
test('translated fragments preserve spacing around numbers and remove English plural suffixes', () => {
  assert.equal(uiText(' correct ', 'ar'), ' صحيحة ');
  assert.equal(uiText('s', 'ar'), '');
});
test('default language follows current document language, including a later switch', () => {
  const previous = globalThis.document;
  try {
    globalThis.document = { documentElement: { lang: 'ar' } };
    assert.equal(uiText('Cancel'), 'إلغاء');
    globalThis.document.documentElement.lang = 'en';
    assert.equal(uiText('Cancel'), 'Cancel');
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});
test('new Home, pronunciation and companion-tab labels have Arabic copy', () => {
  for (const [key, value] of Object.entries(arabicUi)) {
    assert.match(value, /[\u0600-\u06ff]/, key);
  }
});
