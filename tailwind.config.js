/** Daybook — design tokens
 *
 *  Colours are driven by CSS variables (see src/index.css) so light/dark
 *  flip in one place instead of a wall of `!important` overrides.
 *  The `<alpha-value>` slot keeps opacity modifiers working: bg-pine/10.
 */
const token = (name) => `rgb(var(${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        emerald: { 50:'rgb(var(--c-pine) / 0.08)', 100:'rgb(var(--c-pine) / 0.13)', 200:'#d2dfc5', 300:'#b7cda8', 400:'#92af80', 500:'#6d8c62', 600:'#4d7258', 700:'#3b5c46', 800:'#294331', 900:'#203629' },
        sky: { DEFAULT:token('--c-sky'), 50:'rgb(var(--c-sky) / 0.08)', 100:'rgb(var(--c-sky) / 0.13)', 200:'#d0e1e2', 300:'#a8c4c9', 400:'#85a9b2', 500:'#6c929d', 600:'#557b86', 700:'#42626a', 800:'#304d55', 900:'#233a40' },
        amber: { DEFAULT:token('--c-amber'), 50:'rgb(var(--c-amber) / 0.08)', 100:'rgb(var(--c-amber) / 0.13)', 200:'#e6d8b8', 300:'#d4bb8f', 400:'#bd9c67', 500:'#ac8850', 600:'#967139', 700:'#7e5f32', 800:'#644c2b', 900:'#4b3a22' },
        violet: { DEFAULT:token('--c-violet'), 50:'rgb(var(--c-violet) / 0.08)', 100:'rgb(var(--c-violet) / 0.13)', 200:'#ded6e4', 300:'#c8bcd3', 400:'#af9cbd', 500:'#9787a7', 600:'#837493', 700:'#6f627c', 800:'#574d63', 900:'#41394a' },
        indigo: { 50:'rgb(var(--c-violet) / 0.08)', 100:'rgb(var(--c-violet) / 0.13)', 200:'#ded6e4', 300:'#c8bcd3', 400:'#af9cbd', 500:'#9787a7', 600:'#837493', 700:'#6f627c', 800:'#574d63', 900:'#41394a' },
        purple: { 50:'rgb(var(--c-violet) / 0.08)', 100:'rgb(var(--c-violet) / 0.13)', 200:'#ded6e4', 300:'#c8bcd3', 400:'#af9cbd', 500:'#9787a7', 600:'#837493', 700:'#6f627c', 800:'#574d63', 900:'#41394a' },
        // ── Surfaces ──
        paper:   token('--c-paper'),    // app background
        surface: token('--c-surface'),  // sidebar, bar, cards
        raised:  token('--c-raised'),   // hover fills, inset wells

        // ── Text ──
        ink:   token('--c-ink'),    // primary
        slate: token('--c-slate'),  // secondary
        mute:  token('--c-mute'),   // icons, hints (never body copy)

        // ── Structure ──
        line: token('--c-line'),

        // ── Accent ──
        pine: token('--c-pine'),

        // ── Track colours ──
             // Body
           // Ledger
          // Work
        // Semantic, shared with the app (lib/theme/tokens.dart)
        success: token('--c-success'),
        warning: token('--c-warning'),
        danger:  token('--c-danger'),
        info:    token('--c-info'),
        accent:  token('--c-accent'),
        // legacy aliases, so existing pages keep compiling
        trackToday:   token('--c-pine'),
        trackBody:    token('--c-sky'),
        trackLedger:  token('--c-amber'),
        trackWork:    token('--c-violet'),
        trackWidgets: token('--c-violet'),
      },

      fontFamily: {
        sans: ['Inter', 'Avenir Next', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Rubik', 'sans-serif'],
        arabic: ['Rubik', 'Tahoma', 'Arial', 'sans-serif'],
      },

      fontSize: {
        // A deliberate small-end scale — most of this UI lives under 16px.
        '2xs': ['11px', { lineHeight: '14px', letterSpacing: '0.005em' }],
        xs:    ['12px', { lineHeight: '16px' }],
        sm:    ['13.5px', { lineHeight: '18px' }],
        base:  ['15px', { lineHeight: '22px' }],
        lg:    ['17px', { lineHeight: '24px', letterSpacing: '-0.01em' }],
        xl:    ['20px', { lineHeight: '26px', letterSpacing: '-0.015em' }],
        '2xl': ['24px', { lineHeight: '30px', letterSpacing: '-0.02em' }],
      },

      borderRadius: { xl:'16px', '2xl':'22px', '3xl':'26px' },
      boxShadow: {
        // Two shadows, not one grey blur on everything.
        soft: '0 3px 12px rgb(33 58 42 / 0.03)',
        pop:  '0 2px 6px rgb(16 32 28 / 0.06), 0 18px 40px -16px rgb(16 32 28 / 0.28)',
      },

      transitionTimingFunction: {
        ribbon: 'cubic-bezier(0.34, 1.35, 0.64, 1)', // slight overshoot
      },

      keyframes: {
        sheetIn: {
          from: { transform: 'translateX(calc(var(--sheet-dir, -1) * 100%))' },
          to:   { transform: 'translateX(0)' },
        },
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        sheetIn: 'sheetIn 260ms cubic-bezier(0.32, 0.72, 0, 1)',
        fadeIn:  'fadeIn 160ms ease-out',
      },
    },
  },
  plugins: [],
};