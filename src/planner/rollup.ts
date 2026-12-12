import type { Village } from '../types'
import { data, villageById } from '../lib/data'
import { acList } from './model'
import type { AcRef, Plan, PlanPc } from './model'
import { reserveAcs, reservePcs } from './reservation'
import type { ResResult } from './reservation'

/**
 * Totals roll up from villages: AC = its villages, PC = the union of its ACs' villages, plan = every assigned village.
 * Population, SC and ST are Census 2011 counts on each polygon, so they are exact for any set of whole polygons.
 * Muslim counts exist only per 2011 tahsil (data.muslimUnits): exact when every tahsil touched is wholly inside,
 * partial when a tahsil is split (the split part has no figure), unavailable when no tahsil touched has a figure.
 * An estimate (tahsil share applied by population) is computed but shown only when the person switches it on.
 */
export type Coverage = 'exact' | 'partial' | 'estimated' | 'unavailable'

export interface MuslimFigure {
  status: Coverage
  /** exact count from tahsils wholly inside the area (null when there are none) */
  exact: number | null
  /** population of the area that the exact count covers */
  coveredPop: number
  /** population in split tahsils (no exact figure) */
  splitPop: number
  /** population in tahsils with no 2011 figure at all */
  noDataPop: number
  /** exact + population-share estimate for split tahsils with data (null when nothing to estimate) */
  estimate: number | null
  /** names of the split tahsils (first few), for notes */
  splitUnits: string[]
  noDataUnits: string[]
  reason: string
}
export interface Totals {
  villages: number
  inhabited: number
  population: number
  sc: number
  st: number
  scPct: number | null
  stPct: number | null
  muslim: MuslimFigure
  quota: number | null
  deviationPct: number | null
}

const unitPop = new Map<string, number>()
const unitVillages = new Map<string, number>()
for (const v of data.villages) {
  if (!v.muUnit) continue
  unitPop.set(v.muUnit, (unitPop.get(v.muUnit) ?? 0) + v.population)
  unitVillages.set(v.muUnit, (unitVillages.get(v.muUnit) ?? 0) + 1)
}
const unitName = (k: string) => (data.muslimUnits[k]?.name ?? k).replace(/ tahsil \(2011\)$/, '')

export function totals(vs: Village[], quota: number | null): Totals {
  let population = 0, sc = 0, st = 0, inhabited = 0
  const units = new Map<string, { n: number; pop: number }>()
  for (const v of vs) {
    population += v.population; sc += v.sc; st += v.st
    if (v.population > 0) inhabited++
    if (v.muUnit) {
      const u = units.get(v.muUnit) ?? { n: 0, pop: 0 }
      u.n++; u.pop += v.population
      units.set(v.muUnit, u)
    }
  }
  let exact = 0, coveredPop = 0, splitPop = 0, noDataPop = 0, est = 0, haveExact = false, haveEst = false
  const splitUnits: string[] = [], noDataUnits: string[] = []
  for (const [k, u] of units) {
    const m = data.muslimUnits[k]
    if (!m || m.muslim === null) { noDataPop += u.pop; noDataUnits.push(unitName(k)); continue }
    if (u.n === (unitVillages.get(k) ?? m.villages)) { exact += m.muslim; coveredPop += u.pop; haveExact = true; continue }
    splitPop += u.pop; splitUnits.push(unitName(k))
    const tp = unitPop.get(k) ?? 0
    if (tp > 0) { est += (m.muslim * u.pop) / tp; haveEst = true }
  }
  // villages with no people and no tahsil do not affect the status
  let status: Coverage
  let reason: string
  const nf = (n: number) => Math.round(n).toLocaleString('en-IN')
  if (population === 0) { status = 'unavailable'; reason = 'No population in this area.' }
  else if (!splitPop && !noDataPop) { status = 'exact'; reason = `Sum of ${units.size} whole 2011 tahsil${units.size === 1 ? '' : 's'} (Census 2011).` }
  else if (!haveExact && !haveEst) { status = 'unavailable'; reason = noDataPop ? `No Census 2011 figure for ${noDataUnits.slice(0, 3).join(', ')}.` : 'Every tahsil touched is split; no exact figure.' }
  else {
    status = 'partial'
    const bits = []
    if (splitPop) bits.push(`${nf(splitPop)} people in split tahsils (${splitUnits.slice(0, 3).join(', ')}${splitUnits.length > 3 ? ` +${splitUnits.length - 3}` : ''})`)
    if (noDataPop) bits.push(`${nf(noDataPop)} people in tahsils with no 2011 figure (${noDataUnits.slice(0, 3).join(', ')})`)
    reason = `Exact for ${nf(coveredPop)} of ${nf(population)} people; not counted: ${bits.join('; ')}.`
  }
  const estimate = splitPop && haveEst ? exact + est : null
  return {
    villages: vs.length,
    inhabited,
    population,
    sc,
    st,
    scPct: population ? (sc / population) * 100 : null,
    stPct: population ? (st / population) * 100 : null,
    muslim: { status, exact: haveExact ? exact : null, coveredPop, splitPop, noDataPop, estimate, splitUnits, noDataUnits, reason },
    quota,
    deviationPct: quota && vs.length ? ((population - quota) / quota) * 100 : null,
  }
}

/** The Muslim figure to display: the exact part (partial), or the estimate when estimates are switched on. */
export function muslimShown(m: MuslimFigure, showEstimates: boolean): { value: number | null; pct: (pop: number) => number | null; status: Coverage } {
  if (m.status === 'exact') return { value: m.exact, pct: (p) => (p && m.exact !== null ? (m.exact / p) * 100 : null), status: 'exact' }
  if (m.status === 'partial' && showEstimates && m.estimate !== null) {
    const base = m.coveredPop + m.splitPop
    return { value: m.estimate, pct: () => (base ? (m.estimate! / base) * 100 : null), status: m.noDataPop ? 'partial' : 'estimated' }
  }
  if (m.status === 'partial') return { value: m.exact, pct: () => (m.coveredPop && m.exact !== null ? (m.exact / m.coveredPop) * 100 : null), status: 'partial' }
  return { value: null, pct: () => null, status: m.status }
}

export interface AcRow extends AcRef {
  t: Totals
  ids: string[]
  /** the district holding most of the AC's people, and that district's share of them (1 = wholly inside) */
  district: string
  districtShare: number
  /** every district the AC touches, by people, largest first */
  districts: Array<[string, number]>
}
export interface PcRow { pc: PlanPc; no: number; acs: AcRow[]; t: Totals }
export interface Rollup { acs: AcRow[]; pcs: PcRow[]; plan: Totals; unassigned: Totals; acQuota: number; pcQuota: number; acRes: ResResult; pcRes: ResResult }

function districtsOf(vs: Village[]): Array<[string, number]> {
  const m = new Map<string, number>()
  for (const v of vs) m.set(v.district, (m.get(v.district) ?? 0) + v.population)
  return [...m].sort((a, b) => b[1] - a[1])
}

export function rollup(plan: Plan): Rollup {
  const total = data.region.population
  const acQuota = total / Math.max(1, plan.targets.acs)
  const pcQuota = total / Math.max(1, plan.targets.pcs)
  const byAc = new Map<string, Village[]>()
  for (const [vid, a] of Object.entries(plan.assign)) {
    const v = villageById.get(vid)
    if (!v) continue
    const l = byAc.get(a) ?? []
    l.push(v)
    byAc.set(a, l)
  }
  const acs: AcRow[] = acList(plan).map((r) => {
    const vs = byAc.get(r.ac.id) ?? []
    const ds = districtsOf(vs), t = totals(vs, acQuota)
    return { ...r, t, ids: vs.map((v) => v.id), district: ds[0]?.[0] ?? '', districtShare: t.population && ds.length ? ds[0][1] / t.population : 1, districts: ds }
  })
  const pcs: PcRow[] = plan.pcs.map((pc, i) => {
    const rows = acs.filter((r) => r.pc.id === pc.id)
    const vs = rows.flatMap((r) => byAc.get(r.ac.id) ?? [])
    return { pc, no: i + 1, acs: rows, t: totals(vs, pcQuota) }
  })
  const assigned = acs.flatMap((r) => byAc.get(r.ac.id) ?? [])
  const inPlan = new Set(assigned.map((v) => v.id))
  const rest = data.villages.filter((v) => !inPlan.has(v.id))
  const acRes = reserveAcs(acs.map((r) => ({ id: r.ac.id, district: r.district, pop: r.t.population, sc: r.t.sc, st: r.t.st })), plan.targets.acs)
  const pcRes = reservePcs(pcs.map((r) => ({ id: r.pc.id, district: '', pop: r.t.population, sc: r.t.sc, st: r.t.st })), plan.targets.pcs)
  return { acs, pcs, plan: totals(assigned, null), unassigned: totals(rest, null), acQuota, pcQuota, acRes, pcRes }
}

export const coverageLabel: Record<Coverage, string> = { exact: 'Exact', partial: 'Partial', estimated: 'Estimated', unavailable: 'Unavailable' }
