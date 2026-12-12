import { villageById } from '../lib/data'
import { DISTRICT_ORDER } from './districts'
import type { Plan } from './model'
import type { Rollup } from './rollup'

/**
 * Commission-style numbering (2004 guidelines, as in the owner's CUR-01 study): Assembly seats are numbered district
 * by district in census order (Adilabad first, Khammam last); inside a district from the north or north-east,
 * zig-zagging south (row by row, alternating direction). Parliament seats then follow their Assembly seats (ordered by
 * the average number of their ACs), as in 2008 where each PC's seats mostly got running numbers.
 */
export type Start = 'NE' | 'N' | 'NW'
export interface Numbering { ac: Map<string, number>; pc: Map<string, number>; order: Array<{ acId: string; no: number; district: string; pcId: string }> }

function centre(ids: string[]): [number, number] | null {
  let sx = 0, sy = 0, w = 0
  for (const id of ids) { const v = villageById.get(id); if (!v?.labelPoint) continue; const k = Math.max(1, v.population); sx += v.labelPoint[0] * k; sy += v.labelPoint[1] * k; w += k }
  return w ? [sx / w, sy / w] : null
}

/** Zig-zag order of points: rows from north to south, the first row starting at the chosen corner. */
export function zigzag<T>(items: Array<{ item: T; x: number; y: number }>, start: Start): T[] {
  if (items.length <= 1) return items.map((i) => i.item)
  const rows = Math.max(1, Math.round(Math.sqrt(items.length)))
  const byY = [...items].sort((a, b) => b.y - a.y)
  const size = Math.ceil(byY.length / rows)
  const out: T[] = []
  let eastFirst = start === 'NE' || (start === 'N' && (() => { const xs = items.map((i) => i.x); const mx = (Math.min(...xs) + Math.max(...xs)) / 2; return byY[0].x >= mx })())
  for (let r = 0; r * size < byY.length; r++) {
    const row = byY.slice(r * size, (r + 1) * size).sort((a, b) => (eastFirst ? b.x - a.x : a.x - b.x))
    out.push(...row.map((i) => i.item))
    eastFirst = !eastFirst
  }
  return out
}

export function commissionNumbers(_plan: Plan, roll: Rollup, start: Start = 'NE'): Numbering {
  const acs = roll.acs.filter((a) => a.ids.length)
  const order: Numbering['order'] = []
  const ord = (d: string) => { const i = DISTRICT_ORDER.indexOf(d); return i < 0 ? 99 : i }
  const districts = [...new Set(acs.map((a) => a.district))].sort((a, b) => ord(a) - ord(b))
  let no = 0
  for (const d of districts) {
    const pts = acs.filter((a) => a.district === d).map((a) => { const c = centre(a.ids) ?? [0, 0]; return { item: a, x: c[0], y: c[1] } })
    for (const a of zigzag(pts, start)) order.push({ acId: a.ac.id, no: ++no, district: d, pcId: a.pc.id })
  }
  // Parliament seats follow their Assembly seats: ordered by the average number of their ACs
  const acNo = new Map(order.map((o) => [o.acId, o.no]))
  const pcAvg = roll.pcs.map((p) => { const ns = p.acs.map((a) => acNo.get(a.ac.id)).filter((x): x is number => x !== undefined); return { id: p.pc.id, v: ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null } })
  const pc = new Map(pcAvg.filter((x) => x.v !== null).sort((a, b) => a.v! - b.v!).map((x, i) => [x.id, i + 1]))
  return { ac: new Map(order.map((o) => [o.acId, o.no])), pc, order }
}

const strip = (n: string) => n.replace(/^\s*(PC\s*)?\d+\s*[.:·-]?\s*/i, '')
/** Reorder the plan (PCs by their number, ACs inside each PC by theirs) and optionally write the numbers into the names. */
export function applyNumbers(plan: Plan, n: Numbering, rename: boolean): Plan {
  const big = 1e6
  const pcs = [...plan.pcs].sort((a, b) => (n.pc.get(a.id) ?? big) - (n.pc.get(b.id) ?? big)).map((pc) => ({
    ...pc,
    name: rename && n.pc.has(pc.id) ? `${n.pc.get(pc.id)}. ${strip(pc.name)}` : pc.name,
    acs: [...pc.acs].sort((a, b) => (n.ac.get(a.id) ?? big) - (n.ac.get(b.id) ?? big)).map((a) => ({ ...a, name: rename && n.ac.has(a.id) ? `${n.ac.get(a.id)}. ${strip(a.name)}` : a.name })),
  }))
  return { ...plan, pcs }
}
