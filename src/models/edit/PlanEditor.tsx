import { labelIn } from '../../theme/i18n'
import { mapLook as themeLook } from '../../theme/mapLook'
import { Tour } from '../../shell/Tour'
import type { TourStep } from '../../shell/Tour'
import { devLevel } from '../../shell/Status'
import { useName, useT } from '../../theme/i18n'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { useKept } from '../../lib/keep'
import {
  Calculator, Footprints, PanelRightClose, PanelRightOpen, Check, ChevronDown, Crosshair, FileDown, FileText, FileUp, FolderOpen, Loader2, Minimize2,
  Maximize2, Palette, PenTool, RotateCcw, Save, Search, Trash2, X,
} from 'lucide-react'
import type { FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson'
import { cx, fmt } from '../../lib/format'
import type { Ctx, PPlan, Res } from '../pcedit/logic'
import { avgOf as seatQuota } from '../pcedit/logic'
import { EditMap, type FocusKind, type PcLabel, type SeatLabel, type UnitState } from './EditMap'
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
import type { LastMove } from './LiveCard'
import { MapFigures, type Changed } from './MapFigures'
import type { MoveLevel, MoveWhat, Swatch } from './ColourBar'
import { LivePanel, type Lock } from './LivePanel'

/**
 * Plan editor (#/models/edit/<plan>[/<PC no>]): every imported plan, freely editable at mandal level, in the same way as
 * the Scenario planner. A bar above the map picks a Parliament seat (PC), an Assembly seat (AC) or a mandal; a click on
 * the map selects the AC there. In Edit mode a click adds a mandal to the selected AC, a click on one of its own mandals
 * takes it out, and Shift + drag paints. Figures and checks follow every change. Numbers are the model's own.
 */
/** the editor always uses the deep (dark) seat colours, whatever the Ready plans shade is (owner, 17 Dec) */
const EDIT_SHADE = 'dark' as const
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const RES_OPTS: Array<[Res | '', string]> = [['', 'By the rule'], ['GEN', 'General'], ['SC', 'SC'], ['ST', 'ST']]
type ColorMode = 'seat' | 'pc' | 'res' | 'check'
const COLOR_MODES: Array<[ColorMode, string]> = [['seat', 'Assembly (AC)'], ['pc', 'Parliament (PC)'], ['res', 'Reservation'], ['check', '±10% check']]
interface View { color: ColorMode; /** the figures card on the map (on/off button, F key) */ figures: boolean; /** the side panel is open (Hide/Show panel button) */ side: boolean }
const VIEW_KEY = 'tsd-model-edit-view-v1'
const DEFAULT_VIEW: View = { color: 'seat', figures: true, side: true }
const loadView = (): View => { try { const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}'); return { color: COLOR_MODES.some(([m]) => m === v.color) ? v.color : 'seat', figures: v.figures !== false, side: v.side !== false } } catch { return DEFAULT_VIEW } }

/** #/models/edit/<plan>[/<PC no>][/move][/v/<saved id>]: "/v/<id>" opens a plan saved under a name */
const routeArgs = () => {
  const h = window.location.hash
  const m = h.match(/^#\/models\/(?:edit|pc)\/([^/?]+)(?:\/(\d+))?(\/move)?/)
  const v = h.match(/\/v\/([\w-]+)/)
  return { code: m ? decodeURIComponent(m[1]) : '', pc: m?.[2] ? +m[2] : null, move: !!m?.[3], version: v ? v[1] : null }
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
  // a saved plan opened from Mapping models
  const opened = useMemo(() => { const id = routeArgs().version; return id ? listVersions().find((v) => v.id === id) ?? null : null }, [])
  const [code, setCode] = useState(() => { const c = opened?.code ?? routeArgs().code; return plans.some((p) => p.code === c) ? c : plans[0].code })
  const [pending, setPending] = useState<Doc | null>(() => opened?.doc ?? null)
  const [savedAs, setSavedAs] = useState<{ id: string; name: string } | null>(() => (opened ? { id: opened.id, name: opened.name } : null))
  const [seq, setSeq] = useState(0)
  const plan = plans.find((p) => p.code === code)!
  const ctx = useMemo(() => ctxFor(loaded, plan), [loaded, plan])
  const [geo, setGeo] = useState<{ ds: string; g: UnitGeo } | null>(null)
  const [geoErr, setGeoErr] = useState('')
  useEffect(() => { loadGeo(plan.ds, loaded).then((g) => setGeo({ ds: plan.ds, g }), (e) => setGeoErr(String(e))) }, [plan.ds, loaded])
  const open = (doc: Doc, as: { id: string; name: string } | null = null) => { setPending(doc); setCode(doc.code); setSavedAs(as); setSeq((n) => n + 1) }
  if (geoErr) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the map ({geoErr}).</p>
  if (!geo || geo.ds !== plan.ds) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  return <Editor key={`${code}:${seq}`} loaded={loaded} plan={plan} ctx={ctx} geo={geo.g} initial={pending} savedAs={savedAs} onSaved={setSavedAs} onDeleted={() => setSavedAs(null)} onPlan={(c) => { setPending(null); setSavedAs(null); setCode(c) }} onOpen={open} />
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

function Editor({ loaded, plan, ctx, geo, initial, savedAs, onSaved, onDeleted, onPlan, onOpen }: {
  loaded: Loaded; plan: PPlan; ctx: Ctx; geo: UnitGeo; initial: Doc | null; savedAs: { id: string; name: string } | null
  onSaved: (v: { id: string; name: string }) => void; onDeleted: () => void; onPlan: (c: string) => void; onOpen: (d: Doc, as?: { id: string; name: string } | null) => void
}) {
  const U = ctx.ds.units
  const [hist, dispatch] = useReducer(reduce, null, () => ({ past: initial ? [loadWork(plan, ctx)] : [], now: initial ?? loadWork(plan, ctx), future: [] }))
  const doc = hist.now
  const docRef = useRef(doc)
  docRef.current = doc
  const args = useRef(routeArgs())
  const [pcSel, setPcSel] = useKept<number | null>(`edit.${plan.code}.pc`, () => (args.current.code === plan.code && args.current.pc && plan.pcs.some((p) => p.no === args.current.pc) ? args.current.pc : null))
  /** the selected Assembly seat (index); in Edit mode clicks add mandals to it */
  const [sel, setSel] = useKept<number | null>(`edit.${plan.code}.sel`, null, (v) => v === null || v < doc.acs.length)
  /** the map is always ready to edit: pick a seat (list or map), then click or Shift+drag */
  // always editing: nothing on the screen can switch clicks off (the old Select mode, set by "Whole Telangana", locked editing)
  const mode = 'edit' as 'select' | 'edit'
  /** Move by colour: the "No seat" / "No PC" colour (take out) */
  const [erase, setErase] = useState(false)
  /** Move by colour: the next tap on the map takes the colour of the seat there */
  const [picking, setPicking] = useState(false)
  /** Move by colour: list every AC, not only those of the PC in view and next to it */
  const [allSwatches, setAllSwatches] = useState(false)
  /** dragging always moves the map (Shift + drag paints): no painting by a slip of the mouse */
  const dragPaint = false
  /** the mandal villages go into (villageInto 'mandal') */
  const [mandalTarget, setMandalTarget] = useState<number | null>(null)
  const [lastMove, setLastMove] = useState<LastMove | null>(null)
  /** seats the last click or stroke changed (figures on the map) */
  const [changed, setChanged] = useState<Changed[]>([])
  const [show, setShow] = useKept<'all' | 'pc' | 'ac'>(`edit.${plan.code}.show`, 'all')
  const [unitSel, setUnitSel] = useState<number | null>(null)
  const [tab, setTab] = useKept<'seat' | 'pc' | 'plan' | 'changes'>(`edit.${plan.code}.tab`, () => (pcSel ? 'pc' : 'plan'))
  const [view, setView] = useState<View>(loadView)
  const [look, setLook] = useState<Look>(loadLook)
  useEffect(() => saveLook(look), [look])
  const [level, setLevel] = useState<Level>('state')
  /** what a click moves, chosen at the top of the panel (zoom never changes it): Edit PCs = whole ACs between PCs,
   * Edit ACs = mandals (or villages, or villages into another mandal) between ACs */
  const [lock, setLock] = useKept<Lock>('edit.lock2', 'acs', (v) => ['pcs', 'acs', 'mandals', 'villages'].includes(v as string))
  const [acPart, setAcPart] = useKept<Lock>('edit.acPart', 'acs', (v) => v !== 'pcs')
  const lv: MoveLevel = lock === 'pcs' && doc.pcs.length < 2 ? 'acs' : lock
  const moveWhat: MoveWhat = lv === 'pcs' ? 'ac' : lv === 'acs' ? 'mandal' : 'village'
  const villageInto: 'seat' | 'mandal' = lv === 'mandals' ? 'mandal' : 'seat'
  /** seats whose figures changed in the last stroke (lit up in the list for a moment) */
  const [touched, setTouched] = useState<Set<number>>(() => new Set())
  const [details, setDetails] = useState(false)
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
  const fullRef = useRef(false)
  fullRef.current = full
  const [focus, setFocus] = useState<{ box: [number, number, number, number]; key: string; kind: FocusKind } | null>(null)
  const [dialog, setDialog] = useState<'versions' | 'pdf' | null>(null)
  const closeDialog = useCallback(() => setDialog(null), [])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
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
  const palette = useMemo(() => seatPalette(doc, EDIT_SHADE, order, look.acColors, acOrder), [doc, EDIT_SHADE, order, look.acColors, acOrder])
  const seatPaletteRef = useRef(palette)
  seatPaletteRef.current = palette
  const orderRef = useRef(order)
  orderRef.current = order
  /** units in the plan: fixed per plan (R.inPlan is a new array with every edit) */
  const inPlan = useMemo(() => Array.from(ctx.orig, (k) => k >= 0), [ctx])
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
  useEffect(() => { history.replaceState(null, '', `#/models/edit/${encodeURIComponent(plan.code)}${pcSel ? `/${pcSel}` : ''}${savedAs ? `/v/${savedAs.id}` : ''}`) }, [plan.code, pcSel, savedAs])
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
      else if (e.key === 'Escape') { setPicking(false); if (!document.fullscreenElement && !fullRef.current) stopKey.current(); setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'p') presentKey.current()
      else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'f') setView((v) => ({ ...v, figures: !v.figures }))
    }
    const f = () => { if (!document.fullscreenElement) setFull(false) }
    window.addEventListener('keydown', k)
    document.addEventListener('fullscreenchange', f)
    return () => { window.removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', f) }
  }, [])

  /** the plan's own area (a plan of part of the state, such as ADBM, sits on the state map) */
  const planBox = useMemo(() => boxOf(geo, U.map((_, i) => i).filter((i) => ctx.orig[i] >= 0)) ?? geo.bbox, [geo, U, ctx])
  const zoomTo = useCallback((units: number[], key: string, kind: FocusKind = 'ac') => { const b = boxOf(geo, units); if (b) setFocus({ box: b, key: `${key}:${Date.now()}`, kind }) }, [geo])
  const wholePlan = () => { setShow('all'); setPcSel(null); setSel(null); setFocus({ box: planBox, key: `all:${Date.now()}`, kind: 'plan' }) }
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
    if (k === null) return
    setSel(k); setPcSel(pcOrNull(doc.acs[k].pc)); setTab('seat'); setErase(false); setPicking(false)
    if (pick === 'ac') setLock('acs')
  }

  /** the Move buttons beside the map: PCs (whole ACs between PCs), ACs (mandals), Mandals (villages into another mandal), Villages (villages into another AC) */
  const moveLevel = (v: Lock) => { setLock(v); if (v !== 'pcs') setAcPart(v); setErase(false); setPicking(false) }
  // ---- editing (Move by colour): a tap or a drag stroke is one undo step; everything it touches takes the colour picked
  const touchTimer = useRef(0)
  const presentKey = useRef(() => {})
  /** one option for select and deselect: the first thing a click or stroke touches decides: not in the seat = add, already in it = take out */
  const strokeWay = useRef<'add' | 'remove' | null>(null)
  const wayFor = (inIt: boolean) => { if (strokeWay.current === null) strokeWay.current = inIt ? 'remove' : 'add'; return strokeWay.current }
  const onStrokeStart = useCallback(() => { strokeBase.current = docRef.current; strokeWhat.current = []; strokeFrom.current = null; strokeWay.current = null }, [])
  /** a stroke changes the plan many times a second: the screen follows once a frame */
  const liveRaf = useRef(0)
  const live = (n: Doc) => {
    docRef.current = n
    if (liveRaf.current) return
    liveRaf.current = requestAnimationFrame(() => { liveRaf.current = 0; dispatch({ t: 'live', doc: docRef.current }) })
  }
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
      const cur = villageMandal(d, v)
      // a village already in the chosen mandal goes back to its own mandal
      const way = T.mandal === -1 ? 'add' : wayFor(cur === T.mandal && v.home !== T.mandal)
      if (way === 'remove' && cur !== T.mandal) return
      if (way === 'add' && cur === T.mandal) return
      const to = T.mandal === -1 || way === 'remove' ? v.home : T.mandal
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
      const way = T.pc === NO_PC ? 'add' : wayFor(d.acs[k].pc === T.pc)
      if ((way === 'add') === (d.acs[k].pc === T.pc)) return
      const to = way === 'remove' ? (plan.acs[k].pc !== T.pc ? plan.acs[k].pc : NO_PC) : T.pc
      if (strokeFrom.current === null) strokeFrom.current = d.acs[k].pc
      const name = `AC ${plan.acs[k].no}. ${d.acs[k].name}`
      live(seatToPc(d, k, to))
      what.push(to === NO_PC ? `${name} taken out of PC ${d.acs[k].pc}` : `${name} into PC ${to}`)
      return
    }
    const k = T.ac
    if (k === null) { takeColour(T, d, i); return }
    const into = (x: number) => (x < 0 ? 'no seat' : `AC ${plan.acs[x].no}`)
    if (T.pick === 'village') {
      const v = vid ? vinRef.current?.get(vid) : null
      if (!v) return
      const cur = villageSeat(d, v)
      const way = k < 0 ? 'add' : wayFor(cur === k)
      if ((way === 'add') === (cur === k)) return
      // taken out: back to its mandal's seat, or out of every seat when that is this seat
      const to = way === 'remove' ? (d.own[v.home] !== k ? d.own[v.home] : -1) : k
      if (strokeFrom.current === null) strokeFrom.current = cur
      live(moveVillage(d, v, to)); what.push(way === 'remove' ? `village ${v.n} taken out of AC ${plan.acs[k].no}${to >= 0 ? `, back to AC ${plan.acs[to].no}` : ''}` : `village ${v.n} into ${into(to)}`)
      return
    }
    const way = k < 0 ? 'add' : wayFor(d.own[i] === k)
    if ((way === 'add') === (d.own[i] === k)) return
    // taken out: back to the seat it had in the delivered plan, or out of every seat when that is this seat
    const to = way === 'remove' ? (ctx.orig[i] !== k ? ctx.orig[i] : -1) : k
    if (strokeFrom.current === null) strokeFrom.current = d.own[i]
    live(moveUnits(d, [i], to)); what.push(way === 'remove' ? `${U[i].n} taken out of AC ${plan.acs[k].no}${to >= 0 ? `, back to AC ${plan.acs[to].no}` : ''}` : `${U[i].n} into ${into(to)}`)
  }, [ctx, plan, U]) // eslint-disable-line react-hooks/exhaustive-deps
  const onStrokeEnd = useCallback(() => {
    const base = strokeBase.current
    strokeBase.current = null
    if (liveRaf.current) { cancelAnimationFrame(liveRaf.current); liveRaf.current = 0; dispatch({ t: 'live', doc: docRef.current }) }
    if (!base || base === docRef.current) return
    dispatch({ t: 'commit', base })
    const what = strokeWhat.current, T = target.current, from = strokeFrom.current
    // figures of the seat being filled (or, when taking out, the seat things left), before and after this tap / stroke
    const before = evalOf(base, vinRef.current), after = evalOf(docRef.current, vinRef.current)
    const pcNo = T.pc !== null && T.pc !== NO_PC ? T.pc : from !== null && from !== NO_PC ? from : null
    const mk = T.mandal !== null && T.mandal >= 0 ? docRef.current.own[T.mandal] : -1
    const acK = mk >= 0 ? mk : T.mandal === null && T.ac !== null && T.ac >= 0 ? T.ac : from !== null && from >= 0 ? from : null
    // light up the seats whose population changed
    const ch = new Set<number>()
    if (T.pick === 'ac') { for (const k of Object.keys(after.PR)) if ((before.PR[+k]?.p ?? 0) !== after.PR[+k].p) ch.add(+k) }
    else after.E.forEach((x, k) => { if (x.p !== before.E[k].p) ch.add(k) })
    setTouched(ch)
    clearTimeout(touchTimer.current)
    touchTimer.current = window.setTimeout(() => setTouched(new Set()), 2200)
    const fig = T.pick === 'ac'
      ? (pcNo !== null && before.PR[pcNo] && after.PR[pcNo] ? { label: `PC ${pcNo}`, b: before.PR[pcNo], a: after.PR[pcNo] } : null)
      : acK !== null ? { label: `AC ${plan.acs[acK].no}`, b: before.E[acK], a: after.E[acK] } : null
    // every seat the change touched, the one being edited first
    const first = T.pick === 'ac' ? pcNo : acK
    const order2 = [...ch].sort((a, b) => Number(b === first) - Number(a === first))
    const pal = seatPaletteRef.current
    setChanged(order2.map((k) => T.pick === 'ac'
      ? { label: `PC ${k}. ${docRef.current.pcs.find((x) => x.no === k)?.name ?? ''}`, color: pcColor(docRef.current, k, EDIT_SHADE, orderRef.current), p0: before.PR[k]?.p ?? 0, p1: after.PR[k]?.p ?? 0, d0: before.PR[k]?.dev ?? 0, d1: after.PR[k]?.dev ?? 0 }
      : { label: `AC ${plan.acs[k].no}. ${docRef.current.acs[k].name}`, color: pal[k] ?? '#94a3b8', p0: before.E[k].p, p1: after.E[k].p, d0: before.E[k].dev, d1: after.E[k].dev }))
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
  const mapBox = useRef<HTMLElement>(null)
  useEffect(() => {
    if (mode !== 'edit') { setErase(false); setPicking(false); return }
    if (view.color !== 'seat' && view.color !== 'pc') setView({ ...view, color: 'seat' })
  }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps
  /** ACs of a PC and the ACs touching them */
  const nearPc = pcSel ?? (sel !== null && doc.acs[sel].pc !== NO_PC ? doc.acs[sel].pc : null)
  const nearAcs = useMemo(() => {
    if (nearPc === null) return null
    const mine = new Set(seatsOfPc(nearPc)), out = new Set(mine)
    doc.own.forEach((k, i) => { if (k >= 0 && mine.has(k)) for (const j of ctx.ds.nb[i]) if (own[j] >= 0) out.add(own[j]) })
    return { mine, out }
  }, [nearPc, doc, ctx, own]) // eslint-disable-line react-hooks/exhaustive-deps
  const swatches = useMemo<Swatch[]>(() => {
    if (pick === 'ac') return doc.pcs.map((p) => {
      const st = R.PR[p.no]
      const ks = st?.acs ?? []
      const mu = ctx.ds.muslim ? ks.reduce((a, k) => a + R.E[k].mu, 0) : 0
      return {
        key: p.no, no: `PC ${p.no}`, name: p.name, color: pcColor(doc, p.no, EDIT_SHADE, order), pop: st?.p ?? 0, dev: st?.dev ?? 0, extra: `${ks.length} ACs`,
        scp: st?.scp ?? 0, stp: st?.stp ?? 0, mup: ctx.ds.muslim && st?.p ? (mu / st.p) * 100 : null, sc: ks.reduce((a, k) => a + R.E[k].sc, 0), st: ks.reduce((a, k) => a + R.E[k].st, 0),
        res: st?.res ?? 'GEN', one: st?.one ?? true, units: ks.reduce((a, k) => a + R.E[k].u.length, 0), seats: ks.length,
        districts: new Set(ks.flatMap((k) => Object.keys(R.E[k].ds))).size,
      }
    })
    const ks = doc.acs.map((_, k) => k).filter((k) => allSwatches || !nearAcs || nearAcs.out.has(k) || k === sel)
    if (nearAcs) ks.sort((a, b) => Number(nearAcs.mine.has(b)) - Number(nearAcs.mine.has(a)) || a - b)
    return ks.map((k) => {
      const e = R.E[k]
      return {
        key: k, no: String(seatNo(k)), name: doc.acs[k].name, color: palette[k], pop: e.p, dev: e.dev, extra: doc.acs[k].pc === NO_PC ? 'no PC' : `PC ${doc.acs[k].pc}`,
        scp: e.scp, stp: e.stp, mup: ctx.ds.muslim ? e.mup : null, sc: e.sc, st: e.st, res: e.res, one: e.one, units: e.u.length, districts: Object.keys(e.ds).length,
      }
    })
  }, [pick, doc, R, EDIT_SHADE, order, allSwatches, nearAcs, sel, palette]) // eslint-disable-line react-hooks/exhaustive-deps
  /** right-click on the map: edit the seat there (Edit PCs: its PC; villages into a mandal: that mandal) */
  const takeSeat = (i: number) => {
    setErase(false); setPicking(false)
    if (intoMandal) { setMandalTarget(i); return }
    const k = own[i]
    if (k < 0) { setNotice('This mandal is not in any seat.'); return }
    if (pick === 'ac') { if (doc.acs[k].pc !== NO_PC) { setPcSel(doc.acs[k].pc); setTab('pc') } else setNotice('This AC is not in any Parliament seat.'); return }
    setSel(k); setPcSel(pcOrNull(doc.acs[k].pc)); setTab('seat')
  }
  /** Stop (Esc): no seat picked, so a click on the map changes nothing (it only picks the seat there) */
  const stopBrush = () => { setErase(false); setPicking(false); if (pick === 'ac') setPcSel(null); else setSel(null) }
  const renameBrush = () => {
    if (pick === 'ac' && pcTarget !== null && pcTarget !== NO_PC) { const n = window.prompt('Name of this Parliament seat (PC)', pcName(pcTarget)); if (n && n.trim()) apply(renamePc(doc, pcTarget, n.trim())); return }
    if (active !== null && active >= 0) { const n = window.prompt('Name of this Assembly seat (AC)', doc.acs[active].name); if (n && n.trim()) apply(renameSeat(doc, active, n.trim())) }
  }
  const stopKey = useRef(stopBrush)
  stopKey.current = stopBrush
  /** Edit PCs: the ACs of the PC being edited, listed under it */
  const subRows = useMemo<Swatch[]>(() => (pick !== 'ac' || pcTarget === null ? [] : seatsOfPc(pcTarget).map((k) => {
    const e = R.E[k]
    return { key: k, no: String(seatNo(k)), name: doc.acs[k].name, color: palette[k], pop: e.p, dev: e.dev, scp: e.scp, stp: e.stp, res: e.res, one: e.one }
  })), [pick, pcTarget, R, doc, palette]) // eslint-disable-line react-hooks/exhaustive-deps
  /** the seat to edit, picked in the list: the map goes to it, with room around it for the seats next door */
  const around = (units: number[], key: string, kind: FocusKind) => {
    const b = boxOf(geo, units)
    if (!b) return
    const w = (b[2] - b[0]) * 0.35 + 0.05, h = (b[3] - b[1]) * 0.35 + 0.05
    setFocus({ box: [b[0] - w, b[1] - h, b[2] + w, b[3] + h], key: `${key}:${Date.now()}`, kind })
  }
  const chooseBrush = (key: number) => {
    setErase(false); setPicking(false)
    if (pick === 'ac') { setPcSel(key); setTab('pc'); around(seatsOfPc(key).flatMap((k) => R.E[k].u), `b-pc${key}`, 'pc'); return }
    setSel(key); setTab('seat')
    if (R.E[key].u.length) around(R.E[key].u, `b-ac${key}`, 'ac')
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
  // deep colours while editing: fills no lighter than in Ready plans
  const mapLook = useMemo<Look>(() => ({ ...look, fill: Math.max(look.fill, 0.88), others: mode === 'edit' && look.others === 'hide' ? 'fade' : look.others }), [look, mode])
  const isoLines = isolating && mapLook.others === 'hide'
  const inF = useMemo(() => U.map((_, i) => shown(i)), [U, shown])
  const seatFill = useMemo(() => {
    const E = R.E
    return (k: number) => {
      if (k < 0) return themeLook().empty
      if (view.color === 'pc') return pcColor(doc, doc.acs[k].pc, EDIT_SHADE, order)
      if (view.color === 'res') return RES_COLOR[E[k].res] + (E[k].res === 'GEN' ? '' : EDIT_SHADE === 'dark' ? '' : 'b0')
      if (view.color === 'check') return !E[k].one ? '#fdba74' : E[k].ok ? '#86efac' : '#fca5a5'
      return palette[k]
    }
  }, [R, view.color, EDIT_SHADE, doc, palette, order])
  const fills = useCallback((i: number) => seatFill(own[i]), [seatFill, own])
  const movedVillages = useMemo(() => ({
    ...Object.fromEntries(Object.entries(doc.vmd ?? {}).map(([id, m]) => [id, own[m] >= 0 ? seatFill(own[m]) : ''])),
    ...Object.fromEntries(Object.entries(doc.vil ?? {}).map(([id, k]) => [id, k >= 0 ? seatFill(k) : ''])),
  }), [doc.vil, doc.vmd, own, seatFill])
  // whole-state view: one colour per PC (seat colouring), else the same as the seat colour
  const pcFillOf = useCallback((i: number) => (own[i] < 0 ? themeLook().empty : view.color === 'seat' || view.color === 'pc' ? pcColor(doc, doc.acs[own[i]].pc, EDIT_SHADE, order) : fills(i)), [own, view.color, doc, EDIT_SHADE, order, fills])
  const pairs = useMemo(() => new Set(geo.pieces.map((p) => `${p.i},${p.j}`)), [geo])
  const oneSide = useCallback((a: number, b: number) => b < 0 || a < b || !pairs.has(`${b},${a}`), [pairs])
  /** draw a piece once; when one PC/AC is shown alone, only pieces on its side */
  const draw = useCallback((a: number, b: number) => (isoLines ? inF[a] && (b < 0 || oneSide(a, b) || !inF[b]) : oneSide(a, b)), [isoLines, inF, oneSide])
  /** shapes once per plan; colours and seats go to the map as feature state */
  const unitsFc = useMemo(() => unitFeatures(geo, new Int32Array(U.length), inPlan, () => ''), [geo, inPlan, U])
  const unitState = useMemo<UnitState>(() => ({ c: U.map((_, i) => fills(i)), pcc: U.map((_, i) => pcFillOf(i)), own, inF }), [U, fills, pcFillOf, own, inF])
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
    return { k, text, at: toLonLat(x / s.p, y / s.p), color: pick === 'ac' ? pcFillOf(s.u[0]) : fills(s.u[0]), pop: s.p, active: k === sel }
  }).filter((x): x is SeatLabel => !!x), [R, U, plan, fills, pcFillOf, pick, sel, inF, look.acNameStyle]) // eslint-disable-line react-hooks/exhaustive-deps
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
    return { no: pc.no, full, at: geo.centre[at] as [number, number], fill: pcColor(doc, pc.no, EDIT_SHADE, order), line: look.pcBorder === 'own' ? pcEdge(doc, pc.no, order) : look.pcBorder === 'red' ? '#dc2626' : '#0b1220', area }
  }).filter((x): x is PcLabel => !!x)), [doc, R, U, geo, unitArea, EDIT_SHADE, look.pcBorder, order]) // eslint-disable-line react-hooks/exhaustive-deps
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
          <p className="mt-1 text-[10.5px] font-semibold text-amber-700">{intoMandal ? (picking || mandalTarget === null ? `Click: move villages into ${u.n} mandal` : erase ? (villageMandal(doc, v) === v.home ? 'Already in its own mandal' : `Click: back to ${U[v.home].n} mandal`) : villageMandal(doc, v) === mandalTarget ? (v.home === mandalTarget ? `Already in ${U[mandalTarget].n} mandal (its own)` : `Click: send it back to ${U[v.home].n} mandal`) : `Click: move into ${U[mandalTarget].n} mandal`) : picking ? 'Click: take this colour' : erase ? (cur < 0 ? 'Already in no seat' : 'Click: take out of every seat') : active !== null ? (cur === active ? `Click: take it out of AC ${seatName(active)}` : `Click: move into AC ${seatName(active)}`) : 'Click: take this colour'}</p>
        </>
      )
    }
    // what the click does, with the seat's population after it
    const avgOf = (xs: Array<{ p: number; dev: number }>) => { const x = xs.find((y) => y.p > 0 && y.dev > -100); return x ? x.p / (1 + x.dev / 100) : 0 }
    const after = (p0: number, d: number, avg: number) => (avg ? `${fmt(p0 + d)} (${sg(((p0 + d) / avg - 1) * 100)}%)` : fmt(p0 + d))
    if (mode === 'edit' && !picking && !erase && k >= 0) {
      if (pick === 'ac' && pcTarget !== null && pcTarget !== NO_PC && R.PR[pcTarget]) {
        const st = R.PR[pcTarget], ac = R.E[k], avg = avgOf(Object.values(R.PR)), mine = doc.acs[k].pc === pcTarget
        const back = mine ? (plan.acs[k].pc !== pcTarget ? `back to PC ${plan.acs[k].pc}` : 'out of every PC') : ''
        return (
          <>
            <p className="font-display text-[13px] font-extrabold text-ink-950">AC {seatName(k)}</p>
            <p className="tabular-nums text-ink-700">Population {fmt(ac.p)} · now in {doc.acs[k].pc === NO_PC ? 'no PC' : `PC ${doc.acs[k].pc}`}</p>
            <p className="mt-1 font-semibold text-ink-950">{mine ? `Click: take it out of PC ${pcTarget} (${back})` : `Click: add it to PC ${pcTarget}`}</p>
            <p className="tabular-nums text-ink-600">PC {pcTarget} becomes {after(st.p, mine ? -ac.p : ac.p, avg)}</p>
          </>
        )
      }
      if (pick === 'mandal' && active !== null) {
        const e = R.E[active], avg = seatQuota(ctx, active), mine = k === active, p0 = mpop.get(i) ?? u.p
        const back = mine ? (ctx.orig[i] !== active && ctx.orig[i] >= 0 ? `back to AC ${seatNo(ctx.orig[i])}` : 'out of every AC') : ''
        return (
          <>
            <p className="font-display text-[13px] font-extrabold text-ink-950">{u.n} <span className="font-normal text-ink-500">mandal · {u.d}</span></p>
            <p className="tabular-nums text-ink-700">Population {fmt(p0)} · SC {f1((u.sc / Math.max(u.p, 1)) * 100)}% · ST {f1((u.st / Math.max(u.p, 1)) * 100)}% · now in AC {seatName(k)}</p>
            <p className="mt-1 font-semibold text-ink-950">{mine ? `Click: take it out of AC ${seatNo(active)} (${back})` : `Click: add it to AC ${seatName(active)}`}</p>
            <p className="tabular-nums text-ink-600">AC {seatNo(active)} becomes {after(e.p, mine ? -p0 : p0, avg)}</p>
          </>
        )
      }
    }
    const hintText = mode !== 'edit'
      ? (k >= 0 ? `Click: select AC ${seatName(k)}` : 'Click: look at this mandal')
      : pick === 'ac'
        ? (k < 0 ? 'Not in any AC' : picking || pcTarget === null ? `Click: take the colour of PC ${doc.acs[k].pc}` : erase ? (doc.acs[k].pc === NO_PC ? 'Already in no PC' : `Click: take AC ${seatName(k)} out of PC ${doc.acs[k].pc}`) : doc.acs[k].pc === pcTarget ? `Click: take it out of PC ${pcTarget}` : `Click: move AC ${seatName(k)} into PC ${pcTarget}`)
        : picking || (active === null && !erase) ? (k >= 0 ? `Click: take the colour of AC ${seatName(k)}` : '') : erase ? (k < 0 ? 'Already in no seat' : 'Click: take out of every seat') : k === active ? `Click: take it out of AC ${seatName(active!)}` : `Click: move into AC ${seatName(active!)}`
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
  const livePanel = (
    <LivePanel lock={lock} level={lv} canPcs={doc.pcs.length > 1} onLock={moveLevel} lastAcPart={acPart}
      swatches={swatches} brush={pick === 'ac' ? pcTarget : active} erase={erase} picking={picking} touched={touched}
      onBrush={chooseBrush} onErase={() => { setErase(true); setPicking(false) }} onPick={() => setPicking(!picking)}
      more={pick !== 'ac' && nearAcs ? { shown: swatches.length, total: doc.acs.length, all: allSwatches, onAll: setAllSwatches } : null}
      mandal={mandalTarget !== null ? { name: U[mandalTarget].n, seat: own[mandalTarget] >= 0 ? `AC ${seatName(own[mandalTarget])}` : 'no seat', color: own[mandalTarget] >= 0 ? seatFill(own[mandalTarget]) : '#94a3b8', pop: mpop.get(mandalTarget) ?? U[mandalTarget].p } : null}
      mandalChoosing={picking || mandalTarget === null} onMandalChoose={() => { setPicking(true); setErase(false) }} onMandalHome={() => { setErase(true); setPicking(false) }}
      villagesReady={!!vin}
      resSeats={`${R.E.filter((x) => x.res === 'ST').length} / ${R.E.filter((x) => x.res === 'SC').length}`} ok={R.E.filter((x) => x.ok).length} one={R.E.filter((x) => x.one).length} n={R.E.length} changes={changeList.length} unassigned={R.unassigned.length} last={lastText}
      onColour={(key, kind, c) => apply(kind === 'pc' ? setPcColor(doc, key, c) : setAcColor(doc, key, c))}
      onStop={stopBrush} onRename={renameBrush} sub={subRows} onSub={(k) => { moveLevel(acPart); setSel(k); setPcSel(pcOrNull(doc.acs[k].pc)); setTab('seat'); around(R.E[k].u, `b-ac${k}`, 'ac') }}
      canUndo={hist.past.length > 0} canRedo={hist.future.length > 0} onUndo={() => dispatch({ t: 'undo' })} onRedo={() => dispatch({ t: 'redo' })}
      onDetails={() => { setDetails(true); setTab(pick === 'ac' ? 'pc' : 'seat') }} big={full} />
  )

  // ---- actions
  const enterFull = () => { setFull(true); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exitFull = () => { setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  presentKey.current = () => (full ? exitFull() : enterFull())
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

  const okN = R.E.filter((x) => x.ok).length
  const totP = R.E.reduce((a, x) => a + x.p, 0)
  const tPc = doc.pcs.find((x) => x.no === (tourPc ?? pcSel)) ?? doc.pcs[0]
  const tourSteps: TourStep[] = [{
    kicker: t('Whole state'), title: `${plan.code}`, caption: <>{plan.title}. {doc.acs.length} Assembly seats in {doc.pcs.length} Parliament seats.</>, bounds: null,
    onEnter: () => wholePlan(),
    figures: [{ label: t('Population'), value: fmt(totP) }, { label: t('Parliament (PC)'), value: String(doc.pcs.length) }, { label: t('Assembly (AC)'), value: String(doc.acs.length) }, { label: t('Within ±10%'), value: `${okN} / ${R.E.length}`, level: okN === R.E.length ? 'ok' : 'warn' }],
  }]
  if (tPc) {
    const ks = seatsOfPc(tPc.no), st = R.PR[tPc.no]
    tourSteps.push({
      kicker: t('Parliament (PC)'), title: `PC ${tPc.no}. ${nm(tPc.name)}`, color: pcColor(doc, tPc.no, EDIT_SHADE, order),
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

  const save = () => {
    const n = window.prompt('Name for this plan', savedAs?.name ?? `${plan.code} – my plan`)
    if (n === null) return
    const v = saveVersion(doc, n, savedAs && n.trim() === savedAs.name ? savedAs.id : undefined)
    onSaved({ id: v.id, name: v.name })
    setNotice(`Saved "${v.name}" in this browser. Find it under Mapping models → My saved plans.`)
  }
  /** delete the saved plan open now; the edits stay on screen as unsaved work */
  const deleteSaved = () => {
    if (!savedAs || !window.confirm(`Delete the saved plan "${savedAs.name}" from this browser? The map keeps your edits until you reset.`)) return
    deleteVersion(savedAs.id)
    setNotice(`Deleted "${savedAs.name}".`)
    onDeleted()
  }
  const reset = () => { if (window.confirm('Go back to the plan as delivered? (You can undo this.)')) apply(fresh(plan, ctx)) }
  const menuItem = 'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] text-ink-900 hover:bg-ink-50'
  const closeMenu = (e: React.MouseEvent) => { (e.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open') }

  const detailsBody = (
    <>
      <div className="flex items-center gap-1 border-b border-ink-100 p-1.5">
        <button onClick={() => setDetails(false)} className="rounded-md px-2 py-1.5 text-[11.5px] font-bold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="details-back">← Seats</button>
        {([['seat', 'AC'], ['pc', 'PC'], ['plan', 'Whole plan'], ['changes', `Changes${changeList.length ? ` (${changeList.length})` : ''}`]] as const).map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={cx('flex-1 rounded-md px-1 py-1.5 text-[11px] font-bold', tab === v ? 'bg-[#f2b632] text-[#1a1204]' : 'text-ink-600 hover:bg-ink-50')} data-testid={`edit-tab-${v}`}>{l}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 text-[12px]">
        {tab === 'seat' ? (
          <SeatTab mpop={mpop} ctx={ctx} plan={plan} doc={doc} R={R} B={B} k={sel ?? (unitSel !== null && own[unitSel] >= 0 ? own[unitSel] : null)} unit={unitSel} palette={palette} active={active} vin={vin}
            seatName={seatName} pcName={pcName} onApply={apply} onLiveColor={liveColor} onEdit={(k) => { if (k !== null) startEdit(k); setDetails(false) }} onZoom={(k) => zoomTo(R.E[k].u, `z${k}`)} onUnit={(i) => pickUnit(i, true)} />
        ) : tab === 'pc' ? (
          <PcTab order={order} doc={doc} R={R} B={B} pc={pcSel ?? (sel !== null ? doc.acs[sel].pc : null)} plan={plan} palette={palette} active={sel} seatName={seatName} onApply={apply} onLiveColor={liveColor} onSeat={(k) => pickSeat(k)} />
        ) : tab === 'plan' ? (
          <PlanTab ctx={ctx} doc={doc} R={R} plan={plan} palette={palette} shade={EDIT_SHADE} order={order} seatName={seatName} problems={problems} onSeat={(k) => pickSeat(k)} onPc={(n) => pickPc(n)} onUnit={(i) => pickUnit(i, true)} />
        ) : (
          <div data-testid="edit-changes">
            {changeList.length ? (
              <>
                <ul className="space-y-0.5">{changeList.map((c, i) => <li key={i} className="rounded bg-ink-50 px-2 py-1">{c}</li>)}</ul>
                <button onClick={reset} className="mt-3 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50" data-testid="edit-reset"><RotateCcw className="h-4 w-4" />Back to the delivered plan</button>
              </>
            ) : <p className="text-ink-500">No changes yet. The map shows the plan as delivered.</p>}
          </div>
        )}
      </div>
    </>
  )

  return (
    <div ref={stage} className={cx(full ? 'fixed inset-0 z-[60] flex flex-col gap-2 overflow-hidden bg-ink-50 p-2' : 'space-y-2')} data-testid="plan-editor">
      {tourOn ? (
        <Tour steps={tourSteps} map={null} onClose={() => setTourOn(false)} className="!fixed z-[80] lg:left-[20px] lg:right-[400px]"
          picker={<select value={tPc?.no ?? ''} onChange={(e) => setTourPc(+e.target.value)} aria-label="Parliament seat to walk through" className="max-w-[170px] rounded-md bg-glass/10 px-1.5 py-1 text-[11.5px] font-semibold text-white ring-1 ring-glass/15">
            {doc.pcs.map((x) => <option key={x.no} value={x.no}>PC {x.no}. {nm(x.name)}</option>)}
          </select>} />
      ) : null}

      {/* one plain bar: plan, Parliament seat, mandal search, save, present, more */}
      <div className="flex flex-wrap items-end gap-2 rounded-xl bg-ink-950 px-2.5 py-2 text-white" data-testid="edit-toolbar">
        {full ? (
          <div className="mr-2 min-w-0 self-center">
            <p className="truncate font-display text-[17px] font-extrabold leading-tight">{savedAs?.name ?? `${plan.code} · ${plan.title}`}</p>
            <p className="text-[11.5px] text-ink-300">{doc.pcs.length} Parliament · {doc.acs.length} Assembly seats · Census 2011 · analysis model, not official boundaries</p>
          </div>
        ) : (
          <label className="min-w-0"><span className="text-[11.5px] font-medium text-ink-300">Plan{savedAs ? <> · saved as <b className="text-[#f2d27a]">{savedAs.name}</b></> : null}</span>
            <select value={plan.code} onChange={(e) => onPlan(e.target.value)} className="mt-0.5 block max-w-[300px] rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="edit-plan">
              {loaded.data.plans.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}
            </select>
          </label>
        )}
        {doc.pcs.length > 1 ? (
          <label className="min-w-0"><span className="text-[11.5px] font-medium text-ink-300">Parliament (PC)</span>
            <select value={pcSel ?? ''} onChange={(e) => pickPc(e.target.value ? +e.target.value : null)} className="mt-0.5 block max-w-[260px] rounded-lg bg-white px-2 py-2 text-[13px] font-semibold text-ink-900" data-testid="pick-pc">
              <option value="">All {doc.pcs.length} Parliament seats</option>
              {doc.pcs.map((p) => <option key={p.no} value={p.no}>PC {p.no}. {p.name}{R.PR[p.no] && R.PR[p.no].res !== 'GEN' ? ` (${R.PR[p.no].res})` : ''}</option>)}
            </select>
          </label>
        ) : null}
        <div className="w-[230px]">
          <MandalFinder ctx={ctx} own={own} inPlan={inPlan} seatName={seatName} active={active} onPick={(i) => pickUnit(i, true)} onAdd={(i) => { if (active !== null) apply(moveUnits(doc, [i], active)); pickUnit(i, true) }} />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={reset} disabled={!changeList.length} className="flex items-center gap-1.5 rounded-lg bg-glass/10 px-3 py-2 text-[12.5px] font-bold text-white hover:bg-glass/20 disabled:opacity-40" title="Undo every change: back to the plan as delivered (you can still undo this)" data-testid="edit-reset-top"><RotateCcw className="h-4 w-4" />Reset</button>
          {savedAs ? <button onClick={deleteSaved} className="flex items-center gap-1.5 rounded-lg bg-glass/10 px-3 py-2 text-[12.5px] font-bold text-rose-200 hover:bg-rose-500/20" title={`Delete the saved plan "${savedAs.name}" from this browser`} data-testid="edit-delete-saved"><Trash2 className="h-4 w-4" />Delete</button> : null}
          <button onClick={save} className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[12.5px] font-bold text-ink-950 hover:bg-ink-100" title="Save this plan under a name; it appears in Mapping models" data-testid="edit-save"><Save className="h-4 w-4" />Save</button>
          {full
            ? <button onClick={exitFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-[12.5px] font-bold text-ink-950" data-testid="edit-exit-full"><Minimize2 className="h-4 w-4" />Exit (Esc)</button>
            : <button onClick={enterFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-[12.5px] font-bold text-ink-950" title="Full screen for clients; editing keeps working (P)" data-testid="edit-full"><Maximize2 className="h-4 w-4" />Full screen (P)</button>}
          <details className="relative" data-testid="edit-more">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg bg-glass/10 px-3 py-2 text-[12.5px] font-bold text-white hover:bg-glass/20">More<ChevronDown className="h-4 w-4" /></summary>
            <div className="absolute right-0 z-50 mt-1 w-[250px] rounded-xl bg-white p-1 shadow-lift ring-1 ring-ink-200" onClick={closeMenu}>
              <button className={menuItem} onClick={() => setDialog('versions')} data-testid="edit-versions"><FolderOpen className="h-4 w-4" />My saved plans</button>
              <button className={menuItem} onClick={() => { const n = window.prompt('Name for the copy', `${savedAs?.name ?? plan.code} (copy)`); if (n !== null) { const v = saveVersion(doc, n); onSaved({ id: v.id, name: v.name }); setNotice(`Saved a copy as "${v.name}".`) } }} data-testid="edit-save-copy"><Save className="h-4 w-4" />Save as a new copy</button>
              <button className={menuItem} onClick={saveFile}><FileDown className="h-4 w-4" />Download plan file</button>
              <button className={menuItem} onClick={() => file.current?.click()}><FileUp className="h-4 w-4" />Open plan file</button>
              <hr className="my-1 border-ink-100" />
              <button className={menuItem} onClick={() => setDialog('pdf')} data-testid="edit-pdf"><FileText className="h-4 w-4" />Download PDF</button>
              <button className={menuItem} onClick={csv}><FileDown className="h-4 w-4" />Seat table (CSV)</button>
              <button className={menuItem} onClick={() => { if (!full) enterFull(); setTourOn(true) }} disabled={doc.pcs.length < 1} data-testid="edit-tour"><Footprints className="h-4 w-4" />Walkthrough</button>
              <button className={menuItem} onClick={() => setShowView(true)} data-testid="edit-customize"><Palette className="h-4 w-4" />Colours and labels</button>
              <button className={menuItem} onClick={toPlanner} data-testid="edit-to-planner"><PenTool className="h-4 w-4" />Open in Scenario planner</button>
              <hr className="my-1 border-ink-100" />
              <button className={cx(menuItem, 'text-rose-700')} onClick={reset} disabled={!changeList.length}><RotateCcw className="h-4 w-4" />Back to the delivered plan</button>
            </div>
          </details>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
        </div>
      </div>
      {notice ? (
        <div className="flex items-start gap-2 text-[12px] text-ink-700">
          <p className="flex-1 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200" data-testid="edit-notice">{notice}</p>
          <button onClick={() => setNotice('')} className="rounded-lg px-2 py-2 text-ink-500 hover:bg-ink-100">Dismiss</button>
        </div>
      ) : null}

      {/* the map and the live seat list: nothing else */}
      <div className={cx('grid min-h-0 grid-cols-[minmax(0,1fr)] gap-2', full ? 'flex-1' : 'h-[calc(100vh-150px)] min-h-[560px]', view.side && (full ? 'lg:grid-cols-[minmax(0,1fr)_400px]' : 'lg:grid-cols-[minmax(0,1fr)_350px]'))} data-testid="edit-stage">
        <section ref={mapBox} className="relative min-h-[420px] overflow-hidden rounded-2xl">
          <EditMap units={unitsFc} unitState={unitState} acLines={acLines} pcLines={pcLines} activeLines={activeLines} pcSelLines={pcSelLines} mandalLines={mandalLines} districtLines={districtLines} names={names} labels={labels} pcLabels={pcLabels}
            bbox={planBox} focus={focus} activeSeat={active} editing pick={pick} dragPaint={dragPaint} paintBy={pick === 'ac' ? 'pc' : 'ac'} movedVillages={movedVillages} selectedUnit={intoMandal && mandalTarget !== null ? mandalTarget : unitSel} raised={sel} pcPicked flat={doc.pcs.length < 2} isolating={isolating} focusUnits={isoLines ? focusUnits : null} villageKey={`edit-${plan.ds}`} villageShapes={villageShapes} villageKeep={villageKeep}
            mandalFocus={intoMandal} look={mapLook} onLook={(l) => setLook({ ...l, others: look.others })} onLevel={setLevel} padRight={showView ? 300 : 0} padLeft={0} padBottom={0}
            describe={describe} onStrokeStart={onStrokeStart} onUnit={onUnit} onStrokeEnd={onStrokeEnd} onPick={(i) => pickUnit(i)} onTake={takeSeat} />
          <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
            <button onClick={wholePlan} className="flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[11.5px] font-semibold text-ink-900 shadow-lift ring-1 ring-ink-200" title="Show the whole plan" data-testid="edit-whole"><Crosshair className="h-3.5 w-3.5" />{plan.ds === 'state' && !plan.approx ? 'Whole Telangana' : 'Whole plan'}</button>
            <label className="flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[11.5px] font-semibold text-ink-900 shadow-lift ring-1 ring-ink-200">Colour by
              <select value={view.color} onChange={(e) => setView({ ...view, color: e.target.value as ColorMode })} className="rounded bg-transparent font-normal" data-testid="edit-color">
                {COLOR_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <button onClick={() => setView({ ...view, figures: !view.figures })} aria-pressed={view.figures} title="Show or hide the figures card on the map (F)"
              className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1', view.figures ? 'bg-[#f2b632] text-ink-950 ring-[#f2b632]' : 'bg-white/95 text-ink-900 ring-ink-200')} data-testid="edit-figures-toggle">
              <Calculator className="h-3.5 w-3.5" />Figures {view.figures ? 'on' : 'off'}
            </button>
          </div>
          <div className="absolute right-14 top-3 z-10">
            <button onClick={() => setView({ ...view, side: !view.side })} aria-pressed={!view.side} title={view.side ? 'Hide the side panel: the map takes the whole width' : 'Show the side panel'}
              className="flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-[11.5px] font-semibold text-ink-900 shadow-lift ring-1 ring-ink-200" data-testid="edit-side-toggle">
              {view.side ? <><PanelRightClose className="h-3.5 w-3.5" />Hide panel</> : <><PanelRightOpen className="h-3.5 w-3.5" />Show panel</>}
            </button>
          </div>
          {view.figures ? <MapFigures doc={doc} R={R} seatNo={seatNo} palette={palette} pcFill={(no) => pcColor(doc, no, EDIT_SHADE, order)} pick={pick} ac={active} pc={pcTarget} changed={changed} big={full}
            acQuota={active !== null && active >= 0 ? seatQuota(ctx, active) : 0} tol={plan.rule.tol * 100} quotaWord={plan.rule.band === 'district' ? 'District quota' : 'Quota'} /> : null}
          {showView ? (
            <div className="absolute bottom-3 right-3 top-3 z-20" data-testid="colour-panel">
              <LookPanel look={look} onChange={setLook} onClose={() => setShowView(false)} testid="edit-look" editor extra={
                <>
                  <p className="pt-1 text-[11.5px] font-semibold text-ink-600">Your colour for each PC</p>
                  <p className="text-[10.5px] text-ink-500">Its ACs get shades of it. Pick one AC's own colour under Details → AC. Saved with the plan.</p>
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

        <aside className={cx('min-h-[420px] flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100', view.side ? 'flex' : 'hidden')} data-testid="edit-details">
          {details ? detailsBody : livePanel}
        </aside>
      </div>
      {!full ? (
        <p className="px-1 text-[11px] text-ink-500">
          Click a seat in the list, then click the map (Shift+drag paints many). Alt+click looks at a mandal without moving it. Ctrl+Z undoes. Data: Census 2011 on the model's mandal units (as delivered). Muslim % is an estimate where shown. "One piece" uses mandal border contacts. Reservation "by the rule": {plan.approx ? `ST = the ${plan.rule.st_total} ACs with the highest ST % in this model; SC = each district's share (as in the model) to its highest-SC % ACs; Parliament seats are not reserved by a rule here. Seats sit on the state mandal map, where Mancherial town and Naspur are cut a little differently from the model's own Census units` : plan.rule.sc === 'district_quota' ? 'ST = the 16 ACs with the highest ST % statewide; SC = each district\'s share to its highest-SC % ACs; Parliament: 2 highest ST % are ST, then 4 highest SC % are SC' : plan.rule.st ? 'ST 2 (3rd possible), SC 2 (3rd possible), SC ACs should not touch; PC 1 general, PC 2 possibly SC' : 'the highest-SC % AC is SC'}. Your edits are kept in this browser; Save keeps a named copy that Mapping models lists.
        </p>
      ) : null}
      {dialog === 'versions' ? <VersionsDialog plans={loaded.data.plans} onClose={closeDialog} onOpen={(v) => { setDialog(null); setNotice(`Opened "${v.name}".`); onOpen(v.doc, { id: v.id, name: v.name }) }} onExport={(v) => download(`${v.code}-${v.name.replace(/[^a-z0-9]+/gi, '-')}.json`, exportJson(v.doc, v.name))} /> : null}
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
