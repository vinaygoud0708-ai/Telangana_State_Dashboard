import type { FeatureCollection, MultiPolygon, Point, Polygon, Position } from 'geojson'

// ------------------------------------------------------------------ villages (the state village map, for the deepest zoom)
export interface VillageLayer {
  polys: FeatureCollection<Polygon | MultiPolygon, { id: string; g: number }>
  names: FeatureCollection<Point, { n: string; g: number }>
}
export interface Shape { key: number; polys: Position[][][]; box: [number, number, number, number] }
const inRing = (x: number, y: number, r: Position[]) => {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
export const inPolys = (x: number, y: number, polys: Position[][][]) => polys.some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)))
export function shapeOf(key: number, g: Polygon | MultiPolygon): Shape {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const p of polys) for (const [x, y] of p[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return { key, polys, box: [x0, y0, x1, y1] }
}
/** shapes by 0.1° grid cell, so placing ten thousand villages checks only the few shapes near each one */
const CELL = 0.1
const grids = new WeakMap<Shape[], Map<string, Shape[]>>()
function gridOf(shapes: Shape[]) {
  let g = grids.get(shapes)
  if (g) return g
  g = new Map()
  for (const s of shapes) {
    const [x0, y0, x1, y1] = s.box
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++) for (let cy = Math.floor(y0 / CELL); cy <= Math.floor(y1 / CELL); cy++) {
      const k = `${cx},${cy}`; const l = g.get(k); if (l) l.push(s); else g.set(k, [s])
    }
  }
  grids.set(shapes, g)
  return g
}
/** the shape (key) a point falls in, or the nearest shape within ~2 km for points on simplified edges */
export function placePoint(x: number, y: number, shapes: Shape[]): number {
  const g = gridOf(shapes), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL)
  let best = -1, bd = Infinity
  // the point's own cell, then its neighbours (2 km is well inside one 0.1° cell)
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    for (const s of g.get(`${cx + dx},${cy + dy}`) ?? []) {
      const [x0, y0, x1, y1] = s.box
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && inPolys(x, y, s.polys)) return s.key
      const ex = Math.max(x0 - x, 0, x - x1), ey = Math.max(y0 - y, 0, y - y1), d = ex * ex + ey * ey
      if (d < bd) { bd = d; best = s.key }
    }
  }
  return bd < 0.0004 ? best : -1
}
/**
 * Village outlines and names from the state village map, each tagged with the shape (AC number or mandal unit) its label
 * point falls in, so the map can show only the villages of the picked PC. Loaded on first use (about 3.6 MB).
 */
const memo = new Map<string, Promise<VillageLayer>>()
export function loadVillages(key: string, shapes: () => Shape[]): Promise<VillageLayer> {
  if (!memo.has(key)) { const p = build(shapes()); memo.set(key, p); p.catch(() => memo.delete(key)) }
  return memo.get(key)!
}
async function build(shapes: Shape[]): Promise<VillageLayer> {
  // the village data and outlines load only when the map first zooms to villages
  const [{ villageById }, { loadGeo }] = await Promise.all([import('../lib/data'), import('../planner/geo')])
  const geo = await loadGeo()
  const polys: VillageLayer['polys'] = { type: 'FeatureCollection', features: [] }
  const names: VillageLayer['names'] = { type: 'FeatureCollection', features: [] }
  for (const f of geo.villages.features) {
    const v = villageById.get(f.properties.id)
    const lp = v?.labelPoint
    const g = lp ? placePoint(lp[0], lp[1], shapes) : -1
    polys.features.push({ type: 'Feature', properties: { id: f.properties.id, g }, geometry: f.geometry })
    if (v && lp) names.features.push({ type: 'Feature', properties: { n: v.name, g }, geometry: { type: 'Point', coordinates: lp } })
  }
  return { polys, names }
}
