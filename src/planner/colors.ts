/** Colours for proposed constituencies: each PC gets a well-separated hue, its ACs get distinct shades of it. */
export const PC_COLORS = [
  '#1d4ed8', '#c2410c', '#15803d', '#a21caf', '#b91c1c', '#0e7490', '#a16207', '#4338ca', '#be185d', '#047857',
  '#7c2d12', '#6d28d9', '#0369a1', '#4d7c0f', '#9f1239', '#0f766e', '#92400e', '#5b21b6', '#1e40af', '#166534',
  '#86198f', '#b45309', '#334155', '#0891b2', '#dc2626', '#65a30d',
]

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l * 100]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s * 100, l * 100]
}
function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0')
  return `#${f(0)}${f(8)}${f(4)}`
}
/** n distinct shades of a PC colour: lightness steps, with a small hue swing so neighbours differ. */
export function acShades(pcColor: string, n: number): string[] {
  const [h, s] = hexToHsl(pcColor)
  if (n <= 0) return []
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)
    const light = 30 + t * 42 // 30% .. 72%
    const hue = (h + (i % 2 === 0 ? -1 : 1) * 8 * (i % 3) + 360) % 360
    return hslToHex(hue, Math.min(90, Math.max(45, s)), light)
  })
}
export const isHex = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)
/** Readable text colour on a fill. */
export function inkOn(hex: string): string {
  // WCAG relative luminance: pick whichever of near-black or white reads better on this fill
  const ch = (i: number) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  if (!isHex(hex)) return '#ffffff'
  const L = 0.2126 * ch(0) + 0.7152 * ch(1) + 0.0722 * ch(2)
  const onWhite = 1.05 / (L + 0.05), onDark = (L + 0.05) / 0.0632 // #0b1220 has luminance ~0.0132
  return onDark >= onWhite ? '#0b1220' : '#ffffff'
}
