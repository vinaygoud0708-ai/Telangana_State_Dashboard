import { emptyPlan, sanitizePlan } from './model'
import type { ImportReport, Plan } from './model'

/** Plans saved in this browser (localStorage key tsd-plans-v1). */
const KEY = 'tsd-plans-v1'
export interface Library { activeId: string; plans: Plan[] }

export function loadLibrary(): Library {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const o = JSON.parse(raw) as { activeId?: string; plans?: unknown[] }
      const plans = (o.plans ?? []).map((p) => sanitizePlan(p)[0])
      if (plans.length) return { activeId: plans.some((p) => p.id === o.activeId) ? o.activeId! : plans[0].id, plans }
    }
  } catch { /* ignore broken storage */ }
  const p = emptyPlan()
  return { activeId: p.id, plans: [p] }
}
export function saveLibrary(lib: Library): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(lib)); return true } catch { return false }
}

export const fileName = (plan: Plan) => `${plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan'}-${new Date().toISOString().slice(0, 10)}`
export function downloadPlan(plan: Plan) {
  const blob = new Blob([JSON.stringify({ ...plan, app: 'Telangana Delimitation Scenario Planner' }, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${fileName(plan)}.plan.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function readPlanFile(f: File): Promise<[Plan, ImportReport]> {
  const o = JSON.parse(await f.text())
  if (!o || (o.format !== 'tsd-plan' && !o.assign)) throw new Error('This file is not a scenario plan.')
  return sanitizePlan(o)
}

/** A plan sent from the Mapping models page ("Edit in Scenario planner"): added to the library and made active. */
export const HANDOFF_KEY = 'tsd-plan-handoff'
export function takeHandoff(lib: Library): Library {
  try {
    const raw = localStorage.getItem(HANDOFF_KEY)
    if (!raw) return lib
    localStorage.removeItem(HANDOFF_KEY)
    const [p] = sanitizePlan(JSON.parse(raw))
    if (lib.plans.some((x) => x.id === p.id)) return { ...lib, activeId: p.id }
    // a fresh empty default plan is replaced rather than kept beside the imported one
    const plans = lib.plans.length === 1 && !lib.plans[0].pcs.length && !Object.keys(lib.plans[0].assign).length ? [] : lib.plans
    return { activeId: p.id, plans: [...plans, p] }
  } catch { return lib }
}
