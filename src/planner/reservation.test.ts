import { describe, expect, it } from 'vitest'
import { emptyPlan, seedFromCurrent } from './model'
import { rollup } from './rollup'
import { districtScSeats, reservePcs, shareOut } from './reservation'

describe('reservation by rule', () => {
  it('shares 28 SC seats to districts as in the owner study (179 and 182 alike)', () => {
    for (const n of [179, 182]) {
      const q = districtScSeats(n)
      expect([...q.values()].reduce((a, b) => a + b, 0)).toBe(28)
      expect(q.get('Rangareddy')).toBe(2)
      for (const d of ['Adilabad', 'Kumurambheem Asifabad', 'Wanaparthy', 'Jayashankar Bhupalpally', 'Narayanpet', 'Mulugu']) expect(q.get(d)).toBe(0)
      expect(q.get('Nirmal')).toBe(1)
      expect(q.get('Mancherial')).toBe(1)
    }
  })
  it('largest remainder adds up', () => {
    const r = shareOut(5, new Map([['a', 1], ['b', 1], ['c', 1]]))
    expect([...r.values()].reduce((a, b) => a + b, 0)).toBe(5)
  })
  it('marks every seat of a whole-state plan, with 2 ST and 4 SC of 26 PCs', () => {
    const seats = Array.from({ length: 26 }, (_, i) => ({ id: `p${i}`, district: '', pop: 35003674 / 26, sc: (35003674 / 26) * (0.1 + i * 0.004), st: (35003674 / 26) * (0.02 + (i % 7) * 0.02) }))
    const r = reservePcs(seats, 26)
    const v = [...r.seats.values()]
    expect(v.filter((x) => x.res === 'ST').length).toBe(2)
    expect(v.filter((x) => x.res === 'SC').length).toBe(4)
    expect(r.estimate).toBe(false)
    expect(v.every((x) => x.margin === null || x.margin >= 0)).toBe(true)
  })
  it("today's 119 ACs: whole plan, counts follow the target", () => {
    let p = seedFromCurrent(emptyPlan())
    p = { ...p, targets: { pcs: 17, acs: 119 } }
    const r = rollup(p)
    expect(r.acRes.estimate).toBe(false)
    const v = [...r.acRes.seats.values()]
    expect(v.filter((x) => x.res === 'ST').length).toBe(Math.round(119 * 0.0908))
    expect(v.filter((x) => x.res === 'SC').length).toBeGreaterThanOrEqual(17)
    expect(r.acRes.seats.size).toBe(119)
    // Bhadrachalam is the highest-ST seat today
    const bh = r.acs.find((a) => a.ac.name.startsWith('Bhadrachalam'))!
    expect(r.acRes.seats.get(bh.ac.id)!.res).toBe('ST')
    const v2 = [...r.pcRes.seats.values()]
    expect(v2.filter((x) => x.res === 'ST').length).toBe(2)
    expect(v2.filter((x) => x.res === 'SC').length).toBe(3)
  })
  it('a partial plan is an estimate', () => {
    let p = seedFromCurrent(emptyPlan())
    p = { ...p, pcs: p.pcs.slice(0, 1) }
    const keep = new Set(p.pcs[0].acs.map((a) => a.id))
    p = { ...p, assign: Object.fromEntries(Object.entries(p.assign).filter(([, a]) => keep.has(a))) }
    const r = rollup(p)
    expect(r.acRes.estimate).toBe(true)
    expect(r.pcRes.estimate).toBe(true)
  })
})
