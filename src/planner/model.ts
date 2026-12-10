import { data, mandalById, pcAcs, villageById, villagesByMandal } from '../lib/data'
import { acShades, isHex, PC_COLORS } from './colors'

/**
 * A boundary plan. `assign` maps a village id to one proposed AC id, so a village can never be in two ACs.
 * Boundaries and totals come only from `assign`; names, colours, order and visibility are labels on top.
 */
export interface PlanAc { id: string; name: string; color: string; hidden?: boolean }
export interface PlanPc { id: string; name: string; color: string; hidden?: boolean; acs: PlanAc[] }
export interface Plan {
  format: 'tsd-plan'
  version: 1
  id: string
  name: string
  createdAt: string
  updatedAt: string
  dataVersion: string
  targets: { pcs: number; acs: number }
  showEstimates: boolean
  pcs: PlanPc[]
  assign: Record<string, string>
}
export type PickLevel = 'district' | 'mandal' | 'village'

export const DATA_VERSION = `${data.meta.generatedAt}|${data.villages.length}`
export const DEFAULT_TARGETS = { pcs: 26, acs: 179 }

let seq = 0
export const newId = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`
const now = () => new Date().toISOString()

export function emptyPlan(name = 'Scenario 1'): Plan {
  const t = now()
  return { format: 'tsd-plan', version: 1, id: newId('plan'), name, createdAt: t, updatedAt: t, dataVersion: DATA_VERSION, targets: { ...DEFAULT_TARGETS }, showEstimates: false, pcs: [], assign: {} }
}

/** Every AC in plan order with its PC and running number (1..n), used for labels, tables and the PDF. */
export interface AcRef { ac: PlanAc; pc: PlanPc; no: number; pcNo: number }
export function acList(plan: Plan): AcRef[] {
  const out: AcRef[] = []
  let no = 0
  plan.pcs.forEach((pc, i) => pc.acs.forEach((ac) => out.push({ ac, pc, no: ++no, pcNo: i + 1 })))
  return out
}
export function acIndex(plan: Plan): Map<string, AcRef> {
  return new Map(acList(plan).map((r) => [r.ac.id, r]))
}

// ------------------------------------------------------------------ groups
export function addPc(plan: Plan, name?: string): [Plan, string] {
  const used = new Set(plan.pcs.map((p) => p.color))
  const color = PC_COLORS.find((c) => !used.has(c)) ?? PC_COLORS[plan.pcs.length % PC_COLORS.length]
  const id = newId('pc')
  const pc: PlanPc = { id, name: name ?? `New PC ${plan.pcs.length + 1}`, color, acs: [] }
  return [{ ...plan, pcs: [...plan.pcs, pc] }, id]
}
/** Re-shade the ACs of a PC from its colour (keeps any AC colour the person picked by hand when `keepCustom`). */
function reshade(pc: PlanPc): PlanPc {
  const shades = acShades(pc.color, pc.acs.length)
  return { ...pc, acs: pc.acs.map((a, i) => ({ ...a, color: shades[i] })) }
}
export function addAc(plan: Plan, pcId: string, name?: string): [Plan, string] {
  const id = newId('ac')
  const total = acList(plan).length
  const pcs = plan.pcs.map((pc) => (pc.id === pcId ? reshade({ ...pc, acs: [...pc.acs, { id, name: name ?? `New AC ${total + 1}`, color: pc.color }] }) : pc))
  return [{ ...plan, pcs }, id]
}
export function updatePc(plan: Plan, pcId: string, patch: Partial<Pick<PlanPc, 'name' | 'color' | 'hidden'>>): Plan {
  return {
    ...plan,
    pcs: plan.pcs.map((pc) => {
      if (pc.id !== pcId) return pc
      const next = { ...pc, ...patch }
      return patch.color && patch.color !== pc.color ? reshade(next) : next
    }),
  }
}
export function updateAc(plan: Plan, acId: string, patch: Partial<Pick<PlanAc, 'name' | 'color' | 'hidden'>>): Plan {
  return { ...plan, pcs: plan.pcs.map((pc) => ({ ...pc, acs: pc.acs.map((a) => (a.id === acId ? { ...a, ...patch } : a)) })) }
}
export function movePc(plan: Plan, pcId: string, d: -1 | 1): Plan {
  const i = plan.pcs.findIndex((p) => p.id === pcId), j = i + d
  if (i < 0 || j < 0 || j >= plan.pcs.length) return plan
  const pcs = [...plan.pcs]
  ;[pcs[i], pcs[j]] = [pcs[j], pcs[i]]
  return { ...plan, pcs }
}
/** Move an AC up or down; past the end of its PC it moves into the neighbouring PC. Assignments are unchanged. */
export function moveAc(plan: Plan, acId: string, d: -1 | 1): Plan {
  const pi = plan.pcs.findIndex((p) => p.acs.some((a) => a.id === acId))
  if (pi < 0) return plan
  const pc = plan.pcs[pi]
  const i = pc.acs.findIndex((a) => a.id === acId), j = i + d
  const pcs = plan.pcs.map((p) => ({ ...p, acs: [...p.acs] }))
  if (j >= 0 && j < pc.acs.length) {
    ;[pcs[pi].acs[i], pcs[pi].acs[j]] = [pcs[pi].acs[j], pcs[pi].acs[i]]
    return { ...plan, pcs }
  }
  const pj = pi + d
  if (pj < 0 || pj >= pcs.length) return plan
  const [ac] = pcs[pi].acs.splice(i, 1)
  if (d < 0) pcs[pj].acs.push(ac)
  else pcs[pj].acs.unshift(ac)
  pcs[pi] = reshade(pcs[pi])
  pcs[pj] = reshade(pcs[pj])
  return { ...plan, pcs }
}
/** Deleting an AC unassigns its villages; deleting a PC deletes its ACs. */
export function deleteAc(plan: Plan, acId: string): Plan {
  const assign: Record<string, string> = {}
  for (const [v, a] of Object.entries(plan.assign)) if (a !== acId) assign[v] = a
  return { ...plan, assign, pcs: plan.pcs.map((pc) => (pc.acs.some((a) => a.id === acId) ? reshade({ ...pc, acs: pc.acs.filter((a) => a.id !== acId) }) : pc)) }
}
export function deletePc(plan: Plan, pcId: string): Plan {
  const pc = plan.pcs.find((p) => p.id === pcId)
  if (!pc) return plan
  const gone = new Set(pc.acs.map((a) => a.id))
  const assign: Record<string, string> = {}
  for (const [v, a] of Object.entries(plan.assign)) if (!gone.has(a)) assign[v] = a
  return { ...plan, assign, pcs: plan.pcs.filter((p) => p.id !== pcId) }
}

// ------------------------------------------------------------------ assignment
const villagesByDistrict = new Map<string, string[]>()
for (const v of data.villages) {
  const l = villagesByDistrict.get(v.district) ?? []
  l.push(v.id)
  villagesByDistrict.set(v.district, l)
}
/** Villages an area click covers: the clicked village, its mandal, or its district. */
export function areaVillages(villageId: string, level: PickLevel): string[] {
  const v = villageById.get(villageId)
  if (!v) return []
  if (level === 'village') return [v.id]
  if (level === 'mandal') return (villagesByMandal.get(v.mandalId) ?? []).map((x) => x.id)
  return villagesByDistrict.get(v.district) ?? []
}
export function areaLabel(villageId: string, level: PickLevel): string {
  const v = villageById.get(villageId)
  if (!v) return ''
  if (level === 'village') return v.name
  if (level === 'mandal') return `${mandalById.get(v.mandalId)?.name ?? v.mandalName} mandal`
  return `${v.district} district`
}
/** One click: if every village of the area is already in the AC, the area leaves it; otherwise the whole area joins it. */
export function toggleAction(plan: Plan, ids: string[], acId: string): 'add' | 'remove' {
  return ids.length > 0 && ids.every((id) => plan.assign[id] === acId) ? 'remove' : 'add'
}
export function assignVillages(plan: Plan, ids: string[], acId: string | null): Plan {
  let changed = false
  const assign = { ...plan.assign }
  for (const id of ids) {
    if (acId) { if (assign[id] !== acId) { assign[id] = acId; changed = true } }
    else if (id in assign) { delete assign[id]; changed = true }
  }
  return changed ? { ...plan, assign } : plan
}
/** For a remove stroke: only villages currently in this AC leave it. */
export function unassignFrom(plan: Plan, ids: string[], acId: string): Plan {
  return assignVillages(plan, ids.filter((id) => plan.assign[id] === acId), null)
}

/** Seed a plan from today's 17 PCs and 119 ACs (Delimitation Order 2008); shared city polygons go to their first AC. */
export function seedFromCurrent(plan: Plan): Plan {
  const pcs: PlanPc[] = []
  const acIdOf = new Map<string, string>()
  let i = 0
  for (const [pcName, acs] of pcAcs) {
    const color = PC_COLORS[i++ % PC_COLORS.length]
    const shades = acShades(color, acs.length)
    pcs.push({
      id: newId('pc'), name: pcName, color,
      acs: acs.map((c, k) => { const id = newId('ac'); acIdOf.set(c.id, id); return { id, name: c.name, color: shades[k] } }),
    })
  }
  const assign: Record<string, string> = {}
  for (const v of data.villages) {
    const a = v.acId ?? v.acIds[0]
    const id = a ? acIdOf.get(a) : undefined
    if (id) assign[v.id] = id
  }
  return { ...plan, pcs, assign }
}

// ------------------------------------------------------------------ validation (saved and imported plans)
export interface ImportReport { droppedVillages: number; droppedAssignments: number; dataChanged: boolean }
export function sanitizePlan(x: unknown): [Plan, ImportReport] {
  const o = (x ?? {}) as Partial<Plan>
  const base = emptyPlan(typeof o.name === 'string' && o.name.trim() ? o.name.slice(0, 80) : 'Imported plan')
  const pcs: PlanPc[] = []
  const acIds = new Set<string>()
  for (const p of Array.isArray(o.pcs) ? o.pcs : []) {
    if (!p || typeof p.id !== 'string') continue
    const acs: PlanAc[] = []
    for (const a of Array.isArray(p.acs) ? p.acs : []) {
      if (!a || typeof a.id !== 'string' || acIds.has(a.id)) continue
      acIds.add(a.id)
      acs.push({ id: a.id, name: String(a.name ?? 'AC').slice(0, 80), color: isHex(a.color) ? a.color : '#64748b', ...(a.hidden ? { hidden: true } : {}) })
    }
    pcs.push({ id: p.id, name: String(p.name ?? 'PC').slice(0, 80), color: isHex(p.color) ? p.color : PC_COLORS[pcs.length % PC_COLORS.length], ...(p.hidden ? { hidden: true } : {}), acs })
  }
  const assign: Record<string, string> = {}
  let droppedVillages = 0, droppedAssignments = 0
  for (const [v, a] of Object.entries(o.assign ?? {})) {
    if (!villageById.has(v)) { droppedVillages++; continue }
    if (typeof a !== 'string' || !acIds.has(a)) { droppedAssignments++; continue }
    assign[v] = a
  }
  const n = (k: number | undefined, d: number) => (Number.isFinite(k) && (k as number) > 0 && (k as number) < 1000 ? Math.round(k as number) : d)
  const plan: Plan = {
    ...base,
    id: typeof o.id === 'string' ? o.id : base.id,
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : base.createdAt,
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : base.updatedAt,
    targets: { pcs: n(o.targets?.pcs, DEFAULT_TARGETS.pcs), acs: n(o.targets?.acs, DEFAULT_TARGETS.acs) },
    showEstimates: !!o.showEstimates,
    pcs, assign,
  }
  return [plan, { droppedVillages, droppedAssignments, dataChanged: typeof o.dataVersion === 'string' && o.dataVersion !== DATA_VERSION }]
}
