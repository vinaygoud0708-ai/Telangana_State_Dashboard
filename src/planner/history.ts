import type { Plan } from './model'

/**
 * Undo / redo without copying the whole assignment table each step: an entry keeps the plan's small parts
 * (names, colours, groups) before and after, plus only the villages whose AC changed.
 */
type Meta = Omit<Plan, 'assign'>
export interface Step { before: Meta; after: Meta; diff: Array<[string, string | undefined, string | undefined]> }

const meta = ({ assign: _a, ...m }: Plan): Meta => m
export function makeStep(prev: Plan, next: Plan): Step | null {
  const diff: Step['diff'] = []
  if (prev.assign !== next.assign) {
    for (const [v, a] of Object.entries(next.assign)) if (prev.assign[v] !== a) diff.push([v, prev.assign[v], a])
    for (const [v, a] of Object.entries(prev.assign)) if (!(v in next.assign)) diff.push([v, a, undefined])
  }
  const before = meta(prev), after = meta(next)
  if (!diff.length && JSON.stringify(before) === JSON.stringify(after)) return null
  return { before, after, diff }
}
function applyDiff(plan: Plan, m: Meta, diff: Step['diff'], dir: 0 | 1): Plan {
  const assign = { ...plan.assign }
  for (const d of diff) {
    const a = dir ? d[2] : d[1]
    if (a === undefined) delete assign[d[0]]
    else assign[d[0]] = a
  }
  return { ...m, assign }
}
export const undoStep = (plan: Plan, s: Step) => applyDiff(plan, s.before, s.diff, 0)
export const redoStep = (plan: Plan, s: Step) => applyDiff(plan, s.after, s.diff, 1)

export const MAX_STEPS = 200
export interface History { past: Step[]; future: Step[] }
export const emptyHistory = (): History => ({ past: [], future: [] })
export function record(h: History, s: Step | null): History {
  if (!s) return h
  return { past: [...h.past.slice(-(MAX_STEPS - 1)), s], future: [] }
}
