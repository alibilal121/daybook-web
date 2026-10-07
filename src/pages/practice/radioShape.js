// The radio API has returned both camelCase and (older) snake_case rows; read either.
export function episodeView(e, isAr) {
  const title = (isAr && (e.titleAr || e.title_ar)) || e.title || '';
  const description = (isAr && (e.descriptionAr || e.description_ar)) || e.description || '';
  return {
    id: e.id,
    title,
    description,
    seconds: Number(e.durationSeconds ?? e.duration_seconds) || 0,
    linesCount: Number(e.linesCount ?? e.lines_count) || 0,
    xp: Number(e.xpReward ?? e.xp_reward) || 0,
    completed: e.completed === true || e.completed === 1,
    lastLine: Number(e.lastLineIndex ?? e.last_line_index) || 0,
  };
}

// Arabic UI → Arabic translation first; every other UI → English translation first.
export function lineView(l, isAr) {
  const en = l.translation || '';
  const ar = l.translationAr || l.translation_ar || '';
  return {
    id: l.id,
    speaker: l.speaker || '',
    avatar: l.speakerAvatar || l.speaker_avatar || '',
    text: l.text || l.chinese || '',
    translation: isAr ? (ar || en) : (en || ''),
    roman: l.transliteration || l.pinyin || '',
    audio: l.audioUrl || l.audio_url || null,
  };
}
