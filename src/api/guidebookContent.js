function decode(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}
export function readableGuideText(value) {
  value = decode(value);
  if (value == null) return '';
  if (Array.isArray(value)) return value.map(readableGuideText).filter(Boolean).join('\n\n');
  if (typeof value === 'object') return Object.entries(value).filter(([key]) => !['id', 'audio_url', 'audioUrl', 'metadata', 'image_url', 'image_alt', 'type'].includes(key)).map(([, child]) => readableGuideText(child)).filter(Boolean).join('\n');
  return String(value);
}
export function normalizeGuidebook(data) {
  if (!data || data.id === null) return null;
  const rawTips = decode(data.tips);
  const tipItems = Array.isArray(rawTips) ? rawTips : rawTips ? [rawTips] : [];
  const cover = tipItems.find(t => t?.type === 'unit-cover');
  const rawPhrases = decode(data.keyPhrases ?? data.key_phrases);
  return { ...data, grammar: readableGuideText(data.grammarNotes ?? data.grammar_notes ?? data.grammar),
    key_phrases: Array.isArray(rawPhrases) ? rawPhrases.map(p => typeof p === 'string' ? { text: p } : p) : (rawPhrases ? [{ text: readableGuideText(rawPhrases) }] : []),
    image_url: cover?.image_url, image_alt: cover?.image_alt,
    tips: tipItems.filter(t => t?.type !== 'unit-cover').map(t => typeof t === 'string' ? t : ({...t,text:readableGuideText(t)})) };
}
