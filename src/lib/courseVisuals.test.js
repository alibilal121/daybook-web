import test from 'node:test';
import assert from 'node:assert/strict';
import { unitScene, BEGINNER_SCENES } from './courseVisuals.js';

test('seven authored beginner spines map all 12 topics without UI-language dependence', () => {
  for (const prefix of ['spa-a1', 'tur-a1', 'fra-a1', 'deu-a1', 'ara-a1', 'jpn-n5', 'kor-t1']) {
    BEGINNER_SCENES.forEach((scene, i) => assert.equal(unitScene(`${prefix}-u${String(i+1).padStart(2,'0')}`), scene));
  }
});
test('older English and HSK1 layouts retain their distinct semantic sequence', () => {
  assert.equal(unitScene('eng-a1-u02'), 'family');
  assert.equal(unitScene('eng-a1-u08'), 'study');
  assert.equal(unitScene('hsk1-u04'), 'numbers');
  assert.equal(unitScene('hsk1-u10'), 'weather');
  assert.equal(unitScene('hsk1-u11'), 'leisure');
});
test('unknown, advanced and other subject IDs receive no guessed image', () => {
  for (const id of [null, 7, 'spa-a2-u01', 'spa-a1-u13', 'biology-u01', 'unknown']) assert.equal(unitScene(id), null);
});
