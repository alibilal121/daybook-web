import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeSpeech,speechMatches} from './speechMatch.js';
test('Chinese digit handling stays scoped to Chinese',()=>{
 assert.equal(speechMatches('10','十','zh-CN'),true);
 assert.equal(normalizeSpeech('10','es-ES'),'10');
 assert.equal(normalizeSpeech('10','en-US'),'10');
 assert.equal(speechMatches('10','十','es-ES'),false);
});
test('extra words and negation do not pass as the target phrase',()=>{
 assert.equal(speechMatches('No quiero agua.','Quiero agua.','es-ES'),false);
 assert.equal(speechMatches('I do not want water.','I want water.','en-US'),false);
 assert.equal(speechMatches('Ich kann nicht kommen.','Ich kann kommen.','de-DE'),false);
 assert.equal(speechMatches('غير صحيح أنا طالب','أنا طالب','ar'),false);
 assert.equal(speechMatches('Quiero agua!','Quiero agua.','es-ES'),true);
});
test('Arabic vocalization and punctuation can differ without losing letters',()=>{
 assert.equal(speechMatches('أنا طالب','أَنَا طَالِبٌ.','ar'),true);
 assert.equal(speechMatches('هل أنت طالب؟','هَلْ أَنْتَ طَالِبٌ؟','ar-SA'),true);
 assert.equal(speechMatches('قلب','كلب','ar'),false);
});
test('Turkish dotted and dotless letters remain distinct',()=>{
 assert.equal(speechMatches('IŞIK','ışık','tr-TR'),true);
 assert.equal(speechMatches('İYİ','iyi','tr-TR'),true);
 assert.equal(speechMatches('isik','ışık','tr-TR'),false);
});
test('French accents are preserved and canonically equivalent forms match',()=>{
 assert.equal(speechMatches('École','E\u0301cole','fr-FR'),true);
 assert.equal(speechMatches('ecole','école','fr-FR'),false);
 assert.equal(speechMatches('anything','','fr-FR'),false);
});
