import { describe, expect, it } from 'vitest'
import { data } from '../lib/data'
import { emptyPlan, seedFromCurrent } from './model'

describe("copy today's 17 PCs and 119 ACs", () => {
  it('places every village and leaves at most one AC empty', () => {
    const p = seedFromCurrent(emptyPlan())
    const acs = p.pcs.flatMap((pc) => pc.acs)
    expect(acs.length).toBe(119)
    expect(Object.keys(p.assign).length).toBe(data.villages.length)
    const used = new Set(Object.values(p.assign))
    // Charminar and Bahadurpura are covered by one shared 2011 polygon, so only one of them can get it
    const empty = acs.filter((a) => !used.has(a.id)).map((a) => a.name)
    expect(empty.length).toBeLessThanOrEqual(1)
    expect(empty.every((n) => n === 'Charminar' || n === 'Bahadurpura')).toBe(true)
  })
})
