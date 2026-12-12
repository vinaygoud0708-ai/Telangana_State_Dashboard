import { villagesByMandal } from '../lib/data'
import type { Plan } from './model'
import { rollup } from './rollup'
import type { AcRow, PcRow, Rollup } from './rollup'
import type { ResInfo } from './reservation'
import { BAND, crosses, districtCheck } from './districts'

/**
 * Side-by-side comparison of plans (a live version of the owner's "reservation combinations" table): for each
 * plan, which PCs and ACs come out ST / SC and by how many points, the district checks, and where chosen
 * places (mandals) land and what their seats become.
 */
export interface Place { ac: AcRow | null; pc: PcRow | null; acRes?: ResInfo; pcRes?: ResInfo; share: number; split: number }
export interface Summary {
  plan: Plan
  roll: Rollup
  acs: number
  pcs: number
  withinBand: number
  crossing: number
  stAcs: number
  scAcs: number
  stPcs: Array<{ pc: PcRow; r: ResInfo }>
  scPcs: Array<{ pc: PcRow; r: ResInfo }>
  /** General PCs within 1 point of being reserved */
  closePcs: Array<{ pc: PcRow; r: ResInfo }>
  edgeAcs: number
  estimate: boolean
}

export function summarize(plan: Plan): Summary {
  const roll = rollup(plan)
  const chk = districtCheck(roll, plan.targets.acs)
  const live = roll.acs.filter((a) => a.t.population > 0)
  const pcsBy = (res: string) => roll.pcs.map((pc) => ({ pc, r: roll.pcRes.seats.get(pc.pc.id)! })).filter((x) => x.r && x.r.res === res && x.pc.t.population > 0)
  const acRes = [...roll.acRes.seats.values()]
  return {
    plan, roll,
    acs: live.length, pcs: roll.pcs.filter((p) => p.t.population > 0).length,
    withinBand: live.filter((a) => Math.abs(chk.devOf.get(a.ac.id) ?? 999) <= BAND).length,
    crossing: live.filter(crosses).length,
    stAcs: acRes.filter((r) => r.res === 'ST').length,
    scAcs: acRes.filter((r) => r.res === 'SC').length,
    stPcs: pcsBy('ST').sort((a, b) => b.pc.t.stPct! - a.pc.t.stPct!),
    scPcs: pcsBy('SC').sort((a, b) => b.pc.t.scPct! - a.pc.t.scPct!),
    closePcs: pcsBy('GEN').filter((x) => x.r.edge),
    edgeAcs: acRes.filter((r) => r.edge).length,
    estimate: roll.acRes.estimate || roll.pcRes.estimate,
  }
}

/** Where a mandal lands in a plan: the AC holding most of its people, that AC's PC, and how many ACs it is split over. */
export function placeIn(s: Summary, mandalId: string): Place {
  const vs = villagesByMandal.get(mandalId) ?? []
  const total = vs.reduce((a, v) => a + v.population, 0)
  const by = new Map<string, number>()
  for (const v of vs) { const a = s.plan.assign[v.id]; if (a) by.set(a, (by.get(a) ?? 0) + v.population) }
  const best = [...by].sort((a, b) => b[1] - a[1])[0]
  if (!best) return { ac: null, pc: null, share: 0, split: 0 }
  const ac = s.roll.acs.find((r) => r.ac.id === best[0]) ?? null
  const pc = ac ? s.roll.pcs.find((p) => p.pc.id === ac.pc.id) ?? null : null
  return { ac, pc, acRes: ac ? s.roll.acRes.seats.get(ac.ac.id) : undefined, pcRes: pc ? s.roll.pcRes.seats.get(pc.pc.id) : undefined, share: total ? best[1] / total : 0, split: by.size }
}
