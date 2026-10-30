// Explicit syllabus mappings: never infer a topic from the translated title or
// assume the older English/Chinese courses share the 12-unit ordering.
export const BEGINNER_SCENES = ['greetings', 'identity', 'family', 'routine', 'home', 'food', 'city', 'shopping', 'leisure', 'health', 'travel', 'review'];
const prefixes = ['spa-a1', 'tur-a1', 'fra-a1', 'deu-a1', 'ara-a1', 'jpn-n5', 'kor-t1'];
const english = ['greetings', 'family', 'routine', 'home', 'food', 'shopping', 'city', 'study', 'communication', 'review', 'travel', 'review'];
const chinese = ['greetings', 'identity', 'study', 'numbers', 'family', 'routine', 'food', 'city', 'travel', 'weather', 'leisure'];
const scenes = Object.fromEntries([
  ...prefixes.flatMap((prefix) => BEGINNER_SCENES.map((scene, i) => [`${prefix}-u${String(i + 1).padStart(2, '0')}`, scene])),
  ...english.map((scene, i) => [`eng-a1-u${String(i + 1).padStart(2, '0')}`, scene]),
  ...chinese.map((scene, i) => [`hsk1-u${String(i + 1).padStart(2, '0')}`, scene]),
]);
export function unitScene(id) { return typeof id === 'string' ? scenes[id] || null : null; }
