import type { Basis, Core, Region, Stat } from './core'
import { DIST } from './core'

/**
 * Rules of the seat-drawing tool, ported from imported-models/adilabad-dashboard/app.js:
 * reservation by rank (ST first, then SC), Commission-likeness score, PC groupings and their reservation.
 */
export const BASES: Record<Basis, string> = { E179: '179 seats · old Adilabad as one unit (14 seats)', D179: '179 seats · inside the 33 districts (15)', D182: '182 seats · inside the 33 districts (15)' }
export const DCOL: Record<string, string> = { Adilabad: '#7c3aed', Asifabad: '#0e7490', Mancherial: '#c2410c', Nirmal: '#be123c' }
export const SCOL = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fecaca', '#ddd6fe', '#fed7aa', '#a5f3fc', '#f5d0fe', '#d9f99d', '#fbcfe8', '#c7d2fe', '#99f6e4', '#fef08a', '#e9d5ff', '#fecdd3', '#bae6fd']
export const NM = (n: string) => ({ Nirmal: 'Nirmal Town', 'Nirmal Rural W': 'Nirmal Rural (west)', 'Nirmal Rural E': 'Nirmal Rural (east)' } as Record<string, string>)[n] ?? n
export const regionName = (id: string) => (id === 'E' ? 'Erstwhile Adilabad' : id)
// reservation quotas [sure, possible]
const QST: Record<Basis, Record<string, [number, number]>> = { E179: { E: [2, 1] }, D179: { Adilabad: [2, 0], Asifabad: [1, 0], Nirmal: [0, 1], Mancherial: [0, 0] }, D182: { Adilabad: [2, 0], Asifabad: [1, 1], Nirmal: [0, 1], Mancherial: [0, 0] } }
const QSC: Record<Basis, Record<string, [number, number]>> = { E179: { E: [2, 1] }, D179: { Adilabad: [0, 1], Asifabad: [0, 0], Nirmal: [1, 0], Mancherial: [1, 0] }, D182: { Adilabad: [0, 1], Asifabad: [0, 0], Nirmal: [1, 0], Mancherial: [1, 0] } }
/** Competing PCs elsewhere in the state (state study estimates), for ranking PC reservation. */
const RIV: Record<'E' | 'D', { st: Array<[string, number]>; sc: Array<[string, number]> }> = {
  E: { st: [['Bhadradri–Khammam', 31.8], ['Mahabubabad–Mulugu–Warangal', 30.9]], sc: [['Nagarkurnool–Gadwal', 20.7], ['Peddapalli–Jayashankar', 20.4], ['Jangaon–Hanumakonda', 20.1], ['Khammam', 19.9]] },
  D: { st: [['Bhadrachalam–Kothagudem', 35.1], ['Mahabubabad', 28.1]], sc: [['Peddapalli', 21.0], ['Khammam', 19.9], ['Nagarkurnool', 19.2], ['Warangal', 19.05], ['Bhuvanagiri', 19.02]] },
}
export const rivals = (basis: Basis) => RIV[basis === 'E179' ? 'E' : 'D']
export const f0 = (n: number) => Math.round(n).toLocaleString('en-IN')
export const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
export const f2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)
export const sg = (n: number) => (n >= 0 ? '+' : '') + f1(n)
export const rl = (r: string) => ({ 'ST?': 'ST possible', 'SC?': 'SC possible' } as Record<string, string>)[r] ?? r

const J3 = ['Bhoraj', 'Jainad', 'Sathnala'], B2 = ['Boath', 'Sonala']
const EAST7 = [['Bellampalle', 'Asifabad', 'Rebbena', 'Tandur'], ['Kouthala', 'Chintalamanepally', 'Bejjur', 'Sirpur T', 'Dahegaon', 'Vemanpalle', 'Penchikalpet'], ['Wankidi', 'Jainoor', 'Kasipet', 'Kerameri', 'Tiryani', 'Sirpur U', 'Lingapur'], ['Kagaznagar', 'Kotapalle', 'Nennel', 'Kannepalli', 'Bheemini'], ['Naspur', 'Chennur', 'Jaipur', 'Bheemaram'], ['Jannaram', 'Luxettipet', 'Dandepalle', 'Hajipur'], ['Mandamarri', 'Mancherial']]
const V3 = [['Adilabad Urban', ...J3, 'Adilabad Rural'], ['Mavala', 'Inderavelly', 'Talamadugu', 'Gudihathnur', 'Bazarhathnoor', 'Bheempoor', 'Tamsi'], ['Utnur', 'Bela', 'Kaddampeddur', 'Narnoor', 'Gadiguda', 'Dasturabad'], [...B2, 'Khanapur', 'Ichoda', 'Neradigonda', 'Sirikonda', 'Pembi']]
const KST = [['Adilabad Urban', 'Adilabad Rural', 'Inderavelly'], [...J3, 'Bela', 'Talamadugu', 'Bazarhathnoor', 'Bheempoor', 'Gadiguda', 'Tamsi'], [...B2, 'Ichoda', 'Mavala', 'Gudihathnur', 'Neradigonda', 'Sirikonda'], ['Utnur', 'Khanapur', 'Kaddampeddur', 'Narnoor', 'Dasturabad', 'Pembi']]
const BH = ['Bhainsa', 'Kubeer', 'Tanoor', 'Kuntala']
const NIR1 = [['Nirmal Rural W', 'Sarangapur', 'Dilawarpur', 'Narsapur G', 'Lokeshwaram', 'Mudhole', 'Basar'], BH, ['Nirmal', 'Nirmal Rural E', 'Soan', 'Laxmanchanda', 'Mamda']]
const NIR3 = [['Nirmal Rural W', 'Nirmal Rural E', 'Sarangapur', 'Narsapur G', 'Lokeshwaram', 'Mudhole', 'Basar'], BH, ['Nirmal', 'Dilawarpur', 'Soan', 'Laxmanchanda', 'Mamda']]
const ADBNW = [['Nirmal Rural W', 'Nirmal Rural E', 'Sarangapur', 'Mudhole', 'Lokeshwaram', 'Narsapur G', 'Basar'], ['Adilabad Urban', 'Mavala', 'Talamadugu', 'Tamsi'], [...J3, 'Adilabad Rural', 'Bela', 'Narnoor', 'Bheempoor', 'Gadiguda'], ['Utnur', 'Inderavelly', 'Kaddampeddur', 'Gudihathnur', 'Sirikonda', 'Dasturabad'], [...B2, 'Khanapur', 'Ichoda', 'Neradigonda', 'Bazarhathnoor', 'Pembi'], BH, ['Nirmal', 'Mamda', 'Laxmanchanda', 'Soan', 'Dilawarpur']]
const D331 = [['Nirmal Rural W', 'Dilawarpur', 'Narsapur G', 'Kuntala', 'Bhainsa'], ['Mudhole', 'Basar', 'Kubeer', 'Tanoor', 'Lokeshwaram'], ['Khanapur', 'Kaddampeddur', 'Dasturabad', 'Pembi', 'Mamda', 'Laxmanchanda'], ['Nirmal', 'Nirmal Rural E', 'Sarangapur', 'Soan'], ['Adilabad Urban', 'Mavala', 'Talamadugu'], [...J3, 'Adilabad Rural', 'Bela', 'Bheempoor', 'Gadiguda', 'Tamsi'], [...B2, 'Ichoda', 'Neradigonda', 'Bazarhathnoor', 'Sirikonda'], ['Utnur', 'Inderavelly', 'Gudihathnur', 'Narnoor'], ['Asifabad', 'Wankidi', 'Jainoor', 'Kerameri', 'Sirpur U', 'Lingapur'], ['Kagaznagar', 'Rebbena', 'Tiryani'], ['Kouthala', 'Chintalamanepally', 'Bejjur', 'Sirpur T', 'Dahegaon', 'Penchikalpet'], ['Jannaram', 'Luxettipet', 'Dandepalle', 'Hajipur'], ['Bellampalle', 'Tandur', 'Kasipet', 'Kannepalli', 'Vemanpalle', 'Bheemini'], ['Mandamarri', 'Mancherial', 'Nennel'], ['Naspur', 'Chennur', 'Jaipur', 'Kotapalle', 'Bheemaram']]
const D332 = [['Nirmal Rural W', 'Dilawarpur', 'Narsapur G', 'Kuntala', 'Kubeer', 'Tanoor'], ['Mudhole', 'Basar', 'Bhainsa', 'Lokeshwaram'], ...D331.slice(2)]
export const PRESETS: Array<[string, Basis, string[][]]> = [
  ['ADB179-01', 'E179', [...NIR1, ...V3, ...EAST7]], ['ADB179-02 (Khanapur ST)', 'E179', [...NIR1, ...KST, ...EAST7]], ['ADB179-03', 'E179', [...NIR3, ...KST, ...EAST7]],
  ['ADBN-02', 'E179', [...ADBNW, ...EAST7]], ['D33-01', 'D179', D331], ['D33-02', 'D179', D332],
]
const GOD_NAMES = ['Basar', 'Lokeshwaram', 'Dilawarpur', 'Sarangapur', 'Soan', 'Laxmanchanda', 'Mamda', 'Khanapur', 'Kaddampeddur', 'Dasturabad', 'Jannaram', 'Dandepalle', 'Luxettipet', 'Hajipur', 'Mancherial', 'Naspur', 'Jaipur', 'Chennur', 'Kotapalle', 'Bheemaram']

export interface Res { r: '' | 'ST' | 'ST?' | 'SC' | 'SC?'; why: string }
export function reserve(seats: Stat[], basis: Basis, regId: string): Res[] {
  const q1 = QST[basis][regId], q2 = QSC[basis][regId], n = seats.length, res: Res[] = seats.map(() => ({ r: '', why: '' }))
  const idx = [...Array(n).keys()]
  const bySt = idx.slice().sort((a, b) => seats[b].stp - seats[a].stp)
  const stS = bySt.slice(0, q1[0]), stP = bySt.slice(q1[0], q1[0] + q1[1])
  const left = idx.filter((k) => !stS.includes(k) && !stP.includes(k)).sort((a, b) => seats[b].scp - seats[a].scp)
  const scS = left.slice(0, q2[0]), scP = left.slice(q2[0], q2[0] + q2[1])
  const area = regId === 'E' ? 'in erstwhile Adilabad' : `in ${regId} district`
  bySt.forEach((k, r) => {
    const s = seats[k]
    if (stS.includes(k)) res[k] = { r: 'ST', why: `ST ${f1(s.stp)}%: rank ${r + 1} by ST share ${area}. ${q1[0]} ST seat(s) are certain here.` }
    else if (stP.includes(k)) res[k] = { r: 'ST?', why: `ST ${f1(s.stp)}%: rank ${r + 1}. Becomes ST if the state count sends one more ST seat here (possible).` }
  })
  left.forEach((k, r) => {
    const s = seats[k]
    if (scS.includes(k)) res[k] = { r: 'SC', why: `SC ${f1(s.scp)}%: after ST seats, rank ${r + 1} by SC share ${area}. ${q2[0]} SC seat(s) here.` }
    else if (scP.includes(k)) res[k] = { r: 'SC?', why: `SC ${f1(s.scp)}%: rank ${r + 1}. Near the state cut-off, so it may become SC.` }
    else {
      const top = [...scS, ...scP].map((x) => seats[x].scp), need = top.length ? Math.min(...top) : null
      res[k] = { r: '', why: q2[0] + q2[1] === 0 ? `General: no SC seat ${area} (SC population below the quota).` : `General: SC ${f1(s.scp)}% (rank ${r + 1}), ${f1((need ?? 0) - s.scp)} points below the last SC seat (${f1(need ?? 0)}%).` }
    }
  })
  return res
}
export const seatsTouch = (C: Core, a: Stat, b: Stat) => { const sb = new Set(b.u); return a.u.some((i) => C.NB[i].some((j) => sb.has(j))) }
export function code(basis: Basis, k: string) {
  let h = 2166136261
  for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619) }
  return ({ E179: 'E', D179: 'D', D182: 'K' })[basis] + '-' + (h >>> 0).toString(36).toUpperCase().slice(0, 5).padStart(5, '0')
}
export interface Evaluated {
  reg: Region; seats: Stat[]; res: Res[]; score: number; b23: number; b24: number; noroad: number; cross: number; maxd: number
  scAdj: boolean; scAdj3: boolean; lockGen: boolean; nl: number; code: string
}
export function evalRegion(C: Core, basis: Basis, reg: Region, locked: number[][], sol: number[][]): Evaluated {
  const lockedHere = locked.filter((s) => reg.dists.includes(C.U[s[0]].d))
  const seats = [...lockedHere, ...sol].map((a) => C.stat(a)), res = reserve(seats, basis, reg.id)
  let sc = 0, b23 = 0, b24 = 0, noroad = 0, cross = 0, maxd = 0
  seats.forEach((s) => {
    const dv = Math.abs(s.p / reg.avg - 1) * 100
    maxd = Math.max(maxd, dv)
    sc += dv * 0.25 + (1 - s.pp) * 8 + (s.road ? 0 : 5) + (s.road2 ? 0 : 1) + (s.nd - 1) * 4
    if (s.m23 > 0) b23++
    if (s.m24 > 0) b24++
    if (!s.road) noroad++
    if (s.nd > 1) cross++
  })
  const adjOf = (f: (r: string) => boolean) => {
    const ix = res.map((r, k) => (f(r.r) ? k : -1)).filter((k) => k >= 0)
    for (let a = 0; a < ix.length; a++) for (let b = a + 1; b < ix.length; b++) if (seatsTouch(C, seats[ix[a]], seats[ix[b]])) return true
    return false
  }
  const key = seats.map((s) => s.k).sort().join('|')
  return {
    reg, seats, res, score: sc / seats.length, b23, b24, noroad, cross, maxd,
    scAdj: adjOf((r) => r === 'SC'), scAdj3: adjOf((r) => r.startsWith('SC')), lockGen: res.slice(0, lockedHere.length).every((r) => !r.r),
    nl: lockedHere.length, code: code(basis, key),
  }
}
export type SortKey = 'nat' | 'b24' | 'b23' | 'eq'
export const SORTS: Record<SortKey, string> = { nat: 'Commission-likeness (natural shapes)', b24: 'BJP lead seats, 2024 votes', b23: 'BJP lead seats, 2023 votes', eq: 'Most equal population' }
export interface Filters { adj: boolean; adj3: boolean; gen: boolean; road: boolean }
export function filterSort(L: Evaluated[], basis: Basis, f: Filters, sort: SortKey) {
  const out = L.filter((p) => (!f.adj || basis !== 'E179' || !p.scAdj) && (!f.adj3 || basis !== 'E179' || !p.scAdj3) && (!f.gen || p.lockGen) && (!f.road || p.noroad === 0))
  const srt: Record<SortKey, (a: Evaluated, b: Evaluated) => number> = {
    nat: (a, b) => a.score - b.score, b24: (a, b) => b.b24 - a.b24 || b.b23 - a.b23 || a.score - b.score,
    b23: (a, b) => b.b23 - a.b23 || b.b24 - a.b24 || a.score - b.score, eq: (a, b) => a.maxd - b.maxd,
  }
  return out.sort(srt[sort])
}
export function seatCheck(C: Core, basis: Basis, reg: Region, arr: number[]) {
  const st = C.stat(arr), out: Array<['ok' | 'warn' | 'bad', string]> = []
  if (basis !== 'E179' && new Set(arr.map((i) => C.U[i].d)).size > 1) out.push(['bad', 'Must stay inside one district (this selection crosses a district line)'])
  if (st.p < reg.lo) out.push(['bad', `Population too low: ${f0(reg.lo - st.p)} more needed`])
  else if (st.p > reg.hi) out.push(['bad', `Population too high: remove ${f0(st.p - reg.hi)}`])
  else out.push(['ok', 'Population within the band'])
  if (!st.one) out.push(['bad', 'Seat is not one piece on the map'])
  else if (!st.road) out.push(['warn', 'No road link between all its mandals'])
  if (arr.includes(C.IDX.Basar) !== arr.includes(C.IDX.Mudhole)) out.push(['bad', 'Basar and Mudhole must be in the same seat'])
  return { st, out }
}

// ------------------------------------------------------------ Lok Sabha groupings
const popc = (m: number) => { let c = 0; while (m) { m &= m - 1; c++ } return c }
export interface PcStat { p: number; scp: number; stp: number; m23: number; m24: number; nm: string; n: number }
function pcStat(seats: Stat[], ix: number[]): PcStat {
  let p = 0, sc = 0, st = 0, b23 = 0, b24 = 0
  const ds: Record<string, number> = {}
  ix.forEach((k) => { const s = seats[k]; p += s.p; sc += s.sc; st += s.st; b23 += s.m23 * s.p; b24 += s.m24 * s.p; for (const [d, v] of Object.entries(s.ds)) ds[d] = (ds[d] || 0) + v })
  const nm = Object.entries(ds).sort((a, b) => b[1] - a[1]).filter(([, v], i) => i === 0 || v / p > 0.25).map(([d]) => d).join('–')
  return { p, scp: (sc / p) * 100, stp: (st / p) * 100, m23: b23 / p, m24: b24 / p, nm, n: ix.length }
}
function pcReserve(info: PcStat[], R: { st: Array<[string, number]>; sc: Array<[string, number]> }): Res[] {
  type E = { o?: number; n?: string; v: number; s: number }
  const all: E[] = [...info.map((x, i) => ({ o: i, v: x.stp, s: x.scp })), ...R.st.map(([n, v]) => ({ n, v, s: 0 }))]
  const st = all.slice().sort((a, b) => b.v - a.v), stTop = st.slice(0, 2), stCut = st[1].v, stNext = st[2].v
  const rem = [...info.map((x, i) => ({ o: i, s: x.scp } as E)).filter((x) => !stTop.some((t) => t.o === x.o)), ...R.sc.map(([n, s]): E => ({ n, s, v: 0 }))].sort((a, b) => b.s - a.s)
  const scCut = rem[3].s, scNext = rem[4] ? rem[4].s : 0
  return info.map((x, i) => {
    if (stTop.some((t) => t.o === i)) return { r: 'ST', why: `ST ${f1(x.stp)}%: in the top 2 PCs by ST share statewide (next competitor ${f1(stNext)}%).` }
    if (rem.slice(0, 4).some((t) => t.o === i)) return { r: 'SC', why: `SC ${f1(x.scp)}%: in the top 4 PCs by SC share statewide (5th is ${f1(scNext)}%, gap ${f1(x.scp - scNext)} points).` }
    return { r: '', why: `General: ST ${f1(x.stp)}% (ST needs above ${f1(stCut)}%), SC ${f1(x.scp)}% (SC needs above ${f1(scCut)}%, gap ${f1(scCut - x.scp)}).` }
  })
}
export interface PcOption { groups: number[][]; left: number[]; info: PcStat[]; res: Res[]; coh: number; bj: number; minm: number }
export function pcOptions(C: Core, basis: Basis, seats: Stat[]): PcOption[] {
  const n = seats.length, adj = seats.map(() => 0)
  if (n > 20) return []
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (seatsTouch(C, seats[a], seats[b])) { adj[a] |= 1 << b; adj[b] |= 1 << a }
  const conn = (m: number) => { if (!m) return false; let seen = m & -m, fr = seen; while (fr) { let nx = 0; for (let k = 0; k < n; k++) if ((fr >> k) & 1) nx |= adj[k]; nx &= m & ~seen; seen |= nx; fr = nx } return seen === m }
  const pc = (m: number) => { const k: number[] = []; for (let i = 0; i < n; i++) if ((m >> i) & 1) k.push(i); return k }
  const full = (1 << n) - 1, out: Array<[number, number, number]> = []
  const subs: Record<number, number[]> = { 6: [], 7: [] }
  for (let m = 1; m <= full; m++) { const c = popc(m); if ((c === 6 || c === 7) && conn(m)) subs[c].push(m) }
  const GOD = new Set(GOD_NAMES.map((x) => C.IDX[x]))
  if (n === 14) { for (const a of subs[7]) if (a & 1) { const b = full ^ a; if (conn(b)) out.push([a, b, 0]) } }
  else {
    const edge: number[] = []
    for (let k = 0; k < n; k++) if (seats[k].u.some((i) => GOD.has(i))) edge.push(k)
    const Ls: number[] = []
    edge.forEach((x) => Ls.push(1 << x))
    edge.forEach((x, i) => edge.slice(i + 1).forEach((y) => Ls.push((1 << x) | (1 << y))))
    for (const L of Ls) {
      const rest = full ^ L, low = rest & -rest
      for (const sz of [6, 7]) for (const a of subs[sz]) { if ((a & rest) !== a || !(a & low)) continue; const b = rest ^ a, cb = popc(b); if ((cb === 6 || cb === 7) && conn(b)) out.push([a, b, L]) }
    }
  }
  const R = rivals(basis)
  return out.map(([a, b, L]) => {
    const g = [pc(a), pc(b)], info = g.map((ix) => pcStat(seats, ix)), lv = pc(L)
    let coh = 0
    const dp: Record<string, number[]> = {}
    ;[...g, lv].forEach((ix, gi) => ix.forEach((k) => Object.entries(seats[k].ds).forEach(([d, p]) => { dp[d] = dp[d] || [0, 0, 0]; dp[d][gi] += p })))
    Object.values(dp).forEach((v) => { coh += Math.max(...v) })
    coh /= C.TOT
    return { groups: g, left: lv, info, res: pcReserve(info, R), coh, bj: info.filter((x) => x.m24 > 0).length, minm: Math.min(...info.map((x) => x.m24)) }
  }).sort((x, y) => y.coh - x.coh || y.bj - x.bj || y.minm - x.minm)
}
export const districtTotals = (C: Core) => DIST.map((d) => ({ d, pop: C.DPOP[d], sc: C.DSC[d], st: C.DST[d] }))
