import { labelIn } from '../../theme/i18n'
import { mapLook as themeLook } from '../../theme/mapLook'
import { ToolButton, ToolTabs } from '../../shell/ToolGroups'
import type { Group } from '../../shell/ToolGroups'
import { PresentCards, PresentTitle } from '../../shell/PresentCards'
import type { BigCard } from '../../shell/PresentCards'
import { Tour } from '../../shell/Tour'
import type { TourStep } from '../../shell/Tour'
import { devLevel, StatusBadge } from '../../shell/Status'
import { useName, useT } from '../../theme/i18n'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { useKept } from '../../lib/keep'
import {
  ClipboardCheck, Footprints, Presentation, Check, ChevronDown, ChevronRight, Crosshair, Eye, FileDown, FileText, FileUp, FolderOpen, Loader2, Minimize2,
  MousePointerClick, Palette, PenTool, Redo2, RotateCcw, Save, Search, Trash2, Undo2, X,
} from 'lucide-react'
import type { FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson'
import { cx, fmt } from '../../lib/format'
import type { Ctx, PPlan, Res } from '../pcedit/logic'
import { EditMap, type FocusKind, type PcLabel, type SeatLabel } from './EditMap'
import { LookPanel } from '../LookPanel'
import type { Level, Look } from '../lod'
import { areaOf, colourOrder, loadLook, saveLook } from '../lod'
import type { UnitGeo } from './geo'
import { boxOf, buildGeo, linesWhere, toLonLat, unitFeatures } from './geo'
import type { Doc, Loaded, Result, Shade, Version } from './state'
import {
  changes, clearColors, ctxFor, deleteVersion, evalDoc, exportJson, fresh, listVersions, loadEditorData, loadWork, moveUnits, parseImport, pcBase, pcColor, pcEdge, pcResChoice,
  RES_COLOR, renamePc, renameSeat, resWord, saveVersion, saveWork, seatPalette, seatRes, seatToPc, setAcColor, setPcColor,
} from './state'

/**
 * Plan editor (#/models/edit/<plan>[/<PC no>]): every imported plan, freely editable at mandal level, in the same way as
 * the Scenario planner. A bar above the map picks a Parliament seat (PC), an Assembly seat (AC) or a mandal; a click on
 * the map selects the AC there. In Edit mode a click adds a mandal to the selected AC, a click on one of its own mandals
 * takes it out, and Shift + drag paints. Figures and checks follow every change. Numbers are the model's own.
 */
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const RES_OPTS: Array<[Res | '', string]> = [['', 'By the rule'], ['GEN', 'General'], ['SC', 'SC'], ['ST', 'ST']]
type ColorMode = 'seat' | 'pc' | 'res' | 'check'
const COLOR_MODES: Array<[ColorMode, string]> = [['seat', 'Assembly (AC)'], ['pc', 'Parliament (PC)'], ['res', 'Reservation'], ['check', '±10% check']]
interface View { color: ColorMode }
const VIEW_KEY = 'tsd-model-edit-view-v1'
const DEFAULT_VIEW: View = { color: 'seat' }
const loadView = (): View => { try { const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}'); return { color: COLOR_MODES.some(([m]) => m === v.color) ? v.color : 'seat' } } catch { return DEFAULT_VIEW } }

const routeArgs = () => {
  const m = window.location.hash.match(/^#\/models\/(?:edit|pc)\/([^/?]+)(?:\/(\d+))?/)
  return { code: m ? decodeURIComponent(m[1]) : '', pc: m?.[2] ? +m[2] : null }
}
const geoCache = new Map<string, Promise<UnitGeo>>()
function loadGeo(ds: string, loaded: Loaded) {
  let g = geoCache.get(ds)
  if (!g) {
    g = fetch(`${import.meta.env.BASE_URL}models/edges-${ds}.json`).then((r) => { if (!r.ok) throw new Error(`edges-${ds}.json ${r.status}`); return r.json() })
      .then((e) => buildGeo(loaded.data.datasets[ds], e))
    g.catch(() => geoCache.delete(ds))
    geoCache.set(ds, g)
  }
  return g
}

export default function PlanEditor() {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { loadEditorData().then(setLoaded, (e) => setErr(String(e))) }, [])
  if (err) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the Plan editor ({err}).</p>
  if (!loaded) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  return <Shell loaded={loaded} />
}

function Shell({ loaded }: { loaded: Loaded }) {
  const plans = loaded.data.plans
  const [code, setCode] = useState(() => { const c = routeArgs().code; return plans.some((p) => p.code === c) ? c : plans[0].code })
  const [pending, setPending] = useState<Doc | null>(null)
  const [seq, setSeq] = useState(0)
  const plan = plans.find((p) => p.code === code)!
  const ctx = useMemo(() => ctxFor(loaded, plan), [loaded, plan])
  const [geo, setGeo] = useState<{ ds: string; g: UnitGeo } | null>(null)
  const [geoErr, setGeoErr] = useState('')
  useEffect(() => { loadGeo(plan.ds, loaded).then((g) => setGeo({ ds: plan.ds, g }), (e) => setGeoErr(String(e))) }, [plan.ds, loaded])
  const open = (doc: Doc) => { setPending(doc); setCode(doc.code); setSeq((n) => n + 1) }
  if (geoErr) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the map ({geoErr}).</p>
  if (!geo || geo.ds !== plan.ds) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  return <Editor key={`${code}:${seq}`} loaded={loaded} plan={plan} ctx={ctx} geo={geo.g} initial={pending} onPlan={(c) => { setPending(null); setCode(c) }} onOpen={open} />
}

// ------------------------------------------------------------------ history
interface Hist { past: Doc[]; now: Doc; future: Doc[] }
type Act = { t: 'live'; doc: Doc } | { t: 'commit'; base: Doc } | { t: 'apply'; doc: Doc } | { t: 'undo' } | { t: 'redo' }
function reduce(h: Hist, a: Act): Hist {
  switch (a.t) {
    case 'live': return { ...h, now: a.doc }
    case 'commit': return a.base === h.now ? h : { past: [...h.past.slice(-199), a.base], now: h.now, future: [] }
    case 'apply': return a.doc === h.now ? h : { past: [...h.past.slice(-199), h.now], now: a.doc, future: [] }
    case 'undo': return h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] } : h
    case 'redo': return h.future.length ? { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) } : h
  }
}

function Editor({ loaded, plan, ctx, geo, initial, onPlan, onOpen }: { loaded: Loaded; plan: PPlan; ctx: Ctx; geo: UnitGeo; initial: Doc | null; onPlan: (c: string) => void; onOpen: (d: Doc) => void }) {
  const U = ctx.ds.units
  const [hist, dispatch] = useReducer(reduce, null, () => ({ past: initial ? [loadWork(plan, ctx)] : [], now: initial ?? loadWork(plan, ctx), future: [] }))
  const doc = hist.now
  const docRef = useRef(doc)
  docRef.current = doc
  const args = useRef(routeArgs())
  const [pcSel, setPcSel] = useKept<number | null>(`edit.${plan.code}.pc`, () => (args.current.code === plan.code && args.current.pc && plan.pcs.some((p) => p.no === args.current.pc) ? args.current.pc : null))
  /** the selected Assembly seat (index); in Edit mode clicks add mandals to it */
  const [sel, setSel] = useKept<number | null>(`edit.${plan.code}.sel`, null, (v) => v === null || v < doc.acs.length)
  const [mode, setMode] = useState<'select' | 'edit'>('select')
  const active = mode === 'edit' ? sel : null
  const [show, setShow] = useKept<'all' | 'pc' | 'ac'>(`edit.${plan.code}.show`, 'all')
  const [unitSel, setUnitSel] = useState<number | null>(null)
  const [tab, setTab] = useKept<'seat' | 'pc' | 'plan' | 'changes'>(`edit.${plan.code}.tab`, () => (pcSel ? 'pc' : 'plan'))
  const [view, setView] = useState<View>(loadView)
  const [look, setLook] = useState<Look>(loadLook)
  useEffect(() => saveLook(look), [look])
  const [level, setLevel] = useState<Level>('state')
  const [showView, setShowView] = useState(false)
  const [full, setFull] = useState(false)
  const [focus, setFocus] = useState<{ box: [number, number, number, number]; key: string; kind: FocusKind } | null>(null)
  const [dialog, setDialog] = useState<'versions' | 'pdf' | null>(null)
  const closeDialog = useCallback(() => setDialog(null), [])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [group, setGroup] = useKept<Group>('edit.group', 'build')
  const [tourOn, setTourOn] = useState(false)
  const [tourPc, setTourPc] = useState<number | null>(null)
  const t = useT()
  const nm = useName()
  const stage = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const strokeBase = useRef<Doc | null>(null)
  const strokeAct = useRef<'add' | 'remove' | null>(null)
  const activeRef = useRef(active)
  activeRef.current = active

  const R: Result = useMemo(() => evalDoc(ctx, doc), [ctx, doc])
  const B: Result = useMemo(() => evalDoc(ctx, fresh(plan, ctx)), [ctx, plan])
  // touching PCs of the delivered plan get clearly different colours (fixed per plan, so colours do not jump while editing)
  const order = useMemo(() => {
    if (plan.pcs.length < 2) return null
    const idx = new Map(plan.pcs.map((p, i) => [p.no, i]))
    const pcOfUnit = (i: number) => (ctx.orig[i] >= 0 ? idx.get(plan.acs[ctx.orig[i]].pc) ?? -1 : -1)
    const pairs: Array<[number, number]> = []
    for (const pc of geo.pieces) { if (pc.j < 0) continue; const a = pcOfUnit(pc.i), b = pcOfUnit(pc.j); if (a >= 0 && b >= 0 && a !== b) pairs.push([a, b]) }
    return colourOrder(plan.pcs.length, pairs)
  }, [plan, ctx, geo])
  const palette = useMemo(() => seatPalette(doc, look.shade, order), [doc, look.shade, order])
  const inPlan = R.inPlan
  const own = useMemo(() => Int32Array.from(doc.own), [doc.own])
  const pcOfSeat = (k: number) => (k < 0 ? -1 : doc.acs[k].pc)
  const seatNo = (k: number) => plan.acs[k].no
  const seatName = (k: number) => `${seatNo(k)}. ${doc.acs[k].name}`
  const pcName = (no: number) => doc.pcs.find((p) => p.no === no)?.name ?? `PC ${no}`
  const seatsOfPc = (no: number) => doc.acs.map((a, k) => (a.pc === no ? k : -1)).filter((k) => k >= 0)
  const changeList = useMemo(() => changes(ctx, doc), [ctx, doc])

  // URL, saving, view settings, keys, full screen
  useEffect(() => { history.replaceState(null, '', `#/models/edit/${encodeURIComponent(plan.code)}${pcSel ? `/${pcSel}` : ''}`) }, [plan.code, pcSel])
  // opened on a Parliament seat (link from a ready plan): zoom to it once
  useEffect(() => { if (pcSel) { setShow(look.others === 'show' ? 'all' : 'pc'); zoomTo(seatsOfPc(pcSel).flatMap((k) => R.E[k].u), `start${pcSel}`, 'pc') } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => saveWork(doc, ctx), 250); return () => clearTimeout(t) }, [doc, ctx])
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)) } catch { /* ignore */ } }, [view])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); dispatch({ t: e.shiftKey ? 'redo' : 'undo' }) }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); dispatch({ t: 'redo' }) }
      else if (e.key === 'Escape') setMode('select')
    }
    const f = () => { if (!document.fullscreenElement) setFull(false) }
    window.addEventListener('keydown', k)
    document.addEventListener('fullscreenchange', f)
    return () => { window.removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', f) }
  }, [])

  const zoomTo = useCallback((units: number[], key: string, kind: FocusKind = 'ac') => { const b = boxOf(geo, units); if (b) setFocus({ box: b, key: `${key}:${Date.now()}`, kind }) }, [geo])
  const wholePlan = () => { setShow('all'); setPcSel(null); setSel(null); setMode('select'); setFocus({ box: geo.bbox, key: `all:${Date.now()}`, kind: 'plan' }) }
  /** pick a PC: it is shown alone (other PCs hidden or faded, as set in Customize) */
  const pickPc = (no: number | null) => {
    if (no === null) { wholePlan(); return }
    setPcSel(no)
    if (sel !== null && doc.acs[sel].pc !== no) setSel(null)
    setShow(look.others === 'show' ? 'all' : 'pc')
    setTab('pc')
    zoomTo(seatsOfPc(no).flatMap((k) => R.E[k].u), `pc${no}`, 'pc')
  }
  const pickSeat = (k: number | null, zoom = true) => {
    setSel(k)
    if (k === null) { if (show === 'ac') setShow(pcSel ? 'pc' : 'all'); return }
    setPcSel(doc.acs[k].pc)
    if (show === 'all' && zoom && look.others !== 'show' && doc.pcs.length > 1) setShow('pc')
    setTab('seat')
    if (zoom) zoomTo(R.E[k].u.length ? R.E[k].u : seatsOfPc(doc.acs[k].pc).flatMap((j) => R.E[j].u), `ac${k}`)
  }
  /** look at a mandal; in Select mode this also selects its AC and PC */
  const pickUnit = (i: number | null, zoom = false) => {
    if (i !== null && !zoom && mode === 'select' && own[i] >= 0 && pcSel === null && level === 'state' && look.byZoom && doc.pcs.length > 1) { pickPc(doc.acs[own[i]].pc); return }
    setUnitSel(i)
    if (i === null) return
    setTab('seat')
    if (mode === 'select' && own[i] >= 0) { setSel(own[i]); setPcSel(doc.acs[own[i]].pc) }
    if (zoom) { const b = geo.box[i]; const pad = 0.12; setFocus({ box: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], key: `u${i}:${Date.now()}`, kind: 'ac' }) }
  }
  const startEdit = (k: number | null = sel) => { if (k === null) { setNotice('First choose the Assembly seat (AC) you want to change, in the bar above the map or by clicking it on the map.'); return } setSel(k); setPcSel(doc.acs[k].pc); setMode('edit'); setTab('seat') }

  // ---- editing: a click or a Shift + drag stroke is one undo step; its first mandal decides add or take out
  const onStrokeStart = useCallback(() => { strokeBase.current = docRef.current; strokeAct.current = null }, [])
  const onUnit = useCallback((i: number) => {
    const k = activeRef.current
    const d = docRef.current
    if (k === null || ctx.orig[i] < 0) return
    if (!strokeAct.current) strokeAct.current = d.own[i] === k ? 'remove' : 'add'
    if (strokeAct.current === 'add' && d.own[i] !== k) { const n = moveUnits(d, [i], k); docRef.current = n; dispatch({ t: 'live', doc: n }) }
    if (strokeAct.current === 'remove' && d.own[i] === k) { const n = moveUnits(d, [i], -1); docRef.current = n; dispatch({ t: 'live', doc: n }) }
    setUnitSel(i)
  }, [ctx])
  const onStrokeEnd = useCallback(() => { if (strokeBase.current) dispatch({ t: 'commit', base: strokeBase.current }); strokeBase.current = null }, [])
  const apply = (d: Doc) => dispatch({ t: 'apply', doc: d })
  // colour pickers fire while dragging: show at once, keep one undo step
  const colorBase = useRef<Doc | null>(null)
  const colorTimer = useRef(0)
  const liveColor = (d: Doc) => {
    if (!colorBase.current) colorBase.current = docRef.current
    docRef.current = d
    dispatch({ t: 'live', doc: d })
    clearTimeout(colorTimer.current)
    colorTimer.current = window.setTimeout(() => { if (colorBase.current) dispatch({ t: 'commit', base: colorBase.current }); colorBase.current = null }, 600)
  }

  // ---- map layers
  const shown = useCallback((i: number) => {
    if (show === 'all') return true
    const k = own[i]
    if (show === 'ac') return sel !== null && k === sel
    return pcSel !== null && k >= 0 && doc.acs[k].pc === pcSel
  }, [show, own, sel, pcSel, doc.acs])
  const isolating = show !== 'all' && (show === 'ac' ? sel !== null : pcSel !== null)
  /** while editing, other PCs are faded rather than hidden, so the mandals next door stay visible */
  const mapLook = useMemo<Look>(() => (mode === 'edit' && look.others === 'hide' ? { ...look, others: 'fade' } : look), [look, mode])
  const isoLines = isolating && mapLook.others === 'hide'
  const inF = useMemo(() => U.map((_, i) => shown(i)), [U, shown])
  const fills = useMemo(() => {
    const E = R.E
    return (i: number) => {
      const k = own[i]
      if (k < 0) return themeLook().empty
      if (view.color === 'pc') return pcColor(doc, doc.acs[k].pc, look.shade, order)
      if (view.color === 'res') return RES_COLOR[E[k].res] + (E[k].res === 'GEN' ? '' : look.shade === 'dark' ? '' : 'b0')
      if (view.color === 'check') return !E[k].one ? '#fdba74' : E[k].ok ? '#86efac' : '#fca5a5'
      return palette[k]
    }
  }, [R, own, view.color, look.shade, doc, palette, order])
  // whole-state view: one colour per PC (seat colouring), else the same as the seat colour
  const pcFillOf = useCallback((i: number) => (own[i] < 0 ? themeLook().empty : view.color === 'seat' || view.color === 'pc' ? pcColor(doc, doc.acs[own[i]].pc, look.shade, order) : fills(i)), [own, view.color, doc, look.shade, order, fills])
  const pairs = useMemo(() => new Set(geo.pieces.map((p) => `${p.i},${p.j}`)), [geo])
  const oneSide = useCallback((a: number, b: number) => b < 0 || a < b || !pairs.has(`${b},${a}`), [pairs])
  /** draw a piece once; when one PC/AC is shown alone, only pieces on its side */
  const draw = useCallback((a: number, b: number) => (isoLines ? inF[a] && (b < 0 || oneSide(a, b) || !inF[b]) : oneSide(a, b)), [isoLines, inF, oneSide])
  const unitsFc = useMemo(() => unitFeatures(geo, own, inPlan, fills, (i) => ({ pcc: pcFillOf(i), in: inF[i] ? 1 : 0 })), [geo, own, inPlan, fills, pcFillOf, inF])
  const acLines = useMemo(() => linesWhere(geo, inPlan, (a, b) => draw(a, b) && (b < 0 || own[a] !== own[b])), [geo, inPlan, own, draw])
  const pcLines = useMemo<FeatureCollection<MultiLineString>>(() => {
    const by = new Map<number, Position[][]>()
    for (const pc of geo.pieces) {
      const a = pc.i, b = pc.j
      if (!inPlan[a] || (b >= 0 && !inPlan[b]) || (isoLines && !inF[a])) continue
      const pa = pcOfSeat(own[a])
      if (pa < 0 || (b >= 0 && pcOfSeat(own[b]) === pa)) continue
      if (!by.has(pa)) by.set(pa, [])
      by.get(pa)!.push(pc.line)
    }
    const lc = (no: number) => (look.pcBorder === 'own' ? pcEdge(doc, no, order) : look.pcBorder === 'red' ? '#dc2626' : '#0b1220')
    return { type: 'FeatureCollection', features: [...by].map(([no, coordinates]) => ({ type: 'Feature', properties: { no, lc: lc(no) }, geometry: { type: 'MultiLineString', coordinates } })) }
  }, [geo, inPlan, own, isoLines, inF, doc, look.pcBorder, order]) // eslint-disable-line react-hooks/exhaustive-deps
  const NONE = { type: 'MultiLineString' as const, coordinates: [] }
  const activeLines = useMemo(() => (sel === null ? NONE : linesWhere(geo, inPlan, (a, b) => own[a] === sel && (b < 0 || own[b] !== sel))), [geo, inPlan, own, sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const pcSelLines = useMemo(() => (pcSel === null || isolating ? NONE : linesWhere(geo, inPlan, (a, b) => pcOfSeat(own[a]) === pcSel && (b < 0 || pcOfSeat(own[b]) !== pcSel))), [geo, inPlan, own, pcSel, doc.acs, isolating]) // eslint-disable-line react-hooks/exhaustive-deps
  const mandalLines = useMemo(() => linesWhere(geo, inPlan, (a, b) => b >= 0 && draw(a, b)), [geo, inPlan, draw])
  const districtLines = useMemo(() => (look.districts ? linesWhere(geo, inPlan, (a, b) => b >= 0 && draw(a, b) && U[a].d !== U[b].d) : NONE), [geo, inPlan, draw, U, look.districts]) // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo<FeatureCollection>(() => ({ type: 'FeatureCollection', features: U.map((u, i) => (inPlan[i] && (inF[i] || !isoLines) ? { type: 'Feature' as const, properties: { n: u.n, p: u.p }, geometry: { type: 'Point' as const, coordinates: geo.centre[i] } } : null)).filter((f): f is NonNullable<typeof f> => !!f) }), [U, inPlan, inF, geo, isoLines])
  const labels = useMemo<SeatLabel[]>(() => R.E.map((s, k) => {
    if (!s.p || !inF[s.u[0]]) return null
    let x = 0, y = 0
    for (const i of s.u) { x += U[i].cx * U[i].p; y += U[i].cy * U[i].p }
    const r = s.res !== 'GEN' ? ` (${s.res})` : ''
    const text = look.acNameStyle === 'num' ? `${seatNo(k)}${r}` : look.acNameStyle === 'name' ? `${doc.acs[k].name}${r}` : `${seatName(k)}${r}`
    return { k, text, at: toLonLat(x / s.p, y / s.p), color: fills(s.u[0]), pop: s.p, active: k === sel }
  }).filter((x): x is SeatLabel => !!x), [R, U, plan, fills, sel, inF, look.acNameStyle]) // eslint-disable-line react-hooks/exhaustive-deps
  const unitArea = useMemo(() => geo.polys.map((p) => areaOf(p as number[][][][])), [geo])
  const pcLabels = useMemo<PcLabel[]>(() => (doc.pcs.length < 2 ? [] : doc.pcs.map((pc) => {
    const units = seatsOfPc(pc.no).flatMap((k) => R.E[k].u)
    if (!units.length) return null
    let x = 0, y = 0, w = 0
    for (const i of units) { x += U[i].cx * U[i].p; y += U[i].cy * U[i].p; w += U[i].p }
    const at = units.reduce((a, i) => ((U[i].cx - x / w) ** 2 + (U[i].cy - y / w) ** 2 < (U[a].cx - x / w) ** 2 + (U[a].cy - y / w) ** 2 ? i : a))
    const st = R.PR[pc.no]
    const full = `<b>PC ${pc.no}</b> ${labelIn(pc.name).replace(/[<>&]/g, '')}${st && st.res !== 'GEN' ? ` (${st.res})` : ''}`
    const area = units.reduce((a, i) => a + unitArea[i], 0)
    return { no: pc.no, full, at: geo.centre[at] as [number, number], fill: pcColor(doc, pc.no, look.shade, order), line: look.pcBorder === 'own' ? pcEdge(doc, pc.no, order) : look.pcBorder === 'red' ? '#dc2626' : '#0b1220', area }
  }).filter((x): x is PcLabel => !!x)), [doc, R, U, geo, unitArea, look.shade, look.pcBorder, order]) // eslint-disable-line react-hooks/exhaustive-deps
  const focusUnits = useMemo(() => (isolating ? U.map((_, i) => i).filter((i) => inF[i]) : null), [isolating, U, inF])
  const villageShapes = useCallback(() => geo.polys.map((polys, i) => ({ key: i, polys, box: geo.box[i] })), [geo])

  const describe = (i: number): ReactNode => {
    const u = U[i], k = own[i]
    return (
      <>
        <p className="font-display text-[13px] font-extrabold text-ink-950">{u.n}</p>
        <p className="text-ink-500">{u.d}{u.k === 'ward' ? ' · city ward' : ''}</p>
        <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(u.p)} · SC {f1((u.sc / Math.max(u.p, 1)) * 100)}% · ST {f1((u.st / Math.max(u.p, 1)) * 100)}%{u.mu != null ? ` · Muslim ${f1((u.mu / Math.max(u.p, 1)) * 100)}%` : ''}</p>
        <p className="mt-0.5 text-ink-700">{k >= 0 ? <>AC <b>{seatName(k)}</b> · PC {doc.acs[k].pc}. {pcName(doc.acs[k].pc)}</> : <b className="text-rose-700">Not in any seat</b>}</p>
        <p className="mt-1 text-[10.5px] font-semibold text-amber-700">{active !== null ? `Click: ${k === active ? 'take out of' : 'add to'} AC ${seatName(active)}` : k >= 0 ? `Click: select AC ${seatName(k)}` : 'Click: look at this mandal'}</p>
      </>
    )
  }

  // ---- actions
  const enterFull = () => { setFull(true); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exitFull = () => { setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  const download = (name: string, text: string, type = 'application/json') => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const saveFile = () => download(`${plan.code}-edited.json`, exportJson(doc, `${plan.code} (edited)`))
  const openFile = async (f: File) => {
    try {
      const { doc: d, name } = parseImport(await f.text(), loaded.data.plans, (p) => ctxFor(loaded, p))
      setNotice(`Opened "${name}".`)
      onOpen(d)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not open that file.') }
  }
  const csv = () => {
    const head = ['AC no', 'AC', 'PC', 'Population', 'Dev %', 'Within band', 'SC %', 'ST %', ...(ctx.ds.muslim ? ['Muslim % (est.)'] : []), 'Reservation', 'One piece', 'Mandals']
    const rows = R.E.map((s, k) => [seatNo(k), doc.acs[k].name, doc.acs[k].pc, s.p, f1(s.dev), s.ok ? 'yes' : 'no', f1(s.scp), f1(s.stp), ...(ctx.ds.muslim ? [f1(s.mup)] : []), resWord(s.res), s.one ? 'yes' : 'no', s.u.map((i) => U[i].n).join('; ')])
    download(`${plan.code}-edited.csv`, [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv')
  }
  const toPlanner = async () => {
    const tabW = window.open('about:blank', '_blank')
    setNotice('Preparing the plan for the Scenario planner…')
    const { handOff, toPlannerPlan } = await import('../toPlanner')
    const features = R.E.map((s, k) => ({ type: 'Feature' as const, properties: { no: seatNo(k) }, geometry: { type: 'MultiPolygon' as const, coordinates: s.u.flatMap((i) => geo.polys[i]) } as MultiPolygon }))
    const m = {
      code: plan.code,
      seats: doc.acs.map((a, k) => ({ no: seatNo(k), name: a.name })),
      pcs: doc.pcs.length > 1 ? doc.pcs.map((p) => ({ no: p.no, name: p.name, acs: seatsOfPc(p.no).map(seatNo) })) : [],
    }
    const c = toPlannerPlan(m, { acs: { type: 'FeatureCollection', features } as FeatureCollection<Polygon | MultiPolygon, { no: number }>, bbox: geo.bbox }, `${plan.code} (edited model)`)
    handOff(c.plan)
    const url = `${window.location.pathname}${window.location.search}#/planner`
    if (tabW) tabW.location.href = url; else window.open(url, '_blank')
    setNotice(`Opened in the Scenario planner as "${c.plan.name}": ${fmt(c.assigned)} villages placed${c.missed ? `; ${fmt(c.missed)} border villages (${fmt(c.missedPop)} people) left unassigned` : ''}. The planner recomputes totals from its own village data, so they can differ slightly from this model.`)
  }
  const pdf = async (o: { scope: 'plan' | 'pc'; mandals: boolean; names: boolean }) => {
    setBusy(true)
    try {
      const { downloadEditPdf } = await import('./editPdf')
      await downloadEditPdf({ plan, ctx, doc, R, geo, palette, fill: fills, scope: o.scope === 'pc' && pcSel ? pcSel : null, listMandals: o.mandals, mandalNames: o.names, changes: changeList })
      setDialog(null)
    } finally { setBusy(false) }
  }

  const unassigned = R.unassigned
  const okN = R.E.filter((x) => x.ok).length, oneN = R.E.filter((x) => x.one).length
  const totP = R.E.reduce((a, x) => a + x.p, 0)
  const bigCards: BigCard[] = [
    { label: t('Population'), value: fmt(totP), sub: t('Census 2011'), accent: '#3d67e6' },
    { label: t('Seats within ±10%'), value: `${okN} / ${R.E.length}`, accent: '#f2b632', level: okN === R.E.length ? 'ok' : 'bad' },
    { label: 'In one piece', value: `${oneN} / ${R.E.length}`, accent: '#10b981', level: oneN === R.E.length ? 'ok' : 'bad' },
    { label: 'ST / SC seats', value: `${R.E.filter((x) => x.res === 'ST').length} / ${R.E.filter((x) => x.res === 'SC').length}`, accent: '#a78bfa' },
  ]
  const tPc = doc.pcs.find((x) => x.no === (tourPc ?? pcSel)) ?? doc.pcs[0]
  const tourSteps: TourStep[] = [{
    kicker: t('Whole state'), title: `${plan.code}`, caption: <>{plan.title}. {doc.acs.length} Assembly seats in {doc.pcs.length} Parliament seats.</>, bounds: null,
    onEnter: () => wholePlan(),
    figures: [{ label: t('Population'), value: fmt(totP) }, { label: t('Parliament (PC)'), value: String(doc.pcs.length) }, { label: t('Assembly (AC)'), value: String(doc.acs.length) }, { label: t('Within ±10%'), value: `${okN} / ${R.E.length}`, level: okN === R.E.length ? 'ok' : 'warn' }],
  }]
  if (tPc) {
    const ks = seatsOfPc(tPc.no), st = R.PR[tPc.no]
    tourSteps.push({
      kicker: t('Parliament (PC)'), title: `PC ${tPc.no}. ${nm(tPc.name)}`, color: pcColor(doc, tPc.no, look.shade, order),
      caption: <>{ks.length} Assembly seats{st ? <>; reserved: <b className="text-white">{resWord(st.res)}</b></> : null}.</>, bounds: null,
      onEnter: () => pickPc(tPc.no),
      figures: st ? [{ label: t('Population'), value: fmt(st.p) }, { label: t('vs average'), value: `${sg(st.dev)}%`, level: devLevel(st.dev) }, { label: t('SC'), value: `${f1(st.scp)}%` }, { label: t('ST'), value: `${f1(st.stp)}%` }] : [],
    })
    for (const k of ks) {
      const x = R.E[k]
      tourSteps.push({
        kicker: t('Assembly (AC)'), title: `AC ${nm(seatName(k))}`, color: palette[k],
        caption: <>Reserved: <b className="text-white">{resWord(x.res)}</b>. {x.one ? 'In one piece.' : 'Not in one piece.'}</>, bounds: null,
        onEnter: () => pickSeat(k),
        figures: [{ label: t('Population'), value: fmt(x.p) }, { label: t('vs average'), value: `${sg(x.dev)}%`, level: devLevel(x.dev) }, { label: t('SC'), value: `${f1(x.scp)}%` }, { label: t('ST'), value: `${f1(x.stp)}%` }],
      })
    }
    const k0 = ks[0]
    if (k0 !== undefined) tourSteps.push({
      kicker: t('Mandals inside'), title: `AC ${nm(seatName(k0))}: ${R.E[k0].u.length} ${t('Mandals').toLowerCase()}`, color: palette[k0],
      caption: <span className="flex flex-wrap gap-1">{R.E[k0].u.map((i) => <span key={i} className="rounded-md bg-glass/10 px-1.5 py-0.5 text-[12px]">{U[i].n}</span>)}</span>, bounds: null,
      onEnter: () => { pickSeat(k0); setShow('ac') },
    })
  }
  const problems = R.E.filter((s) => !s.ok || !s.one).length
  const hdr = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200 bg-white text-ink-800 hover:bg-ink-50 disabled:opacity-40'
  const acOrder = pcSel ? [pcSel, ...doc.pcs.map((p) => p.no).filter((n) => n !== pcSel)] : doc.pcs.map((p) => p.no)

  return (
    <div className="space-y-2" data-testid="plan-editor">
      {/* toolbar: Build / Check / Present */}
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2 rounded-2xl bg-ink-950 p-2.5 text-white ring-1 ring-glass/10" data-testid="edit-toolbar">
        <label className="flex items-center gap-2 pl-1 text-[12px] font-bold text-[#f2d27a]">Plan
          <select value={plan.code} onChange={(e) => onPlan(e.target.value)} className="max-w-[260px] rounded-lg bg-glass/10 px-2 py-1.5 text-[12px] font-semibold text-white ring-1 ring-glass/15" data-testid="edit-plan">
            {loaded.data.plans.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}
          </select>
        </label>
        <ToolTabs value={group} onChange={setGroup} className="w-full xl:w-auto xl:flex-1">
          {group === 'build' ? (
            <>
              <ToolButton icon={<Undo2 />} label="Undo" hint="Take back the last change (Ctrl+Z)" onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} testid="edit-undo" />
              <ToolButton icon={<Redo2 />} label="Redo" hint="Put it back (Ctrl+Shift+Z)" onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} testid="edit-redo" />
              <ToolButton icon={<Save />} label="Save version" hint="Keep a named copy in this browser" onClick={() => { const n = window.prompt('Name for this version', `${plan.code} – my version`); if (n !== null) { saveVersion(doc, n); setNotice(`Saved "${n || 'My version'}" in this browser. Find it under My versions.`) } }} testid="edit-save-version" />
              <ToolButton icon={<FolderOpen />} label="My versions" hint="Open a copy you saved earlier" onClick={() => setDialog('versions')} testid="edit-versions" />
              <ToolButton icon={<FileDown />} label="Save file" hint="Download this plan as a file" onClick={saveFile} />
              <ToolButton icon={<FileUp />} label="Open file" hint="Open a plan file saved from here" onClick={() => file.current?.click()} />
              <ToolButton icon={<PenTool />} label="Open in Scenario planner" hint="Change single villages (new tab)" onClick={toPlanner} tone="teal" testid="edit-to-planner" />
            </>
          ) : group === 'check' ? (
            <>
              <ToolButton icon={<ClipboardCheck />} label="Seat checks" hint={`${problems} seat${problems === 1 ? '' : 's'} to check: ±10% and one piece`} onClick={() => setTab('plan')} tone="green" testid="edit-checks" />
              <ToolButton icon={<FileDown />} label="CSV" hint="AC table as a spreadsheet" onClick={csv} />
            </>
          ) : (
            <>
              <ToolButton icon={<Presentation />} label="Presentation mode" hint="Full screen with big figures for clients" onClick={enterFull} tone="gold" testid="edit-full" />
              <ToolButton icon={<Footprints />} label="Walkthrough" hint="Step from the state to a PC, its ACs and mandals" onClick={() => { if (!full) enterFull(); setTourOn(true) }} tone="blue" disabled={doc.pcs.length < 1} testid="edit-tour" />
              <ToolButton icon={<FileText />} label="Download PDF" hint="Branded report: cover, summary, maps and tables" onClick={() => setDialog('pdf')} testid="edit-pdf" />
            </>
          )}
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
        </ToolTabs>
      </div>
      {notice ? (
        <div className="flex items-start gap-2 text-[12px] text-ink-700">
          <p className="flex-1 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200" data-testid="edit-notice">{notice}</p>
          <button onClick={() => setNotice('')} className="rounded-lg px-2 py-2 text-ink-500 hover:bg-ink-100">Dismiss</button>
        </div>
      ) : null}

      <div ref={stage} className={cx(full ? 'fixed inset-0 z-[60] overflow-auto bg-ink-50 p-2' : '')} data-testid="edit-stage">
        {tourOn ? (
          <Tour steps={tourSteps} map={null} onClose={() => setTourOn(false)} className="!fixed z-[80] lg:left-[290px] lg:right-[390px]"
            picker={<select value={tPc?.no ?? ''} onChange={(e) => setTourPc(+e.target.value)} aria-label="Parliament seat to walk through" className="max-w-[170px] rounded-md bg-glass/10 px-1.5 py-1 text-[11.5px] font-semibold text-white ring-1 ring-glass/15">
              {doc.pcs.map((x) => <option key={x.no} value={x.no}>PC {x.no}. {nm(x.name)}</option>)}
            </select>} />
        ) : null}
        {full ? (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <PresentTitle title={`${plan.code} · ${plan.title}`} sub={`${doc.pcs.length} Parliament · ${doc.acs.length} Assembly seats · Census 2011`} warn="Analysis model, not official boundaries" />
            <PresentCards cards={bigCards} />
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <button onClick={() => setTourOn((v) => !v)} aria-pressed={tourOn} className={cx(hdr, tourOn && '!bg-[#3d67e6] !text-white')} data-testid="edit-present-tour"><Footprints className="h-4 w-4" />{t('Walkthrough')}</button>
              <button onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} className={hdr}><Undo2 className="h-4 w-4" />Undo</button>
              <button onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} className={hdr}><Redo2 className="h-4 w-4" />Redo</button>
              <button onClick={exitFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-2.5 py-1.5 text-[12px] font-bold text-ink-950" data-testid="edit-exit-full"><Minimize2 className="h-4 w-4" />{t('Exit presentation')}</button>
            </div>
          </div>
        ) : null}

        {/* ---------------- selection bar: always above the map (desktop, phone, full screen) */}
        <div className="mb-2 rounded-2xl bg-ink-950 p-2.5 text-white shadow-lift" data-testid="select-bar">
          <div className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
            <label className="min-w-0 sm:min-w-[200px] sm:max-w-[300px] sm:flex-1"><span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold-300">Parliament (PC)</span>
              <select value={pcSel ?? ''} onChange={(e) => pickPc(e.target.value ? +e.target.value : null)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="pick-pc">
                <option value="">All {doc.pcs.length} Parliament seats</option>
                {doc.pcs.map((p) => <option key={p.no} value={p.no}>PC {p.no}. {p.name}{R.PR[p.no] && R.PR[p.no].res !== 'GEN' ? ` (${R.PR[p.no].res})` : ''}</option>)}
              </select>
            </label>
            <label className="min-w-0 sm:min-w-[200px] sm:max-w-[300px] sm:flex-1"><span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold-300">Assembly (AC)</span>
              <select value={sel ?? ''} onChange={(e) => pickSeat(e.target.value === '' ? null : +e.target.value)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="pick-ac">
                <option value="">{pcSel ? `Choose one of ${seatsOfPc(pcSel).length} ACs in PC ${pcSel}…` : `Choose one of ${doc.acs.length} ACs…`}</option>
                {acOrder.map((no) => (
                  <optgroup key={no} label={`PC ${no}. ${pcName(no)}`}>
                    {seatsOfPc(no).map((k) => <option key={k} value={k}>AC {seatName(k)}{R.E[k].res !== 'GEN' ? ` (${R.E[k].res})` : ''}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="col-span-2 sm:min-w-[200px] sm:max-w-[260px] sm:flex-1">
              <MandalFinder ctx={ctx} own={own} inPlan={inPlan} seatName={seatName} active={active} onPick={(i) => pickUnit(i, true)} onAdd={(i) => { if (active !== null) apply(moveUnits(doc, [i], active)); pickUnit(i, true) }} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold-300">Click on map</span>
              <div className="mt-0.5 grid grid-cols-2 rounded-lg bg-glass/10 p-0.5 sm:flex" role="radiogroup" aria-label="What a click on the map does">
                <button role="radio" aria-checked={mode === 'select'} onClick={() => setMode('select')} className={cx('flex items-center justify-center gap-1 rounded-md px-3 py-1.5 text-[12.5px] font-bold', mode === 'select' ? 'bg-white text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="mode-select"><MousePointerClick className="h-4 w-4" />Select</button>
                <button role="radio" aria-checked={mode === 'edit'} onClick={() => startEdit()} className={cx('flex items-center justify-center gap-1 rounded-md px-3 py-1.5 text-[12.5px] font-bold', mode === 'edit' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="mode-edit"><PenTool className="h-4 w-4" />Edit AC</button>
              </div>
            </div>
            <label className="min-w-0"><span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold-300">Show</span>
              <select value={show} onChange={(e) => { const v = e.target.value as 'all' | 'pc' | 'ac'; setShow(v); if (v === 'all') setFocus({ box: geo.bbox, key: `all:${Date.now()}`, kind: 'plan' }); else if (v === 'pc' && pcSel) zoomTo(seatsOfPc(pcSel).flatMap((k) => R.E[k].u), `s${pcSel}`, 'pc'); else if (v === 'ac' && sel !== null) zoomTo(R.E[sel].u, `s${sel}`) }} className="mt-0.5 block w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900 sm:w-auto" data-testid="show-select">
                <option value="all">Whole plan</option>
                <option value="pc" disabled={!pcSel}>Only the selected PC</option>
                <option value="ac" disabled={sel === null}>Only the selected AC</option>
              </select>
            </label>
            <button onClick={() => setShowView(!showView)} className={cx('flex items-center justify-center gap-1.5 self-end rounded-lg px-3 py-2 text-[12.5px] font-bold', showView ? 'bg-gold-500 text-ink-950' : 'bg-glass/10 text-white hover:bg-glass/20')} data-testid="edit-customize"><Palette className="h-4 w-4" />Colours</button>
          </div>
          <p className="mt-1.5 text-[11.5px] text-ink-200" data-testid="edit-status">
            {mode === 'edit' && sel !== null
              ? <><b className="text-gold-300">Editing AC {seatName(sel)}</b>: click a mandal to add it, click one of its own mandals to take it out, hold Shift and drag to add many. <button onClick={() => setMode('select')} className="ml-1 rounded bg-glass/15 px-1.5 font-bold text-white hover:bg-glass/25" data-testid="edit-stop">Stop editing (Esc)</button></>
              : sel !== null
                ? <>Selected AC <b className="text-white">{seatName(sel)}</b> in PC {doc.acs[sel].pc}. {pcName(doc.acs[sel].pc)}. Press <b>Edit AC</b> to change its mandals, or click another seat on the map.</>
                : pcSel !== null
                  ? <>Selected PC <b className="text-white">{pcSel}. {pcName(pcSel)}</b>. Choose an AC above or click one on the map.</>
                  : <><Eye className="mr-1 inline h-3.5 w-3.5" />Choose a Parliament (PC) or Assembly (AC) seat above, or click any seat on the map to select it.</>}
          </p>
        </div>

        <div className={cx('grid min-h-0 gap-2 lg:grid-cols-[280px_minmax(0,1fr)_380px]', full ? 'lg:h-[calc(100vh-190px)]' : 'lg:h-[calc(100vh-250px)] lg:min-h-[540px]')}>
          {/* ---------------- tree of PCs and ACs */}
          <aside className="order-3 flex max-h-[70vh] min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100 lg:order-none lg:max-h-none" data-testid="edit-pickers">
            <p className="border-b border-ink-100 px-3 py-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">All Parliament (PC) and Assembly (AC) seats</p>
            <div className="min-h-0 flex-1 overflow-y-auto p-2" data-testid="edit-tree">
              {doc.pcs.map((p) => {
                const st = R.PR[p.no], open = pcSel === p.no
                return (
                  <div key={p.no} className={cx('mb-1 rounded-xl', open ? 'bg-ink-50 ring-1 ring-ink-200' : '')}>
                    <button onClick={() => pickPc(open ? null : p.no)} className="flex w-full items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-[12px] hover:bg-ink-50" data-testid="tree-pc">
                      {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                      <i className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: pcColor(doc, p.no, look.shade, order) }} />
                      <span className="min-w-0 flex-1 truncate font-semibold">PC {p.no}. {p.name}</span>
                      {st && st.res !== 'GEN' ? <span className="rounded px-1 text-[10px] font-bold text-white" style={{ background: st.res === 'ST' ? '#15803d' : RES_COLOR[st.res] }}>{st.res}</span> : null}
                      <span className="text-[10.5px] tabular-nums text-ink-500">{st?.acs.length ?? 0} ACs</span>
                    </button>
                    {open ? (
                      <div className="pb-1 pl-5 pr-1">
                        {seatsOfPc(p.no).map((k) => {
                          const s = R.E[k]
                          return (
                            <button key={k} onClick={() => pickSeat(k)} className={cx('flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[11.5px]', sel === k ? (mode === 'edit' ? 'bg-amber-100 ring-1 ring-amber-300' : 'bg-sky-100 ring-1 ring-sky-300') : 'hover:bg-white')} data-testid="tree-ac">
                              <i className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: palette[k] }} />
                              <span className="min-w-0 flex-1 truncate">AC {seatName(k)}</span>
                              {s.res !== 'GEN' ? <span className="text-[10px] font-bold" style={{ color: RES_COLOR[s.res] }}>{s.res}</span> : null}
                              <span className={cx('w-12 text-right text-[10.5px] tabular-nums', s.ok ? 'text-emerald-700' : 'font-bold text-rose-700')}>{sg(s.dev)}%</span>
                              {devLevel(s.dev) ? <StatusBadge level={devLevel(s.dev)!} title={`${sg(s.dev)}% vs the average seat`} /> : null}
                              {!s.one ? <StatusBadge level="bad" title="Not in one piece" /> : null}
                            </button>
                          )
                        })}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
            <div className="border-t border-ink-100 p-2.5 text-[11px] text-ink-600">
              <p>{fmt(R.inPlan.filter(Boolean).length - unassigned.length)} of {fmt(R.inPlan.filter(Boolean).length)} mandal units in a seat{unassigned.length ? <b className="text-rose-700"> · {unassigned.length} not in any seat</b> : null}</p>
              <p>{changeList.length ? `${changeList.length} change(s) from the delivered plan` : 'No changes yet: this is the plan as delivered.'}</p>
            </div>
          </aside>

          {/* ---------------- map */}
          <section className={cx('relative order-1 h-[68vh] min-h-[380px] lg:order-none lg:h-auto')}>
            <EditMap units={unitsFc} acLines={acLines} pcLines={pcLines} activeLines={activeLines} pcSelLines={pcSelLines} mandalLines={mandalLines} districtLines={districtLines} names={names} labels={labels} pcLabels={pcLabels}
              bbox={geo.bbox} focus={focus} activeSeat={active} selectedUnit={unitSel} raised={sel} pcPicked={pcSel !== null} flat={doc.pcs.length < 2} isolating={isolating} focusUnits={isoLines ? focusUnits : null} villageKey={`edit-${plan.ds}`} villageShapes={villageShapes}
              look={mapLook} onLook={(l) => setLook({ ...l, others: look.others })} onLevel={setLevel} padRight={showView ? 300 : 0}
              describe={describe} onStrokeStart={onStrokeStart} onUnit={onUnit} onStrokeEnd={onStrokeEnd} onPick={(i) => pickUnit(i)} />
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
              <label className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200">Colour by
                <select value={view.color} onChange={(e) => setView({ ...view, color: e.target.value as ColorMode })} className="rounded bg-transparent font-normal" data-testid="edit-color">
                  {COLOR_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <button onClick={wholePlan} className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200" title="Show the whole plan" data-testid="edit-whole"><Crosshair className="h-3.5 w-3.5" />{plan.ds === 'state' ? 'Whole Telangana' : 'Whole plan'}</button>
            </div>
            {showView ? (
              <div className="absolute bottom-3 left-3 top-12 z-20" data-testid="colour-panel">
                <LookPanel look={look} onChange={setLook} onClose={() => setShowView(false)} testid="edit-look" extra={
                  <>
                    <p className="pt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500">Your colour for each PC</p>
                    <p className="text-[10.5px] text-ink-500">Its ACs get shades of it. Pick one AC's own colour in the AC tab. Saved with the plan.</p>
                    <div className="mt-1 max-h-[220px] space-y-0.5 overflow-y-auto pr-1">
                      {doc.pcs.map((p) => (
                        <label key={p.no} className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-ink-50">
                          <input type="color" value={pcBase(doc, p.no, order)} onChange={(e) => liveColor(setPcColor(docRef.current, p.no, e.target.value))} className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0" data-testid="pc-color" />
                          <span className="min-w-0 flex-1 truncate">PC {p.no}. {p.name}</span>
                        </label>
                      ))}
                    </div>
                    <button onClick={() => apply(clearColors(doc))} disabled={!doc.colors} className="mt-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-40">Back to default PC colours</button>
                    <Legend mode={view.color} />
                  </>
                } />
              </div>
            ) : null}
          </section>

          {/* ---------------- details */}
          <aside className="order-2 flex h-[75vh] min-h-[420px] flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100 lg:order-none lg:h-auto lg:min-h-0" data-testid="edit-details">
            <div className="flex gap-0.5 border-b border-ink-100 p-1.5">
              {([['seat', 'Assembly (AC)'], ['pc', 'Parliament (PC)'], ['plan', 'Whole plan'], ['changes', `Changes${changeList.length ? ` (${changeList.length})` : ''}`]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setTab(v)} className={cx('flex-1 rounded-lg px-1 py-1.5 text-[11px] font-bold', tab === v ? 'bg-ink-950 text-white' : 'text-ink-600 hover:bg-ink-50')} data-testid={`edit-tab-${v}`}>{l}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 text-[12px]">
              {tab === 'seat' ? (
                <SeatTab ctx={ctx} plan={plan} doc={doc} R={R} B={B} k={sel ?? (unitSel !== null && own[unitSel] >= 0 ? own[unitSel] : null)} unit={unitSel} palette={palette} active={active}
                  seatName={seatName} pcName={pcName} onApply={apply} onLiveColor={liveColor} onEdit={(k) => (k === null ? setMode('select') : startEdit(k))} onZoom={(k) => zoomTo(R.E[k].u, `z${k}`)} onUnit={(i) => pickUnit(i, true)} />
              ) : tab === 'pc' ? (
                <PcTab order={order} doc={doc} R={R} B={B} pc={pcSel ?? (sel !== null ? doc.acs[sel].pc : null)} plan={plan} palette={palette} active={sel} seatName={seatName} onApply={apply} onLiveColor={liveColor} onSeat={(k) => pickSeat(k)} />
              ) : tab === 'plan' ? (
                <PlanTab ctx={ctx} doc={doc} R={R} plan={plan} palette={palette} shade={look.shade} order={order} seatName={seatName} problems={problems} onSeat={(k) => pickSeat(k)} onPc={(n) => pickPc(n)} onUnit={(i) => pickUnit(i, true)} />
              ) : (
                <div data-testid="edit-changes">
                  {changeList.length ? (
                    <>
                      <ul className="space-y-0.5">{changeList.map((c, i) => <li key={i} className="rounded bg-ink-50 px-2 py-1">{c}</li>)}</ul>
                      <button onClick={() => { if (window.confirm('Go back to the plan as delivered? (You can undo this.)')) apply(fresh(plan, ctx)) }} className="mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50" data-testid="edit-reset"><RotateCcw className="h-4 w-4" />Back to the delivered plan</button>
                    </>
                  ) : <p className="text-ink-500">No changes yet. The map shows the plan as delivered.</p>}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
      <p className="px-1 text-[11px] text-ink-500">
        Data: Census 2011 on the model's mandal units (as delivered). Muslim % is an estimate where shown. "One piece" uses mandal border contacts. Reservation "by the rule": {plan.rule.sc === 'district_quota' ? 'ST = the 16 ACs with the highest ST % statewide; SC = each district\'s share to its highest-SC % ACs; Parliament: 2 highest ST % are ST, then 4 highest SC % are SC' : plan.rule.st ? 'ST 2 (3rd possible), SC 2 (3rd possible), SC ACs should not touch; PC 1 general, PC 2 possibly SC' : 'the highest-SC % AC is SC'}. Your edits are kept in this browser; save a version or a file to keep copies.
      </p>
      {dialog === 'versions' ? <VersionsDialog plans={loaded.data.plans} onClose={closeDialog} onOpen={(v) => { setDialog(null); setNotice(`Opened version "${v.name}".`); onOpen(v.doc) }} onExport={(v) => download(`${v.code}-${v.name.replace(/[^a-z0-9]+/gi, '-')}.json`, exportJson(v.doc, v.name))} /> : null}
      {dialog === 'pdf' ? <PdfDialog busy={busy} pc={pcSel} pcLabel={pcSel ? `${pcSel}. ${pcName(pcSel)}` : ''} onClose={closeDialog} onDownload={pdf} /> : null}
    </div>
  )
}

function Legend({ mode }: { mode: ColorMode }) {
  const item = (c: string, l: string) => <span key={l} className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm ring-1 ring-black/10" style={{ background: c }} />{l}</span>
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-ink-100 pt-1.5 text-[11px] text-ink-600">
      {mode === 'res' ? [item(RES_COLOR.ST, 'ST'), item(RES_COLOR.SC, 'SC'), item(RES_COLOR.GEN, 'General')] : mode === 'check' ? [item('#86efac', 'Within ±10%'), item('#fca5a5', 'Outside ±10%'), item('#fdba74', 'Not in one piece')] : null}
      {item('#ffffff', 'Not in any seat')}
      <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-ink-950" />Assembly (AC) line</span>
      <span className="flex items-center gap-1"><i className="h-1 w-4 bg-black" />Selected PC</span>
      <span className="flex items-center gap-1"><i className="h-1 w-4 bg-amber-500" />Selected AC</span>
      <span className="flex items-center gap-1"><i className="h-1 w-4 bg-rose-600" />Parliament (PC) line</span>
      <span className="flex items-center gap-1"><i className="h-px w-4 bg-blue-600" />Mandal line</span>
    </div>
  )
}

function MandalFinder({ ctx, own, inPlan, seatName, active, onPick, onAdd }: { ctx: Ctx; own: Int32Array; inPlan: boolean[]; seatName: (k: number) => string; active: number | null; onPick: (i: number) => void; onAdd: (i: number) => void }) {
  const [q, setQ] = useState('')
  const U = ctx.ds.units
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (s.length < 2) return []
    return U.map((u, i) => ({ u, i })).filter(({ u, i }) => inPlan[i] && (u.n.toLowerCase().includes(s) || u.d.toLowerCase().startsWith(s))).slice(0, 14)
  }, [q, U, inPlan])
  return (
    <div className="relative">
      <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold-300">Mandal</span>
      <div className="mt-0.5 flex items-center gap-1 rounded-lg bg-white px-2 text-ink-900"><Search className="h-4 w-4 text-ink-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a mandal or district" aria-label="Search a mandal or district" className="w-full bg-transparent py-2 text-[13px] outline-none" data-testid="pick-mandal" />
        {q ? <button onClick={() => setQ('')} className="text-ink-400"><X className="h-3.5 w-3.5" /></button> : null}
      </div>
      {hits.length ? (
        <ul className="absolute left-0 right-0 z-40 mt-1 max-h-[300px] overflow-y-auto rounded-xl bg-white p-1 text-[12px] text-ink-900 shadow-lift ring-1 ring-ink-200" data-testid="mandal-hits">
          {hits.map(({ u, i }) => (
            <li key={i} className="flex items-center gap-1 rounded-lg px-1.5 py-1 hover:bg-ink-50">
              <button onClick={() => { onPick(i); setQ('') }} className="min-w-0 flex-1 text-left">
                <span className="block truncate font-semibold">{u.n}</span>
                <span className="block truncate text-[10.5px] text-ink-500">{u.d} · {own[i] >= 0 ? `AC ${seatName(own[i])}` : 'not in any seat'}</span>
              </button>
              {active !== null && own[i] !== active ? <button onClick={() => { onAdd(i); setQ('') }} className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-900 hover:bg-amber-200" data-testid="mandal-add">Add to AC {seatName(active).split('.')[0]}</button> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

const Stat = ({ k, v, tone }: { k: string; v: ReactNode; tone?: 'good' | 'bad' }) => (
  <div className="rounded-lg bg-ink-50 px-2 py-1.5"><p className="text-[10px] text-ink-500">{k}</p><p className={cx('font-display text-[14px] font-extrabold tabular-nums', tone === 'good' ? 'text-emerald-700' : tone === 'bad' ? 'text-rose-700' : 'text-ink-950')}>{v}</p></div>
)

function NameInput({ value, onCommit, testid }: { value: string; onCommit: (v: string) => void; testid?: string }) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const done = () => { const t = v.trim(); if (t && t !== value) onCommit(t.slice(0, 80)); else setV(value) }
  return <input value={v} onChange={(e) => setV(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} className="w-full rounded-lg px-2 py-1.5 font-semibold ring-1 ring-ink-200" data-testid={testid} />
}

function SeatTab({ ctx, plan, doc, R, B, k, unit, palette, active, seatName, pcName, onApply, onLiveColor, onEdit, onZoom, onUnit }: {
  ctx: Ctx; plan: PPlan; doc: Doc; R: Result; B: Result; k: number | null; unit: number | null; palette: string[]; active: number | null
  seatName: (k: number) => string; pcName: (n: number) => string; onApply: (d: Doc) => void; onLiveColor: (d: Doc) => void; onEdit: (k: number | null) => void; onZoom: (k: number) => void; onUnit: (i: number) => void
}) {
  const U = ctx.ds.units
  const unitCard = unit !== null ? (() => {
    const u = U[unit], cur = doc.own[unit], near = new Set(ctx.ds.nb[unit].map((j) => doc.own[j]).filter((x) => x >= 0 && x !== cur))
    const others = doc.acs.map((_, j) => j).filter((j) => j !== cur).sort((a, b) => Number(near.has(b)) - Number(near.has(a)) || plan.acs[a].no - plan.acs[b].no)
    return (
      <div className="mb-3 rounded-xl bg-sky-50 p-2.5 ring-1 ring-sky-200" data-testid="unit-card">
        <p className="font-display text-[14px] font-extrabold text-ink-950">{u.n}</p>
        <p className="text-ink-600">{u.d} · population {fmt(u.p)} · SC {f1((u.sc / Math.max(u.p, 1)) * 100)}% · ST {f1((u.st / Math.max(u.p, 1)) * 100)}%{u.mu != null ? ` · Muslim ${f1((u.mu / Math.max(u.p, 1)) * 100)}%` : ''}</p>
        <p className="mt-0.5">Now in: <b>{cur >= 0 ? seatName(cur) : 'no seat'}</b>{cur !== ctx.orig[unit] ? <span className="text-ink-500"> (delivered: {ctx.orig[unit] >= 0 ? seatName(ctx.orig[unit]) : 'no seat'})</span> : null}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <select value="" onChange={(e) => { if (e.target.value !== '') onApply(moveUnits(doc, [unit], +e.target.value)) }} className="max-w-[230px] rounded-lg bg-white px-1.5 py-1 ring-1 ring-ink-200" data-testid="unit-move">
            <option value="">Move to AC…</option>
            {others.map((j) => <option key={j} value={j}>{seatName(j)}{near.has(j) ? ' (touching)' : ''}</option>)}
          </select>
          {cur >= 0 ? <button onClick={() => onApply(moveUnits(doc, [unit], -1))} className="rounded-lg bg-white px-2 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">Take out</button> : null}
          {cur !== ctx.orig[unit] ? <button onClick={() => onApply(moveUnits(doc, [unit], ctx.orig[unit]))} className="rounded-lg bg-white px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50">Put back</button> : null}
        </div>
      </div>
    )
  })() : null
  if (k === null) return <>{unitCard}<p className="text-ink-500">Choose an Assembly (AC) seat in the bar above the map, or click a seat on the map, to see its figures here.</p></>
  const s = R.E[k], b = B.E[k], a = doc.acs[k], meta = plan.acs[k]
  const rest = 100 - s.scp - s.stp - (ctx.ds.muslim ? s.mup : 0)
  const ds = Object.entries(s.ds).sort((x, y) => y[1] - x[1])
  return (
    <div className="space-y-2.5" data-testid="seat-tab">
      {unitCard}
      <div className="flex items-center gap-2">
        <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-black/15" style={{ background: palette[k] }} title="Choose this AC's colour">
          <input type="color" value={palette[k].slice(0, 7)} onChange={(e) => onLiveColor(setAcColor(doc, k, e.target.value))} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" data-testid="ac-color" />
        </label>
        <div className="min-w-0"><p className="font-display text-[15px] font-extrabold leading-tight">AC {meta.no}. {a.name}</p><p className="truncate text-[10.5px] text-ink-500">Assembly seat · PC {a.pc}. {pcName(a.pc)} · home district {meta.d}</p></div>
        <div className="ml-auto flex shrink-0 gap-1">
          <button onClick={() => onZoom(k)} className="rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50">Zoom</button>
          {active === k ? <button onClick={() => onEdit(null)} className="rounded-lg bg-amber-100 px-2 py-1 font-bold text-amber-900 ring-1 ring-amber-300" data-testid="seat-stop">Stop editing</button>
            : <button onClick={() => onEdit(k)} className="rounded-lg bg-ink-950 px-2 py-1 font-bold text-white" data-testid="seat-edit">Edit this AC</button>}
        </div>
      </div>
      {doc.colors?.ac?.[k] ? <p className="-mt-1 text-[11px] text-ink-500">Your own colour for this AC. <button onClick={() => onApply(setAcColor(doc, k, null))} className="font-semibold underline" data-testid="ac-color-reset">Use the PC's shade again</button></p> : <p className="-mt-1 text-[11px] text-ink-500">Tap the colour square to choose this AC's own colour.</p>}
      <label className="block"><span className="text-[10.5px] text-ink-500">Name</span><NameInput value={a.name} onCommit={(v) => onApply(renameSeat(doc, k, v))} testid="seat-name" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span className="text-[10.5px] text-ink-500">Parliament (PC)</span>
          <select value={a.pc} onChange={(e) => onApply(seatToPc(doc, k, +e.target.value))} className="w-full rounded-lg bg-white px-1.5 py-1.5 ring-1 ring-ink-200" data-testid="seat-pc">
            {doc.pcs.map((p) => <option key={p.no} value={p.no}>{p.no}. {pcName(p.no)}</option>)}
          </select>
        </label>
        <label className="block"><span className="text-[10.5px] text-ink-500">Reservation</span>
          <select value={a.res ?? ''} onChange={(e) => onApply(seatRes(doc, k, (e.target.value || null) as Res | null))} className="w-full rounded-lg bg-white px-1.5 py-1.5 ring-1 ring-ink-200" data-testid="seat-res">
            {RES_OPTS.map(([v, l]) => <option key={v} value={v}>{v ? l : `${l}: ${resWord(R.auto[k])}`}</option>)}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        <Stat k="Population" v={fmt(s.p)} />
        <Stat k="vs average" v={<>{sg(s.dev)}% {s.ok ? <Check className="inline h-3.5 w-3.5" /> : '✗'}</>} tone={s.ok ? 'good' : 'bad'} />
        <Stat k="Reservation" v={<>{resWord(s.res)}{s.maybe ? <span className="text-[10.5px] font-semibold text-ink-500"> ({s.maybe}?)</span> : null}{!a.res && s.margin !== null ? <Margin m={s.margin} res={s.res} /> : null}</>} />
        <Stat k="SC %" v={<>{f1(s.scp)}<span className="text-[10px] font-semibold text-ink-500"> #{s.scRank}</span></>} />
        <Stat k="ST %" v={<>{f1(s.stp)}<span className="text-[10px] font-semibold text-ink-500"> #{s.stRank}</span></>} />
        {ctx.ds.muslim ? <Stat k="Muslim % (est.)" v={f1(s.mup)} /> : <Stat k="Mandal units" v={s.u.length} />}
        <Stat k="Rest (OBC+OC) %" v={f1(rest)} />
        <Stat k="One piece" v={s.one ? 'Yes' : 'No'} tone={s.one ? 'good' : 'bad'} />
        <Stat k="Districts" v={ds.length} tone={ds.length > 1 ? 'bad' : undefined} />
      </div>
      {s.scTouch ? <p className="rounded-lg bg-rose-50 px-2 py-1 text-rose-800">This SC seat touches another SC seat.</p> : null}
      {s.basar ? <p className="rounded-lg bg-rose-50 px-2 py-1 text-rose-800">Basar is not with Mudhole.</p> : null}
      {s.p !== b.p || s.res !== b.res ? <p className="text-[11px] text-ink-500">Delivered plan: population {fmt(b.p)} ({sg(b.dev)}%), {resWord(b.res)}{b.maybe ? ` (${b.maybe} possible)` : ''}.</p> : null}
      {ds.length > 1 ? <p className="text-[11px] text-ink-600">Districts: {ds.map(([d, p]) => `${d} ${fmt(p)}`).join(' · ')}</p> : null}
      <div>
        <p className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Mandals ({s.u.length})</p>
        <table className="w-full text-[11.5px]" data-testid="seat-mandals">
          <tbody>
            {[...s.u].sort((x, y) => U[y].p - U[x].p).map((i) => (
              <tr key={i} className="border-b border-ink-100">
                <td className="py-0.5"><button onClick={() => onUnit(i)} className="text-left hover:underline">{U[i].n}</button>{ctx.orig[i] !== k ? <span className="ml-1 rounded bg-orange-100 px-1 text-[10px] font-bold text-orange-800">added</span> : null}</td>
                <td className="text-right tabular-nums">{fmt(U[i].p)}</td>
                <td className="w-7 text-right"><button onClick={() => onApply(moveUnits(doc, [i], -1))} title="Take out of this AC" className="rounded p-0.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"><X className="h-3.5 w-3.5" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {(() => { const gone = B.E[k].u.filter((i) => doc.own[i] !== k); return gone.length ? <p className="mt-1 text-[11px] text-ink-500">Moved out: {gone.map((i) => U[i].n).join(', ')}</p> : null })()}
      </div>
    </div>
  )
}

function PcTab({ doc, R, B, pc, plan, palette, order, active, seatName, onApply, onLiveColor, onSeat }: {
  doc: Doc; R: Result; B: Result; pc: number | null; plan: PPlan; palette: string[]; order: number[] | null; active: number | null; seatName: (k: number) => string; onApply: (d: Doc) => void; onLiveColor: (d: Doc) => void; onSeat: (k: number) => void
}) {
  if (pc === null) return <p className="text-ink-500">Choose a Parliament (PC) seat in the bar above the map to see its figures here.</p>
  const st = R.PR[pc], b = B.PR[pc], meta = doc.pcs.find((p) => p.no === pc)!
  return (
    <div className="space-y-2.5" data-testid="pc-tab">
      <div className="flex items-center gap-2">
        <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-black/15" style={{ background: pcBase(doc, pc, order) }} title="Choose this PC's colour">
          <input type="color" value={pcBase(doc, pc, order)} onChange={(e) => onLiveColor(setPcColor(doc, pc, e.target.value))} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" data-testid="pc-tab-color" />
        </label>
        <span className="font-display text-[15px] font-extrabold">PC {pc}. {meta.name}</span>{st.note ? <span className="rounded bg-ink-100 px-1.5 text-[10.5px] font-semibold">{st.note}</span> : null}
      </div>
      <p className="-mt-1 text-[11px] text-ink-500">Parliament seat. Tap the colour square to choose its colour; its ACs get shades of it.{doc.colors?.pc?.[pc] ? <> <button onClick={() => onApply(setPcColor(doc, pc, null))} className="font-semibold underline">Default colour</button></> : null}</p>
      <label className="block"><span className="text-[10.5px] text-ink-500">Name</span><NameInput value={meta.name} onCommit={(v) => onApply(renamePc(doc, pc, v))} testid="pc-name" /></label>
      <label className="block"><span className="text-[10.5px] text-ink-500">Reservation</span>
        <select value={meta.res ?? ''} onChange={(e) => onApply(pcResChoice(doc, pc, (e.target.value || null) as Res | null))} className="w-full rounded-lg bg-white px-1.5 py-1.5 ring-1 ring-ink-200" data-testid="pc-res">
          {RES_OPTS.map(([v, l]) => <option key={v} value={v}>{v ? l : `${l}: ${resWord(st.auto)}`}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-1.5">
        <Stat k="Population" v={fmt(st.p)} />
        <Stat k="vs PC average" v={`${sg(st.dev)}%`} />
        <Stat k="Reservation" v={<>{resWord(st.res)}{!meta.res && st.margin != null ? <Margin m={st.margin} res={st.res} /> : null}</>} />
        <Stat k="SC %" v={<>{f1(st.scp)}{st.scRank ? <span className="text-[10px] font-semibold text-ink-500"> #{st.scRank}</span> : null}</>} />
        <Stat k="ST %" v={<>{f1(st.stp)}{st.stRank ? <span className="text-[10px] font-semibold text-ink-500"> #{st.stRank}</span> : null}</>} />
        <Stat k="One piece" v={st.one ? 'Yes' : 'No'} tone={st.one ? 'good' : 'bad'} />
      </div>
      {b && (b.p !== st.p || b.res !== st.res) ? <p className="text-[11px] text-ink-500">Delivered plan: population {fmt(b.p)}, {resWord(b.res)}.</p> : null}
      <table className="w-full text-[11.5px]" data-testid="pc-seats">
        <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">AC</th><th className="text-right">Population</th><th className="text-right">Dev.</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
        <tbody>{st.acs.map((k) => { const s = R.E[k]; return (
          <tr key={k} onClick={() => onSeat(k)} className={cx('cursor-pointer border-b border-ink-100', active === k ? 'bg-amber-50' : 'hover:bg-ink-50')}>
            <td className="py-1"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: palette[k] }} />{seatName(k)}{!s.one ? ' ⚠' : ''}</td>
            <td className="text-right tabular-nums">{fmt(s.p)}</td>
            <td className={cx('text-right tabular-nums', s.ok ? 'text-emerald-700' : 'font-bold text-rose-700')}>{sg(s.dev)}</td>
            <td className="text-right tabular-nums">{f1(s.scp)}</td><td className="text-right tabular-nums">{f1(s.stp)}</td>
            <td className="pl-1">{s.res === 'GEN' ? 'Gen' : s.res}</td>
          </tr>) })}</tbody>
      </table>
      <p className="text-[11px] text-ink-500">To move a whole AC to another PC, open the AC and change its "Parliament (PC)". {plan.pcs.length > 2 ? `PC average: ${fmt(R.total / plan.pcs.length)}.` : ''}</p>
    </div>
  )
}

function PlanTab({ ctx, doc, R, plan, palette, shade, order, seatName, problems, onSeat, onPc, onUnit }: {
  ctx: Ctx; doc: Doc; R: Result; plan: PPlan; palette: string[]; shade: Shade; order: number[] | null; seatName: (k: number) => string; problems: number; onSeat: (k: number) => void; onPc: (n: number) => void; onUnit: (i: number) => void
}) {
  const [onlyBad, setOnlyBad] = useState(false)
  const E = R.E, U = ctx.ds.units
  const out = E.filter((s) => !s.ok), broken = E.filter((s) => !s.one), touch = E.filter((s) => s.scTouch), basar = E.filter((s) => s.basar)
  const cnt = (r: Res) => E.filter((s) => s.res === r).length
  const pcs = Object.values(R.PR)
  const rows = E.map((s, k) => ({ s, k })).filter(({ s }) => !onlyBad || !s.ok || !s.one)
  return (
    <div className="space-y-3" data-testid="plan-tab">
      <div className="grid grid-cols-3 gap-1.5">
        <Stat k="Assembly (AC)" v={E.length} />
        <Stat k="Parliament (PC)" v={plan.pcs.length} />
        <Stat k="Population" v={fmt(R.total)} />
        <Stat k="Within ±10%" v={`${E.length - out.length} / ${E.length}`} tone={out.length ? 'bad' : 'good'} />
        <Stat k="In one piece" v={`${E.length - broken.length} / ${E.length}`} tone={broken.length ? 'bad' : 'good'} />
        <Stat k="Mandals not in a seat" v={R.unassigned.length} tone={R.unassigned.length ? 'bad' : 'good'} />
        <Stat k="ST / SC ACs" v={`${cnt('ST')} / ${cnt('SC')}`} />
        <Stat k="ST / SC PCs" v={`${pcs.filter((p) => p.res === 'ST').length} / ${pcs.filter((p) => p.res === 'SC').length}`} />
        <Stat k="Seats to check" v={problems} tone={problems ? 'bad' : 'good'} />
      </div>
      {out.length || broken.length || R.unassigned.length || touch.length || basar.length ? (
        <div className="space-y-1 rounded-xl bg-rose-50 p-2 text-[11.5px] text-rose-900 ring-1 ring-rose-200" data-testid="plan-problems">
          <p className="font-bold">To check</p>
          {out.length ? <p>Outside ±10%: {out.map((s) => <button key={s.k} onClick={() => onSeat(s.k)} className="mr-1 underline">{seatName(s.k)} ({sg(s.dev)}%)</button>)}</p> : null}
          {broken.length ? <p>Not in one piece: {broken.map((s) => <button key={s.k} onClick={() => onSeat(s.k)} className="mr-1 underline">{seatName(s.k)}</button>)}</p> : null}
          {R.unassigned.length ? <p>Not in any seat: {R.unassigned.map((i) => <button key={i} onClick={() => onUnit(i)} className="mr-1 underline">{U[i].n}</button>)}</p> : null}
          {touch.length ? <p>SC seats touching: {touch.map((s) => seatName(s.k)).join(', ')}</p> : null}
          {basar.length ? <p>Basar is not with Mudhole.</p> : null}
        </div>
      ) : <p className="rounded-xl bg-emerald-50 p-2 text-[11.5px] text-emerald-900 ring-1 ring-emerald-200">Every seat is within ±10%, in one piece, and every mandal is in a seat.</p>}
      {plan.pcs.length > 1 ? (
        <div>
          <p className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Parliament (PC) seats</p>
          <table className="w-full text-[11.5px]" data-testid="plan-pcs">
            <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">PC</th><th className="text-right">ACs</th><th className="text-right">Population</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
            <tbody>{pcs.map((p) => (
              <tr key={p.no} onClick={() => onPc(p.no)} className="cursor-pointer border-b border-ink-100 hover:bg-ink-50">
                <td className="py-1"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: pcColor(doc, p.no, shade, order) }} />{p.no}. {doc.pcs.find((x) => x.no === p.no)?.name}{!p.one ? ' ⚠' : ''}</td>
                <td className="text-right tabular-nums">{p.acs.length}</td><td className="text-right tabular-nums">{fmt(p.p)}</td>
                <td className="text-right tabular-nums">{f1(p.scp)}</td><td className="text-right tabular-nums">{f1(p.stp)}</td>
                <td className="pl-1">{p.res === 'GEN' ? 'Gen' : p.res}</td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : null}
      <div>
        <div className="mb-1 flex items-center gap-2"><p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Assembly (AC) seats</p>
          <label className="ml-auto flex items-center gap-1 text-[11px]"><input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} />only seats to check</label></div>
        <table className="w-full text-[11.5px]" data-testid="plan-acs">
          <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">AC</th><th className="text-right">PC</th><th className="text-right">Population</th><th className="text-right">Dev.</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
          <tbody>{rows.map(({ s, k }) => (
            <tr key={k} onClick={() => onSeat(k)} className="cursor-pointer border-b border-ink-100 hover:bg-ink-50">
              <td className="py-0.5"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: palette[k] }} />{seatName(k)}{!s.one ? ' ⚠' : ''}</td>
              <td className="text-right tabular-nums">{doc.acs[k].pc}</td>
              <td className="text-right tabular-nums">{fmt(s.p)}</td>
              <td className={cx('text-right tabular-nums', s.ok ? 'text-emerald-700' : 'font-bold text-rose-700')}>{sg(s.dev)}</td>
              <td className="text-right tabular-nums">{f1(s.scp)}</td><td className="text-right tabular-nums">{f1(s.stp)}</td>
              <td className="pl-1">{s.res === 'GEN' ? 'Gen' : s.res}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  )
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    window.addEventListener('keydown', f, true)
    return () => window.removeEventListener('keydown', f, true)
  }, [onClose])
}
function VersionsDialog({ plans, onClose, onOpen, onExport }: { plans: PPlan[]; onClose: () => void; onOpen: (v: Version) => void; onExport: (v: Version) => void }) {
  const [list, setList] = useState(listVersions)
  useEscape(onClose)
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink-950/40 p-4" onClick={onClose}>
      <div className="w-full max-w-[560px] rounded-2xl bg-white p-4 text-[12.5px] shadow-lift" onClick={(e) => e.stopPropagation()} data-testid="versions-dialog">
        <div className="mb-2 flex items-center"><h3 className="font-display text-[16px] font-extrabold">My versions</h3><button onClick={onClose} className="ml-auto rounded p-1 hover:bg-ink-100" data-testid="versions-close"><X className="h-4 w-4" /></button></div>
        {list.length ? (
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto">
            {list.map((v) => (
              <li key={v.id} className="flex items-center gap-2 rounded-xl bg-ink-50 px-2.5 py-1.5">
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{v.name}</p><p className="text-[11px] text-ink-500">{v.code} · {plans.find((p) => p.code === v.code)?.title ?? ''} · saved {new Date(v.saved).toLocaleString('en-IN')}</p></div>
                <button onClick={() => onOpen(v)} className="rounded-lg bg-ink-950 px-2 py-1 font-bold text-white" data-testid="version-open">Open</button>
                <button onClick={() => onExport(v)} className="rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200">File</button>
                <button onClick={() => { if (window.confirm(`Delete "${v.name}" from this browser?`)) { deleteVersion(v.id); setList(listVersions()) } }} className="rounded-lg p-1 text-ink-400 hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        ) : <p className="text-ink-500">No saved versions yet. Use "Save version" to keep a copy of your edits under a name.</p>}
        <p className="mt-2 text-[11px] text-ink-500">Versions are kept in this browser. Use "File" to keep a copy elsewhere or share it; open it again with "Open file".</p>
      </div>
    </div>
  )
}

function PdfDialog({ busy, pc, pcLabel, onClose, onDownload }: { busy: boolean; pc: number | null; pcLabel: string; onClose: () => void; onDownload: (o: { scope: 'plan' | 'pc'; mandals: boolean; names: boolean }) => void }) {
  const [scope, setScope] = useState<'plan' | 'pc'>(pc ? 'pc' : 'plan')
  const [mandals, setMandals] = useState(true)
  const [names, setNames] = useState(true)
  useEscape(onClose)
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink-950/40 p-4" onClick={onClose}>
      <div className="w-full max-w-[440px] rounded-2xl bg-white p-4 text-[12.5px] shadow-lift" onClick={(e) => e.stopPropagation()} data-testid="edit-pdf-dialog">
        <div className="mb-2 flex items-center"><h3 className="font-display text-[16px] font-extrabold">Download PDF</h3><button onClick={onClose} className="ml-auto rounded p-1 hover:bg-ink-100"><X className="h-4 w-4" /></button></div>
        <label className="flex items-center gap-2"><input type="radio" checked={scope === 'plan'} onChange={() => setScope('plan')} />Whole plan</label>
        <label className={cx('flex items-center gap-2', !pc && 'opacity-40')}><input type="radio" disabled={!pc} checked={scope === 'pc'} onChange={() => setScope('pc')} />Only Parliament seat PC {pcLabel || '(choose one first)'}</label>
        <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} />Mandal names on the map</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={mandals} onChange={(e) => setMandals(e.target.checked)} />List the mandals of each seat</label>
        <p className="mt-2 text-[11px] text-ink-500">A4 landscape: the map as coloured now, then the Parliament (PC) and Assembly (AC) tables and your changes. Marked "Analysis model - not official boundaries".</p>
        <button onClick={() => onDownload({ scope, mandals, names })} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink-950 py-2 font-bold text-white disabled:opacity-50" data-testid="edit-pdf-go">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download</button>
      </div>
    </div>
  )
}

/** Points from changing reservation, amber when under 1 point. */
function Margin({ m, res }: { m: number; res: Res }) {
  return <span title={res === 'GEN' ? 'Points below the last reserved seat' : 'Points above the first seat that misses out'} className={m < 1 ? 'ml-1 rounded bg-amber-100 px-0.5 text-[10.5px] font-bold text-amber-800' : 'ml-1 text-[10.5px] font-semibold text-ink-500'}>{res === 'GEN' ? '' : '+'}{m.toFixed(1)} pts</span>
}
