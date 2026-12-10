import { describe, expect, it } from 'vitest'
import { data, villagesByMandal } from '../lib/data'
import { addAc, addPc, areaVillages, assignVillages, deleteAc, emptyPlan, sanitizePlan, seedFromCurrent, toggleAction, unassignFrom, updateAc, updatePc } from './model'
import { emptyHistory, makeStep, record, redoStep, undoStep } from './history'
import { rollup } from './rollup'

const mandal = data.mandals.find((m) => m.name === 'Adilabad Rural')!
const mIds = (villagesByMandal.get(mandal.id) ?? []).map((v) => v.id)

function twoAcPlan() {
  let p = emptyPlan()
  let pc: string, a1: string, a2: string
  ;[p, pc] = addPc(p, 'North')
  ;[p, a1] = addAc(p, pc, 'A1')
  ;[p, a2] = addAc(p, pc, 'A2')
  return { p, pc, a1, a2 }
}

describe('assignment', () => {
  it('puts each village in at most one AC', () => {
    let { p, a1, a2 } = twoAcPlan()
    p = assignVillages(p, mIds, a1)
    p = assignVillages(p, mIds.slice(0, 5), a2)
    const r = rollup(p)
    const sum = r.acs.reduce((s, a) => s + a.t.villages, 0)
    expect(sum).toBe(mIds.length)
    expect(r.acs[1].t.villages).toBe(5)
    expect(r.plan.population + r.unassigned.population).toBe(35003674)
  })
  it('click toggles: whole area in AC -> remove, otherwise add', () => {
    let { p, a1 } = twoAcPlan()
    expect(toggleAction(p, mIds, a1)).toBe('add')
    p = assignVillages(p, mIds, a1)
    expect(toggleAction(p, mIds, a1)).toBe('remove')
    p = unassignFrom(p, mIds, a1)
    expect(Object.keys(p.assign).length).toBe(0)
  })
  it('district shortcut covers every village of the district', () => {
    const v = data.villages.find((x) => x.district === 'Nirmal')!
    expect(areaVillages(v.id, 'district').length).toBe(data.villages.filter((x) => x.district === 'Nirmal').length)
  })
  it('PC totals equal the sum of their ACs', () => {
    let p = seedFromCurrent(emptyPlan())
    const r = rollup(p)
    expect(r.pcs.length).toBe(17)
    expect(r.acs.length).toBe(119)
    for (const pc of r.pcs) {
      expect(pc.t.population).toBe(pc.acs.reduce((s, a) => s + a.t.population, 0))
      expect(pc.t.sc).toBe(pc.acs.reduce((s, a) => s + a.t.sc, 0))
      expect(pc.t.st).toBe(pc.acs.reduce((s, a) => s + a.t.st, 0))
    }
    expect(r.plan.population).toBe(35003674)
    expect(r.unassigned.villages).toBe(data.villages.filter((v) => !v.acId && !v.acIds.length).length)
    p = deleteAc(p, r.acs[0].ac.id)
    expect(rollup(p).acs.length).toBe(118)
  })
})

describe('labels never move boundaries', () => {
  it('rename and recolour leave assign untouched', () => {
    let { p, pc, a1 } = twoAcPlan()
    p = assignVillages(p, mIds, a1)
    const before = p.assign
    p = updatePc(p, pc, { name: 'Renamed', color: '#000000' })
    p = updateAc(p, a1, { name: 'X', color: '#ffffff', hidden: true })
    expect(p.assign).toBe(before)
  })
})

describe('undo / redo', () => {
  it('round-trips', () => {
    let { p, a1, a2 } = twoAcPlan()
    let h = emptyHistory()
    const states = [p]
    for (const step of [(x: typeof p) => assignVillages(x, mIds, a1), (x: typeof p) => assignVillages(x, mIds.slice(3), a2), (x: typeof p) => updateAc(x, a1, { name: 'Z' }), (x: typeof p) => deleteAc(x, a2)]) {
      const next = step(p)
      h = record(h, makeStep(p, next))
      p = next
      states.push(p)
    }
    expect(h.past.length).toBe(4)
    for (let i = h.past.length - 1; i >= 0; i--) {
      p = undoStep(p, h.past[i])
      expect(p).toEqual(states[i])
    }
    for (let i = 0; i < h.past.length; i++) {
      p = redoStep(p, h.past[i])
      expect(p).toEqual(states[i + 1])
    }
  })
})

describe('plan files', () => {
  it('round-trip exactly and drop unknown ids', () => {
    let { p, a1 } = twoAcPlan()
    p = assignVillages(p, mIds, a1)
    const [back, rep] = sanitizePlan(JSON.parse(JSON.stringify(p)))
    expect(back).toEqual(p)
    expect(rep.droppedVillages + rep.droppedAssignments).toBe(0)
    const [bad, rep2] = sanitizePlan({ ...p, assign: { ...p.assign, nope: a1, [mIds[0]]: 'missing-ac' } })
    expect(rep2.droppedVillages).toBe(1)
    expect(rep2.droppedAssignments).toBe(1)
    expect(Object.keys(bad.assign).length).toBe(mIds.length - 1)
  })
})

describe('Muslim coverage', () => {
  it('is exact for whole tahsils and partial when one is split', () => {
    let { p, a1, a2 } = twoAcPlan()
    // a whole 2011 tahsil: every village carrying one muUnit
    const unit = data.villages.find((v) => v.muUnit && data.muslimUnits[v.muUnit].muslim !== null && data.muslimUnits[v.muUnit].villages > 4)!.muUnit!
    const ids = data.villages.filter((v) => v.muUnit === unit).map((v) => v.id)
    p = assignVillages(p, ids, a1)
    let r = rollup(p)
    expect(r.acs[0].t.muslim.status).toBe('exact')
    expect(r.acs[0].t.muslim.exact).toBe(data.muslimUnits[unit].muslim)
    p = assignVillages(p, ids.slice(0, 2), a2)
    r = rollup(p)
    expect(r.acs[0].t.muslim.status).not.toBe('exact')
    expect(r.acs[0].t.muslim.splitPop).toBeGreaterThan(0)
    // both halves are in the same PC, so the PC is whole again
    expect(r.pcs[0].t.muslim.status).toBe('exact')
    // the estimate adds up across the split
    const e = (r.acs[0].t.muslim.estimate ?? 0) + (r.acs[1].t.muslim.estimate ?? r.acs[1].t.muslim.exact ?? 0)
    expect(Math.round(e)).toBe(data.muslimUnits[unit].muslim)
  })
})
