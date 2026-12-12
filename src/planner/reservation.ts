import { data } from '../lib/data'

/**
 * Reservation by rule, worked out the way the owner's studies and the imported plans do it (Census 2011):
 *  - Assembly (AC): ST seats = target ACs x state ST share, rounded; the ACs with the highest ST % statewide are ST.
 *    SC seats = target ACs x state SC share, rounded, shared out to the 33 districts by SC population
 *    (whole numbers first, then the largest fractions: 2004 Commission guidelines). In each district the
 *    non-ST ACs with the highest SC % are SC. An AC counts in the district that holds most of its people.
 *  - Parliament (PC): ST seats = target PCs x ST share, rounded; highest ST % are ST. SC seats likewise, from the rest by SC %.
 * Margin = how many percentage points a seat is from changing: a reserved seat's lead over the first seat that
 * misses out; a General seat's gap to the last reserved seat. Under 1 point counts as "on the edge".
 * When a plan does not yet cover the whole state, the counts are scaled to the SC/ST people the plan covers
 * and the result is marked as an estimate.
 */
export type Reserve = 'SC' | 'ST' | 'GEN'
export interface SeatIn { id: string; district: string; pop: number; sc: number; st: number }
export interface ResInfo {
  res: Reserve
  /** points from changing (always >= 0); null when there is nothing to compare with */
  margin: number | null
  edge: boolean
  why: string
}
export interface ResResult {
  seats: Map<string, ResInfo>
  stSeats: number
  scSeats: number
  /** SC seats per district (AC level only) */
  scByDistrict: Map<string, number>
  estimate: boolean
  rule: string
}
export const EDGE_POINTS = 1

const state = (() => {
  let pop = 0, sc = 0, st = 0
  const d = new Map<string, { pop: number; sc: number; st: number }>()
  for (const v of data.villages) {
    pop += v.population; sc += v.sc; st += v.st
    const x = d.get(v.district) ?? { pop: 0, sc: 0, st: 0 }
    x.pop += v.population; x.sc += v.sc; x.st += v.st
    d.set(v.district, x)
  }
  return { pop, sc, st, districts: d }
})()
export const stateShares = { sc: state.sc / state.pop, st: state.st / state.pop, pop: state.pop }
export const districtCensus = state.districts

/** Largest-remainder share-out of `n` seats by weight. */
export function shareOut(n: number, weights: Map<string, number>): Map<string, number> {
  const total = [...weights.values()].reduce((a, b) => a + b, 0)
  const out = new Map<string, number>()
  if (!total || n <= 0) { for (const k of weights.keys()) out.set(k, 0); return out }
  const rows = [...weights].map(([k, w]) => { const q = (w * n) / total; return { k, q, s: Math.floor(q) } })
  let left = n - rows.reduce((a, r) => a + r.s, 0)
  rows.slice().sort((a, b) => b.q - b.s - (a.q - a.s)).forEach((r) => { if (left > 0) { r.s++; left-- } })
  for (const r of rows) out.set(r.k, r.s)
  return out
}

/** SC seats per district for a given number of ACs (fixed by Census, whatever the plan). */
export function districtScSeats(targetAcs: number): Map<string, number> {
  return shareOut(Math.round(targetAcs * stateShares.sc), new Map([...state.districts].map(([k, x]) => [k, x.sc])))
}

const f1 = (n: number) => n.toFixed(1)
const p = (s: SeatIn, k: 'sc' | 'st') => (s.pop ? (s[k] / s.pop) * 100 : 0)

function rank(seats: SeatIn[], k: 'sc' | 'st', count: number, out: Map<string, ResInfo>, scope: string, label: Reserve) {
  const ord = seats.slice().sort((a, b) => p(b, k) - p(a, k))
  const inn = ord.slice(0, count), outRest = ord.slice(count)
  const lastIn = inn.length ? p(inn[inn.length - 1], k) : null
  const firstOut = outRest.length ? p(outRest[0], k) : null
  inn.forEach((s, i) => {
    const m = firstOut === null ? null : p(s, k) - firstOut
    out.set(s.id, { res: label, margin: m, edge: m !== null && m < EDGE_POINTS, why: `${label} ${f1(p(s, k))}%: rank ${i + 1} of ${ord.length} by ${label} share ${scope}; ${count} ${label} seat${count === 1 ? '' : 's'} here.${m === null ? '' : ` ${f1(m)} points above the first seat that misses out (${f1(firstOut!)}%).`}` })
  })
  return { rest: outRest, lastIn, count }
}

function generalWhy(s: SeatIn, st: { lastIn: number | null; count: number }, sc: { lastIn: number | null; count: number } | null, scope: string): ResInfo {
  const gaps: number[] = []
  const bits: string[] = []
  if (st.lastIn !== null && st.count) { const g = st.lastIn - p(s, 'st'); gaps.push(g); bits.push(`ST ${f1(p(s, 'st'))}% is ${f1(g)} points below the last ST seat`) }
  if (sc && sc.lastIn !== null && sc.count) { const g = sc.lastIn - p(s, 'sc'); gaps.push(g); bits.push(`SC ${f1(p(s, 'sc'))}% is ${f1(g)} points below the last SC seat ${scope}`) }
  else if (sc && !sc.count) bits.push(`no SC seat ${scope}`)
  const m = gaps.length ? Math.max(0, Math.min(...gaps)) : null
  return { res: 'GEN', margin: m, edge: m !== null && m < EDGE_POINTS, why: `General: ${bits.join('; ') || 'no reserved seats to compare with'}.` }
}

/** How complete the plan is: share of the state's SC and ST people inside the seats given. */
function cover(seats: SeatIn[]) {
  const pop = seats.reduce((a, s) => a + s.pop, 0), sc = seats.reduce((a, s) => a + s.sc, 0), st = seats.reduce((a, s) => a + s.st, 0)
  return { pop: pop / state.pop, sc: state.sc ? sc / state.sc : 0, st: state.st ? st / state.st : 0 }
}
const WHOLE = 0.99
const empty = (seats: SeatIn[], out: Map<string, ResInfo>) => { for (const s of seats) if (!(s.pop > 0)) out.set(s.id, { res: 'GEN', margin: null, edge: false, why: 'No people in this seat yet.' }) }

export function reserveAcs(seats: SeatIn[], targetAcs: number): ResResult {
  const out = new Map<string, ResInfo>()
  const live = seats.filter((s) => s.pop > 0)
  const c = cover(live)
  const estimate = c.pop < WHOLE
  const stAll = Math.round(targetAcs * stateShares.st)
  const stN = Math.min(live.length, estimate ? Math.round(stAll * c.st) : stAll)
  const st = rank(live, 'st', stN, out, 'in the state', 'ST')
  const scByDistrict = districtScSeats(targetAcs)
  const byD = new Map<string, SeatIn[]>()
  for (const s of st.rest) { const l = byD.get(s.district) ?? []; l.push(s); byD.set(s.district, l) }
  let scSeats = 0
  for (const [d, list] of byD) {
    const q = Math.min(list.length, scByDistrict.get(d) ?? 0)
    scSeats += q
    const scope = `in ${d} district`
    const sc = rank(list, 'sc', q, out, scope, 'SC')
    for (const s of sc.rest) out.set(s.id, generalWhy(s, st, sc, scope))
  }
  empty(seats, out)
  return {
    seats: out, stSeats: stN, scSeats, scByDistrict, estimate,
    rule: `${targetAcs} ACs: ${stAll} ST (highest ST % in the state) and ${Math.round(targetAcs * stateShares.sc)} SC (shared out to districts by SC population, highest SC % in each district).${estimate ? ` The plan covers ${Math.round(c.pop * 100)}% of the state, so ST seats are scaled to the ST people covered (${stN}); this is an estimate.` : ''}`,
  }
}

export function reservePcs(seats: SeatIn[], targetPcs: number): ResResult {
  const out = new Map<string, ResInfo>()
  const live = seats.filter((s) => s.pop > 0)
  const c = cover(live)
  const estimate = c.pop < WHOLE
  const stAll = Math.round(targetPcs * stateShares.st), scAll = Math.round(targetPcs * stateShares.sc)
  const stN = Math.min(live.length, estimate ? Math.round(stAll * c.st) : stAll)
  const st = rank(live, 'st', stN, out, 'among the PCs', 'ST')
  const scN = Math.min(st.rest.length, estimate ? Math.round(scAll * c.sc) : scAll)
  const sc = rank(st.rest, 'sc', scN, out, 'among the PCs', 'SC')
  for (const s of sc.rest) out.set(s.id, generalWhy(s, st, sc, 'among the PCs'))
  empty(seats, out)
  return {
    seats: out, stSeats: stN, scSeats: scN, scByDistrict: new Map(), estimate,
    rule: `${targetPcs} PCs: ${stAll} ST (highest ST %), then ${scAll} SC (highest SC % of the rest).${estimate ? ` The plan covers ${Math.round(c.pop * 100)}% of the state, so counts are scaled to the SC/ST people covered (${stN} ST, ${scN} SC); this is an estimate.` : ''}`,
  }
}

/** Map and badge colours: full colour = reserved, pale = reserved but on the edge, amber = General but close to being reserved. */
export const RES_FILL: Record<Reserve, string> = { ST: '#15803d', SC: '#1d4ed8', GEN: '#cbd5e1' }
export const RES_EDGE: Record<Reserve, string> = { ST: '#86efac', SC: '#93c5fd', GEN: '#fcd34d' }
export const resColor = (r: ResInfo | undefined) => (!r ? '#e2e8f0' : r.edge ? RES_EDGE[r.res] : RES_FILL[r.res])
export const resWord = (r: Reserve) => (r === 'GEN' ? 'General' : r)
export const marginText = (r: ResInfo | undefined) => (!r || r.margin === null ? '' : `${r.res === 'GEN' ? '' : '+'}${r.margin.toFixed(1)} pts`)
