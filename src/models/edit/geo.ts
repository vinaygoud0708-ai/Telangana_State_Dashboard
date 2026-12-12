import type { Feature, FeatureCollection, MultiLineString, MultiPolygon, Position } from 'geojson'
import type { Dataset } from '../pcedit/logic'

/**
 * Map geometry for the Plan editor. The model's mandal units come as SVG paths in UTM 44N metres / 100 (y down);
 * they are turned into longitude / latitude here so they sit on the same basemap as the rest of the site.
 * Seat lines come from border pieces (scripts/models_edges.py): each piece runs along one neighbour (or -1 = outer
 * edge), so a line is drawn where the two sides are in different seats and follows every edit.
 */
const k0 = 0.9996, A = 6378137, F = 1 / 298.257223563, E2 = F * (2 - F), EP2 = E2 / (1 - E2)
const E1 = (1 - Math.sqrt(1 - E2)) / (1 + Math.sqrt(1 - E2)), LON0 = (81 * Math.PI) / 180
/** SVG unit (x, y) -> [lon, lat] (inverse transverse Mercator, zone 44N). */
export function toLonLat(x: number, y: number): [number, number] {
  const ex = x * 100 - 500000, M = (-y * 100) / k0
  const mu = M / (A * (1 - E2 / 4 - (3 * E2 * E2) / 64 - (5 * E2 ** 3) / 256))
  const p1 = mu + ((3 * E1) / 2 - (27 * E1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * E1 ** 2) / 16 - (55 * E1 ** 4) / 32) * Math.sin(4 * mu)
    + ((151 * E1 ** 3) / 96) * Math.sin(6 * mu) + ((1097 * E1 ** 4) / 512) * Math.sin(8 * mu)
  const s = Math.sin(p1), c = Math.cos(p1), t = Math.tan(p1)
  const N1 = A / Math.sqrt(1 - E2 * s * s), T1 = t * t, C1 = EP2 * c * c, R1 = (A * (1 - E2)) / (1 - E2 * s * s) ** 1.5, D = ex / (N1 * k0)
  const lat = p1 - ((N1 * t) / R1) * ((D * D) / 2 - ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * EP2) * D ** 4) / 24 + ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * EP2 - 3 * C1 * C1) * D ** 6) / 720)
  const lon = LON0 + (D - ((1 + 2 * T1 + C1) * D ** 3) / 6 + ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * EP2 + 24 * T1 * T1) * D ** 5) / 120) / c
  const r = (v: number) => Math.round(((v * 180) / Math.PI) * 1e5) / 1e5
  return [r(lon), r(lat)]
}

/** Rings of an SVG path ("M x,y L x,y ... Z" repeated), in SVG units. */
export function ringsOf(path: string): number[][][] {
  return path.split('M').map((r) => r.replace(/Z/g, '').trim()).filter(Boolean).map((r) => r.split('L').map((p) => p.split(',').map(Number)))
}
const area = (r: number[][]) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return s / 2 }
export function inRing(p: number[], r: number[][]) {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
/** Polygons (outer ring + holes) of a unit, in SVG units: a ring inside a larger ring of the same unit is its hole. */
export function polysOf(path: string): number[][][][] {
  const rings = ringsOf(path).filter((r) => r.length >= 3).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))
  const out: number[][][][] = []
  for (const r of rings) {
    const host = out.find((p) => inRing(r[0], p[0]))
    if (host) host.push(r); else out.push([r])
  }
  return out
}
const close = (r: Position[]) => (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1]) ? [...r, r[0]] : r)

export interface UnitGeo {
  /** unit polygons in lon/lat */
  polys: Position[][][][]
  /** [x0, y0, x1, y1] lon/lat */
  box: [number, number, number, number][]
  /** label point lon/lat (the model's own centre) */
  centre: [number, number][]
  /** border pieces: unit, neighbour (-1 = outside), lon/lat line */
  pieces: Array<{ i: number; j: number; line: Position[] }>
  bbox: [number, number, number, number]
}
export function buildGeo(ds: Dataset, edges: { pieces: Array<[number, number, number[]]> }): UnitGeo {
  const polys = ds.units.map((u) => polysOf(u.path).map((p) => p.map((r) => close(r.map(([x, y]) => toLonLat(x, y))))))
  const box = polys.map((ps) => {
    let x0 = 180, y0 = 90, x1 = -180, y1 = -90
    for (const p of ps) for (const [x, y] of p[0]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    return [x0, y0, x1, y1] as [number, number, number, number]
  })
  const centre = ds.units.map((u) => toLonLat(u.cx, u.cy))
  const pieces = edges.pieces.map(([i, j, f]) => {
    const line: Position[] = []
    for (let k = 0; k + 1 < f.length; k += 2) line.push(toLonLat(f[k], f[k + 1]))
    return { i, j, line }
  })
  let bx0 = 180, by0 = 90, bx1 = -180, by1 = -90
  for (const b of box) { bx0 = Math.min(bx0, b[0]); by0 = Math.min(by0, b[1]); bx1 = Math.max(bx1, b[2]); by1 = Math.max(by1, b[3]) }
  return { polys, box, centre, pieces, bbox: [bx0, by0, bx1, by1] }
}

/** Unit fills; `c` colour, `own` seat index (-1 = not in a seat). Units outside the plan (`skip`) are left out. */
export function unitFeatures(g: UnitGeo, own: Int32Array, inPlan: boolean[], color: (i: number) => string, extra?: (i: number) => Record<string, unknown>): FeatureCollection<MultiPolygon> {
  const features: Feature<MultiPolygon>[] = []
  g.polys.forEach((p, i) => {
    if (!inPlan[i]) return
    features.push({ type: 'Feature', id: i, properties: { i, c: color(i), own: own[i], ...extra?.(i) }, geometry: { type: 'MultiPolygon', coordinates: p } })
  })
  return { type: 'FeatureCollection', features }
}

/** Lines along pieces where `differ(a, b)` holds (b = -1 for the outer edge); units outside the plan are skipped. */
export function linesWhere(g: UnitGeo, inPlan: boolean[], differ: (a: number, b: number) => boolean): MultiLineString {
  const coordinates: Position[][] = []
  for (const p of g.pieces) {
    if (!inPlan[p.i]) continue
    if (p.j >= 0 && !inPlan[p.j]) continue
    if (differ(p.i, p.j)) coordinates.push(p.line)
  }
  return { type: 'MultiLineString', coordinates }
}

export function boxOf(g: UnitGeo, units: number[]): [number, number, number, number] | null {
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90
  for (const i of units) { const b = g.box[i]; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]) }
  return units.length ? [x0, y0, x1, y1] : null
}
