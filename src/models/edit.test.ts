import { readFileSync } from 'fs'
import { join } from 'path'
import { beforeEach, describe, expect, it } from 'vitest'
import type { PcData, Prepared } from './pcedit/logic'
import { makeCtx, prepare } from './pcedit/logic'
import type { FeatureCollection, MultiPolygon } from 'geojson'
import { buildGeo, linesWhere, polysOf, toLonLat } from './edit/geo'
import { toPlannerPlan } from './toPlanner'
import type { VillageIndex } from './edit/state'
import { acColourOrder, AC36 } from './lod'
import {
  changes, clearColors, evalDoc, moveVillage, moveVillageToMandal, mandalPops, villageMandal, NO_PC, villageSeat, exportJson, fits, fresh, loadWork, moveUnits, parseImport, pcColor, pcResChoice, readStore, renameSeat, saveVersion, saveWork, seatPalette, seatRes, seatToPc,
  setAcColor, setPcColor, STORE_KEY,
} from './edit/state'

const dir = join(__dirname, '..', '..', 'public', 'models')
const data: PcData = JSON.parse(readFileSync(join(dir, 'pc-editor.json'), 'utf8'))
const prepared = Object.fromEntries(Object.entries(data.datasets).map(([k, d]) => [k, prepare(d)])) as Record<string, Prepared>
const planOf = (code: string) => data.plans.find((p) => p.code === code)!
const ctxOf = (code: string) => { const p = planOf(code); return makeCtx(p, prepared[p.ds]) }
const edges = (ds: string) => JSON.parse(readFileSync(join(dir, `edges-${ds}.json`), 'utf8'))

// a small in-memory localStorage for the saving tests
const mem = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }, removeItem: (k: string) => { mem.delete(k) },
}
beforeEach(() => mem.clear())

describe('Plan editor map geometry', () => {
  it('puts the units in the right place (Khairatabad in Hyderabad)', () => {
    const i = data.datasets.state.units.findIndex((u) => u.n === 'Khairatabad')
    const [lon, lat] = toLonLat(data.datasets.state.units[i].cx, data.datasets.state.units[i].cy)
    expect(lon).toBeGreaterThan(78.4); expect(lon).toBeLessThan(78.55)
    expect(lat).toBeGreaterThan(17.35); expect(lat).toBeLessThan(17.5)
  })
  it('reads holes as holes', () => {
    const p = polysOf('M0,0L10,0L10,10L0,10ZM2,2L4,2L4,4L2,4ZM20,0L30,0L30,10L20,10Z')
    expect(p).toHaveLength(2)
    expect(p[0]).toHaveLength(2)
  })
  it('has border pieces for every unit, and seat lines only where seats differ', () => {
    for (const ds of ['state', 'nir']) {
      const g = buildGeo(data.datasets[ds], edges(ds))
      const has = new Set(g.pieces.map((p) => p.i))
      data.datasets[ds].units.forEach((_, i) => expect(has.has(i)).toBe(true))
    }
    const c = ctxOf('D33-04'), g = buildGeo(data.datasets.nir, edges('nir')), inPlan = Array.from(c.orig, (k) => k >= 0)
    const all = linesWhere(g, inPlan, () => true).coordinates.length
    const seat = linesWhere(g, inPlan, (a, b) => b < 0 || c.orig[a] !== c.orig[b]).coordinates.length
    expect(seat).toBeGreaterThan(0); expect(seat).toBeLessThan(all)
  })
})

describe('Plan editor documents', () => {
  it('a fresh document gives the delivered figures', () => {
    const c = ctxOf('TSFD179-01'), d = fresh(planOf('TSFD179-01'), c), R = evalDoc(c, d)
    expect(R.E).toHaveLength(179)
    expect(Object.keys(R.PR)).toHaveLength(26)
    expect(R.unassigned).toHaveLength(0)
    expect(R.E.filter((e) => e.res === 'ST')).toHaveLength(16)
    expect(changes(c, d)).toEqual([])
  })
  it('moves a mandal to a seat in another Lok Sabha seat and updates both', () => {
    const c = ctxOf('TSFD179-01'), P = planOf('TSFD179-01'), d0 = fresh(P, c), R0 = evalDoc(c, d0)
    // a unit whose neighbour is in another Lok Sabha seat
    let pick: [number, number] | null = null
    for (let i = 0; i < c.orig.length && !pick; i++) {
      const j = c.ds.nb[i].find((x) => P.acs[c.orig[x]].pc !== P.acs[c.orig[i]].pc)
      if (j !== undefined && R0.E[c.orig[i]].u.length > 1) pick = [i, c.orig[j]]
    }
    const [i, to] = pick!, from = c.orig[i]
    const d1 = moveUnits(d0, [i], to), R1 = evalDoc(c, d1)
    expect(R1.E[to].p - R0.E[to].p).toBe(c.ds.units[i].p)
    expect(R1.PR[P.acs[to].pc].p - R0.PR[P.acs[to].pc].p).toBe(c.ds.units[i].p)
    expect(R0.PR[P.acs[from].pc].p - R1.PR[P.acs[from].pc].p).toBe(c.ds.units[i].p)
    expect(changes(c, d1)).toHaveLength(1)
    // taking it out leaves it in no seat
    const R2 = evalDoc(c, moveUnits(d1, [i], -1))
    expect(R2.unassigned).toEqual([i])
  })
  it('moves a whole seat to another Lok Sabha seat, renames, and keeps reservation choices', () => {
    const c = ctxOf('TSFD179-01'), P = planOf('TSFD179-01'), d0 = fresh(P, c)
    const k = 0, other = P.pcs.find((p) => p.no !== P.acs[0].pc)!.no
    let d = seatToPc(d0, k, other)
    let R = evalDoc(c, d)
    expect(R.PR[other].acs).toContain(k)
    expect(R.PR[P.acs[0].pc].acs).not.toContain(k)
    d = seatRes(renameSeat(d, k, 'My seat'), k, 'SC')
    d = pcResChoice(d, other, 'ST')
    R = evalDoc(c, d)
    expect(R.E[k].res).toBe('SC')
    expect(R.PR[other].res).toBe('ST')
    expect(R.PR[other].note).toBe('set by you')
    expect(changes(c, d).join(' ')).toMatch(/renamed "My seat"/)
  })
  it('saves the working copy, versions and files, and refuses a file for another shape', () => {
    const P = planOf('TSFD179-01'), c = ctxOf('TSFD179-01')
    const d = moveUnits(fresh(P, c), [c.ds.units.findIndex((u, i) => c.orig[i] >= 0)], 3)
    saveWork(d, c)
    expect(loadWork(P, c).own).toEqual(d.own)
    saveWork(fresh(P, c), c)
    expect(readStore().work[P.code]).toBeUndefined()
    saveVersion(d, 'Try 1')
    expect(readStore().versions[0].name).toBe('Try 1')
    const back = parseImport(exportJson(d, 'Try 1'), data.plans, (p) => makeCtx(p, prepared[p.ds]))
    expect(back.doc.own).toEqual(d.own)
    expect(() => parseImport(JSON.stringify({ ...d, own: d.own.slice(1) }), data.plans, (p) => makeCtx(p, prepared[p.ds]))).toThrow()
    expect(fits({ ...d, code: 'D33-04' }, planOf('D33-04'), ctxOf('D33-04'))).toBe(false)
    expect(mem.has(STORE_KEY)).toBe(true)
  })
  it('picks up moves made in the earlier Lok Sabha seat editor', () => {
    const P = planOf('TSFD179-01'), c = ctxOf('TSFD179-01')
    const i = c.orig.findIndex((k) => k === 0)
    mem.set('tsd-pc-editor-moves-v1', JSON.stringify({ [P.code]: [[i, 1]] }))
    expect(loadWork(P, c).own[i]).toBe(1)
  })
  it('opens an edited state plan in the Scenario planner with every village placed', () => {
    const P = planOf('TSFD179-01'), c = ctxOf('TSFD179-01'), g = buildGeo(data.datasets.state, edges('state'))
    const d = seatToPc(fresh(P, c), 0, 2)
    const features = P.acs.map((a, k) => ({ type: 'Feature' as const, properties: { no: a.no }, geometry: { type: 'MultiPolygon' as const, coordinates: d.own.flatMap((o, i) => (o === k ? g.polys[i] : [])) } as MultiPolygon }))
    const m = { code: P.code, seats: P.acs.map((a) => ({ no: a.no, name: a.name })), pcs: d.pcs.map((p) => ({ no: p.no, name: p.name, acs: d.acs.map((a, k) => (a.pc === p.no ? P.acs[k].no : -1)).filter((x) => x > 0) })) }
    const r = toPlannerPlan(m, { acs: { type: 'FeatureCollection', features } as FeatureCollection<MultiPolygon, { no: number }>, bbox: g.bbox }, 'x')
    expect(r.missed).toBe(0)
    expect(r.assigned).toBeGreaterThan(10900)
    expect(r.plan.pcs).toHaveLength(26)
    expect(r.plan.pcs[1].acs).toHaveLength(8)
  })
  it('keeps your own colours, makes dark shades darker, and saves them', () => {
    const P = planOf('TSFD179-01'), c = ctxOf('TSFD179-01')
    const d0 = fresh(P, c)
    const light = seatPalette(d0, 'light'), dark = seatPalette(d0, 'dark')
    const lum = (h: string) => parseInt(h.slice(1, 3), 16) + parseInt(h.slice(3, 5), 16) + parseInt(h.slice(5, 7), 16)
    expect(light).toHaveLength(P.acs.length)
    expect(lum(dark[0])).toBeLessThan(lum(light[0]))
    let d = setPcColor(d0, 1, '#123456')
    expect(pcColor(d, 1, 'dark')).toBe('#123456')
    const k = d.acs.findIndex((a) => a.pc === 2)
    d = setAcColor(d, k, '#ff0000')
    expect(seatPalette(d, 'medium')[k]).toBe('#ff0000')
    expect(changes(c, d)).toHaveLength(0)
    saveWork(d, c)
    const back = loadWork(P, c)
    expect(back.colors?.pc?.[1]).toBe('#123456')
    expect(back.colors?.ac?.[k]).toBe('#ff0000')
    expect(fits({ ...d, colors: { pc: { 1: 'red; x' } } }, P, c)).toBe(false)
    expect(parseImport(exportJson(d, 'c'), data.plans, (p) => makeCtx(p, prepared[p.ds])).doc.colors?.ac?.[k]).toBe('#ff0000')
    expect(clearColors(d).colors).toBeUndefined()
  })
})

describe('Moving on the map: whole ACs, villages, own AC colours', () => {
  it('takes an AC out of its PC and puts it in another', () => {
    const c = ctxOf('TSFD179-01'), P = planOf('TSFD179-01'), d0 = fresh(P, c), R0 = evalDoc(c, d0)
    const from = P.acs[5].pc
    const d1 = seatToPc(d0, 5, NO_PC), R1 = evalDoc(c, d1)
    expect(R1.PR[from].acs).not.toContain(5)
    expect(R0.PR[from].p - R1.PR[from].p).toBe(R0.E[5].p)
    expect(fits(d1, P, c)).toBe(true)
    expect(changes(c, d1).join(' ')).toMatch(/taken out of Lok Sabha/)
    const to = P.pcs.find((p) => p.no !== from)!.no
    expect(evalDoc(c, seatToPc(d1, 5, to)).PR[to].acs).toContain(5)
  })
  it('moves a single village: its figures leave its mandal\'s AC and join the new AC', () => {
    const c = ctxOf('TSFD179-01'), P = planOf('TSFD179-01'), d0 = fresh(P, c), R0 = evalDoc(c, d0)
    const home = c.ds.units.findIndex((u, i) => c.orig[i] >= 0 && u.p > 20000)
    const from = c.orig[home], to = c.orig[c.ds.nb[home].find((j) => c.orig[j] >= 0 && c.orig[j] !== from)!]
    const v = { id: 'v1', n: 'Test village', home, p: 1500, sc: 300, st: 100 }
    const vin: VillageIndex = new Map([[v.id, v]])
    const d1 = moveVillage(d0, v, to), R1 = evalDoc(c, d1, vin)
    expect(villageSeat(d1, v)).toBe(to)
    expect(R1.E[to].p - R0.E[to].p).toBe(1500)
    expect(R0.E[from].p - R1.E[from].p).toBe(1500)
    expect(R1.E[to].v).toEqual(['v1'])
    expect(R1.E[to].u).toEqual(R0.E[to].u)
    expect(R1.E[to].one).toBe(true)
    expect(fits(d1, P, c)).toBe(true)
    expect(changes(c, d1, vin)[0]).toMatch(/Village Test village/)
    // back to its mandal's AC: no longer a move
    expect(moveVillage(d1, v, from).vil).toBeUndefined()
    // out of every seat: only leaves
    const R2 = evalDoc(c, moveVillage(d0, v, -1), vin)
    expect(R0.E[from].p - R2.E[from].p).toBe(1500)
    expect(R2.total).toBe(R0.total - 1500)
    // without the village data the move is not counted yet
    expect(evalDoc(c, d1).E[to].p).toBe(R0.E[to].p)
  })
  it('moves a village into another mandal: it follows that mandal\'s AC, and back home is no longer a move', () => {
    const c = ctxOf('TSFD179-01'), P = planOf('TSFD179-01'), d0 = fresh(P, c), R0 = evalDoc(c, d0)
    const home = c.ds.units.findIndex((u, i) => c.orig[i] >= 0 && u.p > 20000)
    const from = c.orig[home], m = c.ds.nb[home].find((j) => c.orig[j] >= 0 && c.orig[j] !== from)!, to = c.orig[m]
    const v = { id: 'v2', n: 'Test village', home, p: 1200, sc: 200, st: 50 }
    const vin: VillageIndex = new Map([[v.id, v]])
    const d1 = moveVillageToMandal(d0, v, m), R1 = evalDoc(c, d1, vin)
    expect(villageMandal(d1, v)).toBe(m)
    expect(villageSeat(d1, v)).toBe(to)
    expect(R1.E[to].p - R0.E[to].p).toBe(1200)
    expect(R0.E[from].p - R1.E[from].p).toBe(1200)
    expect(mandalPops(d1, vin, c.ds.units).get(m)).toBe(c.ds.units[m].p + 1200)
    expect(fits(d1, P, c)).toBe(true)
    expect(changes(c, d1, vin).join(' ')).toMatch(/mandal .* → mandal/)
    // the mandal moves to another AC: the village goes with it
    const d2 = moveUnits(d1, [m], from)
    expect(evalDoc(c, d2, vin).E[from].p).toBe(R0.E[from].p + c.ds.units[m].p)
    // moving it into a seat replaces the mandal move; home again removes it
    expect(moveVillage(d1, v, from).vmd).toBeUndefined()
    expect(moveVillageToMandal(d1, v, home).vmd).toBeUndefined()
  })
  it('gives touching ACs different own colours', () => {
    const c = ctxOf('TSFD179-01'), g = buildGeo(data.datasets.state, edges('state'))
    const pairs: Array<[number, number]> = []
    for (const p of g.pieces) if (p.j >= 0) { const a = c.orig[p.i], b = c.orig[p.j]; if (a >= 0 && b >= 0 && a !== b) pairs.push([a, b]) }
    const o = acColourOrder(179, pairs)
    expect(o.every((x) => x >= 0 && x < AC36.length)).toBe(true)
    expect(pairs.filter(([a, b]) => o[a] === o[b])).toHaveLength(0)
    expect(seatPalette(fresh(planOf('TSFD179-01'), c), 'dark', null, 'own', o)[0]).toBe(AC36[o[0]])
  })
})

