import { readFileSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import type { Catalog } from './data'
import { acsOfPc, evaluate, makeCtx, pcRes, prepare, startPc, type PcData, type Prepared } from './pcedit/logic'

const dir = join(__dirname, '..', '..', 'public', 'models')
const data: PcData = JSON.parse(readFileSync(join(dir, 'pc-editor.json'), 'utf8'))
const cat: Catalog = JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8'))
const prepared = Object.fromEntries(Object.entries(data.datasets).map(([k, d]) => [k, prepare(d)])) as Record<string, Prepared>
const ctxOf = (code: string) => { const p = data.plans.find((x) => x.code === code)!; return makeCtx(p, prepared[p.ds]) }

describe('Lok Sabha seat editor data', () => {
  it('has the 16 editable plans, all in English', () => {
    expect(data.plans).toHaveLength(16)
    expect(data.plans.map((p) => p.code)).not.toContain('TS179-01')
    const text = JSON.stringify([data.plans.map((p) => [p.title, p.acs.map((a) => [a.name, a.d]), p.pcs]), Object.values(data.datasets).map((d) => d.units.map((u) => [u.n, u.d]))])
    expect(text).not.toMatch(/[ఀ-౿]/)
  })
  it('on load every plan reproduces its delivered seats: reservations, one piece, population as in the ready plans', () => {
    for (const p of data.plans) {
      const c = ctxOf(p.code), E = evaluate(c, c.orig)
      p.acs.forEach((a, k) => {
        if (a.res) expect(E[k].res).toBe(a.res)
        expect(E[k].one).toBe(true)
      })
      const m = cat.plans.find((x) => x.code === p.code)!
      // state plans: the ready-plan file carries fractional populations, so allow a rounding gap
      expect(Math.abs(E.reduce((s, e) => s + e.p, 0) - m.seats.reduce((s, x) => s + x.pop, 0))).toBeLessThanOrEqual(p.ds === 'state' ? 20 : 0)
    }
    const d = ctxOf('D33-04')
    expect(evaluate(d, d.orig).map((e) => e.p)).toEqual([193126, 191108, 163900, 161284])
  })
  it('state plans give 2 ST and 4 SC Lok Sabha seats; Adilabad plans PC 1 general, PC 2 possibly SC', () => {
    for (const code of ['TSFD179-01', 'ADBNST-01', 'ADBNST-02']) {
      const c = ctxOf(code), R = Object.values(pcRes(c, evaluate(c, c.orig)))
      expect(R.filter((r) => r.res === 'ST')).toHaveLength(2)
      expect(R.filter((r) => r.res === 'SC')).toHaveLength(4)
    }
    const a = ctxOf('ADB179-08'), R = pcRes(a, evaluate(a, a.orig))
    expect([R[1].res, R[2].res, R[2].note]).toEqual(['GEN', 'SC', 'possible'])
  })
  it('moving a mandal moves its people between two seats and keeps the Lok Sabha total', () => {
    const c = ctxOf('ADB179-08'), pc = startPc(c.plan), ks = acsOfPc(c.plan, pc), U = c.ds.units
    const base = evaluate(c, c.orig)
    // a mandal on the edge of one seat that touches another seat of the same Lok Sabha seat
    let found: [number, number] | null = null
    for (let i = 0; i < U.length && !found; i++) {
      const k = c.orig[i]; if (!ks.includes(k)) continue
      const to = c.ds.nb[i].map((j) => c.orig[j]).find((x) => x !== k && ks.includes(x))
      if (to !== undefined && base[k].u.length > 1) found = [i, to]
    }
    expect(found).not.toBeNull()
    const [i, to] = found!, from = c.orig[i]
    const own = c.orig.slice(); own[i] = to
    const E = evaluate(c, own)
    expect(E[from].p).toBe(base[from].p - U[i].p)
    expect(E[to].p).toBe(base[to].p + U[i].p)
    expect(ks.reduce((s, k) => s + E[k].p, 0)).toBe(ks.reduce((s, k) => s + base[k].p, 0))
  })
  it('flags Basar when it is not with Mudhole', () => {
    const c = ctxOf('ADB179-08'), U = c.ds.units
    const bi = U.findIndex((u) => u.n === 'Basar')
    expect(bi).toBeGreaterThanOrEqual(0)
    expect(evaluate(c, c.orig).some((e) => e.basar)).toBe(false)
    const other = c.plan.acs.findIndex((_, k) => k !== c.orig[bi] && !U.some((u, i) => /^Mudhole/.test(u.n) && c.orig[i] === k))
    const own = c.orig.slice(); own[bi] = other
    expect(evaluate(c, own)[other].basar).toBe(true)
  })
})
