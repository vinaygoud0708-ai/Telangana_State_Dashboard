import type { Config } from 'tailwindcss'
import plugin from 'tailwindcss/plugin'
import { tailwindColors, themeVars } from './src/theme/tokens'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // backgrounds, borders, rings: the "surface" scale; text: the "text" scale (see src/theme/tokens.ts)
      colors: {
        ...tailwindColors('s'),
        white: 'rgb(var(--s-white) / <alpha-value>)',
        /** always white: see-through highlights on the dark header bars */
        glass: '#ffffff',
      },
      textColor: {
        ...tailwindColors('t'),
        white: '#ffffff',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'Noto Sans Telugu Variable', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
        display: ['Manrope Variable', 'Manrope', 'Noto Sans Telugu Variable', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.08)',
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ':root': {
          ...themeVars(false),
          '--shadow-card': '0 1px 2px rgba(7, 12, 22, 0.04), 0 12px 30px -18px rgba(7, 12, 22, 0.22)',
          '--shadow-lift': '0 18px 50px -24px rgba(7, 12, 22, 0.4)',
        },
        ":root[data-theme='dark']": {
          ...themeVars(true),
          '--shadow-card': '0 0 0 1px rgba(120, 150, 210, 0.06), 0 14px 34px -18px rgba(0, 0, 0, 0.75)',
          '--shadow-lift': '0 18px 50px -20px rgba(0, 0, 0, 0.85)',
        },
      })
    }),
  ],
} satisfies Config
