/**
 * Seat-drawing engine for erstwhile Adilabad, ported from imported-models/adilabad-dashboard/core.js (no DOM).
 * Units are 2011 census mandals (74); `adj` are touching pairs with road level and piece contacts.
 * Search = exhaustive ESU enumeration of connected seats inside the population band, plus random restarts.
 */
export interface Unit {
  n: string; d: string; p: number; sc: number; st: number; mu: number
  v23: number[]; v24: number[]; old: Record<string, number>
  path: string; cx: number; cy: number; area: number; per: number; np: number
}
/** [a, b, km of shared border, road level 0..3, barrier, roads text, svg path of the shared border, piece contacts] */
export type Edge = [number, number, number, number, string, string, string, [number[], number[]]]
export interface DrawData { units: Unit[]; adj: Edge[]; dist: Record<string, string>; W: number; H: number; source: string; outline: string }
export type Basis = 'E179' | 'D179' | 'D182'
export interface Region { id: string; name: string; dists: string[]; seats: number; avg: number; lo: number; hi: number }
export interface Stat {
  k: string; u: number[]; p: number; sc: number; st: number; mu: number; scp: number; stp: number; mup: number
  m23: number; m24: number; b23: number; b24: number; pp: number; one: boolean; road: boolean; road2: boolean
  nd: number; ds: Record<string, number>; name: string
}
type Ctx = { t: number; r: (() => number) | null }
type Gen = Generator<number[][] | null, void, unknown>

export const STATE = 35003674, SCPER = 193171, STPER = 198621
export const DIST = ['Adilabad', 'Asifabad', 'Mancherial', 'Nirmal']

export function makeCore(D: DrawData) {
  const U = D.units, N = U.length, IDX: Record<string, number> = {}
  U.forEach((u, i) => { IDX[u.n] = i })
  const NB: number[][] = U.map(() => [])
  const EK = new Map<number, Edge>()
  D.adj.forEach((e) => { const [a, b] = e; NB[a].push(b); NB[b].push(a); EK.set(a < b ? a * 128 + b : b * 128 + a, e) })
  const edge = (a: number, b: number) => EK.get(a < b ? a * 128 + b : b * 128 + a)!
  const ORD = U.map((u) => u.cx + u.cy * 0.15)
  const DPOP: Record<string, number> = {}, DSC: Record<string, number> = {}, DST: Record<string, number> = {}
  DIST.forEach((d) => { DPOP[d] = 0; DSC[d] = 0; DST[d] = 0 })
  U.forEach((u) => { DPOP[u.d] += u.p; DSC[u.d] += u.sc; DST[u.d] += u.st })
  const TOT = U.reduce((s, u) => s + u.p, 0)
  const BASAR = IDX['Basar'], MUD = IDX['Mudhole']

  function regions(basis: Basis, tol: number): { acs: number; avg: number; list: Region[] } {
    const acs = basis === 'D182' ? 182 : 179, avg = STATE / acs
    if (basis === 'E179') {
      const seats = Math.round(TOT / avg)
      return { acs, avg, list: [{ id: 'E', name: 'Erstwhile Adilabad', dists: DIST, seats, avg, lo: avg * (1 - tol), hi: avg * (1 + tol) }] }
    }
    return { acs, avg, list: DIST.map((d) => { const seats = Math.round(DPOP[d] / avg), a = DPOP[d] / seats; return { id: d, name: d, dists: [d], seats, avg: a, lo: a * (1 - tol), hi: a * (1 + tol) } }) }
  }
  /** Is the seat one piece on the real map (units may have two pieces; contacts say which piece touches which). */
  function onePiece(arr: number[]) {
    const set = new Set(arr), need = new Set<number>()
    for (const i of arr) for (let p = 0; p < U[i].np; p++) need.add(i * 2 + p)
    const st = [arr[0] * 2], seen = new Set(st)
    while (st.length) {
      const x = st.pop()!, i = x >> 1, p = x & 1
      for (const j of NB[i]) {
        if (!set.has(j)) continue
        const e = edge(i, j)
        let pi = e[0] === i ? e[7][0] : e[7][1], pj = e[0] === i ? e[7][1] : e[7][0]
        if (!pi.length) pi = [0]
        if (!pj.length) pj = [0]
        if (!pi.includes(p)) continue
        for (const q of pj) { const y = j * 2 + q; if (!seen.has(y)) { seen.add(y); st.push(y) } }
      }
    }
    for (const x of need) if (!seen.has(x)) return false
    return true
  }
  function connBy(arr: number[], minLink: number) {
    const set = new Set(arr), seen = new Set([arr[0]]), st = [arr[0]]
    while (st.length) { const i = st.pop()!; for (const j of NB[i]) if (set.has(j) && !seen.has(j) && edge(i, j)[3] >= minLink) { seen.add(j); st.push(j) } }
    return seen.size === arr.length
  }
  const CACHE = new Map<string, Stat>()
  const skey = (a: number[]) => a.slice().sort((x, y) => x - y).join(',')
  function stat(arr: number[]): Stat {
    const k = skey(arr)
    const c = CACHE.get(k)
    if (c) return c
    let p = 0, sc = 0, st = 0, mu = 0, b23 = 0, o23 = 0, b24 = 0, i24 = 0, area = 0, per = 0
    const ds: Record<string, number> = {}
    for (const i of arr) {
      const u = U[i]
      p += u.p; sc += u.sc; st += u.st; mu += u.mu
      b23 += u.v23[0] * u.p; o23 += Math.max(u.v23[1], u.v23[2]) * u.p; b24 += u.v24[0] * u.p; i24 += u.v24[1] * u.p
      area += u.area; per += u.per; ds[u.d] = (ds[u.d] || 0) + u.p
    }
    const set = new Set(arr)
    for (const i of arr) for (const j of NB[i]) if (j > i && set.has(j)) per -= 2 * edge(i, j)[2]
    const big = arr.slice().sort((a, b) => U[b].p - U[a].p)[0]
    const s: Stat = {
      k, u: arr.slice().sort((a, b) => U[b].p - U[a].p), p, sc, st, mu, scp: (sc / p) * 100, stp: (st / p) * 100, mup: (mu / p) * 100,
      m23: (b23 - o23) / p, m24: (b24 - i24) / p, b23: b23 / p, b24: b24 / p,
      pp: Math.min(1, (4 * Math.PI * area) / Math.max(per, 1) ** 2), one: onePiece(arr), road: connBy(arr, 1), road2: connBy(arr, 2),
      nd: Object.keys(ds).length, ds, name: U[big].n,
    }
    CACHE.set(k, s)
    return s
  }
  function seatOK(S: number[]) { if (S.includes(BASAR) !== S.includes(MUD)) return false; return onePiece(S) }
  function feasible(rem: Set<number>, R: number, lo: number, hi: number) {
    let kmin = 0, kmax = 0
    const seen = new Set<number>()
    for (const s of rem) {
      if (seen.has(s)) continue
      let p = 0
      const st = [s]; seen.add(s)
      while (st.length) { const i = st.pop()!; p += U[i].p; for (const j of NB[i]) if (rem.has(j) && !seen.has(j)) { seen.add(j); st.push(j) } }
      const a = Math.ceil(p / hi - 1e-9), b = Math.floor(p / lo + 1e-9)
      if (a > b || b < 1) return false
      kmin += a; kmax += b
    }
    if (rem.has(BASAR) !== rem.has(MUD)) return false
    return kmin <= R && R <= kmax
  }
  function rng(seed: number) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
  function shuffle<T>(a: T[], r: () => number) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
  function* esu(root: number, avail: Set<number>, lo: number, hi: number, ctx: Ctx): Generator<number[] | null> {
    function* ext(S: number[], exA: number[], pop: number, excl: Set<number>): Generator<number[] | null> {
      if (++ctx.t % 300 === 0) yield null
      if (pop > hi) return
      if (pop >= lo) yield S.slice()
      const ex = exA.slice()
      if (ctx.r) shuffle(ex, ctx.r)
      while (ex.length) {
        const w = ex.pop()!
        if (pop + U[w].p > hi) { excl = new Set(excl); excl.add(w); continue }
        const ns = new Set(ex), nx = ex.slice()
        for (const y of NB[w]) if (avail.has(y) && !S.includes(y) && !excl.has(y) && !ns.has(y)) { nx.push(y); ns.add(y) }
        const e2 = new Set(excl); e2.add(w)
        for (const z of ex) e2.add(z)
        S.push(w)
        yield* ext(S, nx, pop + U[w].p, e2)
        S.pop()
        excl = new Set(excl); excl.add(w)
      }
    }
    yield* ext([root], NB[root].filter((y) => avail.has(y)), U[root].p, new Set([root]))
  }
  function* solve(avail: Set<number>, R: number, lo: number, hi: number, ctx: Ctx): Gen {
    if (avail.size === 0) { if (R === 0) yield []; return }
    if (R === 0) return
    let root: number | null = null
    for (const i of avail) if (root === null || ORD[i] < ORD[root]) root = i
    const c: number[][] = []
    for (const S of esu(root!, avail, lo, hi, ctx)) { if (S === null) { yield null; continue } if (seatOK(S)) c.push(S) }
    if (ctx.r) shuffle(c, ctx.r)
    for (const S of c) {
      if (++ctx.t % 200 === 0) yield null
      const rem = new Set(avail)
      for (const i of S) rem.delete(i)
      if (R - 1 > 0 && rem.size === 0) continue
      if (R - 1 === 0 && rem.size > 0) continue
      if (rem.size && !feasible(rem, R - 1, lo, hi)) continue
      for (const sol of solve(rem, R - 1, lo, hi, ctx)) { if (sol === null) { yield null; continue } yield [S, ...sol] }
    }
  }
  /** Search driver: alternates the exhaustive run with random restarts (for variety when there are millions). */
  class Search {
    sols = new Map<string, number[][]>()
    done = false
    seed = 7
    ex: { g: Gen }
    rn: { g: Gen; got: number; n: number } | null = null
    lim = 20
    turn = 0
    constructor(public reg: Region, public avail: number[], public R: number) {
      this.ex = { g: solve(new Set(avail), R, reg.lo, reg.hi, { t: 0, r: null }) }
    }
    add(sol: number[][]) {
      const k = sol.map(skey).sort().join('|')
      if (!this.sols.has(k)) { this.sols.set(k, sol.map((s) => s.slice())); return true }
      return false
    }
    step(ms: number, cap: number) {
      const t0 = Date.now()
      while (Date.now() - t0 < ms && !this.done && this.sols.size < cap) {
        this.turn++
        if (this.turn % 2 === 1) {
          for (let k = 0; k < 400; k++) { const r = this.ex.g.next(); if (r.done) { this.done = true; break } if (r.value) this.add(r.value) }
        } else {
          if (!this.rn) { this.seed++; this.rn = { g: solve(new Set(this.avail), this.R, this.reg.lo, this.reg.hi, { t: 0, r: rng(this.seed * 2654435761) }), got: 0, n: 0 } }
          for (let k = 0; k < 400; k++) {
            const r = this.rn.g.next(); this.rn.n++
            if (r.done) { this.rn = null; break }
            if (r.value && this.add(r.value)) this.rn.got++
            if (this.rn.got >= this.lim || this.rn.n > 60000) { this.rn = null; this.lim = Math.min(this.lim * 2, 400); break }
          }
        }
      }
      return this.done || this.sols.size >= cap
    }
  }
  return { U, N, IDX, NB, edge, DPOP, DSC, DST, TOT, regions, stat, onePiece, seatOK, Search, skey, feasible }
}
export type Core = ReturnType<typeof makeCore>
