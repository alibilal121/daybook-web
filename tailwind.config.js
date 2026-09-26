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
        sky:    token('--c-sky'),     // Body
        amber:  token('--c-amber'),   // Ledger
        violet: token('--c-violet'),  // Work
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
        sans: ['Nunito', 'Rubik', 'system-ui', '-apple-system', 'sans-serif'],
        arabic: ['Rubik', 'Nunito', 'system-ui', 'sans-serif'],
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

      boxShadow: {
        // Two shadows, not one grey blur on everything.
        soft: '0 1px 2px rgb(16 32 28 / 0.04), 0 8px 24px -12px rgb(16 32 28 / 0.12)',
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