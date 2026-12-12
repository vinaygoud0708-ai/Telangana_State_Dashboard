import { describe, expect, it } from 'vitest'
import { areaOf, colourOrder, DEFAULT_LOOK, levelOf, PC26, PC26_LINE, pcFill, shows, stepsFor, touchingPcs } from './lod'
import { placePoint, shapeOf } from './villages'

describe('Mapping models map look', () => {
  it('has 26 different PC colours and 26 different border colours', () => {
    expect(new Set(PC26).size).toBe(26)
    expect(new Set(PC26_LINE).size).toBe(26)
  })
  it('gives every PC its own colour and touching PCs clearly different ones', () => {
    // a ring of 26 PCs, each touching the next
    const pairs = Array.from({ length: 26 }, (_, i) => [i, (i + 1) % 26] as [number, number])
    const o = colourOrder(26, pairs)
    expect(new Set(o).size).toBe(26)
    const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))
    for (const [a, b] of pairs) {
      const [x, y] = [rgb(pcFill(a, o)), rgb(pcFill(b, o))]
      expect(Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])).toBeGreaterThan(60)
    }
    expect(colourOrder(26, pairs)).toEqual(o)
  })
  it('finds touching PCs from their outlines', () => {
    const sq = (x: number): Array<[number, number]> => [[x, 0], [x + 1, 0], [x + 1, 1], [x, 1]]
    expect(touchingPcs([sq(0), sq(1), sq(5)])).toEqual([[0, 1]])
  })
  it('shows each level as you zoom in, and only that level', () => {
    const s = stepsFor('plan', 7)
    expect(levelOf(7, s)).toBe('state')
    expect(levelOf(8, s)).toBe('ac')
    expect(levelOf(9.2, s)).toBe('mandal')
    expect(levelOf(10.5, s)).toBe('village')
    const st = shows(DEFAULT_LOOK, 'state', false)
    expect([st.pcNames, st.acLines, st.acNames, st.mandalLines, st.villageLines]).toEqual([true, false, false, false, false])
    const pc = shows(DEFAULT_LOOK, 'state', true)
    expect([pc.pcNames, pc.acLines, pc.acNames, pc.mandalLines]).toEqual([false, true, true, false])
    const m = shows(DEFAULT_LOOK, 'mandal', true)
    expect([m.mandalLines, m.mandalNames, m.villageLines]).toEqual([true, true, false])
    const v = shows(DEFAULT_LOOK, 'village', true)
    expect([v.villageLines, v.villageNames, v.mandalNames, v.acNames]).toEqual([true, true, false, false])
    // a picked PC: its ACs at once, mandals a step in
    const p = stepsFor('pc', 8.5)
    expect(levelOf(8.5, p)).toBe('ac')
    expect(levelOf(9.5, p)).toBe('mandal')
    // everything at once when the clean map is off
    expect(shows({ ...DEFAULT_LOOK, byZoom: false }, 'state', false).mandalLines).toBe(true)
  })
  it('places villages in the shape their label point falls in', () => {
    const a = shapeOf(1, { type: 'Polygon', coordinates: [[[78, 17], [79, 17], [79, 18], [78, 18], [78, 17]]] })
    const b = shapeOf(2, { type: 'Polygon', coordinates: [[[79, 17], [80, 17], [80, 18], [79, 18], [79, 17]]] })
    expect(placePoint(78.5, 17.5, [a, b])).toBe(1)
    expect(placePoint(79.5, 17.5, [a, b])).toBe(2)
    expect(placePoint(80.01, 17.5, [a, b])).toBe(2)
    expect(placePoint(85, 17.5, [a, b])).toBe(-1)
    expect(areaOf([a.polys[0] as number[][][]])).toBeCloseTo(1)
  })
})
