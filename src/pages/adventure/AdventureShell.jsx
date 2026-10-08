import { uiText } from "../../lib/uiText.js";
// AdventureShell.jsx — shared layout for every sub-page of the game:
//   GateChallenge, Passport, Inventory, QuestLog.
// Sits on the SAME sunrise backdrop as the world map.

import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useLocale } from '../../contexts/LocaleContext';
import { UI_DARK, UI_LIGHT } from './engine/constants.js';
import SkyBackdrop from './SkyBackdrop.jsx';

export function useUI() {
  const ctx = useTheme();
  const mode = ctx?.mode || 'system';
  let prefersDark = false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  const isDark = mode === 'dark' || (mode === 'system' && prefersDark);
  return isDark ? UI_DARK : UI_LIGHT;
}

export const panelStyle = (UI) => ({
  background: UI.glassDeep,
  backdropFilter: UI.blur,
  WebkitBackdropFilter: UI.blur,
  border: `1px solid ${UI.edge}`,
  borderRadius: 5,
  boxShadow: UI.shadow,
});

export const chipStyle = (UI) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 12px',
  borderRadius: 999,
  background: 'rgba(184,134,47,0.12)',
  border: `1px solid ${UI.edge}`,
  color: UI.gold,
  fontFamily: UI.sans,
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: 1.2,
  textTransform: 'uppercase',
});

function Corner({ UI, rotate = 0, style }) {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true" style={{
      position: 'absolute',
      transform: `rotate(${rotate}deg)`,
      pointerEvents: 'none',
      opacity: 0.4,
      ...style,
    }}>
      <path d="M2 22 L2 2 L22 2 M6 30 L6 6 L30 6" stroke={UI.gold} strokeWidth="1" fill="none" />
      <circle cx="2" cy="2" r="2.4" fill={UI.gold} />
    </svg>
  );
}

export default function AdventureShell({
  title_en,
  title_ar,
  titleKey,
  subtitle,
  badge,
  accent,
  children,
  wide = false,
}) {
  const UI = useUI();
  const { lang, isRtl, t } = useLocale();
  const nav = useNavigate();

  const isAr = lang === 'ar';
  const title = titleKey
    ? t(titleKey)
    : (isAr ? (title_ar || title_en) : (title_en || title_ar));
  // Single-language display: no bilingual subtitle.
  const secondary = null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        position: 'fixed',
        inset: 0,
        overflowY: 'auto',
        color: UI.text,
        fontFamily: UI.sans,
      }}
    >
      <SkyBackdrop dim={0.28} blur={2} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        <Corner UI={UI} style={{ top: 12, insetInlineStart: 12 }} />
        <Corner UI={UI} rotate={90} style={{ top: 12, insetInlineEnd: 12 }} />

        <div style={{
          maxWidth: wide ? 1180 : 960,
          margin: '0 auto',
          padding: '32px 28px 100px',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 36 }}>
            <button
              type="button"
              onClick={() => nav('/adventure')}
              style={{
                background: UI.surface,
                backdropFilter: UI.blur,
                WebkitBackdropFilter: UI.blur,
                border: `1px solid ${UI.edge}`,
                borderRadius: 999,
                padding: '9px 18px',
                color: UI.text,
                fontFamily: UI.sans,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: 0.6,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0,
                transition: 'all 0.2s',
              }}
            >
              <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>{isRtl ? '→' : '←'}</span>
              <span>{isAr ? 'رجوع' : uiText("Back")}</span>
            </button>

            <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
              {(title || subtitle) && (
                <>
                  {title && (
                    <h1 style={{
                      fontFamily: UI.serif,
                      fontSize: 36,
                      fontWeight: 600,
                      letterSpacing: 1.4,
                      color: UI.gold,
                      margin: 0,
                      lineHeight: 1.15,
                    }}>{title}</h1>
                  )}
                  {subtitle && (
                    <p style={{
                      fontFamily: UI.sans,
                      fontSize: 10.5,
                      letterSpacing: 2,
                      textTransform: 'uppercase',
                      color: UI.gold,
                      margin: '12px 0 0',
                    }}>{subtitle}</p>
                  )}
                </>
              )}
            </div>

            <div style={{ minWidth: 96, textAlign: isRtl ? 'left' : 'right', flexShrink: 0 }}>
              {badge != null && (
                <span style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  borderRadius: 999,
                  background: accent
                    ? `linear-gradient(135deg, #D4A843, ${UI.goldLit})`
                    : UI.surface,
                  border: accent ? 'none' : `1px solid ${UI.edge}`,
                  color: accent ? '#FFFFFF' : UI.gold,
                  fontFamily: UI.sans,
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: 1.2,
                }}>
                  {badge}
                </span>
              )}
            </div>
          </div>

          <div style={{ flex: 1 }}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Panel({ children, style = {} }) {
  const UI = useUI();
  return <div style={{ ...panelStyle(UI), padding: '22px 24px', ...style }}>{children}</div>;
}

export function SectionHeading({ en, ar, enKey, count }) {
  const UI = useUI();
  const { lang, t } = useLocale();
  const isAr = lang === 'ar';
  const label = enKey ? t(enKey) : (isAr && ar ? ar : en);
  return (
    <div style={{
      display: 'flex',
      alignItems: 'baseline',
      gap: 12,
      marginBottom: 14,
      paddingBottom: 10,
      borderBottom: `1px solid ${UI.edge}`,
    }}>
      <h2 style={{
        fontFamily: UI.serif, fontSize: 20, fontWeight: 600,
        color: UI.gold, margin: 0, letterSpacing: 0.6,
      }}>
        {label}
      </h2>
      {count != null && (
        <span style={{
          fontFamily: UI.sans, fontSize: 11, letterSpacing: 1.4,
          color: UI.textDim, textTransform: 'uppercase',
        }}>
          {count}
        </span>
      )}
      {!isAr && ar && (
        <span style={{
          fontFamily: UI.arabic, fontSize: 15, color: UI.textDim,
          marginInlineStart: 'auto', direction: 'rtl',
        }}>{ar}</span>
      )}
      {isAr && en && (
        <span style={{
          fontFamily: UI.sans, fontSize: 12, color: UI.textDim,
          marginInlineStart: 'auto', direction: 'ltr',
        }}>{en}</span>
      )}
    </div>
  );
}

export function EmptyState({ en, ar, enKey }) {
  const UI = useUI();
  const { lang, t } = useLocale();
  const isAr = lang === 'ar';
  const label = enKey ? t(enKey) : (isAr && ar ? ar : en);
  return (
    <div style={{ ...panelStyle(UI), padding: '60px 32px', textAlign: 'center' }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={UI.gold}
        strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true" style={{ opacity: 0.6, marginBottom: 14 }}>
        <path d="M12 3l2.2 5.3 5.8.5-4.4 3.8 1.3 5.6L12 15.3 7.1 18.2l1.3-5.6L4 8.8l5.8-.5L12 3z" />
      </svg>
      <div style={{ fontFamily: UI.serif, fontSize: 20, color: UI.gold, marginBottom: 6 }}>
        {label}
      </div>
    </div>
  );
}
