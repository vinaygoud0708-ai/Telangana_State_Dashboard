/**
 * Colour tokens for the two looks of the app.
 *
 * Every Tailwind colour class reads a CSS variable, so one switch on <html data-theme> re-colours
 * the whole app. Backgrounds, borders and rings use the "surface" scale; text uses the "text"
 * scale. In the dark look the two scales go opposite ways: a pale tint behind (bg-rose-50)
 * becomes a deep tint, and dark text (text-rose-700) becomes a bright one, so every existing
 * pairing keeps its contrast without touching the components.
 */
import colors from 'tailwindcss/colors'

type Scale = Record<string, string>

export const INK: Scale = {
  950: '#070c16', 900: '#0b1220', 800: '#111b2e', 700: '#1a2740', 600: '#263653', 500: '#3b4c6b',
  400: '#657491', 300: '#98a3b8', 200: '#c9d0dc', 100: '#edf0f5', 50: '#f7f8fb',
}
export const GOLD: Scale = { 700: '#8a6415', 600: '#b8860b', 500: '#d6a93b', 400: '#e7bf5a', 300: '#f2d27a' }

/** Families whose classes appear in the code. */
export const FAMILIES = ['rose', 'amber', 'emerald', 'teal', 'sky', 'blue', 'violet', 'orange', 'red', 'slate', 'green', 'yellow', 'purple', 'indigo', 'pink', 'cyan', 'lime', 'fuchsia'] as const
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']

function lightScale(fam: string): Scale {
  const base = { ...(colors as unknown as Record<string, Scale>)[fam] }
  if (fam === 'teal') { base['500'] = '#0f766e'; base['400'] = '#14b8a6' }
  return base
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`
/** a over b, a's weight w */
export const mix = (a: string, b: string, w: number) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v * w + y[i] * (1 - w))) }
export const rgb = (h: string) => hex(h).join(' ')

/** The dark look: deep night-blue page, raised navy panels, jewel-tone accents. */
export const DARK = {
  page: '#0a1324',
  surface: '#111d36',
  raised: '#1a2947',
  line: '#24365a',
}

const darkSurfaceInk: Scale = {
  50: DARK.page, 100: DARK.raised, 200: '#2b3f66', 300: '#3c5381', 400: '#5a6f99', 500: '#7183a8',
  600: '#2a3d66', 700: '#22335a', 800: '#3d67e6', 900: '#2f56d6', 950: '#050a17',
}
const darkTextInk: Scale = {
  950: '#f7f9fe', 900: '#eef2fa', 800: '#dfe6f3', 700: '#cdd6e8', 600: '#b3bfd6', 500: '#9babc8', 400: '#8697b8',
  300: INK[300], 200: INK[200], 100: INK[100], 50: INK[50],
}

function darkSurface(fam: string): Scale {
  const c = lightScale(fam)
  return {
    ...c,
    50: mix(c['800'], DARK.surface, 0.32),
    100: mix(c['800'], DARK.surface, 0.5),
    200: mix(c['700'], DARK.surface, 0.7),
    300: c['600'],
  }
}
function darkText(fam: string): Scale {
  const c = lightScale(fam)
  return { ...c, 500: c['400'], 600: c['400'], 700: c['300'], 800: c['200'], 900: c['100'], 950: c['50'] }
}

export interface ThemeVars { [name: string]: string }

/** CSS variables (as "r g b") for one look. */
export function themeVars(dark: boolean): ThemeVars {
  const v: ThemeVars = {}
  const put = (kind: 's' | 't', fam: string, sc: Scale) => { for (const k of Object.keys(sc)) v[`--${kind}-${fam}-${k}`] = rgb(sc[k]) }
  put('s', 'ink', dark ? darkSurfaceInk : INK)
  put('t', 'ink', dark ? darkTextInk : INK)
  put('s', 'gold', GOLD)
  put('t', 'gold', dark ? { ...GOLD, 700: GOLD[300], 600: GOLD[400] } : GOLD)
  for (const f of FAMILIES) {
    put('s', f, dark ? darkSurface(f) : lightScale(f))
    put('t', f, dark ? darkText(f) : lightScale(f))
  }
  v['--s-white'] = rgb(dark ? DARK.surface : '#ffffff')
  return v
}

/** Tailwind colour config that reads the variables. */
export function tailwindColors(kind: 's' | 't') {
  const out: Record<string, Record<string, string> | string> = {}
  const scale = (fam: string, keys: string[]) => Object.fromEntries(keys.map((k) => [k, `rgb(var(--${kind}-${fam}-${k}) / <alpha-value>)`]))
  out.ink = scale('ink', Object.keys(INK))
  out.gold = scale('gold', Object.keys(GOLD))
  for (const f of FAMILIES) out[f] = scale(f, SHADES)
  return out
}
