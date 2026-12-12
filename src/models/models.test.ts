import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { makeCore } from './draw/core'
import type { DrawData } from './draw/core'
import { evalRegion, PRESETS, reserve } from './draw/logic'
import type { Catalog, PlanGeo } from './data'
import { toPlannerPlan } from './toPlanner'

const dir = join(__dirname, '..', '..', 'public', 'models')
const read = <T,>(f: string): T => JSON.parse(readFileSync(join(dir, f), 'utf8'))

describe('imported plan catalog', () => {
  const cat = read<Catalog>('catalog.json')
  it('has the 17 exported plans with label points for every seat', () => {
    expect(cat.plans).toHaveLength(17)
    for (const p of cat.plans) for (const s of p.seats) expect(s.lp).not.toBeNull()
  })
  it('keeps the delivered numbers (D33-04 and ADB179-08 seat 1)', () => {
    const d = cat.plans.find((p) => p.code === 'D33-04')!
    expect(d.seats.map((s) => s.pop)).toEqual([193126, 191108, 163900, 161284])
    expect(d.seats.reduce((a, s) => a + s.pop, 0)).toBe(709418)
    expect(d.seats[3].res).toBe('SC')
    const a = cat.plans.find((p) => p.code === 'ADB179-08')!
    expect(a.seats[0].pop).toBe(198637)
    expect(a.seats.reduce((x, s) => x + s.pop, 0)).toBe(2741239)
  })
  it('every statewide PC lists 6 or 7 Assembly seats and each AC is in exactly one PC', () => {
    for (const p of cat.plans.filter((x) => x.group === 'state')) {
      const all = p.pcs.flatMap((x) => x.acs)
      expect(new Set(all).size).toBe(179)
      for (const pc of p.pcs) expect([6, 7]).toContain(pc.acs.length)
    }
  })
  it('has no Telugu left in names (the PDF font cannot draw it)', () => {
    expect(JSON.stringify(cat.plans.map((p) => p.seats.map((s) => [s.name, s.units])))).not.toMatch(/[ఀ-౿]/)
  })
})

describe('copy an imported plan into the scenario planner', () => {
  it('places the Nirmal plan villages in their four seats', () => {
    const cat = read<Catalog>('catalog.json')
    const plan = cat.plans.find((p) => p.code === 'D33-04')!
    const t = read<Topology>('plans/D33-04.topo.json')
    const o = t.objects.acs as GeometryCollection
    const acs = feature(t, o) as unknown as PlanGeo['acs']
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const f of acs.features) for (const poly of (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const geo: PlanGeo = { acs, bbox: [x0, y0, x1, y1], acLines: mesh(t, o) }
    const c = toPlannerPlan(plan, geo)
    expect(c.plan.pcs).toHaveLength(1)
    expect(c.plan.pcs[0].acs).toHaveLength(4)
    expect(c.assigned).toBeGreaterThan(300)
    expect(c.missed).toBeLessThan(c.assigned * 0.05)
  })
})

describe('Adilabad seat-drawing engine', () => {
  const D = read<DrawData>('adilabad-draw.json')
  const C = makeCore(D)
  it('uses the corrected Naspur / Mancherial split and the erstwhile total', () => {
    expect(C.U[C.IDX.Naspur].p).toBe(73617)
    expect(C.TOT).toBe(2741239)
    expect(C.regions('E179', 0.1).list[0].seats).toBe(14)
    expect(C.regions('D179', 0.1).list.map((r) => r.seats)).toEqual([4, 3, 4, 4])
  })
  it('re-finds a coded plan when all but two of its seats are locked', () => {
    const [, basis, seats] = PRESETS[0]
    const reg = C.regions(basis, 0.1).list[0]
    const locked = seats.slice(0, 12).map((ms) => ms.map((n) => C.IDX[n]))
    const used = new Set(locked.flat())
    const avail = C.U.map((_, i) => i).filter((i) => !used.has(i))
    const s = new C.Search(reg, avail, 2)
    for (let k = 0; k < 200 && !s.done; k++) s.step(50, 5000)
    expect(s.done).toBe(true)
    const want = seats.slice(12).map((ms) => ms.map((n) => C.IDX[n]).sort((a, b) => a - b).join(',')).sort().join('|')
    expect([...s.sols.keys()]).toContain(want)
    const ev = evalRegion(C, basis, reg, locked, s.sols.get(want)!)
    expect(ev.seats).toHaveLength(14)
    expect(ev.res.filter((r) => r.r === 'ST')).toHaveLength(2)
    expect(ev.res.filter((r) => r.r === 'SC')).toHaveLength(2)
  })
  it('gives ST before SC by share rank', () => {
    const seats = [['Utnur', 'Inderavelly'], ['Nirmal']].map((ms) => C.stat(ms.map((n) => C.IDX[n])))
    const r = reserve(seats, 'D179', 'Adilabad')
    expect(r[0].r).toBe('ST')
  })
})
