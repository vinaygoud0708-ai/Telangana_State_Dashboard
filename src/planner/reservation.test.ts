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

import { DISTRICT_ORDER, districtCheck, districtSeats } from './districts'
import { data as D } from '../lib/data'
describe('district seat check', () => {
  it('matches the 179 vs 182 study', () => {
    const a = districtSeats(182), b = districtSeats(179)
    expect([...a.values()].reduce((x, y) => x + y, 0)).toBe(182)
    expect([...b.values()].reduce((x, y) => x + y, 0)).toBe(179)
    expect([a.get('Rangareddy'), a.get('Medchal Malkajgiri'), a.get('Bhadradri Kothagudem'), a.get('Hyderabad'), a.get('Mulugu')]).toEqual([13, 13, 6, 20, 2])
    expect([b.get('Rangareddy'), b.get('Medchal Malkajgiri'), b.get('Bhadradri Kothagudem'), b.get('Nirmal'), b.get('Mulugu')]).toEqual([12, 12, 5, 4, 2])
    let changed = 0
    for (const [k, v] of a) if (b.get(k) !== v) changed++
    expect(changed).toBe(3)
  })
  it('lists all 33 districts in study order and finds ACs crossing district lines today', () => {
    expect(new Set(DISTRICT_ORDER)).toEqual(new Set(D.districts.map((x) => x.name)))
    const r = rollup(seedFromCurrent(emptyPlan()))
    const c = districtCheck(r, 179)
    expect(c.rows.length).toBe(33)
    expect(c.rows[0].district).toBe('Adilabad')
    // the owner's ER-01 study finds 46 of 119 seats split (by area); by people, with a 0.5% floor, it is in that range
    expect(c.crossing.length).toBeGreaterThan(30)
    expect(c.crossing.length).toBeLessThan(70)
  })
})

import { placeIn, summarize } from './compare'
describe('compare plans', () => {
  it("summarizes today's plan and finds Narsapur (G) in Nirmal AC / Adilabad PC", () => {
    const s = summarize({ ...seedFromCurrent(emptyPlan()), targets: { pcs: 17, acs: 119 } })
    expect(s.stPcs.map((x) => x.pc.pc.name).sort()).toEqual(['Adilabad (ST)', 'Mahabubabad (ST)'])
    expect(s.scPcs.length).toBe(3)
    const p = placeIn(s, 'narsapur-g')
    expect(p.ac?.ac.name).toBe('Nirmal')
    expect(p.pc?.pc.name).toBe('Adilabad (ST)')
  })
})

import { seatSplits, voterAvg } from './refLayers'
describe('reference layers', () => {
  it('finds today\'s seats split across new districts (ER-01 says 46 by area)', () => {
    const n = seatSplits.filter((s) => s.split).length
    console.log('split seats', n, 'voter avg', Math.round(voterAvg))
    expect(n).toBeGreaterThan(35)
    expect(n).toBeLessThan(60)
    expect(seatSplits.find((s) => s.name.startsWith('Khanapur'))!.split).toBe(true)
    expect(seatSplits.find((s) => s.name.startsWith('Mancherial'))!.split).toBe(false)
  })
})

import { applyNumbers, commissionNumbers } from './numbering'
describe('commission numbering', () => {
  it("numbers today's seats district by district from the north-east", () => {
    const p = seedFromCurrent(emptyPlan())
    const r = rollup(p)
    const n = commissionNumbers(p, r, 'NE')
    expect(n.ac.size).toBe(r.acs.filter((a) => a.ids.length).length)
    const first = n.order.slice(0, 4).map((o) => r.acs.find((a) => a.ac.id === o.acId)!.ac.name)
    console.log('first', first.join(', '), '| first PCs', [...n.pc].sort((a, b) => a[1] - b[1]).map(([id]) => p.pcs.find((x) => x.id === id)!.name).join(', '))
    expect(n.order[0].district).toBe('Adilabad')
    const q = applyNumbers(p, n, true)
    expect(q.pcs[0].name.startsWith('1. ')).toBe(true)
    expect(Object.keys(q.assign).length).toBe(Object.keys(p.assign).length)
  })
})
