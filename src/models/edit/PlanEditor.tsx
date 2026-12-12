import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import {
  AlertTriangle, Check, ChevronDown, ChevronRight, Crosshair, FileDown, FileText, FileUp, FolderOpen, Loader2, Maximize2, Minimize2,
  MousePointerClick, PenTool, Redo2, RotateCcw, Save, Search, SlidersHorizontal, Trash2, Undo2, X,
} from 'lucide-react'
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { cx, fmt } from '../../lib/format'
import type { Ctx, PPlan, Res } from '../pcedit/logic'
import { EditMap, type SeatLabel } from './EditMap'
import type { UnitGeo } from './geo'
import { boxOf, buildGeo, linesWhere, toLonLat, unitFeatures } from './geo'
import type { Doc, Loaded, Result, Version } from './state'
import {
  changes, ctxFor, deleteVersion, evalDoc, exportJson, fresh, listVersions, loadEditorData, loadWork, moveUnits, parseImport, pcColor, pcResChoice,
  RES_COLOR, renamePc, renameSeat, resWord, saveVersion, saveWork, seatPalette, seatRes, seatToPc,
} from './state'

/**
 * Plan editor (#/models/edit/<plan>[/<Lok Sabha no>]): every imported plan, freely editable at mandal level, in the same
 * way as the Scenario planner. Pick a Lok Sabha seat, an Assembly seat or a mandal from the lists (or on the map);
 * with an Assembly seat picked, a click adds a mandal to it, a click on one of its own mandals takes it out, and
 * Shift + drag paints. Figures and checks follow every change. Numbers are the model's own (Census 2011 on its units).
 */
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const RES_OPTS: Array<[Res | '', string]> = [['', 'By the rule'], ['GEN', 'General'], ['SC', 'SC'], ['ST', 'ST']]
type ColorMode = 'seat' | 'pc' | 'res' | 'check'
const COLOR_MODES: Array<[ColorMode, string]> = [['seat', 'Assembly seat'], ['pc', 'Lok Sabha seat'], ['res', 'Reservation'], ['check', '±10% check']]
interface View { basemap: boolean; labels: boolean; mandalNames: boolean; districts: boolean; fill: number; bold: boolean; color: ColorMode }
const VIEW_KEY = 'tsd-model-edit-view-v1'
const DEFAULT_VIEW: View = { basemap: true, labels: true, mandalNames: true, districts: true, fill: 0.72, bold: false, color: 'seat' }
const loadView = (): View => { try { return { ...DEFAULT_VIEW, ...JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}') } } catch { return DEFAULT_VIEW } }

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
  const [pcSel, setPcSel] = useState<number | null>(() => (args.current.code === plan.code && args.current.pc && plan.pcs.some((p) => p.no === args.current.pc) ? args.current.pc : null))
  const [active, setActive] = useState<number | null>(null)
  const [unitSel, setUnitSel] = useState<number | null>(null)
  const [tab, setTab] = useState<'seat' | 'pc' | 'plan' | 'changes'>(() => (pcSel ? 'pc' : 'plan'))
  const [view, setView] = useState<View>(loadView)
  const [showView, setShowView] = useState(false)
  const [full, setFull] = useState(false)
  const [focus, setFocus] = useState<{ box: [number, number, number, number]; key: string } | null>(null)
  const [dialog, setDialog] = useState<'versions' | 'pdf' | null>(null)
  const closeDialog = useCallback(() => setDialog(null), [])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const strokeBase = useRef<Doc | null>(null)
  const strokeAct = useRef<'add' | 'remove' | null>(null)
  const activeRef = useRef(active)
  activeRef.current = active

  const R: Result = useMemo(() => evalDoc(ctx, doc), [ctx, doc])
  const B: Result = useMemo(() => evalDoc(ctx, fresh(plan, ctx)), [ctx, plan])
  const palette = useMemo(() => seatPalette(doc), [doc])
  const inPlan = R.inPlan
  const own = useMemo(() => Int32Array.from(doc.own), [doc.own])
  const pcOfSeat = (k: number) => (k < 0 ? -1 : doc.acs[k].pc)
  const seatNo = (k: number) => plan.acs[k].no
  const seatName = (k: number) => `${seatNo(k)}. ${doc.acs[k].name}`
  const pcName = (no: number) => doc.pcs.find((p) => p.no === no)?.name ?? `Lok Sabha ${no}`
  const seatsOfPc = (no: number) => doc.acs.map((a, k) => (a.pc === no ? k : -1)).filter((k) => k >= 0)
  const changeList = useMemo(() => changes(ctx, doc), [ctx, doc])

  // URL, saving, view settings, keys, full screen
  useEffect(() => { history.replaceState(null, '', `#/models/edit/${encodeURIComponent(plan.code)}${pcSel ? `/${pcSel}` : ''}`) }, [plan.code, pcSel])
  // opened on a Lok Sabha seat (link from a ready plan): zoom to it once
  useEffect(() => { if (pcSel) zoomTo(seatsOfPc(pcSel).flatMap((k) => R.E[k].u), `start${pcSel}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => saveWork(doc, ctx), 250); return () => clearTimeout(t) }, [doc, ctx])
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)) } catch { /* ignore */ } }, [view])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); dispatch({ t: e.shiftKey ? 'redo' : 'undo' }) }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); dispatch({ t: 'redo' }) }
      else if (e.key === 'Escape') setActive(null)
    }
    const f = () => { if (!document.fullscreenElement) setFull(false) }
    window.addEventListener('keydown', k)
    document.addEventListener('fullscreenchange', f)
    return () => { window.removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', f) }
  }, [])

  const zoomTo = useCallback((units: number[], key: string) => { const b = boxOf(geo, units); if (b) setFocus({ box: b, key: `${key}:${Date.now()}` }) }, [geo])
  const pickPc = (no: number | null) => {
    setPcSel(no)
    if (no === null) { setFocus({ box: geo.bbox, key: `all:${Date.now()}` }); return }
    setTab('pc')
    zoomTo(seatsOfPc(no).flatMap((k) => R.E[k].u), `pc${no}`)
  }
  const pickSeat = (k: number | null, zoom = true) => {
    setActive(k)
    if (k === null) return
    setPcSel(doc.acs[k].pc)
    setTab('seat')
    if (zoom) zoomTo(R.E[k].u.length ? R.E[k].u : seatsOfPc(doc.acs[k].pc).flatMap((j) => R.E[j].u), `ac${k}`)
  }
  const pickUnit = (i: number | null, zoom = false) => {
    setUnitSel(i)
    if (i === null) return
    setTab('seat')
    if (own[i] >= 0) setPcSel(doc.acs[own[i]].pc)
    if (zoom) { const b = geo.box[i]; const pad = 0.12; setFocus({ box: [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad], key: `u${i}:${Date.now()}` }) }
  }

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

  // ---- map layers
  const fills = useMemo(() => {
    const E = R.E
    return (i: number) => {
      const k = own[i]
      if (k < 0) return '#ffffff'
      if (view.color === 'pc') return pcColor(doc, doc.acs[k].pc)
      if (view.color === 'res') return RES_COLOR[E[k].res] + (E[k].res === 'GEN' ? '' : 'b0')
      if (view.color === 'check') return !E[k].one ? '#fdba74' : E[k].ok ? '#86efac' : '#fca5a5'
      return palette[k]
    }
  }, [R, own, view.color, doc, palette])
  const pairs = useMemo(() => new Set(geo.pieces.map((p) => `${p.i},${p.j}`)), [geo])
  const oneSide = useCallback((a: number, b: number) => b < 0 || a < b || !pairs.has(`${b},${a}`), [pairs])
  const unitsFc = useMemo(() => unitFeatures(geo, own, inPlan, fills), [geo, own, inPlan, fills])
  const acLines = useMemo(() => linesWhere(geo, inPlan, (a, b) => oneSide(a, b) && (b < 0 || own[a] !== own[b])), [geo, inPlan, own, oneSide])
  const pcLines = useMemo(() => linesWhere(geo, inPlan, (a, b) => oneSide(a, b) && (b < 0 || pcOfSeat(own[a]) !== pcOfSeat(own[b]))), [geo, inPlan, own, oneSide, doc.acs]) // eslint-disable-line react-hooks/exhaustive-deps
  const activeLines = useMemo(() => (active === null ? { type: 'MultiLineString' as const, coordinates: [] } : linesWhere(geo, inPlan, (a, b) => own[a] === active && (b < 0 || own[b] !== active))), [geo, inPlan, own, active])
  const mandalLines = useMemo(() => linesWhere(geo, inPlan, (a, b) => b >= 0 && oneSide(a, b)), [geo, inPlan, oneSide])
  const districtLines = useMemo(() => (view.districts ? linesWhere(geo, inPlan, (a, b) => b >= 0 && oneSide(a, b) && U[a].d !== U[b].d) : { type: 'MultiLineString' as const, coordinates: [] }), [geo, inPlan, oneSide, U, view.districts])
  const names = useMemo<FeatureCollection>(() => ({ type: 'FeatureCollection', features: U.map((u, i) => (inPlan[i] ? { type: 'Feature' as const, properties: { n: u.n, p: u.p }, geometry: { type: 'Point' as const, coordinates: geo.centre[i] } } : null)).filter((f): f is NonNullable<typeof f> => !!f) }), [U, inPlan, geo])
  const labels = useMemo<SeatLabel[]>(() => R.E.map((s, k) => {
    if (!s.p) return null
    let x = 0, y = 0
    for (const i of s.u) { x += U[i].cx * U[i].p; y += U[i].cy * U[i].p }
    const many = plan.acs.length > 40
    const r = s.res !== 'GEN' ? ` (${s.res})` : ''
    return { k, text: many ? `${seatNo(k)}${r}` : `${seatName(k)}${r}`, at: toLonLat(x / s.p, y / s.p), color: fills(s.u[0]), pop: s.p, active: k === active }
  }).filter((x): x is SeatLabel => !!x), [R, U, plan, fills, active]) // eslint-disable-line react-hooks/exhaustive-deps

  const describe = (i: number): ReactNode => {
    const u = U[i], k = own[i]
    return (
      <>
        <p className="font-display text-[13px] font-extrabold text-ink-950">{u.n}</p>
        <p className="text-ink-500">{u.d}{u.k === 'ward' ? ' · city ward' : ''}</p>
        <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(u.p)} · SC {f1((u.sc / Math.max(u.p, 1)) * 100)}% · ST {f1((u.st / Math.max(u.p, 1)) * 100)}%{u.mu != null ? ` · Muslim ${f1((u.mu / Math.max(u.p, 1)) * 100)}%` : ''}</p>
        <p className="mt-0.5 text-ink-700">{k >= 0 ? <>Seat <b>{seatName(k)}</b> · Lok Sabha {doc.acs[k].pc}</> : <b className="text-rose-700">Not in any seat</b>}</p>
        {active !== null ? <p className="mt-1 text-[10.5px] font-semibold text-amber-700">Click: {k === active ? 'take out of' : 'add to'} {seatName(active)}</p> : null}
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
    const head = ['Seat no', 'Seat', 'Lok Sabha', 'Population', 'Dev %', 'Within band', 'SC %', 'ST %', ...(ctx.ds.muslim ? ['Muslim % (est.)'] : []), 'Reservation', 'One piece', 'Mandals']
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
  const problems = R.E.filter((s) => !s.ok || !s.one).length
  const hdr = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200 bg-white text-ink-800 hover:bg-ink-50 disabled:opacity-40'

  return (
    <div className="space-y-2" data-testid="plan-editor">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-2 ring-1 ring-ink-100">
        <label className="flex items-center gap-2 pl-1 text-[12px] font-bold">Plan
          <select value={plan.code} onChange={(e) => onPlan(e.target.value)} className="max-w-[360px] rounded-lg bg-white px-2 py-1.5 text-[12px] font-normal ring-1 ring-ink-200" data-testid="edit-plan">
            {loaded.data.plans.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}
          </select>
        </label>
        <button onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} className={hdr} title="Undo (Ctrl+Z)" data-testid="edit-undo"><Undo2 className="h-4 w-4" />Undo</button>
        <button onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} className={hdr} title="Redo (Ctrl+Shift+Z)" data-testid="edit-redo"><Redo2 className="h-4 w-4" />Redo</button>
        <button onClick={() => { const n = window.prompt('Name for this version', `${plan.code} – my version`); if (n !== null) { saveVersion(doc, n); setNotice(`Saved "${n || 'My version'}" in this browser. Find it under My versions.`) } }} className={hdr} data-testid="edit-save-version"><Save className="h-4 w-4" />Save version</button>
        <button onClick={() => setDialog('versions')} className={hdr} data-testid="edit-versions"><FolderOpen className="h-4 w-4" />My versions</button>
        <button onClick={saveFile} className={hdr} title="Download this plan as a file you can open again here"><FileDown className="h-4 w-4" />Save file</button>
        <button onClick={() => file.current?.click()} className={hdr} title="Open a plan file saved from here"><FileUp className="h-4 w-4" />Open file</button>
        <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
        <button onClick={csv} className={hdr} title="Seat table as a spreadsheet (CSV)"><FileDown className="h-4 w-4" />CSV</button>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button onClick={toPlanner} className="flex items-center gap-1.5 rounded-lg bg-teal-500 px-2.5 py-1.5 text-[12px] font-bold text-white hover:bg-teal-400" title="Open this plan in the Scenario planner to change single villages (opens a new tab)" data-testid="edit-to-planner"><PenTool className="h-4 w-4" />Open in Scenario planner</button>
          <button onClick={() => setDialog('pdf')} className="flex items-center gap-1.5 rounded-lg bg-ink-950 px-2.5 py-1.5 text-[12px] font-bold text-white" data-testid="edit-pdf"><FileText className="h-4 w-4" />Download PDF</button>
          <button onClick={enterFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-2.5 py-1.5 text-[12px] font-bold text-ink-950" data-testid="edit-full"><Maximize2 className="h-4 w-4" />Full screen</button>
        </div>
      </div>
      {notice ? (
        <div className="flex items-start gap-2 text-[12px] text-ink-700">
          <p className="flex-1 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200" data-testid="edit-notice">{notice}</p>
          <button onClick={() => setNotice('')} className="rounded-lg px-2 py-2 text-ink-500 hover:bg-ink-100">Dismiss</button>
        </div>
      ) : null}

      <div ref={stage} className={cx('grid gap-2', full ? 'fixed inset-0 z-[60] grid-rows-[auto_minmax(0,1fr)] bg-ink-50 p-2' : '')} data-testid="edit-stage">
        {full ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-ink-100">
            <p className="font-display text-[17px] font-extrabold text-ink-950">{plan.code} · {plan.title}</p>
            <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">Analysis model · not official boundaries</span>
            <div className="ml-auto flex items-center gap-1.5">
              <button onClick={() => dispatch({ t: 'undo' })} disabled={!hist.past.length} className={hdr}><Undo2 className="h-4 w-4" />Undo</button>
              <button onClick={() => dispatch({ t: 'redo' })} disabled={!hist.future.length} className={hdr}><Redo2 className="h-4 w-4" />Redo</button>
              <button onClick={exitFull} className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-2.5 py-1.5 text-[12px] font-bold text-ink-950" data-testid="edit-exit-full"><Minimize2 className="h-4 w-4" />Exit full screen</button>
            </div>
          </div>
        ) : null}
        <div className={cx('grid min-h-0 gap-2', 'lg:grid-cols-[300px_minmax(0,1fr)_380px]', full ? 'h-full' : 'lg:h-[calc(100vh-170px)] lg:min-h-[560px]')}>
          {/* ---------------- pickers */}
          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100" data-testid="edit-pickers">
            <div className="space-y-2 border-b border-ink-100 p-3 text-[12px]">
              <div className={cx('rounded-xl p-2.5 text-[11.5px] leading-[1.45]', active !== null ? 'bg-amber-50 text-ink-800 ring-1 ring-amber-200' : 'bg-ink-50 text-ink-700')} data-testid="edit-status">
                {active !== null ? (
                  <>
                    <p><b>Editing <span className="rounded px-1" style={{ background: palette[active] }}>{seatName(active)}</span></b></p>
                    <p className="mt-0.5">Click a mandal to add it; click one of its own mandals to take it out. Hold <b>Shift</b> and drag to paint several. Alt+click just looks.</p>
                    <button onClick={() => setActive(null)} className="mt-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="edit-stop">Stop editing (Esc)</button>
                  </>
                ) : <p><MousePointerClick className="mr-1 inline h-3.5 w-3.5" />Pick an <b>Assembly seat</b> to edit it, then click mandals on the map. Clicking now only shows details.</p>}
              </div>
              <label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Lok Sabha seat</span>
                <select value={pcSel ?? ''} onChange={(e) => pickPc(e.target.value ? +e.target.value : null)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-1.5 ring-1 ring-ink-200" data-testid="pick-pc">
                  <option value="">All {doc.pcs.length} Lok Sabha seats (whole plan)</option>
                  {doc.pcs.map((p) => <option key={p.no} value={p.no}>{p.no}. {p.name}{R.PR[p.no] && R.PR[p.no].res !== 'GEN' ? ` (${R.PR[p.no].res})` : ''}</option>)}
                </select>
              </label>
              <label className="block"><span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Assembly seat to edit</span>
                <select value={active ?? ''} onChange={(e) => pickSeat(e.target.value === '' ? null : +e.target.value)} className="mt-0.5 w-full rounded-lg bg-white px-2 py-1.5 ring-1 ring-ink-200" data-testid="pick-ac">
                  <option value="">None (look only)</option>
                  {doc.pcs.map((p) => (
                    <optgroup key={p.no} label={`Lok Sabha ${p.no}. ${p.name}`}>
                      {seatsOfPc(p.no).map((k) => <option key={k} value={k}>{seatName(k)}{R.E[k].res !== 'GEN' ? ` (${R.E[k].res})` : ''}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <MandalFinder ctx={ctx} own={own} inPlan={inPlan} seatName={seatName} active={active} onPick={(i) => pickUnit(i, true)} onAdd={(i) => { if (active !== null) apply(moveUnits(doc, [i], active)); pickUnit(i, true) }} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-2" data-testid="edit-tree">
              {doc.pcs.map((p) => {
                const st = R.PR[p.no], open = pcSel === p.no
                return (
                  <div key={p.no} className={cx('mb-1 rounded-xl', open ? 'bg-ink-50 ring-1 ring-ink-200' : '')}>
                    <button onClick={() => pickPc(open ? null : p.no)} className="flex w-full items-center gap-1.5 rounded-xl px-2 py-1.5 text-left text-[12px] hover:bg-ink-50" data-testid="tree-pc">
                      {open ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                      <i className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: pcColor(doc, p.no) }} />
                      <span className="min-w-0 flex-1 truncate font-semibold">{p.no}. {p.name}</span>
                      {st && st.res !== 'GEN' ? <span className="rounded px-1 text-[10px] font-bold text-white" style={{ background: RES_COLOR[st.res] }}>{st.res}</span> : null}
                      <span className="text-[10.5px] tabular-nums text-ink-500">{st?.acs.length ?? 0}</span>
                    </button>
                    {open ? (
                      <div className="pb-1 pl-5 pr-1">
                        {seatsOfPc(p.no).map((k) => {
                          const s = R.E[k]
                          return (
                            <button key={k} onClick={() => pickSeat(active === k ? null : k)} className={cx('flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[11.5px]', active === k ? 'bg-amber-100 ring-1 ring-amber-300' : 'hover:bg-white')} data-testid="tree-ac">
                              <i className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: palette[k] }} />
                              <span className="min-w-0 flex-1 truncate">{seatName(k)}</span>
                              {s.res !== 'GEN' ? <span className="text-[10px] font-bold" style={{ color: RES_COLOR[s.res] }}>{s.res}</span> : null}
                              <span className={cx('w-12 text-right text-[10.5px] tabular-nums', s.ok ? 'text-emerald-700' : 'font-bold text-rose-700')}>{sg(s.dev)}%</span>
                              {!s.one ? <AlertTriangle className="h-3 w-3 text-orange-600" /> : null}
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
          <section className={cx('relative min-h-[420px]', !full && 'h-[70vh] lg:h-auto')}>
            <EditMap units={unitsFc} acLines={acLines} pcLines={pcLines} activeLines={activeLines} mandalLines={mandalLines} districtLines={districtLines} names={names} labels={labels}
              bbox={geo.bbox} focus={focus} activeSeat={active} selectedUnit={unitSel} basemap={view.basemap} showLabels={view.labels} mandalNames={view.mandalNames} fill={view.fill} bold={view.bold}
              describe={describe} onStrokeStart={onStrokeStart} onUnit={onUnit} onStrokeEnd={onStrokeEnd} onPick={(i) => pickUnit(i)} />
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
              <label className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200">Colour by
                <select value={view.color} onChange={(e) => setView({ ...view, color: e.target.value as ColorMode })} className="rounded bg-transparent font-normal" data-testid="edit-color">
                  {COLOR_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <button onClick={() => pickPc(null)} className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200" title="Show the whole plan"><Crosshair className="h-3.5 w-3.5" />Whole plan</button>
              <button onClick={() => setShowView(!showView)} className="flex items-center gap-1 rounded-xl bg-white/95 px-2 py-1 text-[11.5px] font-semibold shadow-lift ring-1 ring-ink-200" data-testid="edit-customize"><SlidersHorizontal className="h-3.5 w-3.5" />Customize</button>
            </div>
            {showView ? (
              <div className="absolute left-3 top-12 z-20 w-[250px] space-y-1.5 rounded-xl bg-white p-3 text-[12px] shadow-lift ring-1 ring-ink-200">
                {([['basemap', 'Background map'], ['labels', 'Seat labels'], ['mandalNames', 'Mandal names'], ['districts', 'District lines'], ['bold', 'Bold lines']] as Array<[keyof View, string]>).map(([k, l]) => (
                  <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!view[k]} onChange={(e) => setView({ ...view, [k]: e.target.checked })} />{l}</label>
                ))}
                <label className="block">Fill strength<input type="range" min={0.2} max={1} step={0.05} value={view.fill} onChange={(e) => setView({ ...view, fill: +e.target.value })} className="w-full" /></label>
                <Legend mode={view.color} />
              </div>
            ) : null}
          </section>

          {/* ---------------- details */}
          <aside className="flex min-h-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-ink-100" data-testid="edit-details">
            <div className="flex gap-0.5 border-b border-ink-100 p-1.5">
              {([['seat', 'Seat'], ['pc', 'Lok Sabha'], ['plan', 'Whole plan'], ['changes', `Changes${changeList.length ? ` (${changeList.length})` : ''}`]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setTab(v)} className={cx('flex-1 rounded-lg px-1.5 py-1.5 text-[11.5px] font-bold', tab === v ? 'bg-ink-950 text-white' : 'text-ink-600 hover:bg-ink-50')} data-testid={`edit-tab-${v}`}>{l}</button>
              ))}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 text-[12px]">
              {tab === 'seat' ? (
                <SeatTab ctx={ctx} plan={plan} doc={doc} R={R} B={B} k={active ?? (unitSel !== null && own[unitSel] >= 0 ? own[unitSel] : null)} unit={unitSel} palette={palette} active={active}
                  seatName={seatName} pcName={pcName} onApply={apply} onEdit={(k) => pickSeat(k, false)} onZoom={(k) => zoomTo(R.E[k].u, `z${k}`)} onUnit={(i) => pickUnit(i, true)} />
              ) : tab === 'pc' ? (
                <PcTab doc={doc} R={R} B={B} pc={pcSel ?? (active !== null ? doc.acs[active].pc : null)} plan={plan} palette={palette} active={active} seatName={seatName} onApply={apply} onSeat={(k) => pickSeat(k)} />
              ) : tab === 'plan' ? (
                <PlanTab ctx={ctx} doc={doc} R={R} plan={plan} palette={palette} seatName={seatName} problems={problems} onSeat={(k) => pickSeat(k)} onPc={(n) => pickPc(n)} onUnit={(i) => pickUnit(i, true)} />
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
        Data: Census 2011 on the model's mandal units (as delivered). Muslim % is an estimate where shown. "One piece" uses mandal border contacts. Reservation "by the rule": {plan.rule.sc === 'district_quota' ? 'ST = the 16 seats with the highest ST % statewide; SC = each district\'s share to its highest-SC % seats; Lok Sabha: 2 highest ST % are ST, then 4 highest SC % are SC' : plan.rule.st ? 'ST 2 (3rd possible), SC 2 (3rd possible), SC seats should not touch; Lok Sabha 1 general, 2 possibly SC' : 'the highest-SC % seat is SC'}. Your edits are kept in this browser; save a version or a file to keep copies.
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
      <span className="flex items-center gap-1"><i className="h-0.5 w-4 bg-ink-950" />Seat line</span>
      <span className="flex items-center gap-1"><i className="h-1 w-4 bg-rose-600" />Lok Sabha line</span>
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
      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Find a mandal</span>
      <div className="mt-0.5 flex items-center gap-1 rounded-lg px-2 ring-1 ring-ink-200"><Search className="h-3.5 w-3.5 text-ink-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a mandal or district name" className="w-full bg-transparent py-1.5 outline-none" data-testid="pick-mandal" />
        {q ? <button onClick={() => setQ('')} className="text-ink-400"><X className="h-3.5 w-3.5" /></button> : null}
      </div>
      {hits.length ? (
        <ul className="absolute left-0 right-0 z-30 mt-1 max-h-[300px] overflow-y-auto rounded-xl bg-white p-1 shadow-lift ring-1 ring-ink-200" data-testid="mandal-hits">
          {hits.map(({ u, i }) => (
            <li key={i} className="flex items-center gap-1 rounded-lg px-1.5 py-1 hover:bg-ink-50">
              <button onClick={() => { onPick(i); setQ('') }} className="min-w-0 flex-1 text-left">
                <span className="block truncate font-semibold">{u.n}</span>
                <span className="block truncate text-[10.5px] text-ink-500">{u.d} · {own[i] >= 0 ? `seat ${seatName(own[i])}` : 'not in any seat'}</span>
              </button>
              {active !== null && own[i] !== active ? <button onClick={() => { onAdd(i); setQ('') }} className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-bold text-amber-900 hover:bg-amber-200" data-testid="mandal-add">Add to {seatName(active).split('.')[0]}</button> : null}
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

function SeatTab({ ctx, plan, doc, R, B, k, unit, palette, active, seatName, pcName, onApply, onEdit, onZoom, onUnit }: {
  ctx: Ctx; plan: PPlan; doc: Doc; R: Result; B: Result; k: number | null; unit: number | null; palette: string[]; active: number | null
  seatName: (k: number) => string; pcName: (n: number) => string; onApply: (d: Doc) => void; onEdit: (k: number | null) => void; onZoom: (k: number) => void; onUnit: (i: number) => void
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
            <option value="">Move to seat…</option>
            {others.map((j) => <option key={j} value={j}>{seatName(j)}{near.has(j) ? ' (touching)' : ''}</option>)}
          </select>
          {cur >= 0 ? <button onClick={() => onApply(moveUnits(doc, [unit], -1))} className="rounded-lg bg-white px-2 py-1 font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">Take out</button> : null}
          {cur !== ctx.orig[unit] ? <button onClick={() => onApply(moveUnits(doc, [unit], ctx.orig[unit]))} className="rounded-lg bg-white px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50">Put back</button> : null}
        </div>
      </div>
    )
  })() : null
  if (k === null) return <>{unitCard}<p className="text-ink-500">Pick an Assembly seat in the list on the left (or click a mandal on the map) to see its figures here.</p></>
  const s = R.E[k], b = B.E[k], a = doc.acs[k], meta = plan.acs[k]
  const rest = 100 - s.scp - s.stp - (ctx.ds.muslim ? s.mup : 0)
  const ds = Object.entries(s.ds).sort((x, y) => y[1] - x[1])
  return (
    <div className="space-y-2.5" data-testid="seat-tab">
      {unitCard}
      <div className="flex items-center gap-2">
        <i className="h-4 w-4 shrink-0 rounded ring-1 ring-black/10" style={{ background: palette[k] }} />
        <div className="min-w-0"><p className="font-display text-[15px] font-extrabold leading-tight">Assembly seat {meta.no}</p><p className="truncate text-[10.5px] text-ink-500">Home district: {meta.d}</p></div>
        <div className="ml-auto flex shrink-0 gap-1">
          <button onClick={() => onZoom(k)} className="rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50">Zoom</button>
          {active === k ? <button onClick={() => onEdit(null)} className="rounded-lg bg-amber-100 px-2 py-1 font-bold text-amber-900 ring-1 ring-amber-300">Editing</button>
            : <button onClick={() => onEdit(k)} className="rounded-lg bg-ink-950 px-2 py-1 font-bold text-white" data-testid="seat-edit">Edit this seat</button>}
        </div>
      </div>
      <label className="block"><span className="text-[10.5px] text-ink-500">Name</span><NameInput value={a.name} onCommit={(v) => onApply(renameSeat(doc, k, v))} testid="seat-name" /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block"><span className="text-[10.5px] text-ink-500">Lok Sabha seat</span>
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
        <Stat k="Reservation" v={<>{resWord(s.res)}{s.maybe ? <span className="text-[10.5px] font-semibold text-ink-500"> ({s.maybe}?)</span> : null}</>} />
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
                <td className="w-7 text-right"><button onClick={() => onApply(moveUnits(doc, [i], -1))} title="Take out of this seat" className="rounded p-0.5 text-ink-400 hover:bg-rose-50 hover:text-rose-700"><X className="h-3.5 w-3.5" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {(() => { const gone = B.E[k].u.filter((i) => doc.own[i] !== k); return gone.length ? <p className="mt-1 text-[11px] text-ink-500">Moved out: {gone.map((i) => U[i].n).join(', ')}</p> : null })()}
      </div>
    </div>
  )
}

function PcTab({ doc, R, B, pc, plan, palette, active, seatName, onApply, onSeat }: {
  doc: Doc; R: Result; B: Result; pc: number | null; plan: PPlan; palette: string[]; active: number | null; seatName: (k: number) => string; onApply: (d: Doc) => void; onSeat: (k: number) => void
}) {
  if (pc === null) return <p className="text-ink-500">Pick a Lok Sabha seat in the list on the left to see its figures here.</p>
  const st = R.PR[pc], b = B.PR[pc], meta = doc.pcs.find((p) => p.no === pc)!
  return (
    <div className="space-y-2.5" data-testid="pc-tab">
      <div className="flex items-center gap-2"><span className="font-display text-[15px] font-extrabold">Lok Sabha seat {pc}</span>{st.note ? <span className="rounded bg-ink-100 px-1.5 text-[10.5px] font-semibold">{st.note}</span> : null}</div>
      <label className="block"><span className="text-[10.5px] text-ink-500">Name</span><NameInput value={meta.name} onCommit={(v) => onApply(renamePc(doc, pc, v))} testid="pc-name" /></label>
      <label className="block"><span className="text-[10.5px] text-ink-500">Reservation</span>
        <select value={meta.res ?? ''} onChange={(e) => onApply(pcResChoice(doc, pc, (e.target.value || null) as Res | null))} className="w-full rounded-lg bg-white px-1.5 py-1.5 ring-1 ring-ink-200" data-testid="pc-res">
          {RES_OPTS.map(([v, l]) => <option key={v} value={v}>{v ? l : `${l}: ${resWord(st.auto)}`}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-1.5">
        <Stat k="Population" v={fmt(st.p)} />
        <Stat k="vs Lok Sabha average" v={`${sg(st.dev)}%`} />
        <Stat k="Assembly seats" v={st.acs.length} />
        <Stat k="SC %" v={<>{f1(st.scp)}{st.scRank ? <span className="text-[10px] font-semibold text-ink-500"> #{st.scRank}</span> : null}</>} />
        <Stat k="ST %" v={<>{f1(st.stp)}{st.stRank ? <span className="text-[10px] font-semibold text-ink-500"> #{st.stRank}</span> : null}</>} />
        <Stat k="One piece" v={st.one ? 'Yes' : 'No'} tone={st.one ? 'good' : 'bad'} />
      </div>
      {b && (b.p !== st.p || b.res !== st.res) ? <p className="text-[11px] text-ink-500">Delivered plan: population {fmt(b.p)}, {resWord(b.res)}.</p> : null}
      <table className="w-full text-[11.5px]" data-testid="pc-seats">
        <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">Seat</th><th className="text-right">Population</th><th className="text-right">Dev.</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
        <tbody>{st.acs.map((k) => { const s = R.E[k]; return (
          <tr key={k} onClick={() => onSeat(k)} className={cx('cursor-pointer border-b border-ink-100', active === k ? 'bg-amber-50' : 'hover:bg-ink-50')}>
            <td className="py-1"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: palette[k] }} />{seatName(k)}{!s.one ? ' ⚠' : ''}</td>
            <td className="text-right tabular-nums">{fmt(s.p)}</td>
            <td className={cx('text-right tabular-nums', s.ok ? 'text-emerald-700' : 'font-bold text-rose-700')}>{sg(s.dev)}</td>
            <td className="text-right tabular-nums">{f1(s.scp)}</td><td className="text-right tabular-nums">{f1(s.stp)}</td>
            <td className="pl-1">{s.res === 'GEN' ? 'Gen' : s.res}</td>
          </tr>) })}</tbody>
      </table>
      <p className="text-[11px] text-ink-500">To move a whole Assembly seat to another Lok Sabha seat, open the seat and change its "Lok Sabha seat". {plan.pcs.length > 2 ? `Lok Sabha average: ${fmt(R.total / plan.pcs.length)}.` : ''}</p>
    </div>
  )
}

function PlanTab({ ctx, doc, R, plan, palette, seatName, problems, onSeat, onPc, onUnit }: {
  ctx: Ctx; doc: Doc; R: Result; plan: PPlan; palette: string[]; seatName: (k: number) => string; problems: number; onSeat: (k: number) => void; onPc: (n: number) => void; onUnit: (i: number) => void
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
        <Stat k="Assembly seats" v={E.length} />
        <Stat k="Lok Sabha seats" v={plan.pcs.length} />
        <Stat k="Population" v={fmt(R.total)} />
        <Stat k="Within ±10%" v={`${E.length - out.length} / ${E.length}`} tone={out.length ? 'bad' : 'good'} />
        <Stat k="In one piece" v={`${E.length - broken.length} / ${E.length}`} tone={broken.length ? 'bad' : 'good'} />
        <Stat k="Mandals not in a seat" v={R.unassigned.length} tone={R.unassigned.length ? 'bad' : 'good'} />
        <Stat k="ST / SC seats" v={`${cnt('ST')} / ${cnt('SC')}`} />
        <Stat k="ST / SC Lok Sabha" v={`${pcs.filter((p) => p.res === 'ST').length} / ${pcs.filter((p) => p.res === 'SC').length}`} />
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
          <p className="mb-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Lok Sabha seats</p>
          <table className="w-full text-[11.5px]" data-testid="plan-pcs">
            <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">Lok Sabha</th><th className="text-right">ACs</th><th className="text-right">Population</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
            <tbody>{pcs.map((p) => (
              <tr key={p.no} onClick={() => onPc(p.no)} className="cursor-pointer border-b border-ink-100 hover:bg-ink-50">
                <td className="py-1"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: pcColor(doc, p.no) }} />{p.no}. {doc.pcs.find((x) => x.no === p.no)?.name}{!p.one ? ' ⚠' : ''}</td>
                <td className="text-right tabular-nums">{p.acs.length}</td><td className="text-right tabular-nums">{fmt(p.p)}</td>
                <td className="text-right tabular-nums">{f1(p.scp)}</td><td className="text-right tabular-nums">{f1(p.stp)}</td>
                <td className="pl-1">{p.res === 'GEN' ? 'Gen' : p.res}</td>
              </tr>))}</tbody>
          </table>
        </div>
      ) : null}
      <div>
        <div className="mb-1 flex items-center gap-2"><p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Assembly seats</p>
          <label className="ml-auto flex items-center gap-1 text-[11px]"><input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} />only seats to check</label></div>
        <table className="w-full text-[11.5px]" data-testid="plan-acs">
          <thead><tr className="border-b border-ink-200 text-left text-[10.5px] text-ink-500"><th className="py-1">Seat</th><th className="text-right">LS</th><th className="text-right">Population</th><th className="text-right">Dev.</th><th className="text-right">SC</th><th className="text-right">ST</th><th className="pl-1">Res.</th></tr></thead>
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
        <label className={cx('flex items-center gap-2', !pc && 'opacity-40')}><input type="radio" disabled={!pc} checked={scope === 'pc'} onChange={() => setScope('pc')} />Only Lok Sabha seat {pcLabel || '(pick one first)'}</label>
        <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} />Mandal names on the map</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={mandals} onChange={(e) => setMandals(e.target.checked)} />List the mandals of each seat</label>
        <p className="mt-2 text-[11px] text-ink-500">A4 landscape: the map as coloured now, then the Lok Sabha and Assembly seat tables and your changes. Marked "Analysis model - not official boundaries".</p>
        <button onClick={() => onDownload({ scope, mandals, names })} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink-950 py-2 font-bold text-white disabled:opacity-50" data-testid="edit-pdf-go">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download</button>
      </div>
    </div>
  )
}
