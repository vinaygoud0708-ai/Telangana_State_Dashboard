/**
 * Lok Sabha seat editor, ported from imported-models/pc-editor/app.js (no DOM).
 * A plan is a list of ACs over a unit graph; `own[unit] = AC index`. Moving a unit re-evaluates every AC:
 * population vs the plan's average (±10%), SC/ST %, reservation by the plan's rule, one-piece and rule checks.
 */
export interface PUnit { n: string; d: string; p: number; sc: number; st: number; mu?: number; path: string; cx: number; cy: number; k?: string; e?: string }
export interface Dataset { units: PUnit[]; adj: Array<[number, number]>; muslim: boolean }
export interface PAc { no: number; name: string; d: string; units: number[]; pc: number; res?: string }
export interface Rule {
  band: 'district' | 'fixed'; tol: number; avg?: number
  st_total?: number; sc?: 'district_quota' | [number, number]; st?: [number, number]; sc_apart?: boolean
  pcres?: 'rank' | Record<string, [string, string]>
}
export interface PPlan { code: string; title: string; ds: string; acs: PAc[]; pcs: Array<{ no: number; name: string }>; rule: Rule; approx?: boolean }
export interface PcData { datasets: Record<string, Dataset>; plans: PPlan[] }

export interface Prepared extends Dataset { nb: number[][]; bb: Array<[number, number, number, number]> }
export function prepare(d: Dataset): Prepared {
  const nb: number[][] = d.units.map(() => [])
  d.adj.forEach(([a, b]) => { nb[a].push(b); nb[b].push(a) })
  const bb = d.units.map((u) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    const m = u.path.match(/-?\d+/g) || []
    for (let i = 0; i + 1 < m.length; i += 2) { const x = +m[i], y = +m[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    return [x0, y0, x1, y1] as [number, number, number, number]
  })
  return { ...d, nb, bb }
}

export type Res = 'GEN' | 'SC' | 'ST'
export interface AcEval {
  k: number; p: number; sc: number; st: number; mu: number; u: number[]; ds: Record<string, number>
  scp: number; stp: number; mup: number; dev: number; ok: boolean; one: boolean; res: Res; maybe: '' | 'SC' | 'ST'
  multiD: boolean; scTouch: boolean; basar: boolean; scRank: number; stRank: number
  /** percentage points from changing reservation (reserved: lead over the first seat that misses out; General: gap to the last reserved seat) */
  margin: number | null
}
export interface Ctx { plan: PPlan; ds: Prepared; orig: Int32Array; davg: Record<string, number>; quota: Record<string, number> }

export function makeCtx(plan: PPlan, ds: Prepared): Ctx {
  const orig = new Int32Array(ds.units.length).fill(-1)
  plan.acs.forEach((a, k) => a.units.forEach((i) => { orig[i] = k }))
  const dp: Record<string, number> = {}, dn: Record<string, number> = {}
  plan.acs.forEach((a) => { const p = a.units.reduce((s, i) => s + ds.units[i].p, 0); dp[a.d] = (dp[a.d] || 0) + p; dn[a.d] = (dn[a.d] || 0) + 1 })
  const davg: Record<string, number> = {}
  for (const d in dp) davg[d] = dp[d] / dn[d]
  const quota: Record<string, number> = {}
  plan.acs.forEach((a) => { if (a.res === 'SC') quota[a.d] = (quota[a.d] || 0) + 1 })
  return { plan, ds, orig, davg, quota }
}

function connected(ds: Prepared, units: number[]) {
  if (!units.length) return false
  const set = new Set(units), seen = new Set([units[0]]), q = [units[0]]
  while (q.length) { const x = q.pop()!; for (const y of ds.nb[x]) if (set.has(y) && !seen.has(y)) { seen.add(y); q.push(y) } }
  return seen.size === set.size
}
export const avgOf = (c: Ctx, k: number) => (c.plan.rule.band === 'district' ? c.davg[c.plan.acs[k].d] : c.plan.rule.avg!)

export function evaluate(c: Ctx, own: Int32Array): AcEval[] {
  const { plan: P, ds } = c, R = P.rule, U = ds.units, n = P.acs.length
  const st = P.acs.map(() => ({ p: 0, sc: 0, st: 0, mu: 0, u: [] as number[], ds: {} as Record<string, number> }))
  U.forEach((u, i) => { const k = own[i]; if (k < 0) return; const s = st[k]; s.p += u.p; s.sc += u.sc; s.st += u.st; s.mu += u.mu || 0; s.u.push(i); s.ds[u.d] = (s.ds[u.d] || 0) + u.p })
  const pct = st.map((s) => ({ sc: s.p ? (s.sc / s.p) * 100 : 0, st: s.p ? (s.st / s.p) * 100 : 0 }))
  const res: Res[] = new Array(n).fill('GEN'), maybe: Array<'' | 'SC' | 'ST'> = new Array(n).fill('')
  const idx = [...Array(n).keys()]
  if (R.sc === 'district_quota') {
    idx.slice().sort((a, b) => pct[b].st - pct[a].st).slice(0, R.st_total).forEach((k) => { res[k] = 'ST' })
    const byD: Record<string, number[]> = {}
    P.acs.forEach((a, k) => { (byD[a.d] = byD[a.d] || []).push(k) })
    for (const d in byD) byD[d].filter((k) => res[k] !== 'ST').sort((a, b) => pct[b].sc - pct[a].sc).slice(0, c.quota[d] || 0).forEach((k) => { res[k] = 'SC' })
  } else {
    const rst = R.st ?? [0, 0], rsc = (R.sc as [number, number]) ?? [0, 0]
    const ordST = idx.slice().sort((a, b) => pct[b].st - pct[a].st)
    ordST.slice(0, rst[0]).forEach((k) => { res[k] = 'ST' })
    if (rst[1] > rst[0]) ordST.slice(rst[0], rst[1]).forEach((k) => { maybe[k] = 'ST' })
    const ordSC = idx.filter((k) => res[k] !== 'ST').sort((a, b) => pct[b].sc - pct[a].sc)
    ordSC.slice(0, rsc[0]).forEach((k) => { res[k] = 'SC' })
    if (rsc[1] > rsc[0]) ordSC.slice(rsc[0], rsc[1]).forEach((k) => { if (!maybe[k]) maybe[k] = 'SC' })
  }
  const out: AcEval[] = st.map((s, k) => {
    const avg = avgOf(c, k), dev = s.p ? (s.p / avg - 1) * 100 : -100
    return { ...s, k, scp: pct[k].sc, stp: pct[k].st, mup: s.p ? (s.mu / s.p) * 100 : 0, dev, ok: Math.abs(dev) <= R.tol * 100 + 1e-9,
      one: connected(ds, s.u), res: res[k], maybe: maybe[k], multiD: Object.keys(s.ds).length > 1, scTouch: false, basar: false, scRank: 0, stRank: 0, margin: null }
  })
  if (R.sc_apart) {
    const scs = out.filter((s) => s.res === 'SC' || s.maybe === 'SC')
    for (let a = 0; a < scs.length; a++) for (let b = a + 1; b < scs.length; b++) {
      const B = new Set(scs[b].u)
      if (scs[a].u.some((i) => ds.nb[i].some((j) => B.has(j)))) { scs[a].scTouch = true; scs[b].scTouch = true }
    }
  }
  // owner's rule: Basar always in the same seat as Mudhole
  const bi = U.findIndex((u) => u.n === 'Basar')
  if (bi >= 0 && own[bi] >= 0) {
    const mk = new Set(U.map((u, i) => (/^Mudhole/.test(u.n) ? own[i] : -9)))
    if (!mk.has(own[bi])) out[own[bi]].basar = true
  }
  setMargins(out, R.sc === 'district_quota' ? (k) => P.acs[k].d : () => '')
  ;[...out].sort((a, b) => b.scp - a.scp).forEach((s, i) => { s.scRank = i + 1 })
  ;[...out].sort((a, b) => b.stp - a.stp).forEach((s, i) => { s.stRank = i + 1 })
  return out
}

/** Margins by the rule's own grouping: ST across the plan, SC inside each group (district, or the whole plan). */
export function setMargins(E: AcEval[], group: (k: number) => string) {
  const live = E.filter((e) => e.p > 0)
  const st = live.filter((e) => e.res === 'ST'), notSt = live.filter((e) => e.res !== 'ST')
  const lastST = st.length ? Math.min(...st.map((e) => e.stp)) : null
  const outST = notSt.length ? Math.max(...notSt.map((e) => e.stp)) : null
  const g = new Map<string, AcEval[]>()
  for (const e of notSt) { const k = group(e.k); const l = g.get(k) ?? []; l.push(e); g.set(k, l) }
  for (const e of E) e.margin = null
  for (const list of g.values()) {
    const sc = list.filter((e) => e.res === 'SC'), gen = list.filter((e) => e.res !== 'SC')
    const lastSC = sc.length ? Math.min(...sc.map((e) => e.scp)) : null
    const outSC = gen.length ? Math.max(...gen.map((e) => e.scp)) : null
    for (const e of sc) e.margin = outSC === null ? null : e.scp - outSC
    for (const e of gen) {
      const gaps = [lastST === null ? null : lastST - e.stp, lastSC === null ? null : lastSC - e.scp].filter((x): x is number => x !== null)
      e.margin = gaps.length ? Math.max(0, Math.min(...gaps)) : null
    }
  }
  for (const e of st) e.margin = outST === null ? null : e.stp - outST
}

export interface PcEval { no: number; name: string; n: number; p: number; scp: number; stp: number; res: Res; note: string; stRank?: number; scRank?: number; margin?: number | null }
/** Lok Sabha reservation for the whole plan: state plans rank 2 ST then 4 SC; Adilabad plans use the study's fixed result. */
export function pcRes(c: Ctx, E: AcEval[]): Record<number, PcEval> {
  const P = c.plan, R = P.rule, out: Record<number, PcEval> = {}
  P.pcs.forEach((pc) => {
    const ks = P.acs.map((a, k) => (a.pc === pc.no ? k : -1)).filter((k) => k >= 0)
    const p = ks.reduce((s, k) => s + E[k].p, 0), sc = ks.reduce((s, k) => s + E[k].sc, 0), st = ks.reduce((s, k) => s + E[k].st, 0)
    out[pc.no] = { no: pc.no, name: pc.name, n: ks.length, p, scp: p ? (sc / p) * 100 : 0, stp: p ? (st / p) * 100 : 0, res: 'GEN', note: '' }
  })
  const L = Object.values(out)
  if (R.pcres === 'rank' && L.length >= 6) {
    const st = [...L].sort((a, b) => b.stp - a.stp)
    st.slice(0, 2).forEach((x) => { x.res = 'ST' })
    const sc = L.filter((x) => x.res !== 'ST').sort((a, b) => b.scp - a.scp)
    sc.slice(0, 4).forEach((x) => { x.res = 'SC' })
    st.forEach((x, i) => { x.stRank = i + 1 })
    ;[...L].sort((a, b) => b.scp - a.scp).forEach((x, i) => { x.scRank = i + 1 })
    const cutST = st[1].stp, nxtST = st[2].stp, cutSC = sc[3].scp, nxtSC = sc[4].scp
    L.forEach((x) => {
      x.margin = x.res === 'ST' ? x.stp - nxtST : x.res === 'SC' ? x.scp - nxtSC : Math.max(0, Math.min(cutSC - x.scp, cutST - x.stp))
      if (x.res === 'ST' && x.stp - nxtST < 1) x.note = 'on the edge'
      if (x.res === 'SC' && x.scp - nxtSC < 0.5) x.note = 'on the edge'
      if (x.res === 'GEN' && (cutSC - x.scp < 0.5 || cutST - x.stp < 1)) x.note = 'close'
    })
  } else if (R.pcres && typeof R.pcres === 'object') {
    for (const k in R.pcres) if (out[+k]) { out[+k].res = R.pcres[k][0] as Res; out[+k].note = R.pcres[k][1] || '' }
  }
  return out
}
export const acsOfPc = (P: PPlan, pc: number) => P.acs.map((a, k) => (a.pc === pc ? k : -1)).filter((k) => k >= 0)
/** The PC that holds the AMR seat, else the first (the original tool opens there). */
export const startPc = (P: PPlan) => P.acs.find((a) => /AMR/.test(a.name))?.pc ?? P.pcs[0].no
