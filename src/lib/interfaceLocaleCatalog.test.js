import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { arabicStudyText } from './arabic-study-i18n.js';

const catalog = (lang) => JSON.parse(readFileSync(new URL('../i18n/catalog/' + lang + '.json', import.meta.url), 'utf8'));
const en = catalog('en');
const ar = catalog('ar');
const variables = (value) =>
  [...new Set([...value.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g)].map(m => m[1]))].sort();

test('both shipped interface catalogs have full real translations', () => {
  assert.ok(Object.keys(en).length > 4500);
  assert.ok(Object.keys(ar).length > 4500);
  for(const [key,value] of Object.entries(en)) {
    assert.ok(typeof value === 'string' && value.trim(), key);
    assert.ok(typeof ar[key] === 'string' && ar[key].trim(), key);
    assert.deepEqual(variables(ar[key]), variables(value), 'Placeholder mismatch '+key);
  }
});

test('Arabic UI text is not accidentally replaced by English for core routes', () => {
  for(const key of ['nav.home','nav.profile','settings.language','learn.title','common.retry','auto.jump_to']) {
    assert.match(ar[key], /[\u0600-\u06FF]/, 'Expected Arabic for '+key);
    assert.notEqual(ar[key], en[key]);
  }
});

test('every static React interface key is bundled or explicitly provided by fallback', async () => {
  const { FALLBACK } = await import('../i18n/fallback.js');
  const roots = [new URL('../pages/', import.meta.url),new URL('../components/',import.meta.url),new URL('../contexts/',import.meta.url)];
  const walk = (dir) => readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const path=new URL(e.name+(e.isDirectory()?'/':''),dir);
    return e.isDirectory()?walk(path):(/\.(jsx|js)$/.test(e.name)?[path]:[]);
  });
  const missing=new Set();
  const re=/(?:\bt|\bc)\(\s*['"]([^'"]+)['"]/g;
  for(const root of roots) for(const file of walk(root)) {
    const source=readFileSync(file,'utf8');
    for(const match of source.matchAll(re)) {
      const key=match[1];
      if(key==='key')continue;
      // ArabicVisualBlock uses its own bilingual study translator, not LocaleContext's global catalog.
      if(file.pathname.endsWith('/ArabicVisualBlock.jsx') && key.startsWith('study.') &&
         arabicStudyText('en',key)!==key && arabicStudyText('ar',key)!==key) continue;
      if(!(key in en || key in FALLBACK.en) || !(key in ar || key in FALLBACK.ar))missing.add(key);
    }
  }
  assert.deepEqual([...missing].sort(),[]);
});


test('Arabic study component has complete local bilingual labels and matching placeholders', () => {
  const source=readFileSync(new URL('../components/lesson-renderer/ArabicVisualBlock.jsx',import.meta.url),'utf8');
  const keys=[...new Set([...source.matchAll(/['"]?(study\.[A-Za-z]+)['"]/g)].map(m=>m[1]))];
  assert.ok(keys.length>=29);
  for(const key of keys){
    const english=arabicStudyText('en',key), arabic=arabicStudyText('ar',key);
    assert.notEqual(english,key,key);
    assert.notEqual(arabic,key,key);
    assert.match(arabic,/[\u0600-\u06FF]/,key);
    assert.deepEqual(variables(arabic),variables(english),key);
  }
});
