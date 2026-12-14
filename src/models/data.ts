import { feature, merge, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { FeatureCollection, MultiLineString, MultiPolygon, Polygon } from 'geojson'
import { acShades } from '../planner/colors'
import { acColourOrder, acFill, colourOrder, pcFill, touchingPcs, type Order } from './lod'

/**
 * Finished plans imported from the separate analysis work (branch `mapping-models`, folder imported-models/).
 * Built into public/models/ by scripts/models.mjs. Numbers are the model's own (Census 2011, V1 village file on
 * mandal units); they are shown as delivered, not recomputed on this dashboard's village polygons.
 */
export interface Seat {
  no: number; name: string; code?: string; district: string; pc: number | null; res: string | null
  pop: number; dev: number | null; devState: number | null; sc: number | null; st: number | null; mu: number | null; rest: number | null
  units: string[]; lp: [number, number] | null
}
export interface ModelPc { no: number; name: string; res: string | null; pop: number | null; sc: number | null; st: number | null; acs: number[] }
export interface ModelPlan {
  code: string; group: 'state' | 'erst' | 'adbm' | 'nirmal'; groupLabel: string; title: string; status: string
  basis: string; level: string; devBasis: string; geo: string; notes: string[]; seats: Seat[]; pcs: ModelPc[]
}
export interface Catalog { generatedFrom: string; plans: ModelPlan[] }

const url = (p: string) => `${import.meta.env.BASE_URL}models/${p}`
const getJson = <T,>(p: string): Promise<T> => fetch(url(p)).then((r) => { if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.json() as Promise<T> })
const memo = new Map<string, Promise<unknown>>()
function once<T>(k: string, f: () => Promise<T>): Promise<T> {
  if (!memo.has(k)) { const p = f(); memo.set(k, p); p.catch(() => memo.delete(k)) }
  return memo.get(k) as Promise<T>
}

export const loadCatalog = () => once('cat', () => getJson<Catalog>('catalog.json'))

export interface Base {
  districts: FeatureCollection<Polygon | MultiPolygon, { d: string }>
  mandals: FeatureCollection<Polygon | MultiPolygon, { d: string; n: string }>
  mandalLines: MultiLineString
  districtLines: MultiLineString
  mandalLabels: Array<[string, number, number]>
}
export const loadBase = () => once('base', async (): Promise<Base> => {
  const [t, labels] = await Promise.all([getJson<Topology>('base.topo.json'), getJson<Array<[string, number, number]>>('mandal-labels.json')])
  const m = t.objects.mandals as GeometryCollection, d = t.objects.districts as GeometryCollection
  return {
    districts: feature(t, d) as never, mandals: feature(t, m) as never,
    mandalLines: mesh(t, m, (a, b) => a !== b), districtLines: mesh(t, d), mandalLabels: labels,
  }
})

export interface PlanGeo {
  acs: FeatureCollection<Polygon | MultiPolygon, { no: number }>
  /** every AC outline (ACs were simplified one by one, so neighbours draw two near-identical lines) */
  acLines: MultiLineString
  /** one outline around a set of ACs (neighbours merged along their shared edges), for showing them alone */
  outline?: (nos: number[]) => MultiPolygon
  bbox: [number, number, number, number]
}
export const loadPlanGeo = (geo: string) => once(`g:${geo}`, async (): Promise<PlanGeo> => {
  const t = await getJson<Topology>(`plans/${geo}.topo.json`)
  const o = t.objects.acs as GeometryCollection<{ no: number }>
  const acs = feature(t, o) as unknown as PlanGeo['acs']
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const walk = (c: unknown): void => {
    if (typeof (c as number[])[0] === 'number') { const [x, y] = c as number[]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); return }
    for (const k of c as unknown[]) walk(k)
  }
  for (const f of acs.features) walk(f.geometry.coordinates)
  const outline = (nos: number[]) => { const set = new Set(nos); return merge(t, o.geometries.filter((g) => set.has((g.properties as { no: number }).no)) as never) }
  return { acs, bbox: [x0, y0, x1, y1], acLines: mesh(t, o), outline }
})
/** Lok Sabha outlines of a plan (built by scripts/models_pcs.py); empty for plans without PCs. */
export type PcShapes = FeatureCollection<Polygon | MultiPolygon, { no: number }>
const NO_PCS: PcShapes = { type: 'FeatureCollection', features: [] }
export const loadPcShapes = (plan: ModelPlan) => (plan.pcs.length ? once(`p:${plan.code}`, () => getJson<PcShapes>(`plans/${plan.code}.pcs.json`)) : Promise.resolve(NO_PCS))
export function outline(fc: PcShapes): MultiLineString {
  const coordinates: MultiLineString['coordinates'] = []
  for (const f of fc.features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) for (const r of poly) coordinates.push(r)
  return { type: 'MultiLineString', coordinates }
}

/** Colours: each PC its own hue (26 clearly different ones), its ACs distinct shades of it; mix = how much lighter. */
export function seatColors(plan: ModelPlan, mix = 0.35, order?: Order): Map<number, string> {
  const out = new Map<number, string>()
  if (!plan.pcs.length) {
    plan.seats.forEach((s, i) => out.set(s.no, lighten(acShades(pcFill(i), 3)[1], mix)))
    return out
  }
  plan.pcs.forEach((pc, i) => {
    const shades = acShades(pcFill(i, order), Math.max(pc.acs.length, 1)).map((h) => lighten(h, mix))
    pc.acs.forEach((n, k) => out.set(n, shades[k]))
  })
  for (const s of plan.seats) if (!out.has(s.no)) out.set(s.no, '#cbd5e1')
  return out
}
export function lighten(hex: string, t: number) {
  const v = parseInt(hex.slice(1), 16)
  const ch = (s: number) => Math.round(((v >> s) & 255) + (255 - ((v >> s) & 255)) * t).toString(16).padStart(2, '0')
  return `#${ch(16)}${ch(8)}${ch(0)}`
}
/** index of the PC of each AC (-1 when the plan has no PCs) */
export function pcIndexOf(plan: ModelPlan): Map<number, number> {
  const m = new Map<number, number>()
  plan.pcs.forEach((pc, i) => pc.acs.forEach((n) => m.set(n, i)))
  return m
}
/** palette order for a plan's PCs from their outlines: touching PCs get clearly different colours */
export function planOrder(plan: ModelPlan, pcs: PcShapes): number[] | null {
  if (!plan.pcs.length || !pcs.features.length) return null
  const outlines = plan.pcs.map((pc) => {
    const f = pcs.features.find((x) => x.properties.no === pc.no)
    if (!f) return []
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    return polys.flatMap((p) => p[0]) as Array<[number, number]>
  })
  return colourOrder(plan.pcs.length, touchingPcs(outlines))
}
export const resLabel = (r: string | null) => (r === null ? '—' : r === 'GEN' ? 'General' : r)

/**
 * Each Assembly seat its own deep colour: touching seats and seats of the same Parliament seat get clearly different
 * colours (touching = outlines within ~1 km). Fixed per plan.
 */
export function ownSeatColors(plan: ModelPlan, geo: PlanGeo, mix = 0): Map<number, string> {
  const nos = plan.seats.map((s) => s.no), idx = new Map(nos.map((n, i) => [n, i]))
  const outlines: Array<Array<[number, number]>> = nos.map(() => [])
  for (const f of geo.acs.features) {
    const i = idx.get(f.properties.no)
    if (i === undefined) continue
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    for (const p of polys) p[0].forEach((pt, j) => { if (j % 2 === 0) outlines[i].push([pt[0], pt[1]]) })
  }
  const pairs = touchingPcs(outlines, 0.01)
  for (const pc of plan.pcs) for (const a of pc.acs) for (const b of pc.acs) { const x = idx.get(a), y = idx.get(b); if (x !== undefined && y !== undefined && x < y) pairs.push([x, y]) }
  const order = acColourOrder(nos.length, pairs)
  return new Map(nos.map((n, i) => [n, lighten(acFill(order[i]), mix)]))
}

