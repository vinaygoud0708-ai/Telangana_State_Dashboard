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
  MousePointerClick, Paintbrush, Palette, PenTool, Redo2, RotateCcw, Save, Search, Trash2, Undo2, X,
} from 'lucide-react'
import type { FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson'
import { cx, fmt } from '../../lib/format'
import type { Ctx, PPlan, Res } from '../pcedit/logic'
import { EditMap, type FocusKind, type PcLabel, type SeatLabel } from './EditMap'
import { LookPanel } from '../LookPanel'
import type { Level, Look } from '../lod'
import { acColourOrder, areaOf, colourOrder, loadLook, saveLook } from '../lod'
import type { UnitGeo } from './geo'
import { boxOf, buildGeo, linesWhere, toLonLat, unitFeatures } from './geo'
import type { Doc, Loaded, Result, Shade, Version, VillageIndex } from './state'
import {
  changes, clearColors, ctxFor, deleteVersion, evalDoc, exportJson, fresh, listVersions, loadEditorData, loadWork, moveUnits, moveVillage, NO_PC, parseImport, pcBase, pcColor, pcEdge, pcResChoice,
  RES_COLOR, renamePc, renameSeat, resWord, saveVersion, saveWork, seatPalette, seatRes, seatToPc, setAcColor, setPcColor, villageSeat, villageMandal, moveVillageToMandal, mandalPops,
} from './state'
import { loadVillageIndex } from './villageIndex'
import { LiveCard, type LastMove } from './LiveCard'
import { ColourBar, LEVELS, type MoveLevel, type MoveWhat, type Swatch } from './ColourBar'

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

/** #/models/edit/<plan>[/<PC no>][/move]: "/move" opens straight in Move by colour */
const routeArgs = () => {
  const m = window.location.hash.match(/^#\/models\/(?:edit|pc)\/([^/?]+)(?:\/(\d+))?(\/move)?/)
  return { code: m ? decodeURIComponent(m[1]) : '', pc: m?.[2] ? +m[2] : null, move: !!m?.[3] }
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
  const [mode, setMode] = useState<'select' | 'edit'>(() => (args.current.move && args.current.code === plan.code ? 'edit' : 'select'))
  /** Move by colour: what a tap moves (mandals, villages, or whole ACs into a PC) */
  const [moveWhat, setMoveWhat] = useKept<MoveWhat>('edit.move', 'mandal', (v) => v === 'mandal' || v === 'village' || v === 'ac')
  /** Move by colour: the "No seat" / "No PC" colour (take out) */
  const [erase, setErase] = useState(false)
  /** Move by colour: the next tap on the map takes the colour of the seat there */
  const [picking, setPicking] = useState(false)
  /** Move by colour: list every AC, not only those of the PC in view and next to it */
  const [allSwatches, setAllSwatches] = useState(false)
  const [dragPaint, setDragPaint] = useKept<boolean>('edit.dragPaint', false)
  /** Move by colour, villages: into a seat (its colour) or into another mandal */
  const [villageInto, setVillageInto] = useKept<'seat' | 'mandal'>('edit.villageInto', 'seat', (v) => v === 'seat' || v === 'mandal')
  /** the mandal villages go into (villageInto 'mandal') */
  const [mandalTarget, setMandalTarget] = useState<number | null>(null)
  const [cardOn, setCardOn] = useKept<boolean>('edit.card', true)
  /** presentation: hide the seat lists beside the map */
  const [mapOnly, setMapOnly] = useKept<boolean>('edit.mapOnly', false)
  const [lastMove, setLastMove] = useState<LastMove | null>(null)
  const [show, setShow] = useKept<'all' | 'pc' | 'ac'>(`edit.${plan.code}.show`, 'all')
  const [unitSel, setUnitSel] = useState<number | null>(null)
  const [tab, setTab] = useKept<'seat' | 'pc' | 'plan' | 'changes'>(`edit.${plan.code}.tab`, () => (pcSel ? 'pc' : 'plan'))
  const [view, setView] = useState<View>(loadView)
  const [look, setLook] = useState<Look>(loadLook)
  useEffect(() => saveLook(look), [look])
  const [level, setLevel] = useState<Level>('state')
  /** what a tap moves now */
  const pick: MoveWhat = moveWhat === 'ac' && doc.pcs.length < 2 ? 'mandal' : moveWhat
  /** Move mode: the AC that mandals / villages go into, or the PC that whole ACs go into (the colour picked) */
  const active = mode === 'edit' && pick !== 'ac' ? sel : null
  const pcTarget = mode === 'edit' && pick === 'ac' ? pcSel : null
  // villages: their mandal unit and figures, loaded when villages are moved or about to be
  const [vin, setVin] = useState<VillageIndex | null>(null)
  const needVin = (mode === 'edit' && pick === 'village') || Object.keys(doc.vil ?? {}).length > 0 || Object.keys(doc.vmd ?? {}).length > 0
  const intoMandal = mode === 'edit' && pick === 'village' && villageInto === 'mandal'
  useEffect(() => {
    if (!needVin || vin) return
    let live = true
    loadVillageIndex(`edit-${plan.ds}`, () => geo.polys.map((polys, i) => ({ key: i, polys, box: geo.box[i] }))).then((v) => { if (live) setVin(v) }, () => { /* the map shows the error */ })
    return () => { live = false }
  }, [needVin, vin, plan.ds, geo])
  const vinRef = useRef(vin)
  vinRef.current = vin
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
  const strokeWhat = useRef<string[]>([])
  /** the seat the first thing of a stroke came from (its figures are shown when taking out) */
  const strokeFrom = useRef<number | null>(null)
  /** what a tap does: paint into ac (AC index, -1 = no seat) or pc (PC no, NO_PC = none); null = pick that seat first */
  const target = useRef({ pick, ac: erase ? -1 : active, pc: erase ? NO_PC : pcTarget, picking, mandal: null as number | null })
  target.current = { pick, ac: erase ? -1 : active, pc: erase ? NO_PC : pcTarget, picking, mandal: intoMandal ? (erase ? -1 : mandalTarget ?? -2) : null }

  // figures of a document, worked out once per document (the map, the lists and the last-move line share them)
  const evalCache = useRef<{ vin: VillageIndex | null; m: WeakMap<Doc, Result> }>({ vin: null, m: new WeakMap() })
  const evalOf = useCallback((d: Doc, v: VillageIndex | null) => {
    if (evalCache.current.vin !== v) evalCache.current = { vin: v, m: new WeakMap() }
    let r = evalCache.current.m.get(d)
    if (!r) { r = evalDoc(ctx, d, v); evalCache.current.m.set(d, r) }
    return r
  }, [ctx])
  const R: Result = useMemo(() => evalOf(doc, vin), [evalOf, doc, vin])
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
  // each AC its own deep colour: touching ACs and ACs of the same PC in the delivered plan get clearly different ones
  const acOrder = useMemo(() => {
    const pairs: Array<[number, number]> = []
    for (const pc of geo.pieces) { if (pc.j < 0) continue; const a = ctx.orig[pc.i], b = ctx.orig[pc.j]; if (a >= 0 && b >= 0 && a !== b) pairs.push([a, b]) }
    plan.acs.forEach((a, x) => plan.acs.forEach((b, y) => { if (x < y && a.pc === b.pc) pairs.push([x, y]) }))
    return acColourOrder(plan.acs.length, pairs)
  }, [plan, ctx, geo])
  const palette = useMemo(() => seatPalette(doc, look.shade, order, look.acColors, acOrder), [doc, look.shade, order, look.acColors, acOrder])
  const inPlan = R.inPlan
  const own = useMemo(() => Int32Array.from(doc.own), [doc.own])
  const pcOfSeat = (k: number) => (k < 0 ? -1 : doc.acs[k].pc)
  const pcOrNull = (no: number) => (no === NO_PC ? null : no)
  const seatNo = (k: number) => plan.acs[k].no
  const seatName = (k: number) => `${seatNo(k)}. ${doc.acs[k].name}`
  const pcName = (no: number) => doc.pcs.find((p) => p.no === no)?.name ?? `PC ${no}`
  const seatsOfPc = (no: number) => doc.acs.map((a, k) => (a.pc === no ? k : -1)).filter((k) => k >= 0)
  const changeList = useMemo(() => changes(ctx, doc, vin), [ctx, doc, vin])
  const mpop = useMemo(() => mandalPops(doc, vin, U), [doc, vin, U])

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
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'm') setMode((m) => (m === 'edit' ? 'select' : 'edit'))
    }
    const f = () => { if (!document.fullscreenElement) setFull(false) }
    window.addEventListener('keydown', k)
    document.addEventListener('fullscreenchange', f)
    return () => { window.removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', f) }
  }, [])

  /** the plan's own area (a plan of part of the state, such as ADBM, sits on the state map) */
  const planBox = useMemo(() => boxOf(geo, U.map((_, i) => i).filter((i) => ctx.orig[i] >= 0)) ?? geo.bbox, [geo, U, ctx])
  const zoomTo = useCallback((units: number[], key: string, kind: FocusKind = 'ac') => { const b = boxOf(geo, units); if (b) setFocus({ box: b, key: `${key}:${Date.now()}`, kind }) }, [geo])
  const wholePlan = () => { setShow('all'); setPcSel(null); setSel(null); setMode('select'); setFocus({ box: planBox, key: `all:${Date.now()}`, kind: 'plan' }) }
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
    setPcSel(pcOrNull(doc.acs[k].pc))
    if (show === 'all' && zoom && look.others !== 'show' && doc.pcs.length > 1) setShow('pc')
    setTab('seat')
    if (zoom) zoomTo(R.E[k].u.length ? R.E[k].u : seatsOfPc(doc.acs[k].pc).flatMap((j) => R.E[j].u), `ac${k}`)
  }
  /** look at a mandal; in Select mode this also selects its AC and PC */
  const pickUnit = (i: number | null, zoom = false) => {
    if (i !== null && !zoom && mode === 'select' && own[i] >= 0 && doc.acs[own[i]].pc !== NO_PC && pcSel === null && level === 'state' && look.byZoom && doc.pcs.length > 1) { pickPc(doc.acs[own[i]].pc); return }
    setUnitSel(i)
    if (i === null) return
    setTab('seat')
    if (mode === 'select' && own[i] >= 0) { setSel(own[i]); setPcSel(pcOrNull(doc.acs[own[i]].pc)) }
    if (zoom) { const b = geo.box[i]; const pad = 0.12; setFocus({ box: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], key: `u${i}:${Date.now()}`, kind: 'ac' }) }
  }
  /** Move mode; without a seat to fill yet, the first click on the map picks it */
  const startEdit = (k: number | null) => {
    setMode('edit')
    if (k === null) return
    setSel(k); setPcSel(pcOrNull(doc.acs[k].pc)); setTab('seat'); setErase(false); setPicking(false)
    if (pick === 'ac') setMoveWhat('mandal')
  }

  /** the Move buttons beside the map: PCs (whole ACs between PCs), ACs (mandals), Mandals (villages into another mandal), Villages (villages into another AC) */
  const moveLevel = (v: MoveLevel) => {
    setMode('edit'); setErase(false); setPicking(false)
    if (v === 'pcs') { setMoveWhat('ac'); setTab('pc') }
    else if (v === 'acs') { setMoveWhat('mandal'); setTab('seat') }
    else { setMoveWhat('village'); setVillageInto(v === 'mandals' ? 'mandal' : 'seat'); setTab('seat') }
  }
  // ---- editing (Move by colour): a tap or a drag stroke is one undo step; everything it touches takes the colour picked
  const onStrokeStart = useCallback(() => { strokeBase.current = docRef.current; strokeWhat.current = []; strokeFrom.current = null }, [])
  const live = (n: Doc) => { docRef.current = n; dispatch({ t: 'live', doc: n }) }
  /** take the colour of the seat under a tap (no colour picked yet, or "From map") */
  const takeColour = (T: typeof target.current, d: Doc, i: number) => {
    const k = d.own[i]
    strokeBase.current = null
    setPicking(false)
    if (T.pick === 'ac') {
      if (k >= 0 && d.acs[k].pc !== NO_PC) { setErase(false); setPcSel(d.acs[k].pc); setTab('pc') } else setNotice('This AC is not in any Parliament seat. Tap a PC colour in the bar under the map.')
      return
    }
    if (k >= 0) { setErase(false); setSel(k); setTab('seat') } else setNotice('This mandal is not in any seat. Tap a colour in the bar under the map.')
  }
  const onUnit = useCallback((i: number, vid: string | null) => {
    const T = target.current, d = docRef.current
    if (ctx.orig[i] < 0) return
    const what = strokeWhat.current
    if (T.pick === 'village' && T.mandal !== null) {
      // villages into another mandal: -2 = choose the mandal first (the one under the tap), -1 = back to their own mandal
      if (T.mandal === -2 || T.picking) { setMandalTarget(i); setPicking(false); setErase(false); strokeBase.current = null; return }
      const v = vid ? vinRef.current?.get(vid) : null
      if (!v) return
      const to = T.mandal === -1 ? v.home : T.mandal, cur = villageMandal(d, v)
      if (cur === to && d.vil?.[v.id] === undefined) return
      if (strokeFrom.current === null) strokeFrom.current = villageSeat(d, v)
      live(moveVillageToMandal(d, v, to)); what.push(`village ${v.n} into ${U[to].n} mandal`)
      return
    }
    if (T.picking) { takeColour(T, d, i); return }
    if (T.pick === 'ac') {
      const k = d.own[i]
      if (k < 0) return
      if (T.pc === null) { takeColour(T, d, i); return }
      if (d.acs[k].pc === T.pc) return
      if (strokeFrom.current === null) strokeFrom.current = d.acs[k].pc
      const name = `AC ${plan.acs[k].no}. ${d.acs[k].name}`
      live(seatToPc(d, k, T.pc))
      what.push(T.pc === NO_PC ? `${name} taken out of PC ${d.acs[k].pc}` : `${name} into PC ${T.pc}`)
      return
    }
    const k = T.ac
    if (k === null) { takeColour(T, d, i); return }
    const into = (x: number) => (x < 0 ? 'no seat' : `AC ${plan.acs[x].no}`)
    if (T.pick === 'village') {
      const v = vid ? vinRef.current?.get(vid) : null
      if (!v) return
      const cur = villageSeat(d, v)
      setUnitSel(i)
      if (cur === k) return
      if (strokeFrom.current === null) strokeFrom.current = cur
      live(moveVillage(d, v, k)); what.push(`village ${v.n} into ${into(k)}`)
      return
    }
    setUnitSel(i)
    if (d.own[i] === k) return
    if (strokeFrom.current === null) strokeFrom.current = d.own[i]
    live(moveUnits(d, [i], k)); what.push(`${U[i].n} into ${into(k)}`)
  }, [ctx, plan, U]) // eslint-disable-line react-hooks/exhaustive-deps
  const onStrokeEnd = useCallback(() => {
    const base = strokeBase.current
    strokeBase.current = null
    if (!base || base === docRef.current) return
    dispatch({ t: 'commit', base })
    const what = strokeWhat.current, T = target.current, from = strokeFrom.current
    // figures of the seat being filled (or, when taking out, the seat things left), before and after this tap / stroke
    const before = evalOf(base, vinRef.current), after = evalOf(docRef.current, vinRef.current)
    const pcNo = T.pc !== null && T.pc !== NO_PC ? T.pc : from !== null && from !== NO_PC ? from : null
    const mk = T.mandal !== null && T.mandal >= 0 ? docRef.current.own[T.mandal] : -1
    const acK = mk >= 0 ? mk : T.mandal === null && T.ac !== null && T.ac >= 0 ? T.ac : from !== null && from >= 0 ? from : null
    const fig = T.pick === 'ac'
      ? (pcNo !== null && before.PR[pcNo] && after.PR[pcNo] ? { label: `PC ${pcNo}`, b: before.PR[pcNo], a: after.PR[pcNo] } : null)
      : acK !== null ? { label: `AC ${plan.acs[acK].no}`, b: before.E[acK], a: after.E[acK] } : null
    setLastMove({
      text: what.length > 2 ? `${what.length} moves: ${what.slice(0, 2).join(', ')}…` : what.join(', '),
      seat: fig?.label ?? '', p0: fig?.b.p ?? 0, p1: fig?.a.p ?? 0, d0: fig?.b.dev ?? 0, d1: fig?.a.dev ?? 0,
    })
  }, [ctx, plan, evalOf])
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

  // ---- Move by colour: the map shows seat colours, the bar under the map lists them
  const selectBar = useRef<HTMLDivElement>(null)
  const mapBox = useRef<HTMLElement>(null)
  useEffect(() => {
    if (mode !== 'edit') { setErase(false); setPicking(false); return }
    if (view.color !== 'seat' && view.color !== 'pc') setView({ ...view, color: 'seat' })
    // bring the whole map (and the colour bar) into view: desktop from the seat bar down, phone the map itself
    if (!full) {
      const wide = window.innerWidth >= 1024
      const el = wide ? selectBar.current : mapBox.current
      const t = setTimeout(() => el?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
      return () => clearTimeout(t)
    }
  }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps
  /** ACs of a PC and the ACs touching them */
  const nearAcs = useMemo(() => {
    if (pcSel === null) return null
    const mine = new Set(seatsOfPc(pcSel)), out = new Set(mine)
    doc.own.forEach((k, i) => { if (k >= 0 && mine.has(k)) for (const j of ctx.ds.nb[i]) if (own[j] >= 0) out.add(own[j]) })
    return { mine, out }
  }, [pcSel, doc, ctx, own]) // eslint-disable-line react-hooks/exhaustive-deps
  const swatches = useMemo<Swatch[]>(() => {
    if (pick === 'ac') return doc.pcs.map((p) => {
      const st = R.PR[p.no]
      return { key: p.no, no: `PC ${p.no}`, name: p.name, color: pcColor(doc, p.no, look.shade, order), pop: st?.p ?? 0, dev: st?.dev ?? 0, extra: `${st?.acs.length ?? 0} ACs` }
    })
    const ks = doc.acs.map((_, k) => k).filter((k) => allSwatches || !nearAcs || nearAcs.out.has(k) || k === sel)
    if (nearAcs) ks.sort((a, b) => Number(nearAcs.mine.has(b)) - Number(nearAcs.mine.has(a)) || a - b)
    return ks.map((k) => ({ key: k, no: String(seatNo(k)), name: doc.acs[k].name, color: palette[k], pop: R.E[k].p, dev: R.E[k].dev, extra: doc.acs[k].pc === NO_PC ? 'no PC' : `PC ${doc.acs[k].pc}` }))
  }, [pick, doc, R, look.shade, order, allSwatches, nearAcs, sel, palette]) // eslint-disable-line react-hooks/exhaustive-deps
  const chooseBrush = (key: number) => {
    setErase(false); setPicking(false)
    if (pick === 'ac') { setPcSel(key); setTab('pc'); return }
    setSel(key); setTab('seat')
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
  const seatFill = useMemo(() => {
    const E = R.E
    return (k: number) => {
      if (k < 0) return themeLook().empty
      if (view.color === 'pc') return pcColor(doc, doc.acs[k].pc, look.shade, order)
      if (view.color === 'res') return RES_COLOR[E[k].res] + (E[k].res === 'GEN' ? '' : look.shade === 'dark' ? '' : 'b0')
      if (view.color === 'check') return !E[k].one ? '#fdba74' : E[k].ok ? '#86efac' : '#fca5a5'
      return palette[k]
    }
  }, [R, view.color, look.shade, doc, palette, order])
  const fills = useCallback((i: number) => seatFill(own[i]), [seatFill, own])
  const movedVillages = useMemo(() => ({
    ...Object.fromEntries(Object.entries(doc.vmd ?? {}).map(([id, m]) => [id, own[m] >= 0 ? seatFill(own[m]) : ''])),
    ...Object.fromEntries(Object.entries(doc.vil ?? {}).map(([id, k]) => [id, k >= 0 ? seatFill(k) : ''])),
  }), [doc.vil, doc.vmd, own, seatFill])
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
      if (pa <= 0 || (b >= 0 && pcOfSeat(own[b]) === pa)) continue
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
  const villageKeep = useCallback((g: number) => g >= 0 && ctx.orig[g] >= 0, [ctx])
  const villageShapes = useCallback(() => geo.polys.map((polys, i) => ({ key: i, polys, box: geo.box[i] })), [geo])

  const describe = (i: number, vid: string | null): ReactNode => {
    const u = U[i], k = own[i]
    if (mode === 'edit' && pick === 'village') {
      const v = vid ? vin?.get(vid) : null
      if (!v) return <p className="text-ink-600">{vin ? 'Zoom in and point at a village.' : 'Loading villages…'}</p>
      const cur = villageSeat(doc, v)
      return (
        <>
          <p className="font-display text-[13px] font-extrabold text-ink-950">{v.n}</p>
          <p className="text-ink-500">Village in {U[villageMandal(doc, v)].n} mandal{villageMandal(doc, v) !== v.home ? ` (moved from ${U[v.home].n})` : ''}</p>
          <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(v.p)} · SC {f1((v.sc / Math.max(v.p, 1)) * 100)}% · ST {f1((v.st / Math.max(v.p, 1)) * 100)}%</p>
          <p className="mt-0.5 text-ink-700">{cur >= 0 ? <>AC <b>{seatName(cur)}</b></> : <b className="text-rose-700">Not in any seat</b>}{doc.vil?.[v.id] !== undefined ? ' (moved)' : ''}</p>
          <p className="mt-1 text-[10.5px] font-semibold text-amber-700">{intoMandal ? (picking || mandalTarget === null ? `Tap: move villages into ${u.n} mandal` : erase ? (villageMandal(doc, v) === v.home ? 'Already in its own mandal' : `Tap: back to ${U[v.home].n} mandal`) : villageMandal(doc, v) === mandalTarget ? `Already in ${U[mandalTarget].n} mandal` : `Tap: move into ${U[mandalTarget].n} mandal`) : picking ? 'Tap: take this colour' : erase ? (cur < 0 ? 'Already in no seat' : 'Tap: take out of every seat') : active !== null ? (cur === active ? `Already in AC ${seatName(active)}` : `Tap: move into AC ${seatName(active)}`) : 'Tap: take this colour'}</p>
        </>
      )
    }
    const hintText = mode !== 'edit'
      ? (k >= 0 ? `Click: select AC ${seatName(k)}` : 'Click: look at this mandal')
      : pick === 'ac'
        ? (k < 0 ? 'Not in any AC' : picking || pcTarget === null ? `Tap: take the colour of PC ${doc.acs[k].pc}` : erase ? (doc.acs[k].pc === NO_PC ? 'Already in no PC' : `Tap: take AC ${seatName(k)} out of PC ${doc.acs[k].pc}`) : doc.acs[k].pc === pcTarget ? `Already in PC ${pcTarget}` : `Tap: move AC ${seatName(k)} into PC ${pcTarget}`)
        : picking || (active === null && !erase) ? (k >= 0 ? `Tap: take the colour of AC ${seatName(k)}` : '') : erase ? (k < 0 ? 'Already in no seat' : 'Tap: take out of every seat') : k === active ? `Already in AC ${seatName(active!)}` : `Tap: move into AC ${seatName(active!)}`
    return (
      <>
        <p className="font-display text-[13px] font-extrabold text-ink-950">{u.n}</p>
        <p className="text-ink-500">{u.d}{u.k === 'ward' ? ' · city ward' : ''}</p>
        <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(u.p)} · SC {f1((u.sc / Math.max(u.p, 1)) * 100)}% · ST {f1((u.st / Math.max(u.p, 1)) * 100)}%{u.mu != null ? ` · Muslim ${f1((u.mu / Math.max(u.p, 1)) * 100)}%` : ''}</p>
        <p className="mt-0.5 text-ink-700">{k >= 0 ? <>AC <b>{seatName(k)}</b> · {doc.acs[k].pc === NO_PC ? 'not in any PC' : <>PC {doc.acs[k].pc}. {pcName(doc.acs[k].pc)}</>}</> : <b className="text-rose-700">Not in any seat</b>}</p>
        <p className="mt-1 text-[10.5px] font-semibold text-amber-700">{hintText}</p>
      </>
    )
  }

  const lastText = lastMove && lastMove.text ? `Last: ${lastMove.text}${lastMove.seat ? ` · ${lastMove.seat}: ${fmt(lastMove.p0)} (${sg(lastMove.d0)}%) → ${fmt(lastMove.p1)} (${sg(lastMove.d1)}%)` : ''}` : ''
  const colourBar = (
    <ColourBar what={pick} canWholeAc={doc.pcs.length > 1} onLevel={moveLevel} into={villageInto}
      mandal={mandalTarget !== null ? { name: U[mandalTarget].n, seat: own[mandalTarget] >= 0 ? `AC ${seatName(own[mandalTarget])}` : 'no seat', color: own[mandalTarget] >= 0 ? seatFill(own[mandalTarget]) : '#94a3b8', pop: mpop.get(mandalTarget) ?? U[mandalTarget].p } : null}
      swatches={swatches} brush={pick === 'ac' ? pcTarget : active} erase={erase} picking={picking}
      onBrush={chooseBrush} onErase={() => { setErase(true); setPicking(false) }} onPickFromMap={() => setPicking(!picking)}
      more={pick !== 'ac' && nearAcs ? { shown: swatches.length, total: doc.acs.length, all: allSwatches, onAll: setAllSwatches } : null}
      dragPaint={dragPaint} onDragPaint={setDragPaint} last={lastText}
      canUndo={hist.past.length > 0} canRedo={hist.future.length > 0} onUndo={() => dispatch({ t: 'undo' })} onRedo={() => dispatch({ t: 'redo' })} onDone={() => setMode('select')}
      villagesReady={!!vin} villageZoom={level === 'village' || level === 'mandal'} />
  )

  // ---- actions
  const enterFull = () => { setFull(true); stage.current?.requestFullscreen?.().catch(() => {}) }
  // the map's size changes with presentation mode and "Map only": fit what is shown again, after the layout settles
  const refitSoon = () => setTimeout(() => {
    if (show === 'ac' && sel !== null) zoomTo(R.E[sel].u, `rf${sel}`)
    else if (show === 'pc' && pcSel !== null) zoomTo(seatsOfPc(pcSel).flatMap((k) => R.E[k].u), `rf${pcSel}`, 'pc')
    else setFocus({ box: planBox, key: `rf:${Date.now()}`, kind: 'plan' })
  }, 350)
  useEffect(() => { refitSoon() }, [full, mapOnly]) // eslint-disable-line react-hooks/exhaustive-deps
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
  const pcList = [...(pcSel ? [pcSel, ...doc.pcs.map((p) => p.no).filter((n) => n !== pcSel)] : doc.pcs.map((p) => p.no)), ...(doc.acs.some((a) => a.pc === NO_PC) ? [NO_PC] : [])]

  return (
    <div className="space-y-2" data-testid="plan-editor">
      {/* toolbar: Build / Check / Present */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-ink-950 p-2 text-white ring-1 ring-glass/10" data-testid="edit-toolbar">
        <label className="flex items-center gap-2 pl-1 text-[12px] font-bold text-[#f2d27a]">Plan
          <select value={plan.code} onChange={(e) => onPlan(e.target.value)} className="max-w-[260px] rounded-lg bg-glass/10 px-2 py-1.5 text-[12px] font-semibold text-white ring-1 ring-glass/15" data-testid="edit-plan">
            {loaded.data.plans.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}
          </select>
        </label>
        <ToolTabs compact value={group} onChange={setGroup} className="w-full xl:w-auto xl:flex-1">
          {group === 'build' ? (
            <>
              <ToolButton compact icon={<Undo2 />} label="Undo" hint="Take back the last change (Ctrl+Z)" onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} testid="edit-undo" />
              <ToolButton compact icon={<Redo2 />} label="Redo" hint="Put it back (Ctrl+Shift+Z)" onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} testid="edit-redo" />
              <ToolButton compact icon={<Save />} label="Save version" hint="Keep a named copy in this browser" onClick={() => { const n = window.prompt('Name for this version', `${plan.code} – my version`); if (n !== null) { saveVersion(doc, n); setNotice(`Saved "${n || 'My version'}" in this browser. Find it under My versions.`) } }} testid="edit-save-version" />
              <ToolButton compact icon={<FolderOpen />} label="My versions" hint="Open a copy you saved earlier" onClick={() => setDialog('versions')} testid="edit-versions" />
              <ToolButton compact icon={<FileDown />} label="Save file" hint="Download this plan as a file" onClick={saveFile} />
              <ToolButton compact icon={<FileUp />} label="Open file" hint="Open a plan file saved from here" onClick={() => file.current?.click()} />
              <ToolButton compact icon={<PenTool />} label="Open in Scenario planner" hint="Change single villages (new tab)" onClick={toPlanner} tone="teal" testid="edit-to-planner" />
            </>
          ) : group === 'check' ? (
            <>
              <ToolButton compact icon={<ClipboardCheck />} label="Seat checks" hint={`${problems} seat${problems === 1 ? '' : 's'} to check: ±10% and one piece`} onClick={() => setTab('plan')} tone="green" testid="edit-checks" />
              <ToolButton compact icon={<FileDown />} label="CSV" hint="AC table as a spreadsheet" onClick={csv} />
            </>
          ) : (
            <>
              <ToolButton compact icon={<Presentation />} label="Presentation mode" hint="Full screen with big figures for clients" onClick={enterFull} tone="gold" testid="edit-full" />
              <ToolButton compact icon={<Footprints />} label="Walkthrough" hint="Step from the state to a PC, its ACs and mandals" onClick={() => { if (!full) enterFull(); setTourOn(true) }} tone="blue" disabled={doc.pcs.length < 1} testid="edit-tour" />
              <ToolButton compact icon={<FileText />} label="Download PDF" hint="Branded report: cover, summary, maps and tables" onClick={() => setDialog('pdf')} testid="edit-pdf" />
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

      <div ref={stage} className={cx(full ? 'fixed inset-0 z-[60] flex flex-col overflow-hidden bg-ink-50 p-2' : '')} data-testid="edit-stage">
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
              <button onClick={() => setMapOnly((v) => !v)} aria-pressed={mapOnly} className={cx(hdr, mapOnly && '!bg-gold-500 !text-ink-950')} title="Hide the seat lists beside the map, for a bigger map" data-testid="edit-map-only"><Eye className="h-4 w-4" />{mapOnly ? 'Show side panels' : 'Map only'}</button>
              <button onClick={() => setTourOn((v) => !v)} aria-pressed={tourOn} className={cx(hdr, tourOn && '!bg-[#3d67e6] !text-white')} data-testid="edit-present-tour"><Footprints className="h-4 w-4" />{t('Walkthrough')}</button>
              <button onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} className={hdr}><Undo2 className="h-4 w-4" />Undo</button>
              <button onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} className={hdr}><Redo2 className="h-4 w-4" />Redo</button>
              <button onClick={exitFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-2.5 py-1.5 text-[12px] font-bold text-ink-950" data-testid="edit-exit-full"><Minimize2 className="h-4 w-4" />{t('Exit presentation')}</button>
            </div>
          </div>
        ) : null}

        {/* ---------------- selection bar: always above the map (desktop, phone, full screen) */}
        <div ref={selectBar} className="mb-2 scroll-mt-2 rounded-2xl bg-ink-950 p-2.5 text-white shadow-lift" data-testid="select-bar">
          <div className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap">
            <label className="min-w-0 sm:min-w-[200px] sm:max-w-[300px] sm:flex-1"><span className="text-[11.5px] font-medium text-ink-300">Parliament (PC)</span>
              <select value={pcSel ?? ''} onChange={(e) => pickPc(e.target.value ? +e.target.value : null)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="pick-pc">
                <option value="">All {doc.pcs.length} Parliament seats</option>
                {doc.pcs.map((p) => <option key={p.no} value={p.no}>PC {p.no}. {p.name}{R.PR[p.no] && R.PR[p.no].res !== 'GEN' ? ` (${R.PR[p.no].res})` : ''}</option>)}
              </select>
            </label>
            <label className="min-w-0 sm:min-w-[200px] sm:max-w-[300px] sm:flex-1"><span className="text-[11.5px] font-medium text-ink-300">Assembly (AC)</span>
              <select value={sel ?? ''} onChange={(e) => pickSeat(e.target.value === '' ? null : +e.target.value)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="pick-ac">
                <option value="">{pcSel ? `Choose one of ${seatsOfPc(pcSel).length} ACs in PC ${pcSel}…` : `Choose one of ${doc.acs.length} ACs…`}</option>
                {pcList.map((no) => (
                  <optgroup key={no} label={no === NO_PC ? 'Not in any PC' : `PC ${no}. ${pcName(no)}`}>
                    {seatsOfPc(no).map((k) => <option key={k} value={k}>AC {seatName(k)}{R.E[k].res !== 'GEN' ? ` (${R.E[k].res})` : ''}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="col-span-2 sm:min-w-[200px] sm:max-w-[260px] sm:flex-1">
              <MandalFinder ctx={ctx} own={own} inPlan={inPlan} seatName={seatName} active={active} onPick={(i) => pickUnit(i, true)} onAdd={(i) => { if (active !== null) apply(moveUnits(doc, [i], active)); pickUnit(i, true) }} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-[11.5px] font-medium text-ink-300">Tap on map</span>
              <div className="mt-0.5 grid grid-cols-2 rounded-lg bg-glass/10 p-0.5 sm:flex" role="radiogroup" aria-label="What a click on the map does">
                <button role="radio" aria-checked={mode === 'select'} onClick={() => setMode('select')} className={cx('flex items-center justify-center gap-1 rounded-md px-3 py-1.5 text-[12.5px] font-bold', mode === 'select' ? 'bg-white text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="mode-select"><MousePointerClick className="h-4 w-4" />Select</button>
                <button role="radio" aria-checked={mode === 'edit'} onClick={() => setMode('edit')} title="Move mandals, villages or whole ACs by colour: tap a colour, then tap the map (M)" className={cx('flex items-center justify-center gap-1 rounded-md px-3 py-1.5 text-[12.5px] font-bold', mode === 'edit' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="mode-edit"><Paintbrush className="h-4 w-4" />Move by colour</button>
              </div>
            </div>
            <label className="min-w-0"><span className="text-[11.5px] font-medium text-ink-300">Show</span>
              <select value={show} onChange={(e) => { const v = e.target.value as 'all' | 'pc' | 'ac'; setShow(v); if (v === 'all') setFocus({ box: planBox, key: `all:${Date.now()}`, kind: 'plan' }); else if (v === 'pc' && pcSel) zoomTo(seatsOfPc(pcSel).flatMap((k) => R.E[k].u), `s${pcSel}`, 'pc'); else if (v === 'ac' && sel !== null) zoomTo(R.E[sel].u, `s${sel}`) }} className="mt-0.5 block w-full rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900 sm:w-auto" data-testid="show-select">
                <option value="all">Whole plan</option>
                <option value="pc" disabled={!pcSel}>Only the selected PC</option>
                <option value="ac" disabled={sel === null}>Only the selected AC</option>
              </select>
            </label>
            <button onClick={() => setShowView(!showView)} className={cx('flex items-center justify-center gap-1.5 self-end rounded-lg px-3 py-2 text-[12.5px] font-bold', showView ? 'bg-gold-500 text-ink-950' : 'bg-glass/10 text-white hover:bg-glass/20')} data-testid="edit-customize"><Palette className="h-4 w-4" />Colours</button>
          </div>
          <p className={cx('mt-1.5 text-[11.5px] text-ink-200', full && 'hidden')} data-testid="edit-status">
            {mode === 'edit'
              ? <>Moving by colour: use the bar under the map. <button onClick={() => setMode('select')} className="ml-1 rounded bg-glass/15 px-1.5 font-semibold text-white hover:bg-glass/25" data-testid="edit-stop">Stop (Esc)</button></>
              : sel !== null
                ? <>Selected AC <b className="text-white">{seatName(sel)}</b> in PC {doc.acs[sel].pc}. {pcName(doc.acs[sel].pc)}. Press <b>Move by colour</b> (or M) to move mandals, villages or whole ACs: tap a colour, then tap the map.</>
                : pcSel !== null
                  ? <>Selected PC <b className="text-white">{pcSel}. {pcName(pcSel)}</b>. Choose an AC above or click one on the map.</>
                  : <><Eye className="mr-1 inline h-3.5 w-3.5" />Choose a Parliament (PC) or Assembly (AC) seat above, or click any seat on the map to select it.</>}
          </p>
        </div>

        <div className={cx('grid min-h-0 grid-cols-[minmax(0,1fr)] gap-2', full && mapOnly ? 'lg:grid-cols-1 [&>aside]:hidden' : 'lg:grid-cols-[280px_minmax(0,1fr)_380px]', full ? 'min-h-0 flex-1' : 'lg:h-[calc(100vh-130px)] lg:min-h-[540px]')}>
          {/* ---------------- tree of PCs and ACs */}
          <aside className="order-3 flex max-h-[70vh] min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100 lg:order-none lg:max-h-none" data-testid="edit-pickers">
            <p className="border-b border-ink-100 px-3 py-2 text-[11.5px] font-semibold text-ink-600">All Parliament (PC) and Assembly (AC) seats</p>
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
              {seatsOfPc(NO_PC).length ? (
                <div className="mb-1 rounded-xl bg-rose-50 ring-1 ring-rose-200" data-testid="tree-no-pc">
                  <p className="px-2 py-1.5 text-[12px] font-semibold text-rose-800">Not in any PC ({seatsOfPc(NO_PC).length})</p>
                  <div className="pb-1 pl-5 pr-1">
                    {seatsOfPc(NO_PC).map((k) => (
                      <button key={k} onClick={() => pickSeat(k)} className={cx('flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[11.5px]', sel === k ? 'bg-sky-100 ring-1 ring-sky-300' : 'hover:bg-white')}>
                        <i className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: palette[k] }} />
                        <span className="min-w-0 flex-1 truncate">AC {seatName(k)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="border-t border-ink-100 p-2.5 text-[11px] text-ink-600">
              <p>{fmt(R.inPlan.filter(Boolean).length - unassigned.length)} of {fmt(R.inPlan.filter(Boolean).length)} mandal units in a seat{unassigned.length ? <b className="text-rose-700"> · {unassigned.length} not in any seat</b> : null}</p>
              <p>{changeList.length ? `${changeList.length} change(s) from the delivered plan` : 'No changes yet: this is the plan as delivered.'}</p>
            </div>
          </aside>

          {/* ---------------- map */}
          <section ref={mapBox} className={cx('relative order-1 scroll-mt-1 h-[68vh] min-h-[380px] lg:order-none lg:h-auto')}>
            <EditMap units={unitsFc} acLines={acLines} pcLines={pcLines} activeLines={activeLines} pcSelLines={pcSelLines} mandalLines={mandalLines} districtLines={districtLines} names={names} labels={labels} pcLabels={pcLabels}
              bbox={planBox} focus={focus} activeSeat={active} editing={mode === 'edit'} pick={pick} dragPaint={dragPaint} paintBy={mode === 'edit' ? (pick === 'ac' ? 'pc' : 'ac') : null} movedVillages={movedVillages} selectedUnit={intoMandal && mandalTarget !== null ? mandalTarget : unitSel} raised={sel} pcPicked={pcSel !== null || mode === 'edit'} flat={doc.pcs.length < 2} isolating={isolating} focusUnits={isoLines ? focusUnits : null} villageKey={`edit-${plan.ds}`} villageShapes={villageShapes} villageKeep={villageKeep}
              look={mapLook} onLook={(l) => setLook({ ...l, others: look.others })} onLevel={setLevel} padRight={showView ? 300 : 0} padLeft={cardOn && !showView ? (full ? 370 : 310) : 0} padBottom={mode === 'edit' && !showView ? 150 : 0}
              describe={describe} onStrokeStart={onStrokeStart} onUnit={onUnit} onStrokeEnd={onStrokeEnd} onPick={(i) => pickUnit(i)} />
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
              <label className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200">Colour by
                <select value={view.color} onChange={(e) => setView({ ...view, color: e.target.value as ColorMode })} className="rounded bg-transparent font-normal" data-testid="edit-color">
                  {COLOR_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <button onClick={wholePlan} className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200" title="Show the whole plan" data-testid="edit-whole"><Crosshair className="h-3.5 w-3.5" />{plan.ds === 'state' && !plan.approx ? 'Whole Telangana' : 'Whole plan'}</button>
              {!cardOn ? <button onClick={() => setCardOn(true)} className="flex items-center gap-1 rounded-xl bg-ink-950/80 px-2 py-1 text-[11.5px] font-semibold text-white shadow-lift ring-1 ring-white/15" data-testid="live-card-show"><Eye className="h-3.5 w-3.5" />Figures</button> : null}
            </div>
            {cardOn && !showView ? (
              <div className="pointer-events-none absolute left-3 top-12 z-10 hidden sm:block">
                <LiveCard doc={doc} R={R} seatNo={seatNo} palette={palette} pcFill={(no) => pcColor(doc, no, look.shade, order)} editing={mode === 'edit'} pick={pick}
                  ac={mode === 'edit' ? active : sel} pc={mode === 'edit' ? pcTarget : pcSel} last={mode === 'edit' ? lastMove : null} big={full} onClose={() => setCardOn(false)} />
              </div>
            ) : null}
            {mode === 'edit' && !showView ? <div className="pointer-events-none absolute inset-x-2 bottom-7 z-20 hidden sm:left-3 sm:right-14 sm:block">{colourBar}</div> : null}
            {showView ? (
              <div className="absolute bottom-3 left-3 top-12 z-20" data-testid="colour-panel">
                <LookPanel look={look} onChange={setLook} onClose={() => setShowView(false)} testid="edit-look" extra={
                  <>
                    <p className="pt-1 text-[11.5px] font-semibold text-ink-600">Your colour for each PC</p>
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

          {/* phone: the colour bar sits under the map, so the map stays free to tap */}
          {mode === 'edit' ? <div className="order-1 min-w-0 sm:hidden">{colourBar}</div> : null}

          {/* ---------------- details */}
          <aside className="order-2 flex h-[75vh] min-h-[420px] flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100 lg:order-none lg:h-auto lg:min-h-0" data-testid="edit-details">
            {/* Move first: pick a level and the map is ready to move it (the colour bar does the rest) */}
            <div className="border-b border-ink-100 p-1.5" data-testid="move-levels">
              <p className="px-1 pb-1 text-[11.5px] font-semibold text-ink-600">Move</p>
              <div className={cx('grid gap-1', doc.pcs.length > 1 ? 'grid-cols-4' : 'grid-cols-3')}>
                {(LEVELS
                  .filter(([v]) => v !== 'pcs' || doc.pcs.length > 1)).map(([v, l, h]) => {
                  const on = mode === 'edit' && (v === 'pcs' ? pick === 'ac' : v === 'acs' ? pick === 'mandal' : v === 'mandals' ? pick === 'village' && villageInto === 'mandal' : pick === 'village' && villageInto === 'seat')
                  return (
                    <button key={v} onClick={() => moveLevel(v)} aria-pressed={on} title={`Move ${h}`} className={cx('rounded-lg px-1 py-1.5 text-center leading-tight ring-1', on ? 'bg-gold-500 text-ink-950 ring-gold-500' : 'bg-white text-ink-800 ring-ink-200 hover:bg-ink-50')} data-testid={`move-level-${v}`}>
                      <span className="block text-[12.5px] font-bold">{l}</span>
                      <span className={cx('block text-[10px]', on ? 'text-ink-900' : 'text-ink-500')}>{h}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="flex gap-0.5 border-b border-ink-100 p-1.5">
              {([['seat', 'Assembly (AC)'], ['pc', 'Parliament (PC)'], ['plan', 'Whole plan'], ['changes', `Changes${changeList.length ? ` (${changeList.length})` : ''}`]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setTab(v)} className={cx('flex-1 rounded-lg px-1 py-1.5 text-[11px] font-bold', tab === v ? 'bg-ink-950 text-white' : 'text-ink-600 hover:bg-ink-50')} data-testid={`edit-tab-${v}`}>{l}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 text-[12px]">
              {tab === 'seat' ? (
                <SeatTab mpop={mpop} ctx={ctx} plan={plan} doc={doc} R={R} B={B} k={sel ?? (unitSel !== null && own[unitSel] >= 0 ? own[unitSel] : null)} unit={unitSel} palette={palette} active={active} vin={vin}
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
        Data: Census 2011 on the model's mandal units (as delivered). Muslim % is an estimate where shown. "One piece" uses mandal border contacts. Reservation "by the rule": {plan.approx ? `ST = the ${plan.rule.st_total} ACs with the highest ST % in this model; SC = each district's share (as in the model) to its highest-SC % ACs; Parliament seats are not reserved by a rule here. Seats sit on the state mandal map, where Mancherial town and Naspur are cut a little differently from the model's own Census units` : plan.rule.sc === 'district_quota' ? 'ST = the 16 ACs with the highest ST % statewide; SC = each district\'s share to its highest-SC % ACs; Parliament: 2 highest ST % are ST, then 4 highest SC % are SC' : plan.rule.st ? 'ST 2 (3rd possible), SC 2 (3rd possible), SC ACs should not touch; PC 1 general, PC 2 possibly SC' : 'the highest-SC % AC is SC'}. Your edits are kept in this browser; save a version or a file to keep copies.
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
      <span className="text-[11.5px] font-medium text-ink-300">Mandal</span>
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

function SeatTab({ mpop, ctx, plan, doc, R, B, k, unit, palette, active, vin, seatName, pcName, onApply, onLiveColor, onEdit, onZoom, onUnit }: {
  mpop: Map<number, number>; ctx: Ctx; plan: PPlan; doc: Doc; R: Result; B: Result; k: number | null; unit: number | null; palette: string[]; active: number | null; vin: VillageIndex | null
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
        <div className="min-w-0"><p className="font-display text-[15px] font-extrabold leading-tight">AC {meta.no}. {a.name}</p><p className="truncate text-[10.5px] text-ink-500">Assembly seat · {a.pc === NO_PC ? 'not in any PC' : `PC ${a.pc}. ${pcName(a.pc)}`} · home district {meta.d}</p></div>
        <div className="ml-auto flex shrink-0 gap-1">
          <button onClick={() => onZoom(k)} className="rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50">Zoom</button>
          {active === k ? <button onClick={() => onEdit(null)} className="rounded-lg bg-amber-100 px-2 py-1 font-bold text-amber-900 ring-1 ring-amber-300" data-testid="seat-stop">Stop editing</button>
            : <button onClick={() => onEdit(k)} className="rounded-lg bg-ink-950 px-2 py-1 font-bold text-white" data-testid="seat-edit">Fill this AC</button>}
        </div>
      </div>
      {doc.colors?.ac?.[k] ? <p className="-mt-1 text-[11px] text-ink-500">Your own colour for this AC. <button onClick={() => onApply(setAcColor(doc, k, null))} className="font-semibold underline" data-testid="ac-color-reset">Use the PC's shade again</button></p> : <p className="-mt-1 text-[11px] text-ink-500">Tap the colour square to choose this AC's own colour.</p>}
      <label className="block"><span className="text-[10.5px] text-ink-500">Name</span><NameInput value={a.name} onCommit={(v) => onApply(renameSeat(doc, k, v))} testid="seat-name" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span className="text-[10.5px] text-ink-500">Parliament (PC)</span>
          <select value={a.pc} onChange={(e) => onApply(seatToPc(doc, k, +e.target.value))} className="w-full rounded-lg bg-white px-1.5 py-1.5 ring-1 ring-ink-200" data-testid="seat-pc">
            {doc.pcs.map((p) => <option key={p.no} value={p.no}>{p.no}. {pcName(p.no)}</option>)}
            <option value={NO_PC}>Not in any PC</option>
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
        <p className="mb-1 text-[11.5px] font-semibold text-ink-600">Mandals ({s.u.length})</p>
        <table className="w-full text-[11.5px]" data-testid="seat-mandals">
          <tbody>
            {[...s.u].sort((x, y) => U[y].p - U[x].p).map((i) => (
              <tr key={i} className="border-b border-ink-100">
                <td className="py-0.5"><button onClick={() => onUnit(i)} className="text-left hover:underline">{U[i].n}</button>{ctx.orig[i] !== k ? <span className="ml-1 rounded bg-orange-100 px-1 text-[10px] font-bold text-orange-800">added</span> : null}</td>
                <td className="text-right tabular-nums">{fmt(mpop.get(i) ?? U[i].p)}{mpop.has(i) ? <span className="ml-1 text-[10px] text-ink-500" title="Villages moved in or out">({sg(((mpop.get(i)! - U[i].p) / Math.max(U[i].p, 1)) * 100)}%)</span> : null}</td>
                <td className="w-7 text-right"><button onClick={() => onApply(moveUnits(doc, [i], -1))} title="Take out of this AC" className="rounded p-0.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"><X className="h-3.5 w-3.5" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {(() => { const gone = B.E[k].u.filter((i) => doc.own[i] !== k); return gone.length ? <p className="mt-1 text-[11px] text-ink-500">Moved out: {gone.map((i) => U[i].n).join(', ')}</p> : null })()}
        {(() => {
          // villages moved into another mandal that touch this seat
          const mv = Object.entries(doc.vmd ?? {}).filter(([id]) => doc.vil?.[id] === undefined).map(([id, m]) => ({ v: vin?.get(id), m })).filter((x): x is { v: NonNullable<typeof x.v>; m: number } => !!x.v && (doc.own[x.m] === k || doc.own[x.v.home] === k))
          if (!mv.length) return null
          return (
            <div className="mt-2" data-testid="seat-village-mandals">
              <p className="mb-1 text-[11px] font-semibold text-ink-600">Villages moved to another mandal</p>
              <ul className="space-y-0.5 text-[11.5px]">
                {mv.map(({ v, m }) => <li key={v.id} className="flex items-center gap-1 rounded bg-ink-50 px-1.5 py-0.5"><span className="flex-1">{v.n} <span className="text-ink-500">{U[v.home].n} → {U[m].n} ({fmt(v.p)})</span></span><button onClick={() => onApply(moveVillageToMandal(doc, v, v.home))} title="Back to its own mandal" className="rounded p-0.5 text-ink-400 hover:text-rose-700"><RotateCcw className="h-3.5 w-3.5" /></button></li>)}
              </ul>
            </div>
          )
        })()}
        {(() => {
          const moves = Object.entries(doc.vil ?? {}).map(([id, to]) => ({ v: vin?.get(id), to })).filter((x): x is { v: NonNullable<typeof x.v>; to: number } => !!x.v)
          const inn = moves.filter((x) => x.to === k), out = moves.filter((x) => x.to !== k && doc.own[x.v.home] === k)
          if (!inn.length && !out.length) return null
          return (
            <div className="mt-2" data-testid="seat-villages">
              <p className="mb-1 text-[11.5px] font-semibold text-ink-600">Villages moved on their own</p>
              <ul className="space-y-0.5 text-[11.5px]">
                {inn.map(({ v }) => <li key={v.id} className="flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5"><span className="flex-1">+ {v.n} <span className="text-ink-500">({U[v.home].n}, {fmt(v.p)})</span></span><button onClick={() => onApply(moveVillage(doc, v, doc.own[v.home]))} title="Back to its mandal's AC" className="rounded p-0.5 text-ink-400 hover:text-rose-700"><X className="h-3.5 w-3.5" /></button></li>)}
                {out.map(({ v, to }) => <li key={v.id} className="flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5"><span className="flex-1">− {v.n} <span className="text-ink-500">to {to >= 0 ? seatName(to) : 'no seat'} ({fmt(v.p)})</span></span><button onClick={() => onApply(moveVillage(doc, v, k))} title="Bring it back" className="rounded p-0.5 text-ink-400 hover:text-emerald-700"><RotateCcw className="h-3.5 w-3.5" /></button></li>)}
              </ul>
            </div>
          )
        })()}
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
      <p className="text-[11px] text-ink-500">To bring whole ACs into this PC, press <b>Move</b> above the map, choose <b>Whole AC</b> (or stay zoomed out) and click them. {plan.pcs.length > 2 ? `PC average: ${fmt(R.total / plan.pcs.length)}.` : ''}</p>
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
          <p className="mb-1 text-[11.5px] font-semibold text-ink-600">Parliament (PC) seats</p>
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
        <div className="mb-1 flex items-center gap-2"><p className="text-[11.5px] font-semibold text-ink-600">Assembly (AC) seats</p>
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
