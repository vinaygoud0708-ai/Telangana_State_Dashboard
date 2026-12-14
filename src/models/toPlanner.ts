import type { MultiPolygon, Polygon, Position } from 'geojson'
import { data } from '../lib/data'
import { acShades, PC_COLORS } from '../planner/colors'
import type { Plan, PlanPc } from '../planner/model'
import { emptyPlan, newId } from '../planner/model'
import type { ModelPlan, PlanGeo } from './data'

/**
 * Turn an imported plan into a Scenario planner plan, so it can be edited there. Each of the dashboard's villages
 * goes to the AC whose polygon holds its label point. Village-split lines in the imported plans are approximate,
 * so a few border villages can land on the other side; the planner recomputes every total from its own data.
 */
import { HANDOFF_KEY } from '../planner/store'

function inRing(p: Position, r: Position[]) {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const polysOf = (g: Polygon | MultiPolygon) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)

export interface Conversion { plan: Plan; assigned: number; missed: number; missedPop: number }
/** What the conversion reads from a plan: its seats, its Lok Sabha groups and the seat shapes (lon/lat). */
export interface PlanLike { code: string; seats: Array<Pick<ModelPlan['seats'][number], 'no' | 'name'>>; pcs: Array<Pick<ModelPlan['pcs'][number], 'no' | 'name' | 'acs'>> }
export function toPlannerPlan(m: PlanLike, geo: Pick<PlanGeo, 'acs' | 'bbox'>, name = `${m.code} (imported model)`): Conversion {
  const shapes = geo.acs.features.map((f) => {
    const polys = polysOf(f.geometry)
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const poly of polys) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    return { no: f.properties.no, polys, box: [x0, y0, x1, y1] }
  })
  const groups = m.pcs.length ? m.pcs.map((p) => ({ name: `${p.no}. ${p.name}`, acs: p.acs })) : [{ name: `${m.code} seats`, acs: m.seats.map((s) => s.no) }]
  // seats that belong to no PC of the plan (e.g. ADBM Chennur, which goes to a neighbouring PC) still come along
  const loose = m.seats.filter((s) => !m.pcs.some((p) => p.acs.includes(s.no))).map((s) => s.no)
  if (m.pcs.length && loose.length) groups.push({ name: 'Seats in a neighbouring PC', acs: loose })
  const seatBy = new Map(m.seats.map((s) => [s.no, s]))
  const acId = new Map<number, string>()
  const pcs: PlanPc[] = groups.map((g, i) => {
    const color = PC_COLORS[i % PC_COLORS.length]
    const shades = acShades(color, g.acs.length)
    return {
      id: newId('pc'), name: g.name.slice(0, 80), color,
      acs: g.acs.map((no, k) => { const id = newId('ac'); acId.set(no, id); return { id, name: `${no}. ${seatBy.get(no)?.name ?? 'AC'}`.slice(0, 80), color: shades[k] } }),
    }
  })
  const assign: Record<string, string> = {}
  const seen = new Map<string, [number, number]>() // district -> [villages hit, villages tested]
  const misses: Array<{ id: string; p: [number, number]; district: string; pop: number }> = []
  let assigned = 0
  const [bx0, by0, bx1, by1] = geo.bbox
  const find = (p: Position) => shapes.find((s) => p[0] >= s.box[0] && p[0] <= s.box[2] && p[1] >= s.box[1] && p[1] <= s.box[3]
    && s.polys.some((poly) => inRing(p, poly[0]) && !poly.slice(1).some((h) => inRing(p, h))))
  for (const v of data.villages) {
    const p = v.labelPoint
    if (!p || p[0] < bx0 || p[0] > bx1 || p[1] < by0 || p[1] > by1) continue
    const hit = find(p)
    const id = hit ? acId.get(hit.no) : undefined
    const d = seen.get(v.district) ?? [0, 0]
    d[1]++
    if (id) { assign[v.id] = id; assigned++; d[0]++ } else misses.push({ id: v.id, p: p as [number, number], district: v.district, pop: v.population })
    seen.set(v.district, d)
  }
  // a village counts as missed only in a district the plan mostly covers (neighbouring districts are outside the plan);
  // there, a label point that falls in a small gap between the model's shapes goes to the seat found close by (up to ~1.5 km)
  const covered = (d: string) => { const x = seen.get(d); return !!x && x[0] / x[1] > 0.5 }
  const realMiss: typeof misses = []
  for (const m of misses) {
    if (!covered(m.district)) continue
    let hit: ReturnType<typeof find>
    for (const r of [0.003, 0.007, 0.014]) {
      for (let a = 0; a < 8 && !hit; a++) hit = find([m.p[0] + r * Math.cos((a * Math.PI) / 4), m.p[1] + r * Math.sin((a * Math.PI) / 4)])
      if (hit) break
    }
    const id = hit ? acId.get(hit.no) : undefined
    if (id) { assign[m.id] = id; assigned++ } else realMiss.push(m)
  }
  const missed = realMiss.length, missedPop = realMiss.reduce((a, m) => a + m.pop, 0)
  const plan: Plan = { ...emptyPlan(name), pcs, assign, targets: { pcs: 26, acs: 179 } }
  return { plan, assigned, missed, missedPop }
}
export function handOff(plan: Plan) {
  localStorage.setItem(HANDOFF_KEY, JSON.stringify(plan))
}
