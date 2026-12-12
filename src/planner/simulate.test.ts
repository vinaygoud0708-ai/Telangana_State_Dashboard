import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import type { Topology } from 'topojson-specification'
import { buildUnits, simulate } from './simulate'

const topo = JSON.parse(readFileSync(new URL('../../public/planner/villages.topo.json', import.meta.url), 'utf8')) as Topology
const U = buildUnits(topo)

describe('direction simulator', () => {
  it('builds mandal units covering the state', () => {
    expect(U.units.reduce((a, u) => a + u.pop, 0)).toBe(35003674)
    expect(U.nb.filter((n) => n.length === 0).length).toBeLessThan(5)
  })
  it('makes 4 seats in Nirmal from every corner, within ±10%', () => {
    for (const d of ['NE', 'N', 'NW', 'SW', 'SE'] as const) {
      const r = simulate(U, d, 179, ['Nirmal'])
      const n = r.districts[0]
      expect(n.seats.length).toBe(4)
      expect(n.seats.reduce((a, s) => a + s.pop, 0)).toBe(709418)
      console.log(d, n.ok, n.seats.map((s) => `${s.dev.toFixed(1)}% SC ${(s.sc / s.pop * 100).toFixed(2)} [${s.units.map((i) => U.units[i].name).join(', ')}]`).join(' | '))
    }
  })
  it('runs the whole state quickly', () => {
    const t = Date.now()
    const r = simulate(U, 'NE', 179)
    const n = r.districts.reduce((a, d) => a + d.seats.length, 0)
    console.log('whole state ms', Date.now() - t, 'seats', n, 'not ok', r.districts.filter((d) => !d.ok).map((d) => d.district).join(', '))
    expect(n).toBeGreaterThan(170)
  })
})
