import { readFileSync, writeFileSync } from 'fs'
import { describe, expect, it, vi } from 'vitest'
import { emptyPlan, seedFromCurrent } from './model'
import { rollup } from './rollup'

describe('PDF', () => {
  it('builds a print-ready PDF for a full statewide plan', async () => {
    const topo = JSON.parse(readFileSync('public/planner/villages.topo.json', 'utf8'))
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => topo }))
    const { loadGeo } = await import('./geo')
    const { buildPlanPdf } = await import('./pdf')
    const geo = await loadGeo()
    const plan = { ...seedFromCurrent(emptyPlan('Scenario 1')), showEstimates: false }
    const doc = buildPlanPdf(plan, rollup(plan), geo)
    const buf = Buffer.from(doc.output('arraybuffer'))
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(5)
    expect(buf.length).toBeGreaterThan(50_000)
    if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, buf)
  }, 60_000)
})
