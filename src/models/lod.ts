
/**
 * Shared look and "level by zoom" rules for the Mapping models maps (Ready plans and the Plan editor).
 * Whole state: the Parliament seats (PCs) only, each with its own colour, border colour and name. Zoom in (or pick a PC):
 * Assembly seats (ACs) with their names. Zoom in more: mandal lines and names. More: village lines and names.
 * Each level shows only its own lines and names, so the map stays clean.
 */

// ------------------------------------------------------------------ colours: 26 clearly different PC colours
function hsl(h: number, s: number, l: number): string {
  s /= 100; l /= 100
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0')
  return `#${f(0)}${f(8)}${f(4)}`
}
/** hue steps of 7/26 of the circle, so PCs with nearby numbers (often neighbours) get far-apart hues */
const HUES = Array.from({ length: 26 }, (_, i) => ((i * 7) % 26) * (360 / 26) + 6)
// rich, deep tones (no pale pastels): clear on the dark look and in print
const TONE: Array<[number, number]> = [[78, 46], [70, 37], [84, 54]]
export const PC26 = HUES.map((h, i) => hsl(h, TONE[i % 3][0], TONE[i % 3][1]))
/** border colour of each PC: a deep tone of its own hue */
export const PC26_LINE = HUES.map((h) => hsl(h, 85, 24))
/** colours of PC i; order = palette slot of each PC (see colourOrder), so touching PCs get clearly different colours */
export type Order = number[] | null | undefined
const slot = (i: number, o: Order) => ((((o?.[i] ?? i) % 26) + 26) % 26)
export const pcFill = (i: number, o?: Order) => PC26[slot(i, o)]
export const pcLine = (i: number, o?: Order) => PC26_LINE[slot(i, o)]
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
function dist(a: string, b: string) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b), rm = (r1 + r2) / 2
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2)
}
/**
 * Give each of n PCs its own palette colour (all different), choosing for each PC the free colour that is most unlike
 * the colours of the PCs it touches. pairs = touching PCs (indexes). Same input, same colours.
 */
export function colourOrder(n: number, pairs: Array<[number, number]>): number[] {
  const nb: Array<Set<number>> = Array.from({ length: n }, () => new Set())
  for (const [a, b] of pairs) if (a !== b && a < n && b < n) { nb[a].add(b); nb[b].add(a) }
  const out = new Array<number>(n).fill(-1)
  const used = new Set<number>()
  const seq = [...Array(n).keys()].sort((a, b) => nb[b].size - nb[a].size || a - b)
  for (const i of seq) {
    let best = -1, bd = -1
    for (let c = 0; c < 26; c++) {
      if (used.has(c) && used.size < 26) continue
      let d = Infinity
      for (const j of nb[i]) if (out[j] >= 0) d = Math.min(d, dist(PC26[c], PC26[out[j]]))
      if (d > bd + 1e-9) { bd = d; best = c }
    }
    out[i] = best
    used.add(best)
  }
  return out
}
// ------------------------------------------------------------------ colours: each Assembly seat (AC) its own deep colour
/** 36 deep, clearly different AC colours (hue steps of 11/36 of the circle, three depths): every one dark enough for white text */
const AC_HUES = Array.from({ length: 36 }, (_, i) => ((i * 11) % 36) * 10 + 4)
const AC_TONE: Array<[number, number]> = [[72, 34], [64, 42], [80, 28]]
export const AC36 = AC_HUES.map((h, i) => hsl(h, AC_TONE[i % 3][0], AC_TONE[i % 3][1]))
/**
 * A palette slot for each of n ACs: each AC gets the colour most unlike its touching ACs and the ACs of its own PC
 * (pairs), using little-used colours first. Same input, same colours.
 */
export function acColourOrder(n: number, pairs: Array<[number, number]>): number[] {
  const nb: Array<Set<number>> = Array.from({ length: n }, () => new Set())
  for (const [a, b] of pairs) if (a !== b && a < n && b < n && a >= 0 && b >= 0) { nb[a].add(b); nb[b].add(a) }
  const out = new Array<number>(n).fill(-1)
  const used = new Array<number>(AC36.length).fill(0)
  const seq = [...Array(n).keys()].sort((a, b) => nb[b].size - nb[a].size || a - b)
  for (const i of seq) {
    let best = 0, bd = -1
    for (let c = 0; c < AC36.length; c++) {
      let d = 1e6
      for (const j of nb[i]) if (out[j] >= 0) d = Math.min(d, out[j] === c ? 0 : dist(AC36[c], AC36[out[j]]))
      const score = d - used[c] * 25
      if (score > bd + 1e-9) { bd = score; best = c }
    }
    out[i] = best
    used[best]++
  }
  return out
}
export const acFill = (slot: number) => AC36[((slot % AC36.length) + AC36.length) % AC36.length]

/** touching PCs from their outlines: PCs that have outline points in the same ~2 km grid cell */
export function touchingPcs(outlines: Array<Array<[number, number]>>, cell = 0.02): Array<[number, number]> {
  const owners = new Map<string, Set<number>>()
  outlines.forEach((pts, i) => {
    for (const [x, y] of pts) {
      const gx = Math.round(x / cell), gy = Math.round(y / cell)
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const k = `${gx + dx},${gy + dy}`
        let s = owners.get(k)
        if (!s) owners.set(k, (s = new Set()))
        s.add(i)
      }
    }
  })
  const pairs = new Set<string>()
  for (const s of owners.values()) if (s.size > 1) { const a = [...s]; for (const x of a) for (const y of a) if (x < y) pairs.add(`${x},${y}`) }
  return [...pairs].map((k) => k.split(',').map(Number) as [number, number])
}

// ------------------------------------------------------------------ look (shared by both maps, kept in this browser)
export type NameStyle = 'both' | 'num' | 'name'
export interface Look {
  basemap: boolean
  /** fill strength 0.2 .. 1 */
  fill: number
  /** how deep the colours are */
  shade: 'light' | 'medium' | 'dark'
  /** clean map: each zoom level shows only its own lines and names */
  byZoom: boolean
  pcNames: boolean
  pcNameSize: number
  /** PC border colour: each PC its own, or one colour for all */
  pcBorder: 'own' | 'black' | 'red'
  pcWidth: number
  acNames: boolean
  acNameSize: number
  acNameStyle: NameStyle
  acBorder: string
  acWidth: number
  /** AC fills: each AC its own deep colour, shades of their PC's colour, or the PC colour itself */
  acColors: 'own' | 'shades' | 'pc'
  mandalLines: boolean
  mandalNames: boolean
  villageLines: boolean
  villageNames: boolean
  districts: boolean
  /** other PCs while one is picked */
  others: 'hide' | 'fade' | 'show'
  /** 3D: tilted map with raised seats */
  d3: boolean
  /** height of raised seats in 3D, 0 = flat */
  raise: number
  /** set once the bold-colour default has been applied to a saved look */
  bold2: boolean
  /** set once "each AC its own colour" has been made the default for a saved look */
  acOwn: boolean
}
export const DEFAULT_LOOK: Look = {
  basemap: true, fill: 0.85, shade: 'dark', byZoom: true,
  pcNames: true, pcNameSize: 1, pcBorder: 'own', pcWidth: 3,
  acNames: true, acNameSize: 1, acNameStyle: 'both', acBorder: '#0b1220', acWidth: 1.4, acColors: 'own',
  mandalLines: true, mandalNames: true, villageLines: true, villageNames: true, districts: false,
  others: 'hide', d3: false, raise: 1, bold2: true, acOwn: true,
}
export const LOOK_KEY = 'tsd-models-look-v1'
export function loadLook(): Look {
  try {
    const v = JSON.parse(localStorage.getItem(LOOK_KEY) ?? '{}') as Partial<Look>
    const out = { ...DEFAULT_LOOK }
    for (const k of Object.keys(DEFAULT_LOOK) as Array<keyof Look>) if (v[k] !== undefined && typeof v[k] === typeof DEFAULT_LOOK[k]) (out as Record<string, unknown>)[k] = v[k]
    // looks saved before the bold colours: move them to the deep colours once
    if (!v.bold2) { out.shade = 'dark'; out.fill = Math.max(out.fill, 0.85); out.bold2 = true }
    // looks saved before each AC had its own colour: switch to it once (Customize can go back to shades)
    if (!v.acOwn) { out.acColors = 'own'; out.acOwn = true }
    if (!['own', 'shades', 'pc'].includes(out.acColors)) out.acColors = 'own'
    return out
  } catch { return { ...DEFAULT_LOOK } }
}
export function saveLook(l: Look) { try { localStorage.setItem(LOOK_KEY, JSON.stringify(l)) } catch { /* ignore */ } }
export const SHADE_MIX: Record<Look['shade'], number> = { light: 0.35, medium: 0.15, dark: 0 }
export const pcBorderColor = (look: Look, i: number, o?: Order) => (look.pcBorder === 'own' ? pcLine(i, o) : look.pcBorder === 'red' ? '#dc2626' : '#0b1220')

// ------------------------------------------------------------------ levels
export type Level = 'state' | 'ac' | 'mandal' | 'village'
export const LEVELS: Level[] = ['state', 'ac', 'mandal', 'village']
export const LEVEL_NAME: Record<Level, string> = { state: 'Parliament seats', ac: 'Assembly seats', mandal: 'Mandals', village: 'Villages' }
export interface Steps { ac: number; mandal: number; village: number }
/**
 * Zoom steps measured from the zoom that fits what is in view: the whole plan, one PC or one AC.
 * Whole plan: ACs one step in, mandals two, villages three. One PC: ACs at once, mandals a step in. One AC: mandals at once.
 */
export function stepsFor(kind: 'plan' | 'pc' | 'ac', fit: number): Steps {
  if (kind === 'ac') return { ac: -99, mandal: fit - 0.3, village: fit + 1.3 }
  if (kind === 'pc') return { ac: -99, mandal: fit + 0.9, village: fit + 2.2 }
  return { ac: fit + 0.9, mandal: fit + 2.1, village: fit + 3.3 }
}
export const levelOf = (z: number, s: Steps): Level => (z >= s.village ? 'village' : z >= s.mandal ? 'mandal' : z >= s.ac ? 'ac' : 'state')
export const atLeast = (l: Level, m: Level) => LEVELS.indexOf(l) >= LEVELS.indexOf(m)

/** what to draw at a level (with byZoom off, everything the switches allow) */
export function shows(look: Look, level: Level, pcPicked: boolean) {
  const all = !look.byZoom
  // Assembly seats always show beside the Parliament seats (owner, 17 Dec): AC lines and names at the whole-state view too
  const ac = true
  /** fill by AC colour (else by PC colour): the whole-state view keeps one colour per PC */
  const acFill = all || pcPicked || atLeast(level, 'ac')
  const mandal = all || atLeast(level, 'mandal')
  const village = atLeast(level, 'village')
  return {
    pcNames: look.pcNames && (all || (!pcPicked && level === 'state')),
    acLines: ac,
    acFill,
    acNames: look.acNames && (all || level !== 'village'),
    mandalLines: look.mandalLines && mandal,
    mandalNames: look.mandalNames && mandal && (all || level === 'mandal'),
    villageLines: look.villageLines && village,
    villageNames: look.villageNames && village,
    districts: look.districts,
  }
}

/** rough area (square degrees) of polygons: enough to put the names of big PCs first */
export function areaOf(polys: number[][][][]): number {
  let a = 0
  for (const p of polys) {
    const r = p[0]
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1])
  }
  return Math.abs(a / 2)
}
