import test from 'node:test';
import assert from 'node:assert/strict';
import { optionRecordings, recordingUrl, createOptionPlayer } from './optionAudio.js';

const record = (text, extra = {}) => ({ text, lang: 'es-ES', reviewed: true, audio_url: `/audio/${encodeURIComponent(text)}.mp3`, ...extra });
const exercise = { type: 'multiple-choice', options: [{ id: 7, text: 'hola' }, { id: 12, text: 'adiós' }] };
const metadata = { lang: 'es-ES', option_audio: [record('hola'), record('adiós')] };

test('indexes each tapped option, independent of answer or UI language', () => {
  assert.deepEqual(optionRecordings({ ...exercise, correct_answer: 'adiós' }, metadata), ['/audio/hola.mp3', '/audio/adi%C3%B3s.mp3']);
  assert.deepEqual(exercise.options.map((o) => o.id), [7, 12]);
});
test('partial, unreviewed, wrong-language or ambiguous sets stay silent', () => {
  for (const entries of [[record('hola')], [record('hola'), record('adiós', { reviewed: false })], [record('hola'), record('adiós', { lang: 'en-US' })], [...metadata.option_audio, record('hola')]]) {
    assert.equal(optionRecordings(exercise, { ...metadata, option_audio: entries }), null);
  }
  assert.equal(optionRecordings(exercise, { option_audio: metadata.option_audio }), null);
});
test('word-bank duplicates retain indexes; NFC matches accents without removing them', () => {
  assert.deepEqual(optionRecordings({ type: 'word-order', options: ['hola', 'hola', 'adio\u0301s'] }, metadata), ['/audio/hola.mp3', '/audio/hola.mp3', '/audio/adi%C3%B3s.mp3']);
  assert.equal(optionRecordings({ ...exercise, options: ['hola', 'adios'] }, metadata), null);
});
test('matching speaks target column, never translated meanings; true-false excluded', () => {
  assert.deepEqual(optionRecordings({ type: 'match', options: ['hola', 'مرحبا', 'adiós', 'وداعا'] }, metadata), ['/audio/hola.mp3', null, '/audio/adi%C3%B3s.mp3', null]);
  assert.equal(optionRecordings({ type: 'true-false', options: ['hola', 'adiós'] }, metadata), null);
});
test('rejects TTS, insecure protocols and non-recording URLs', () => {
  for (const url of ['https://api.streamelements.com/kappa/v2/speech?text=hola', 'javascript:alert(1)', 'http://example.org/a.mp3', '//example.org/a.mp3', 'https://example.org/tts.mp3', '/audio/a', 'https://user:pass@example.org/a.mp3']) assert.equal(recordingUrl(url), null);
  assert.equal(recordingUrl('https://cdn.example.org/audio/a.mp3'), 'https://cdn.example.org/audio/a.mp3');
  assert.equal(recordingUrl('/audio/mitts.mp3'), '/audio/mitts.mp3');
});
test('new taps stop the previous clip; failures never affect answers', async () => {
  const clips = [];
  const player = createOptionPlayer((url) => { const audio = { url, paused: false, pause() { this.paused = true; }, async play() { if (url.includes('bad')) throw new Error('offline'); } }; clips.push(audio); return audio; });
  assert.equal(await player.play('/audio/hola.mp3'), true);
  assert.equal(await player.play('/audio/adios.mp3'), true);
  assert.equal(clips[0].paused, true);
  player.stop(); assert.equal(clips[1].paused, true);
  assert.equal(await player.play('/audio/bad.mp3'), false);
  assert.equal(clips[2].paused, true);
  assert.equal(await player.play('/tts'), false);
  assert.equal(clips.length, 3);
});
test('recording focus is shared across lesson, option and vocabulary players', async () => {
  const clips = [];
  const makeAudio = (url) => { const clip = { url, paused: false, pause() { this.paused = true; }, async play() {} }; clips.push(clip); return clip; };
  const lesson = createOptionPlayer(makeAudio), option = createOptionPlayer(makeAudio);
  let ended = 0;
  await lesson.play('/audio/sentence.mp3', .5, () => ended++);
  assert.equal(clips[0].playbackRate, .5);
  await option.play('/audio/word.mp3', 1, () => ended++);
  assert.equal(clips[0].paused, true);
  clips[0].onended(); assert.equal(ended, 0);
  lesson.stop(); assert.equal(clips[1].paused, false);
  clips[1].onended(); assert.equal(ended, 1);
  assert.equal(clips[1].paused, true);
});
test('audio construction errors are recoverable and TTS never creates a player', async () => {
  let calls = 0;
  const player = createOptionPlayer(() => { calls++; throw new Error('unavailable'); });
  assert.equal(await player.play('/audio/valid.mp3'), false);
  assert.equal(await player.play('https://api.streamelements.com/kappa/v2/speech?text=hello'), false);
  assert.equal(calls, 1);
});
