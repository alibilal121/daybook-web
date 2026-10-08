// Matches Flutter's _destinations colors
export const TRACKS = {
  today:   { color: '#2B6E63' },
  body:    { color: '#3E9AD8' },
  ledger:  { color: '#E8A33D' },
  work:    { color: '#7A5AF8' },
  widgets: { color: '#6C5CE7' },
};

export const trackColor = (id) => TRACKS[id]?.color || '#6B7C76';
