import { uiText } from "../../lib/uiText.js";
// SoundPicker.jsx — pick which study track plays under the game.
//
//   Row 1 — categories: Study · Lo-fi · Piano · Nature
//   Row 2 — "now playing" strip
//   Row 3 — track list for the active category (piano is scrollable)
//
// Only one track plays at a time.

import { useEffect, useMemo, useState } from 'react';
import { Audio } from './engine/index.js';
import {
  CATEGORIES,
  TRACKS,
  readStoredTrack,
  storeTrack,
  readStoredCategory,
  storeCategory,
  tracksInCategory,
  trackById,
} from './engine/tracks.js';

export default function SoundPicker({ label = 'Sound', soundOn, onToggle, onClose }) {
  const [activeId, setActiveId] = useState(() => readStoredTrack());
  const [category, setCategory] = useState(() => readStoredCategory());

  // Boot engine + switch bed when activeId changes
  useEffect(() => {
    Audio.init();
    Audio.setTrack(activeId);
  }, [activeId]);

  // Keep category in sync with the active track on first load
  useEffect(() => {
    const t = trackById(activeId);
    if (t && t.category !== category) setCategory(t.category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tracksHere = useMemo(() => tracksInCategory(category), [category]);

  const pickCategory = (id) => {
    storeCategory(id);
    setCategory(id);
    const first = tracksInCategory(id)[0];
    if (first) {
      storeTrack(first.id);
      setActiveId(first.id);
    }
  };

  const pickTrack = (id) => {
    storeTrack(id);
    setActiveId(id);
  };

  const activeTrack = trackById(activeId);
  const isPiano = category === 'piano';

  return (
    <div>
      {label && (
        <div
          style={{
            fontSize: 11,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: 'rgba(240,228,200,0.4)',
            fontFamily: '"Inter", system-ui, sans-serif',
            marginBottom: 8,
          }}
        >
          {label}
        </div>
      )}

      {/* optional in-picker sound toggle — shown when the parent passes soundOn */}
      {typeof soundOn === 'boolean' && typeof onToggle === 'function' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
            padding: '8px 12px',
            borderRadius: 10,
            background: 'rgba(232,200,122,0.08)',
            border: '1px solid rgba(232,200,122,0.22)',
            fontFamily: '"Inter", system-ui, sans-serif',
          }}
        >
          <span style={{
            fontSize: 10.5, letterSpacing: 1.4, textTransform: 'uppercase',
            color: 'rgba(184,134,47,0.85)',
          }}>{uiText("Sound ")}{soundOn ? 'on' : uiText("off")}
          </span>
          <button
            type="button"
            onClick={onToggle}
            style={{
              minWidth: 54,
              padding: '4px 12px',
              borderRadius: 999,
              border: '1px solid rgba(184,134,47,0.45)',
              background: soundOn ? '#B8862F' : 'transparent',
              color: soundOn ? '#FFFFFF' : '#B8862F',
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: 1,
              cursor: 'pointer',
              fontFamily: '"Inter", system-ui, sans-serif',
            }}
          >
            {soundOn ? 'On' : uiText("Off")}
          </button>
        </div>
      )}

      {/* category tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          marginBottom: 10,
        }}
      >
        {CATEGORIES.map((c) => {
          const on = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => pickCategory(c.id)}
              style={{
                padding: '9px 6px',
                borderRadius: 10,
                background: on
                  ? 'linear-gradient(135deg, rgba(232,200,122,0.24), rgba(196,118,90,0.20))'
                  : 'rgba(12,14,30,0.55)',
                border:
                  '1.5px solid ' +
                  (on ? 'rgba(232,200,122,0.9)' : 'rgba(232,200,122,0.20)'),
                color: on ? '#F5DCA0' : 'rgba(240,228,200,0.7)',
                fontFamily: '"Inter", system-ui, sans-serif',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 0.5,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: on ? '0 4px 16px rgba(232,200,122,0.20)' : 'none',
              }}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* now playing */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 12px',
          borderRadius: 10,
          background: 'rgba(232,200,122,0.08)',
          border: '1px solid rgba(232,200,122,0.22)',
          marginBottom: 10,
          fontFamily: '"Inter", system-ui, sans-serif',
        }}
      >
        <span style={{ fontSize: 14 }}>🔊</span>
        <span
          style={{
            flex: 1,
            color: '#F5DCA0',
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: 0.3,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {activeTrack?.label || 'None'}
        </span>
        <span
          style={{
            color: 'rgba(240,228,200,0.45)',
            fontSize: 10,
            letterSpacing: 1.2,
            textTransform: 'uppercase',
          }}
        >
          {activeTrack?.category || ''}
        </span>
      </div>

      {/* track list */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 6,
          maxHeight: isPiano ? 260 : 160,
          overflowY: isPiano ? 'auto' : 'hidden',
          paddingRight: isPiano ? 4 : 0,
        }}
      >
        {tracksHere.map((t) => {
          const on = activeId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => pickTrack(t.id)}
              title={t.blurb}
              aria-pressed={on}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 8,
                background: on
                  ? 'rgba(232,200,122,0.16)'
                  : 'rgba(12,14,30,0.45)',
                border:
                  '1px solid ' +
                  (on ? 'rgba(232,200,122,0.9)' : 'rgba(232,200,122,0.16)'),
                color: on ? '#F5DCA0' : 'rgba(240,228,200,0.72)',
                fontFamily: '"Inter", system-ui, sans-serif',
                fontSize: 11,
                fontWeight: on ? 700 : 500,
                letterSpacing: 0.2,
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s',
                minHeight: 34,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  width: 14,
                  textAlign: 'center',
                  flexShrink: 0,
                  opacity: on ? 1 : 0.5,
                }}
              >
                {on ? '▶' : '♪'}
              </span>
              <span
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  flex: 1,
                }}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {isPiano && (
        <div
          style={{
            fontSize: 10,
            color: 'rgba(240,228,200,0.35)',
            fontFamily: '"Inter", system-ui, sans-serif',
            textAlign: 'center',
            marginTop: 8,
            letterSpacing: 0.6,
          }}
        >
          {tracksHere.length}{uiText(" tracks · scroll to browse")}</div>
      )}

      <div
        style={{
          fontSize: 10,
          color: 'rgba(240,228,200,0.28)',
          fontFamily: '"Inter", system-ui, sans-serif',
          textAlign: 'center',
          marginTop: 10,
          letterSpacing: 0.3,
          lineHeight: 1.5,
        }}
      >{uiText("Music by Kevin MacLeod (incompetech.com) · CC BY 4.0")}</div>
    </div>
  );
}
