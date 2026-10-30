// engine/constants.js — MORNING palette.
// Pale blue at the top, warm cream through the middle, gold at the horizon.
// No purple, no deep navy — this is sunrise, not night.

// Same API origin as src/api/client.js. /api on erydu.com is the SPA fallback,
// not the authenticated backend; it returns index.html instead of JSON.
export const API = import.meta.env.VITE_API_URL || 'https://realtime.erydu.com/api';
export const DRIFT_ACCEL = 320;
export const DRIFT_DAMP  = 1.8;
export const MAX_SPEED   = 260;
export const REACH       = 190;

export const PAL = {
  sky0:   '#8FB8D8',
  sky1:   '#C8D8E0',
  sky2:   '#EEDCBB',
  sky3:   '#E8B678',
  gold:       '#B8862F',
  goldBright: '#D4A843',
  goldDim:    'rgba(184,134,47,0.48)',
  goldFaint:  'rgba(184,134,47,0.16)',
  goldDeep:   '#7A5518',
  parchment:    '#241A0E',
  parchmentDim: 'rgba(74,58,34,0.72)',
  ink:          '#FFFFFF',
  shade:      'rgba(120,82,36,',
  haze:       'rgba(255,240,206,',
  star1: 'rgba(184,134,47,0.35)',
  star2: 'rgba(212,168,67,0.35)',
  star3: 'rgba(139,101,32,0.35)',
};

// Dark-mode sky — a deep night palette with the same warm golds.
export const PAL_DARK = {
  dark:   true,
  sky0:   '#060B22',
  sky1:   '#101736',
  sky2:   '#1B1A42',
  sky3:   '#2A1B3E',
  gold:       '#E8C87A',
  goldBright: '#F7E3B0',
  goldDim:    'rgba(232,200,122,0.52)',
  goldFaint:  'rgba(232,200,122,0.16)',
  goldDeep:   '#F7E3B0',
  parchment:    '#F2E8D2',
  parchmentDim: 'rgba(242,232,210,0.72)',
  ink:          '#0A0818',
};

export const UI_LIGHT = {
  surface:     'rgba(255,250,240,0.84)',
  surfaceDeep: 'rgba(255,251,243,0.94)',
  glass:       'rgba(255,250,240,0.84)',
  glassDeep:   'rgba(255,251,243,0.94)',
  edge:    'rgba(184,134,47,0.32)',
  edgeLit: 'rgba(184,134,47,0.70)',
  blur:    'blur(14px) saturate(118%)',
  gold:    '#7A5518',
  goldLit: '#B8862F',
  goldDim: 'rgba(122,85,24,0.62)',
  text:    '#241A0E',
  textDim: 'rgba(74,58,34,0.72)',
  ink:     '#FFFFFF',
  shadow:     '0 20px 56px rgba(110,72,28,0.20), inset 0 1px 0 rgba(255,255,255,0.6)',
  shadowLift: '0 8px 22px rgba(110,72,28,0.14)',
  serif:  '"Cormorant Garamond","Playfair Display",Georgia,serif',
  sans:   '"Inter", system-ui, sans-serif',
  arabic: '"Cairo","Tajawal","Noto Naskh Arabic",system-ui,sans-serif',
};

export const UI_DARK = {
  surface:     'rgba(9,11,26,0.72)',
  surfaceDeep: 'rgba(7,9,22,0.90)',
  glass:       'rgba(9,11,26,0.72)',
  glassDeep:   'rgba(7,9,22,0.90)',
  edge:    'rgba(232,200,122,0.20)',
  edgeLit: 'rgba(232,200,122,0.58)',
  blur:    'blur(20px) saturate(130%)',
  gold:    '#E8C87A',
  goldLit: '#F7E3B0',
  goldDim: 'rgba(232,200,122,0.52)',
  text:    '#F2E8D2',
  textDim: 'rgba(242,232,210,0.54)',
  ink:     '#0A0818',
  shadow:     '0 24px 70px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,240,200,0.06)',
  shadowLift: '0 10px 34px rgba(0,0,0,0.50)',
  serif:  '"Cormorant Garamond","Playfair Display",Georgia,serif',
  sans:   '"Inter", system-ui, sans-serif',
  arabic: '"Cairo","Tajawal","Noto Naskh Arabic",system-ui,sans-serif',
};

export const UI = UI_LIGHT;
