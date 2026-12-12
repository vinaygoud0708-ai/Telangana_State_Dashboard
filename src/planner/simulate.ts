import type { Topology } from 'topojson-specification'
import { data, mandalParts, villageById, villagesByMandal } from '../lib/data'
import { acShades, PC_COLORS } from './colors'
import { BAND, DISTRICT_ORDER, districtSeats } from './districts'
import type { Plan, PlanPc } from './model'
import { emptyPlan, newId } from './model'

/**
 * Commission direction simulator, as in the owner's direction test (DIR-NE ... DIR-SE): in every district, seats are
 * built from whole mandals (a mandal that is two pieces on the ground is two units), starting at a chosen corner.
 *  1. Seat 1 starts at the unit nearest the corner.
 *  2. Neighbouring units are added until the seat is within ±10% of the district average (district population ÷ seats due).
 *  3. Of the possible seats, the one closest to the corner is taken, but only if the units left can still make the
 *     remaining seats within ±10%.
 *  4. The next seat starts at the remaining unit nearest the corner; the last seat is whatever is left.
 * Seats are numbered in the order built. Where whole mandals cannot make seats within ±10% (big city mandals), the
 * closest split is used and the district is flagged.
 */
export type Dir = 'NE' | 'N' | 'NW' | 'W' | 'SW' | 'S' | 'SE' | 'E'
export const DIRS: Array<[Dir, string]> = [['NE', 'North-east (2008 way)'], ['N', 'North (middle)'], ['NW', 'North-west'], ['W', 'West'], ['SW', 'South-west'], ['S', 'South'], ['SE', 'South-east'], ['E', 'East']]

export interface Unit { id: string; name: string; district: string; villages: string[]; pop: number; sc: number; st: number; x: number; y: number }
export interface Units { units: Unit[]; nb: number[][] }

/** Mandal units (split mandals as their parts) with neighbours from the shared-edge village geometry. */
export function buildUnits(topo: Topology): Units {
  const unitOf = new Map<string, number>()
  const units: Unit[] = []
  const add = (id: string, name: string, district: string, villages: string[]) => {
    const k = units.length
    let pop = 0, sc = 0, st = 0, sx = 0, sy = 0, w = 0
    for (const vid of villages) {
      const v = villageById.get(vid)
      if (!v) continue
      pop += v.population; sc += v.sc; st += v.st
      if (v.labelPoint) { const q = Math.max(1, v.population); sx += v.labelPoint[0] * q; sy += v.labelPoint[1] * q; w += q }
      unitOf.set(vid, k)
    }
    units.push({ id, name, district, villages, pop, sc, st, x: w ? sx / w : 0, y: w ? sy / w : 0 })
  }
  for (const m of data.mandals) {
    const vs = (villagesByMandal.get(m.id) ?? []).map((v) => v.id)
    const parts = mandalParts.get(m.id)
    if (parts?.length) {
      const inPart = new Set<string>()
      for (const p of parts) { add(p.id, `${m.name} ${p.label.replace(/^Part /, '')}`, m.district, p.villageIds); p.villageIds.forEach((v) => inPart.add(v)) }
      const rest = vs.filter((v) => !inPart.has(v))
      if (rest.length) add(`${m.id}-rest`, `${m.name} (rest)`, m.district, rest)
    } else add(m.id, m.name, m.district, vs)
  }
  // neighbours: two villages that share an edge (arc) of the topology
  const geoms = (topo.objects.v as unknown as { geometries: Array<{ id: string; type: string; arcs: number[][] | number[][][] }> }).geometries
  const arcOwner = new Map<number, number[]>()
  for (const g of geoms) {
    const k = unitOf.get(String(g.id))
    if (k === undefined) continue
    const rings = (g.type === 'MultiPolygon' ? (g.arcs as number[][][]).flat() : (g.arcs as number[][])) ?? []
    for (const r of rings) for (const a of r) { const i = a < 0 ? ~a : a; const l = arcOwner.get(i); if (l) { if (!l.includes(k)) l.push(k) } else arcOwner.set(i, [k]) }
  }
  const nbs = units.map(() => new Set<number>())
  for (const l of arcOwner.values()) for (const a of l) for (const b of l) if (a !== b) nbs[a].add(b)
  return { units, nb: nbs.map((s) => [...s]) }
}

const corner = (d: Dir, box: [number, number, number, number]): [number, number] => {
  const [x0, y0, x1, y1] = box, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  return ({ NE: [x1, y1], N: [mx, y1], NW: [x0, y1], W: [x0, my], SW: [x0, y0], S: [mx, y0], SE: [x1, y0], E: [x1, my] } as Record<Dir, [number, number]>)[d]
}

export interface SimSeat { units: number[]; pop: number; sc: number; st: number; dev: number }
export interface SimDistrict { district: string; due: number; avg: number; seats: SimSeat[]; ok: boolean; note: string }

function components(set: Set<number>, nb: number[][]): number[][] {
  const seen = new Set<number>(), out: number[][] = []
  for (const s of set) {
    if (seen.has(s)) continue
    const c = [s]; seen.add(s)
    for (let i = 0; i < c.length; i++) for (const y of nb[c[i]]) if (set.has(y) && !seen.has(y)) { seen.add(y); c.push(y) }
    out.push(c)
  }
  return out
}

/** Can the units left make `k` more seats within the band? (Necessary test: each connected piece holds a whole number of seats.) */
function feasible(left: Set<number>, k: number, U: Unit[], nb: number[][], lo: number, hi: number): boolean {
  if (k === 0) return left.size === 0
  let used = 0
  for (const c of components(left, nb)) {
    const p = c.reduce((a, i) => a + U[i].pop, 0)
    const m = Math.round(p / ((lo + hi) / 2))
    if (m < 1 || p < m * lo - 1 || p > m * hi + 1) {
      // allow a piece to hold 1..k seats if any count fits
      let fit = false
      for (let j = 1; j <= k; j++) if (p >= j * lo && p <= j * hi) { fit = true; used += j; break }
      if (!fit) return false
    } else used += m
  }
  return used === k
}

export function simulateDistrict(U: Unit[], nb: number[][], district: string, due: number, dir: Dir): SimDistrict {
  const ids = U.map((u, i) => (u.district === district ? i : -1)).filter((i) => i >= 0)
  const pop = ids.reduce((a, i) => a + U[i].pop, 0), avg = due ? pop / due : 0
  const lo = avg * (1 - BAND / 100), hi = avg * (1 + BAND / 100)
  const box: [number, number, number, number] = [Math.min(...ids.map((i) => U[i].x)), Math.min(...ids.map((i) => U[i].y)), Math.max(...ids.map((i) => U[i].x)), Math.max(...ids.map((i) => U[i].y))]
  const [cx, cy] = corner(dir, box), kx = Math.cos((((box[1] + box[3]) / 2) * Math.PI) / 180)
  const dist = (i: number) => Math.hypot((U[i].x - cx) * kx, U[i].y - cy)
  const local = ids.map((i) => nb[i].filter((j) => U[j].district === district))
  const NB: number[][] = []
  ids.forEach((i, k) => { NB[i] = local[k] })
  const big = ids.filter((i) => U[i].pop > hi)
  const score = (x: number[]) => x.reduce((a, i) => a + dist(i) * U[i].pop, 0) / Math.max(1, x.reduce((a, i) => a + U[i].pop, 0))
  /** Connected growths from a start unit (beam search), whose population is inside the band, closest to the corner first. */
  const grow = (left: Set<number>, start: number) => {
    type St = { set: number[]; pop: number }
    let beam: St[] = [{ set: [start], pop: U[start].pop }]
    const done: St[] = [], seen = new Set<string>(), all: St[] = []
    for (let step = 0; step < 80 && beam.length; step++) {
      const next: St[] = []
      for (const b of beam) {
        all.push(b)
        if (b.pop >= lo && b.pop <= hi) done.push(b)
        if (b.pop > hi) continue
        const inSet = new Set(b.set), front = new Set<number>()
        for (const i of b.set) for (const j of NB[i]) if (left.has(j) && !inSet.has(j)) front.add(j)
        for (const j of front) {
          const set = [...b.set, j].sort((x, y) => x - y), key = set.join(',')
          if (seen.has(key)) continue
          seen.add(key)
          next.push({ set, pop: b.pop + U[j].pop })
        }
      }
      beam = next.sort((a, b) => score(a.set) - score(b.set)).slice(0, 60)
    }
    return { done: done.sort((a, b) => score(a.set) - score(b.set)), all }
  }
  // depth-first: take the closest feasible seat; if the rest then fails, try the next one (bounded)
  let budget = 4000
  const solve = (left: Set<number>, k: number): number[][] | null => {
    if (k === 1) { const set = [...left]; const p = set.reduce((a, i) => a + U[i].pop, 0); return p >= lo && p <= hi && components(left, NB).length === 1 ? [set] : null }
    const starts = [...left].sort((a, b) => dist(a) - dist(b)).slice(0, 3)
    for (const st of starts) {
      for (const c of grow(left, st).done.slice(0, 12)) {
        if (--budget < 0) return null
        const l2 = new Set(left); c.set.forEach((i) => l2.delete(i))
        if (!feasible(l2, k - 1, U, NB, lo, hi)) continue
        const r = solve(l2, k - 1)
        if (r) return [c.set, ...r]
      }
      if (budget < 0) return null
    }
    return null
  }
  let parts = due > 0 ? solve(new Set(ids), due) : []
  if (!parts) {
    // best effort: closest-to-average growth from the nearest unit, seat by seat
    parts = []
    const left = new Set(ids)
    for (let s = 0; s < due && left.size; s++) {
      if (s === due - 1) { parts.push([...left]); left.clear(); break }
      const start = [...left].sort((a, b) => dist(a) - dist(b))[0]
      const g = grow(left, start)
      const pick = (g.done[0] ?? g.all.filter((x) => x.pop <= hi).sort((a, b) => b.pop - a.pop)[0] ?? g.all[0]).set
      pick.forEach((i) => left.delete(i))
      parts.push(pick)
    }
    if (left.size && parts.length) parts[parts.length - 1].push(...left)
  }
  const seats: SimSeat[] = parts.map((pick) => {
    const p = pick.reduce((a, i) => a + U[i].pop, 0)
    return { units: pick, pop: p, sc: pick.reduce((a, i) => a + U[i].sc, 0), st: pick.reduce((a, i) => a + U[i].st, 0), dev: avg ? (p / avg - 1) * 100 : 0 }
  })
  let ok = true
  if (seats.some((s) => Math.abs(s.dev) > BAND + 1e-9)) ok = false
  const note = ok ? '' : big.length ? `Whole mandals cannot make ${due} seats within ±${BAND}% here (${big.length} mandal${big.length === 1 ? ' is' : 's are'} bigger than one seat); the closest split is shown.` : `No split of whole mandals from this corner keeps every seat within ±${BAND}%; the closest is shown.`
  return { district, due, avg, seats, ok, note }
}

export interface SimResult { dir: Dir; target: number; districts: SimDistrict[] }
export function simulate(u: Units, dir: Dir, target: number, only?: string[]): SimResult {
  const due = districtSeats(target)
  const list = DISTRICT_ORDER.filter((d) => !only || only.includes(d))
  return { dir, target, districts: list.map((d) => simulateDistrict(u.units, u.nb, d, due.get(d) ?? 0, dir)) }
}

/** The simulated seats as a Scenario planner plan: one group per district (regroup into PCs in the planner). */
export function toPlan(u: Units, r: SimResult): Plan {
  const pcs: PlanPc[] = []
  const assign: Record<string, string> = {}
  r.districts.forEach((d, i) => {
    const color = PC_COLORS[i % PC_COLORS.length], shades = acShades(color, d.seats.length)
    pcs.push({
      id: newId('pc'), name: `${d.district} district`, color,
      acs: d.seats.map((s, k) => {
        const id = newId('ac')
        for (const ui of s.units) for (const v of u.units[ui].villages) assign[v] = id
        const lead = [...s.units].sort((a, b) => u.units[b].pop - u.units[a].pop)[0]
        return { id, name: `${d.district.split(' ')[0]} ${k + 1}: ${u.units[lead].name}`, color: shades[k] }
      }),
    })
  })
  return { ...emptyPlan(`DIR-${r.dir} · ${r.target} seats${r.districts.length < 33 ? ` · ${r.districts.map((d) => d.district).join(', ')}` : ''}`.slice(0, 80)), pcs, assign, targets: { pcs: 26, acs: r.target } }
}
