import { readFileSync, writeFileSync } from 'fs'
import { describe, expect, it, vi } from 'vitest'
import { emptyPlan, seedFromCurrent } from './model'
import { rollup } from './rollup'

describe('PDF', () => {
  it('builds a print-ready PDF for a full statewide plan and for chosen PCs', async () => {
    const topo = JSON.parse(readFileSync('public/planner/villages.topo.json', 'utf8'))
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => topo }))
    const { loadGeo } = await import('./geo')
    const { buildPlanPdf, DEFAULT_PDF } = await import('./pdf')
    const geo = await loadGeo()
    const plan = { ...seedFromCurrent(emptyPlan('Scenario 1')), showEstimates: false }
    const roll = rollup(plan)
    const doc = buildPlanPdf(plan, roll, geo, { ...DEFAULT_PDF, map: 'state', pcPages: false, mandals: false })
    const buf = Buffer.from(doc.output('arraybuffer'))
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(5)
    expect(buf.length).toBeGreaterThan(50_000)
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}-state.pdf`, buf)

    // one PC, zoomed, with mandal and village tables
    const one = buildPlanPdf(plan, roll, geo, { ...DEFAULT_PDF, pcIds: [plan.pcs[0].id], villages: true })
    const ob = Buffer.from(one.output('arraybuffer'))
    expect(one.getNumberOfPages()).toBeGreaterThanOrEqual(5)
    expect(ob.length).toBeLessThan(buf.length * 3)
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}-one.pdf`, ob)

    // three PCs: overview + a page per PC
    const three = buildPlanPdf(plan, roll, geo, { ...DEFAULT_PDF, pcIds: plan.pcs.slice(0, 3).map((p) => p.id) })
    expect(three.getNumberOfPages()).toBeGreaterThanOrEqual(7)
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}-three.pdf`, Buffer.from(three.output('arraybuffer')))
  }, 120_000)
})
