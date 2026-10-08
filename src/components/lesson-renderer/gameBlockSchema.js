// gameBlockSchema.js — single source of truth for Lesson Studio game blocks.
const svgUri = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const tile = (inner) => svgUri(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='14' fill='#f8fafc'/>${inner}</svg>`);

export const SAMPLE_PLANT = svgUri(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'>" +
  "<rect width='400' height='300' fill='#dbeafe'/><rect y='210' width='400' height='90' fill='#92400e'/>" +
  "<circle cx='340' cy='55' r='28' fill='#facc15'/>" +
  "<path d='M200 210 L200 110' stroke='#15803d' stroke-width='8'/>" +
  "<path d='M200 172 q-48 -4 -62 -36 q44 -2 62 36z' fill='#22c55e'/>" +
  "<path d='M200 146 q48 -4 62 -36 q-44 -2 -62 36z' fill='#22c55e'/>" +
  "<g fill='#f472b6'><circle cx='200' cy='76' r='18'/><circle cx='229' cy='97' r='18'/>" +
  "<circle cx='218' cy='128' r='18'/><circle cx='182' cy='128' r='18'/><circle cx='171' cy='97' r='18'/></g>" +
  "<circle cx='200' cy='104' r='15' fill='#f59e0b'/></svg>"
);
export const SAMPLE_CARROT = tile("<path d='M50 90 L34 36 Q50 26 66 36 Z' fill='#f97316'/><path d='M44 44h8M46 58h8M48 72h5' stroke='#c2410c' stroke-width='3' stroke-linecap='round'/><path d='M50 32 l-11 -18 M50 32 l0 -21 M50 32 l11 -18' stroke='#16a34a' stroke-width='6' stroke-linecap='round'/>");
export const SAMPLE_APPLE = tile("<circle cx='50' cy='60' r='28' fill='#ef4444'/><path d='M50 34 q2 -12 10 -16' stroke='#78350f' stroke-width='5' fill='none' stroke-linecap='round'/><ellipse cx='63' cy='22' rx='10' ry='5' fill='#22c55e'/>");
export const SAMPLE_BANANA = tile("<path d='M18 38 Q34 88 86 58 Q46 70 30 30 Z' fill='#facc15' stroke='#ca8a04' stroke-width='3' stroke-linejoin='round'/><path d='M18 38 l-4 -6' stroke='#78350f' stroke-width='5' stroke-linecap='round'/>");
export const SAMPLE_GRAPES = tile("<g fill='#8b5cf6'><circle cx='40' cy='40' r='10'/><circle cx='60' cy='40' r='10'/><circle cx='50' cy='56' r='10'/><circle cx='30' cy='56' r='10'/><circle cx='70' cy='56' r='10'/><circle cx='40' cy='72' r='10'/><circle cx='60' cy='72' r='10'/><circle cx='50' cy='86' r='9'/></g><path d='M50 30 q0 -12 10 -16' stroke='#15803d' stroke-width='5' fill='none' stroke-linecap='round'/>");

export const GAME_CATEGORIES = [
  { id: 'check',  label: 'Quick checks' },
  { id: 'words',  label: 'Word games' },
  { id: 'logic',  label: 'Sort and match' },
  { id: 'visual', label: 'Picture games' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'class',  label: 'Classroom tools' },];

const T = (key, label, extra = {}) => ({ key, kind: 'text', label, ...extra });
const TITLE = T('title', 'Title');

export const GAME_BLOCKS = [
  // Quick checks
  { type: 'custom.typeAnswer', label: 'Type the Answer', icon: '⌨️', category: 'check', graded: true,
    defaults: { question: 'What is the capital of Iraq?', answers: ['Baghdad'], hint: 'It sits on the Tigris river.', imageUrl: '', caseSensitive: false },
    fields: [ T('question', 'Question'), { key: 'imageUrl', kind: 'image', label: 'Picture', optional: true }, { key: 'answers', kind: 'lines', label: 'Accepted answers', rows: 3 }, T('hint', 'Hint', { optional: true }), { key: 'caseSensitive', kind: 'toggle', label: 'Strict matching' } ] },
  { type: 'custom.imageChoice', label: 'Picture Quiz', icon: '🖼️', category: 'check', graded: true,
    defaults: { question: 'Which one is a vegetable?', options: [ { imageUrl: SAMPLE_CARROT, label: 'Carrot' }, { imageUrl: SAMPLE_APPLE, label: 'Apple' }, { imageUrl: SAMPLE_BANANA, label: 'Banana' }, { imageUrl: SAMPLE_GRAPES, label: 'Grapes' } ] },
    fields: [ T('question', 'Question'), { key: 'options', kind: 'list', label: 'Pictures', min: 2, max: 6, newItem: { imageUrl: '', label: '' }, item: [{ key: 'imageUrl', kind: 'image', label: 'Image', wide: true }, T('label', 'Caption')] } ] },
  { type: 'custom.estimate', label: 'Guess the Number', icon: '🎚️', category: 'check', graded: true,
    defaults: { question: 'How many bones in an adult human?', unit: '', min: 100, max: 400, step: 1, answer: 206, tolerance: 10 },
    fields: [ T('question', 'Question'), T('unit', 'Unit', { optional: true }), { key: 'min', kind: 'number', label: 'Min' }, { key: 'max', kind: 'number', label: 'Max' }, { key: 'step', kind: 'number', label: 'Step' }, { key: 'answer', kind: 'number', label: 'Correct answer' }, { key: 'tolerance', kind: 'number', label: 'Allowed difference' } ] },
  { type: 'custom.listenChoose', label: 'Listen and Choose', icon: '🎧', category: 'check', graded: true,
    defaults: { prompt: 'Listen and choose.', audioUrl: '', speakText: 'The cat is under the table.', lang: 'en-US', options: ['The cat is under the table.', 'The cat is on the table.', 'The hat is under the table.'] },
    fields: [ T('prompt', 'Instruction'), T('audioUrl', 'Audio URL', { optional: true }), { key: 'speakText', kind: 'textarea', label: 'Text to read aloud', rows: 2 }, { key: 'lang', kind: 'select', label: 'Voice', options: [['en-US','English (US)'],['en-GB','English (UK)'],['ar-SA','Arabic'],['fr-FR','French'],['tr-TR','Turkish'],['ku','Kurdish']] }, { key: 'options', kind: 'lines', label: 'Choices', rows: 4 } ] },

  // Word games
  { type: 'custom.fillBlanks', label: 'Fill the Blanks', icon: '✏️', category: 'words', graded: true,
    defaults: { title: 'Our solar system', text: 'The Sun is a *star*.\nThe planet closest is *Mercury*.\nWe live on *Earth*.', caseSensitive: false },
    fields: [ TITLE, { key: 'text', kind: 'textarea', label: 'Text', rows: 6, help: 'Wrap each answer in *stars*.' }, { key: 'caseSensitive', kind: 'toggle', label: 'Strict matching' } ] },
  { type: 'custom.dragWords', label: 'Word Bank', icon: '🧩', category: 'words', graded: true,
    defaults: { title: 'What plants need', text: 'Plants need *water* and *sunlight* to grow.\nThey take in *carbon dioxide* through their *leaves*.', extraWords: ['sand', 'oxygen'] },
    fields: [ TITLE, { key: 'text', kind: 'textarea', label: 'Text', rows: 6 }, { key: 'extraWords', kind: 'lines', label: 'Extra wrong words', rows: 2, optional: true } ] },
  { type: 'custom.markWords', label: 'Tap the Words', icon: '👆', category: 'words', graded: true,
    defaults: { title: 'Find the verbs', instruction: 'Tap every verb.', text: 'The children *run* to school. They *read* books and *write* stories.' },
    fields: [ TITLE, T('instruction', 'Instruction'), { key: 'text', kind: 'textarea', label: 'Text', rows: 5 } ] },
  { type: 'custom.unscramble', label: 'Letter Scramble', icon: '🔤', category: 'words', graded: true,
    defaults: { title: 'Unscramble the animals', words: [ { word: 'rabbit', hint: 'Long ears' }, { word: 'camel', hint: 'Lives in the desert' }, { word: 'eagle', hint: 'A large bird' } ] },
    fields: [ TITLE, { key: 'words', kind: 'list', label: 'Words', min: 1, max: 30, newItem: { word: '', hint: '' }, item: [T('word', 'Word'), T('hint', 'Hint')] } ] },
  { type: 'custom.sentenceBuilder', label: 'Sentence Builder', icon: '🧱', category: 'words', graded: true,
    defaults: { title: 'Build the sentence', sentences: [ { text: 'I go to school every day', hint: 'أذهب إلى المدرسة كل يوم' }, { text: 'She is reading a book', hint: 'هي تقرأ كتاباً' } ] },
    fields: [ TITLE, { key: 'sentences', kind: 'list', label: 'Sentences', min: 1, max: 30, newItem: { text: '', hint: '' }, item: [T('text', 'Sentence', { wide: true }), T('hint', 'Hint', { wide: true })] } ] },
  { type: 'custom.wordGuess', label: 'Word Guess', icon: '❤️', category: 'words', graded: true,
    defaults: { title: 'Guess the fruit', lives: 6, words: [ { word: 'orange', hint: 'A round citrus fruit' }, { word: 'mango', hint: 'A sweet tropical fruit' } ] },
    fields: [ TITLE, { key: 'lives', kind: 'number', label: 'Hearts per word', min: 1, max: 12 }, { key: 'words', kind: 'list', label: 'Words', min: 1, max: 30, newItem: { word: '', hint: '' }, item: [T('word', 'Word'), T('hint', 'Hint')] } ] },
  { type: 'custom.wordSearch', label: 'Word Search', icon: '🔎', category: 'words', graded: true,
    defaults: { title: 'Find the planets', words: ['MARS', 'EARTH', 'VENUS', 'SATURN'], size: 10, allowReverse: false },
    fields: [ TITLE, { key: 'words', kind: 'lines', label: 'Words', rows: 6 }, { key: 'size', kind: 'number', label: 'Grid size', min: 6, max: 16 }, { key: 'allowReverse', kind: 'toggle', label: 'Allow backwards (harder)' } ] },
  { type: 'custom.crossword', label: 'Crossword', icon: '✖️', category: 'words', graded: true,
    defaults: { title: 'Weather words', entries: [ { answer: 'RAIN', clue: 'Water from clouds' }, { answer: 'SNOW', clue: 'Frozen flakes' }, { answer: 'WIND', clue: 'Moving air' }, { answer: 'STORM', clue: 'Thunder & rain' } ] },
    fields: [ TITLE, { key: 'entries', kind: 'list', label: 'Words & clues', min: 2, max: 25, newItem: { answer: '', clue: '' }, item: [T('answer', 'Answer'), T('clue', 'Clue')] } ] },

  // Sort & match
  { type: 'custom.sortOrder', label: 'Put in Order', icon: '🔢', category: 'logic', graded: true,
    defaults: { title: 'Life cycle of a butterfly', instruction: 'Put stages in order.', items: ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'] },
    fields: [ TITLE, T('instruction', 'Instruction'), { key: 'items', kind: 'lines', label: 'Items in correct order', rows: 6 } ] },
  { type: 'custom.categorize', label: 'Group Sort', icon: '🗂️', category: 'logic', graded: true,
    defaults: { title: 'Living or non-living?', groups: [ { name: 'Living', items: ['Tree', 'Fish', 'Mushroom'] }, { name: 'Non-living', items: ['Rock', 'Water', 'Chair'] } ] },
    fields: [ TITLE, { key: 'groups', kind: 'list', label: 'Groups', min: 2, max: 5, newItem: { name: '', items: [] }, item: [T('name', 'Group name', { wide: true }), { key: 'items', kind: 'lines', label: 'Items (one per line)', rows: 3, wide: true }] } ] },
  { type: 'custom.oddOneOut', label: 'Odd One Out', icon: '🕵️', category: 'logic', graded: true,
    defaults: { title: 'Odd one out', rounds: [ { items: ['Carrot', 'Apple', 'Banana', 'Grapes'], why: 'Carrot is a vegetable' }, { items: ['Whale', 'Shark', 'Tuna', 'Salmon'], why: 'Whale is a mammal' } ] },
    fields: [ TITLE, { key: 'rounds', kind: 'list', label: 'Rounds', min: 1, max: 20, newItem: { items: [], why: '' }, item: [{ key: 'items', kind: 'lines', label: 'Items (first = odd one)', rows: 4, wide: true }, T('why', 'Why?', { wide: true })] } ] },
  { type: 'custom.memory', label: 'Memory Match', icon: '🃏', category: 'logic', graded: true,
    defaults: { title: 'Match the capitals', pairs: [ { a: 'Iraq', b: 'Baghdad' }, { a: 'Egypt', b: 'Cairo' }, { a: 'Jordan', b: 'Amman' }, { a: 'Japan', b: 'Tokyo' } ] },
    fields: [ TITLE, { key: 'pairs', kind: 'list', label: 'Pairs', min: 2, max: 12, newItem: { a: '', b: '' }, item: [T('a', 'Card A'), T('b', 'Card B')] } ] },

  // Picture games
  { type: 'custom.hotspot', label: 'Find on the Picture', icon: '🎯', category: 'visual', graded: true,
    defaults: { title: 'Parts of a plant', imageUrl: SAMPLE_PLANT, targets: [ { label: 'The roots', x: 50, y: 83, r: 10 }, { label: 'The sun', x: 85, y: 18, r: 10 }, { label: 'The flower', x: 50, y: 34, r: 9 } ] },
    fields: [ TITLE, { key: 'imageUrl', kind: 'image', label: 'Picture' }, { key: 'targets', kind: 'points', label: 'Targets', imageKey: 'imageUrl', withRadius: true, labelPlaceholder: 'What to find?' } ] },
  { type: 'custom.labelDiagram', label: 'Label the Diagram', icon: '📍', category: 'visual', graded: true,
    defaults: { title: 'Label the plant', imageUrl: SAMPLE_PLANT, pins: [ { label: 'Flower', x: 50, y: 22 }, { label: 'Leaf', x: 37, y: 49 }, { label: 'Stem', x: 50, y: 64 }, { label: 'Roots', x: 50, y: 84 } ] },
    fields: [ TITLE, { key: 'imageUrl', kind: 'image', label: 'Picture' }, { key: 'pins', kind: 'points', label: 'Pins', imageKey: 'imageUrl', labelPlaceholder: 'Label' } ] },

  // Arcade
  { type: 'custom.speedQuiz', label: 'Speed Quiz', icon: '⚡', category: 'arcade', graded: true,
    defaults: { title: 'Maths sprint', seconds: 12, lives: 3, questions: [ { q: '7 × 8 = ?', options: ['56', '54', '64', '48'] }, { q: '81 ÷ 9 = ?', options: ['9', '8', '7', '11'] }, { q: '15 + 27 = ?', options: ['42', '32', '43', '52'] } ] },
    fields: [ TITLE, { key: 'seconds', kind: 'number', label: 'Seconds per question', min: 3, max: 120 }, { key: 'lives', kind: 'number', label: 'Hearts', min: 1, max: 9 }, { key: 'questions', kind: 'list', label: 'Questions', min: 1, max: 50, newItem: { q: '', options: [] }, item: [T('q', 'Question', { wide: true }), { key: 'options', kind: 'lines', label: 'Answers (first = correct)', rows: 4, wide: true }] } ] },
  { type: 'custom.balloonPop', label: 'Balloon Pop', icon: '🎈', category: 'arcade', graded: true,
    defaults: { title: 'Even numbers', prompt: 'Pop only the even numbers!', seconds: 30, correct: ['2','4','6','8','10','12'], wrong: ['1','3','5','7','9','11'] },
    fields: [ TITLE, T('prompt', 'Rule shown to students'), { key: 'correct', kind: 'lines', label: 'Balloons to pop', rows: 4 }, { key: 'wrong', kind: 'lines', label: 'Balloons to avoid', rows: 4 }, { key: 'seconds', kind: 'number', label: 'Game length', min: 10, max: 180 } ] },

  // Classroom tools
  { type: 'custom.spinWheel', label: 'Spin the Wheel', icon: '🎡', category: 'class', graded: false,
    defaults: { title: 'Speaking topics', segments: ['My family', 'My school', 'Favourite food', 'A holiday', 'My best friend', 'Sports'], removeAfterSpin: false },
    fields: [ TITLE, { key: 'segments', kind: 'lines', label: 'Wheel items', rows: 6 }, { key: 'removeAfterSpin', kind: 'toggle', label: 'Remove after spin' } ] },
  { type: 'custom.mysteryBoxes', label: 'Mystery Boxes', icon: '🎁', category: 'class', graded: false,
    defaults: { title: 'Open a box', boxes: ['Name three animals that live in water.', 'Spell the word "because".', 'What is 9 × 6?', 'Say a sentence with "happy".', 'Name a planet with rings.', 'Blue + yellow = ?'] },
    fields: [ TITLE, { key: 'boxes', kind: 'lines', label: 'Box contents', rows: 7 } ] },
  { type: 'custom.answerCatcher', label: 'Answer Catcher', icon: '⭐', category: 'arcade', graded: true, defaults: {
    title: 'صائد الإجابات',
    statements: [
      { text: 'الحرارة تنتقل من الأسخن إلى الأبرد', ok: true },
      { text: 'الماء له حرارة نوعية أقل من الحديد', ok: false },
      { text: 'الحرارة النوعية للماء أعلى من الحديد', ok: true },
      { text: 'درجة الحرارة والحرارة نفس الشيء تمامًا', ok: false },
    ],
    correctToWin: 4,
  },
    schema: '{ statements: [{text, ok}] }' },
  { type: 'custom.snakeKnowledge', label: 'Snake Knowledge', icon: '🐍', category: 'arcade', graded: true, defaults: {
    title: 'ثعبان المعرفة',
    statements: [
      { text: 'الحرارة تنتقل من الأسخن إلى الأبرد', ok: true },
      { text: 'الماء له حرارة نوعية أقل من الحديد', ok: false },
      { text: 'في التفاعل الباعث للحرارة الإنثالبي سالبة', ok: true },
      { text: 'معادلة الحرارة هي q = m ÷ ΔT', ok: false },
    ],
    correctToWin: 4,
  },
    schema: '{ statements: [{text, ok}] }' },
  { type: 'custom.answerCannon', label: 'Answer Cannon', icon: '💣', category: 'arcade', graded: true, defaults: {
    title: 'مدفع الإجابات',
    questions: [
      { q: 'ما رمز الحرارة؟', correct: 'q', wrong: ['T', 'H', 'C'] },
      { q: 'ما وحدة الحرارة النوعية؟', correct: 'J/g°C', wrong: ['J/°C', 'g/°C', '°C/J'] },
      { q: 'اتجاه انتقال الحرارة دائمًا؟', correct: 'من الأسخن إلى الأبرد', wrong: ['من الأبرد إلى الأسخن', 'لا ينتقل أبدًا'] },
      { q: 'معادلة حساب الحرارة؟', correct: 'q = ς × m × ΔT', wrong: ['q = m ÷ ΔT', 'q = ς + m', 'q = ΔT ÷ m'] },
    ],
    correctToWin: 4,
  },
    schema: '{ questions: [{q, correct, wrong:[]}] }' },
];

export const GAME_META = Object.fromEntries(GAME_BLOCKS.map((g) => [g.type, g]));
export const GAME_BLOCK_TYPES = GAME_BLOCKS.map((g) => g.type);
export const isGameBlock = (type) => Object.prototype.hasOwnProperty.call(GAME_META, type);
export function makeGameProps(type) {
  const m = GAME_META[type];
  return m ? JSON.parse(JSON.stringify(m.defaults)) : null;
}
