// engine/tracks.js — auto-generated.
// Keep the folder small: only add files you actually want in the picker.

export const TRACKS = [
  { id: 'study', label: 'Study', blurb: 'Warm ambient bed', src: '/audio/study.mp3', category: 'study' },
  { id: 'lofi', label: 'Lo-fi', blurb: 'Soft beats, low tempo', src: '/audio/lofi.mp3', category: 'lofi' },
  { id: 'piano', label: 'Piano', blurb: 'Solo piano, gentle', src: '/audio/piano.mp3', category: 'piano' },
  { id: 'nature', label: 'Nature', blurb: 'Rain, wind, distant birds', src: '/audio/nature.mp3', category: 'nature' },
  { id: 'piano-almost-bliss', label: 'Almost Bliss', blurb: 'Kevin MacLeod · CC-BY', src: '/audio/piano/Almost_Bliss.mp3', category: 'piano' },
  { id: 'piano-deliberate-thought', label: 'Deliberate Thought', blurb: 'Kevin MacLeod · CC-BY', src: '/audio/piano/Deliberate_Thought.mp3', category: 'piano' },
  { id: 'piano-meditation-impromptu-01', label: 'Meditation Impromptu 01', blurb: 'Kevin MacLeod · CC-BY', src: '/audio/piano/Meditation_Impromptu_01.mp3', category: 'piano' },
  { id: 'piano-windswept', label: 'Windswept', blurb: 'Kevin MacLeod · CC-BY', src: '/audio/piano/Windswept.mp3', category: 'piano' },
  { id: 'piano-winter-chimes', label: 'Winter Chimes', blurb: 'Kevin MacLeod · CC-BY', src: '/audio/piano/Winter_Chimes.mp3', category: 'piano' },
];

export const CATEGORIES = [
  { id: 'study',  label: 'Study'  },
  { id: 'lofi',   label: 'Lo-fi'  },
  { id: 'piano',  label: 'Piano'  },
  { id: 'nature', label: 'Nature' },
];

export const DEFAULT_TRACK_ID = 'study';
export const TRACK_KEY = 'adventure_sound_track';
export const CATEGORY_KEY = 'adventure_sound_category';

export function readStoredTrack(fallback = DEFAULT_TRACK_ID) {
  try {
    const v = localStorage.getItem(TRACK_KEY);
    return TRACKS.some((t) => t.id === v) ? v : fallback;
  } catch { return fallback; }
}

export function storeTrack(id) {
  try { localStorage.setItem(TRACK_KEY, id); } catch {}
}

export function readStoredCategory(fallback = 'study') {
  try {
    const v = localStorage.getItem(CATEGORY_KEY);
    return CATEGORIES.some((c) => c.id === v) ? v : fallback;
  } catch { return fallback; }
}

export function storeCategory(id) {
  try { localStorage.setItem(CATEGORY_KEY, id); } catch {}
}

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}

export function tracksInCategory(cat) {
  return TRACKS.filter((t) => t.category === cat);
}