import { acShades, isHex } from '../../planner/colors'
import { lighten } from '../data'
import { acFill, pcFill, pcLine, type Look, type Order } from '../lod'
import type { AcEval, Ctx, PcData, PcEval, PPlan, Prepared, PUnit, Res } from '../pcedit/logic'
import { evaluate, makeCtx, pcRes, prepare } from '../pcedit/logic'

/**
 * Plan editor state. A document is one editable copy of an imported plan: which seat each mandal unit is in
 * (`own`, -1 = not in a seat), and each seat's and Lok Sabha seat's name, Lok Sabha seat and reservation choice
 * (null = by the plan's rule). Seat indexes follow the delivered plan, so the delivered plan is always the baseline.
 * An AC's Parliament seat 0 means "not in any PC" (taken out of its PC on the map). `vil` holds single villages moved
 * away from their mandal's AC (village id -> AC index, -1 = not in any seat). `vmd` holds villages moved into another
 * mandal (village id -> mandal unit index); such a village is in whatever AC that mandal is in.
 */
export interface SeatMeta { name: string; pc: number; res: Res | null }
export interface PcMeta { no: number; name: string; res: Res | null }
/** Your own colours (keys: Lok Sabha number / seat index), on top of the default palette. */
export interface Colors { pc?: Record<string, string>; ac?: Record<string, string> }
export interface Doc { code: string; own: number[]; acs: SeatMeta[]; pcs: PcMeta[]; colors?: Colors; vil?: Record<string, number>; vmd?: Record<string, number> }
/** "Not in any Parliament seat" */
export const NO_PC = 0
/** How strong the default fills are: light pastel, medium, or the full dark colour. */
export type Shade = 'light' | 'medium' | 'dark'
const SHADE_MIX: Record<Shade, number> = { light: 0.4, medium: 0.18, dark: 0 }

export interface Loaded { data: PcData; prepared: Record<string, Prepared> }
let loading: Promise<Loaded> | null = null
export function loadEditorData(): Promise<Loaded> {
  return (loading ??= fetch(`${import.meta.env.BASE_URL}models/pc-editor.json`)
    .then((r) => { if (!r.ok) throw new Error(`pc-editor.json ${r.status}`); return r.json() as Promise<PcData> })
    .then((data) => ({ data, prepared: Object.fromEntries(Object.entries(data.datasets).map(([k, d]) => [k, prepare(d)])) as Record<string, Prepared> }))
    .catch((e) => { loading = null; throw e }))
}

export function fresh(plan: PPlan, ctx: Ctx): Doc {
  return {
    code: plan.code,
    own: Array.from(ctx.orig),
    acs: plan.acs.map((a) => ({ name: a.name, pc: a.pc, res: null })),
    pcs: plan.pcs.map((p) => ({ no: p.no, name: p.name, res: null })),
  }
}
/** The plan as edited: names and Lok Sabha seats from the document (units are read from `own`, not from here). */
export function planNow(plan: PPlan, doc: Doc): PPlan {
  return { ...plan, acs: plan.acs.map((a, k) => ({ ...a, name: doc.acs[k].name, pc: doc.acs[k].pc })), pcs: doc.pcs.map((p) => ({ no: p.no, name: p.name })) }
}

export interface PcStat extends PcEval { auto: Res; acs: number[]; one: boolean; dev: number }
/** A village of the state village map placed in its mandal unit (home), with its Census 2011 figures. */
export interface VillageInfo { id: string; n: string; home: number; p: number; sc: number; st: number }
export type VillageIndex = Map<string, VillageInfo>
/** village moves of a document that can be counted (the village is known and sits in a unit of the plan) */
export const villageMoves = (doc: Doc, vin: VillageIndex | null, inPlan?: ArrayLike<number>) =>
  Object.entries(doc.vil ?? {}).filter(([id]) => { const v = vin?.get(id); return !!v && (!inPlan || inPlan[v.home] >= 0) })
/** villages moved into another mandal that can be counted (known village, both mandals in the plan) */
export const villageMandalMoves = (doc: Doc, vin: VillageIndex | null, inPlan?: ArrayLike<number>) =>
  Object.entries(doc.vmd ?? {}).filter(([id, m]) => { const v = vin?.get(id); return !!v && doc.vil?.[id] === undefined && (!inPlan || (inPlan[v.home] >= 0 && inPlan[m] >= 0)) })
/** population of each mandal unit after villages moved into other mandals (only changed units are listed) */
export function mandalPops(doc: Doc, vin: VillageIndex | null, units: PUnit[]): Map<number, number> {
  const out = new Map<number, number>()
  const add = (i: number, d: number) => out.set(i, (out.get(i) ?? units[i].p) + d)
  for (const [id, m] of villageMandalMoves(doc, vin)) { const v = vin!.get(id)!; add(v.home, -v.p); add(m, v.p) }
  return out
}
export interface Result {
  E: Array<AcEval & { v: string[] }>
  /** reservation by the plan's rule, before any choice of yours */
  auto: Res[]
  PR: Record<number, PcStat>
  unassigned: number[]
  inPlan: boolean[]
  total: number
}
export function connected(ds: Prepared, units: number[]) {
  if (!units.length) return false
  const set = new Set(units), seen = new Set([units[0]]), q = [units[0]]
  while (q.length) { const x = q.pop()!; for (const y of ds.nb[x]) if (set.has(y) && !seen.has(y)) { seen.add(y); q.push(y) } }
  return seen.size === set.size
}
/**
 * Villages moved on their own become extra units: their figures leave their mandal unit and go to the AC they were
 * moved to; they touch their mandal and its neighbours (for the one-piece check).
 */
function withVillages(ctx: Ctx, doc: Doc, vin: VillageIndex | null): { ds: Prepared; own: Int32Array; vOf: string[] } {
  const own = Int32Array.from(doc.own)
  const moves = [...villageMoves(doc, vin, ctx.orig), ...villageMandalMoves(doc, vin, ctx.orig).map(([id, m]) => [id, doc.own[m], m] as [string, number, number])] as Array<[string, number, number?]>
  if (!moves.length) return { ds: ctx.ds, own, vOf: [] }
  const base = ctx.ds, n = base.units.length
  const units: PUnit[] = base.units.slice()
  const nb = base.nb.map((x) => x.slice())
  const bb = base.bb.slice()
  const extra: number[] = [], vOf: string[] = []
  for (const [id, k, m] of moves) {
    const v = vin!.get(id)!, h = units[v.home]
    const share = h.p > 0 ? Math.min(1, v.p / h.p) : 0
    units[v.home] = { ...h, p: Math.max(0, h.p - v.p), sc: Math.max(0, h.sc - v.sc), st: Math.max(0, h.st - v.st), mu: h.mu != null ? h.mu * (1 - share) : h.mu }
    if (k < 0) continue
    const j = units.length
    units.push({ n: v.n, d: h.d, p: v.p, sc: v.sc, st: v.st, mu: h.mu != null ? h.mu * share : undefined, path: '', cx: h.cx, cy: h.cy })
    bb.push(base.bb[v.home])
    const touch = [...new Set([v.home, ...base.nb[v.home], ...(m !== undefined ? [m] : [])])]
    nb.push(touch.slice())
    for (const t of touch) nb[t].push(j)
    extra.push(k)
    vOf.push(id)
  }
  const all = new Int32Array(units.length)
  all.set(own)
  extra.forEach((k, x) => { all[n + x] = k })
  return { ds: { ...base, units, nb, bb }, own: all, vOf }
}

export function evalDoc(ctx: Ctx, doc: Doc, vin: VillageIndex | null = null): Result {
  const P = planNow(ctx.plan, doc)
  const V = withVillages(ctx, doc, vin), n = ctx.ds.units.length
  const c: Ctx = { ...ctx, plan: P, ds: V.ds }
  const E0 = evaluate(c, V.own)
  // ACs list only the mandal units (moved villages listed apart)
  const E = E0.map((e) => ({ ...e, v: e.u.filter((i) => i >= n).map((i) => V.vOf[i - n]), u: e.u.filter((i) => i < n) }))
  const auto = E.map((e) => e.res)
  E.forEach((e, k) => { const r = doc.acs[k].res; if (r) { e.res = r; e.maybe = '' } })
  const raw = pcRes(c, E)
  const PR: Record<number, PcStat> = {}
  const totalP = E.reduce((s, e) => s + e.p, 0)
  const inPcs = P.acs.reduce((s, a, k) => s + (a.pc !== NO_PC ? E[k].p : 0), 0), avgPc = inPcs / Math.max(P.pcs.length, 1)
  for (const pc of P.pcs) {
    const r = raw[pc.no], acs = P.acs.map((a, k) => (a.pc === pc.no ? k : -1)).filter((k) => k >= 0)
    const units = acs.flatMap((k) => E[k].u)
    const choice = doc.pcs.find((x) => x.no === pc.no)?.res ?? null
    PR[pc.no] = { ...r, auto: r.res, res: choice ?? r.res, note: choice ? 'set by you' : r.note, acs, one: connected(ctx.ds, units), dev: avgPc ? (r.p / avgPc - 1) * 100 : 0 }
  }
  const inPlan = Array.from(ctx.orig, (k) => k >= 0)
  const unassigned = doc.own.map((k, i) => (inPlan[i] && k < 0 ? i : -1)).filter((i) => i >= 0)
  return { E, auto, PR, unassigned, inPlan, total: totalP }
}

/**
 * Seat colours. acMode 'own' (default): each Assembly seat its own deep colour (acOrder = palette slot of each seat, so
 * touching seats differ); 'shades': each Lok Sabha seat a hue, its Assembly seats shades of it; 'pc': the Lok Sabha
 * seat's colour. Your own colours win.
 */
export function seatPalette(doc: Doc, shade: Shade = 'light', order?: Order, acMode: Look['acColors'] = 'shades', acOrder?: number[] | null): string[] {
  const out: string[] = new Array(doc.acs.length).fill('#cbd5e1')
  const mixK = SHADE_MIX[shade]
  if (acMode === 'own') {
    doc.acs.forEach((_, k) => { out[k] = lighten(acFill(acOrder?.[k] ?? k), mixK) })
    // a PC given its own colour by the user: its ACs take shades of that colour (the user's choice wins over the default own colours)
    for (const [no, c] of Object.entries(doc.colors?.pc ?? {})) {
      if (!isHex(c)) continue
      const ks = doc.acs.map((a, k) => (a.pc === +no ? k : -1)).filter((k) => k >= 0)
      const sh = acShades(c, Math.max(ks.length, 1)).map((h) => lighten(h, mixK))
      ks.forEach((k, j) => { out[k] = sh[j] })
    }
  }
  else if (acMode === 'pc') doc.acs.forEach((a, k) => { out[k] = pcColor(doc, a.pc, shade, order) })
  else doc.pcs.forEach((pc, i) => {
    const ks = doc.acs.map((a, k) => (a.pc === pc.no ? k : -1)).filter((k) => k >= 0)
    const base = doc.colors?.pc?.[pc.no] ?? pcFill(i, order)
    const sh = acShades(base, Math.max(ks.length, 1)).map((h) => lighten(h, mixK))
    ks.forEach((k, j) => { out[k] = sh[j] })
  })
  if (!doc.pcs.length && acMode === 'shades') doc.acs.forEach((_, k) => { out[k] = lighten(acShades(pcFill(k, order), 3)[1], mixK) })
  for (const [k, c] of Object.entries(doc.colors?.ac ?? {})) if (out[+k] !== undefined && isHex(c)) out[+k] = c
  return out
}
export const pcColor = (doc: Doc, pc: number, shade: Shade = 'light', order?: Order) => {
  if (pc === NO_PC) return '#94a3b8'
  const own = doc.colors?.pc?.[pc]
  if (own && isHex(own)) return shade === 'dark' ? own : lighten(own, SHADE_MIX[shade])
  return lighten(pcFill(Math.max(doc.pcs.findIndex((p) => p.no === pc), 0), order), SHADE_MIX[shade])
}
/** The plain (not lightened) colour of a Parliament seat, for colour pickers. */
export const pcBase = (doc: Doc, pc: number, order?: Order) => doc.colors?.pc?.[pc] ?? pcFill(Math.max(doc.pcs.findIndex((p) => p.no === pc), 0), order)
/** border colour of a Parliament seat: a deep tone of its own colour */
export const pcEdge = (doc: Doc, pc: number, order?: Order) => {
  const own = doc.colors?.pc?.[pc]
  return own && isHex(own) ? darken(own, 0.45) : pcLine(Math.max(doc.pcs.findIndex((p) => p.no === pc), 0), order)
}
const darken = (hex: string, t: number) => {
  const v = parseInt(hex.slice(1), 16)
  const ch = (k: number) => Math.round(((v >> k) & 255) * (1 - t)).toString(16).padStart(2, '0')
  return `#${ch(16)}${ch(8)}${ch(0)}`
}
export const setPcColor = (doc: Doc, pc: number, c: string | null): Doc => {
  const m = { ...(doc.colors?.pc ?? {}) }
  if (c) m[pc] = c; else delete m[pc]
  return { ...doc, colors: { ...doc.colors, pc: m } }
}
export const setAcColor = (doc: Doc, k: number, c: string | null): Doc => {
  const m = { ...(doc.colors?.ac ?? {}) }
  if (c) m[k] = c; else delete m[k]
  return { ...doc, colors: { ...doc.colors, ac: m } }
}
export const clearColors = (doc: Doc): Doc => { const { colors: _c, ...rest } = doc; return rest }
const hasColors = (d: Doc) => !!(d.colors && (Object.keys(d.colors.pc ?? {}).length || Object.keys(d.colors.ac ?? {}).length))
export const RES_COLOR: Record<Res, string> = { ST: '#16a34a', SC: '#2563eb', GEN: '#cbd5e1' }

// ------------------------------------------------------------------ edits (all return a new document)
export function moveUnits(doc: Doc, units: number[], k: number): Doc {
  const own = doc.own.slice()
  for (const i of units) own[i] = k
  return { ...doc, own }
}
export const renameSeat = (doc: Doc, k: number, name: string): Doc => ({ ...doc, acs: doc.acs.map((a, j) => (j === k ? { ...a, name } : a)) })
export const seatToPc = (doc: Doc, k: number, pc: number): Doc => ({ ...doc, acs: doc.acs.map((a, j) => (j === k ? { ...a, pc } : a)) })
/** the mandal a village is in now (its own, or the one it was moved into) */
export const villageMandal = (doc: Doc, v: VillageInfo) => doc.vmd?.[v.id] ?? v.home
/** where a village is now: its own move, else its mandal's AC */
export const villageSeat = (doc: Doc, v: VillageInfo) => doc.vil?.[v.id] ?? doc.own[villageMandal(doc, v)]
/** put a village in AC k (-1 = no seat); a village put back with its mandal's AC is no longer a move */
export function moveVillage(doc: Doc, v: VillageInfo, k: number): Doc {
  // a village put in a seat goes back to its own mandal (a move into another mandal ends)
  const vil = { ...(doc.vil ?? {}) }, vmd = { ...(doc.vmd ?? {}) }
  delete vmd[v.id]
  if (doc.own[v.home] === k) delete vil[v.id]; else vil[v.id] = k
  const { vil: _a, vmd: _b, ...rest } = doc
  return { ...rest, ...(Object.keys(vil).length ? { vil } : {}), ...(Object.keys(vmd).length ? { vmd } : {}) }
}
/** put a village in mandal m (it then goes with that mandal's AC); back in its own mandal is no longer a move */
export function moveVillageToMandal(doc: Doc, v: VillageInfo, m: number): Doc {
  const vmd = { ...(doc.vmd ?? {}) }, vil = { ...(doc.vil ?? {}) }
  delete vil[v.id]
  if (m === v.home) delete vmd[v.id]; else vmd[v.id] = m
  const { vil: _a, vmd: _b, ...rest } = doc
  return { ...rest, ...(Object.keys(vil).length ? { vil } : {}), ...(Object.keys(vmd).length ? { vmd } : {}) }
}
export const seatRes = (doc: Doc, k: number, res: Res | null): Doc => ({ ...doc, acs: doc.acs.map((a, j) => (j === k ? { ...a, res } : a)) })
export const renamePc = (doc: Doc, no: number, name: string): Doc => ({ ...doc, pcs: doc.pcs.map((p) => (p.no === no ? { ...p, name } : p)) })
export const pcResChoice = (doc: Doc, no: number, res: Res | null): Doc => ({ ...doc, pcs: doc.pcs.map((p) => (p.no === no ? { ...p, res } : p)) })

/** What differs from the delivered plan, in words. */
export function changes(ctx: Ctx, doc: Doc, vin: VillageIndex | null = null): string[] {
  const P = ctx.plan, U = ctx.ds.units, out: string[] = []
  const nm = (k: number) => (k < 0 ? 'no seat' : `${P.acs[k].no}`)
  doc.own.forEach((k, i) => { if (k !== ctx.orig[i]) out.push(`${U[i].n}: ${nm(ctx.orig[i])} → ${nm(k)}`) })
  for (const [id, k] of Object.entries(doc.vil ?? {})) {
    const v = vin?.get(id)
    out.push(v ? `Village ${v.n} (${U[v.home].n}): ${nm(doc.own[v.home])} → ${nm(k)}` : `Village ${id} → ${nm(k)}`)
  }
  for (const [id, m] of Object.entries(doc.vmd ?? {})) {
    if (doc.vil?.[id] !== undefined) continue
    const v = vin?.get(id)
    out.push(v ? `Village ${v.n}: mandal ${U[v.home].n} → mandal ${U[m]?.n ?? m} (AC ${nm(doc.own[m])})` : `Village ${id} → mandal ${U[m]?.n ?? m}`)
  }
  doc.acs.forEach((a, k) => {
    const o = P.acs[k]
    if (a.pc !== o.pc) out.push(a.pc === NO_PC ? `Seat ${o.no} taken out of Lok Sabha ${o.pc}` : `Seat ${o.no} to Lok Sabha ${a.pc} (was ${o.pc})`)
    if (a.name !== o.name) out.push(`Seat ${o.no} renamed "${a.name}"`)
    if (a.res) out.push(`Seat ${o.no} reservation set to ${a.res === 'GEN' ? 'General' : a.res}`)
  })
  doc.pcs.forEach((p) => {
    const o = P.pcs.find((x) => x.no === p.no)
    if (o && p.name !== o.name) out.push(`Lok Sabha ${p.no} renamed "${p.name}"`)
    if (p.res) out.push(`Lok Sabha ${p.no} reservation set to ${p.res === 'GEN' ? 'General' : p.res}`)
  })
  return out
}

// ------------------------------------------------------------------ saving
export const STORE_KEY = 'tsd-model-edit-v1'
const OLD_MOVES_KEY = 'tsd-pc-editor-moves-v1'
export interface Version { id: string; name: string; code: string; saved: string; doc: Doc }
interface Store { work: Record<string, Doc>; versions: Version[] }
export function readStore(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as Store | null
    if (s && typeof s === 'object' && s.work && Array.isArray(s.versions)) return s
  } catch { /* ignore */ }
  return { work: {}, versions: [] }
}
function writeStore(s: Store) { try { localStorage.setItem(STORE_KEY, JSON.stringify(s)) } catch { /* full or blocked */ } }

/** A stored document is used only if it fits this plan (same number of units, seats and Lok Sabha seats). */
export function fits(doc: unknown, plan: PPlan, ctx: Ctx): doc is Doc {
  const d = doc as Doc
  return !!d && d.code === plan.code && Array.isArray(d.own) && d.own.length === ctx.orig.length && d.own.every((k) => Number.isInteger(k) && k >= -1 && k < plan.acs.length)
    && Array.isArray(d.acs) && d.acs.length === plan.acs.length && d.acs.every((a) => a && typeof a.name === 'string' && (a.pc === NO_PC || plan.pcs.some((p) => p.no === a.pc)) && (a.res === null || ['GEN', 'SC', 'ST'].includes(a.res)))
    && Array.isArray(d.pcs) && d.pcs.length === plan.pcs.length && d.pcs.every((p, i) => p && p.no === plan.pcs[i].no && typeof p.name === 'string')
    && (d.vil === undefined || (!!d.vil && typeof d.vil === 'object' && Object.values(d.vil).every((k) => Number.isInteger(k) && k >= -1 && k < plan.acs.length)))
    && (d.vmd === undefined || (!!d.vmd && typeof d.vmd === 'object' && Object.values(d.vmd).every((m) => Number.isInteger(m) && m >= 0 && m < ctx.orig.length && ctx.orig[m] >= 0)))
    && (d.colors === undefined || (typeof d.colors === 'object' && [d.colors.pc, d.colors.ac].every((m) => m === undefined || Object.values(m).every(isHex))))
}
/** The working copy of a plan: saved edits, else moves made in the earlier Lok Sabha seat editor, else the delivered plan. */
export function loadWork(plan: PPlan, ctx: Ctx): Doc {
  const s = readStore()
  if (fits(s.work[plan.code], plan, ctx)) return s.work[plan.code]
  const d = fresh(plan, ctx)
  try {
    const old = JSON.parse(localStorage.getItem(OLD_MOVES_KEY) ?? '{}') as Record<string, Array<[number, number]>>
    for (const [i, k] of old[plan.code] ?? []) if (i >= 0 && i < d.own.length && ctx.orig[i] >= 0 && k >= 0 && k < plan.acs.length) d.own[i] = k
  } catch { /* ignore */ }
  return d
}
export function saveWork(doc: Doc, ctx: Ctx) {
  const s = readStore()
  const same = doc.own.every((k, i) => k === ctx.orig[i]) && doc.acs.every((a, k) => a.name === ctx.plan.acs[k].name && a.pc === ctx.plan.acs[k].pc && !a.res)
    && doc.pcs.every((p, i) => p.name === ctx.plan.pcs[i].name && !p.res) && !hasColors(doc) && !Object.keys(doc.vil ?? {}).length && !Object.keys(doc.vmd ?? {}).length
  if (same) delete s.work[doc.code]; else s.work[doc.code] = doc
  writeStore(s)
  // the earlier editor's moves are now part of the working copy
  try { const o = JSON.parse(localStorage.getItem(OLD_MOVES_KEY) ?? '{}'); if (o[doc.code]) { delete o[doc.code]; localStorage.setItem(OLD_MOVES_KEY, JSON.stringify(o)) } } catch { /* ignore */ }
}
/** Save a named copy; with the id of a saved copy, that copy is replaced (and moves to the top of the list). */
export function saveVersion(doc: Doc, name: string, id?: string): Version {
  const s = readStore()
  const v: Version = { id: id ?? `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: name.trim().slice(0, 80) || 'My version', code: doc.code, saved: new Date().toISOString(), doc }
  s.versions = s.versions.filter((x) => x.id !== v.id)
  s.versions.unshift(v)
  writeStore(s)
  return v
}
export function deleteVersion(id: string) { const s = readStore(); s.versions = s.versions.filter((v) => v.id !== id); writeStore(s) }
export const listVersions = () => readStore().versions

/** File export / import: one document, or a version, as JSON. */
export function exportJson(doc: Doc, name: string) {
  return JSON.stringify({ kind: 'tsd-model-plan', v: 1, name, doc }, null, 1)
}
export function parseImport(text: string, plans: PPlan[], ctxOf: (p: PPlan) => Ctx): { doc: Doc; name: string } {
  const j = JSON.parse(text)
  const doc = (j?.kind === 'tsd-model-plan' ? j.doc : j) as Doc
  const plan = plans.find((p) => p.code === doc?.code)
  if (!plan) throw new Error('This file is not a plan from the Plan editor.')
  if (!fits(doc, plan, ctxOf(plan))) throw new Error(`This file does not match plan ${plan.code}.`)
  return { doc, name: typeof j?.name === 'string' ? j.name : plan.code }
}

export function ctxFor(loaded: Loaded, plan: PPlan) { return makeCtx(plan, loaded.prepared[plan.ds]) }
export const resWord = (r: Res | '' | null | undefined) => (r === 'GEN' ? 'General' : r || 'General')
