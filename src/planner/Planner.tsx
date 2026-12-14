import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type maplibregl from 'maplibre-gl'
import { Calculator, Crosshair, ClipboardCheck, Footprints, PenTool, Presentation, Columns3, Compass, ListOrdered, Copy, FileDown, FileSearch, FileText, FileUp, Info, Layers, Loader2, Maximize2, Minimize2, Plus, Redo2, SlidersHorizontal, Tag, Trash2, Undo2, X } from 'lucide-react'
import { cx, fmt, pct, signed } from '../lib/format'
import { regionBounds } from '../lib/data'
import type { Geo } from './geo'
import { loadGeo } from './geo'
import type { PickLevel, Plan } from './model'
import { acList, addAc, addPc, assignVillages, deleteAc, deletePc, emptyPlan, moveAc, movePc, newId, seedFromCurrent, toggleAction, unassignFrom, updateAc, updatePc } from './model'
import type { History } from './history'
import { emptyHistory, makeStep, record, redoStep, undoStep } from './history'
import { muslimShown, rollup } from './rollup'
import type { Rollup, Totals } from './rollup'
import { downloadPlan, HANDOFF_KEY, loadLibrary, readPlanFile, saveLibrary, takeHandoff } from './store'
import type { Library } from './store'
import { PlannerMap } from './PlannerMap'
import { PlanTree } from './PlanTree'
import { CoverageBadge, ResBadge, TotalsTable } from './TotalsTable'
import type { ResInfo } from './reservation'
import { RES_EDGE, RES_FILL, resColor } from './reservation'
import { splitSeatIds, VOTER_STEPS, voterAvg, voterVillageColors } from './refLayers'
import type { DistrictCheck } from './districts'
import { BAND, districtCheck } from './districts'
import { PdfDialog } from './PdfDialog'
import { ReverseDialog } from './ReverseDialog'
import { CompareDialog } from './CompareDialog'
import { SimulateDialog } from './SimulateDialog'
import { NumberDialog } from './NumberDialog'
import type { ApplyTarget } from './ReverseDialog'
import { villagesBox } from './bounds'
import type { PdfOptions } from './pdf'
import { ToolButton, ToolTabs } from '../shell/ToolGroups'
import { Tour } from '../shell/Tour'
import { PresentCards, PresentTitle } from '../shell/PresentCards'
import type { BigCard } from '../shell/PresentCards'
import { CheckTile, devLevel, StatusKey } from '../shell/Status'
import { useName, useT } from '../theme/i18n'
import { useLang } from '../theme/prefs'
import { plannerTour } from './tour'
import type { Group } from '../shell/ToolGroups'

const LEVELS: Array<[PickLevel, string]> = [['district', 'District'], ['mandal', 'Mandal'], ['village', 'Village']]

/** How the planner map and its panels look (saved in this browser). Never affects boundaries or totals. */
interface View {
  basemap: boolean; labels: boolean; mandalNames: boolean; villageNames: boolean
  fill: number; bold: boolean; text: 'S' | 'M' | 'L' | 'XL'
  scope: 'pc' | 'plan' | 'allpcs'
  figs: { sc: boolean; st: boolean; muslim: boolean; quota: boolean; villages: boolean; res: boolean }
  /** map fill: the plan's own colours, or SC / ST / General by rule */
  colorBy: 'plan' | 'res' | 'voters'
  /** reference layers from the studies: old 10 districts, today's 119 seats, seats split by new districts */
  refs: { oldDistricts: boolean; seats2008: boolean; split: boolean }
}
const VIEW_KEY = 'tsd-planner-view-v1'
const DEFAULT_VIEW: View = { basemap: true, labels: true, mandalNames: true, villageNames: true, fill: 0.72, bold: false, text: 'M', scope: 'pc', figs: { sc: true, st: true, muslim: true, quota: true, villages: true, res: true }, colorBy: 'plan', refs: { oldDistricts: false, seats2008: false, split: false } }
const TEXT_SCALE: Record<View['text'], number> = { S: 0.9, M: 1, L: 1.2, XL: 1.4 }
function loadView(): View {
  try {
    const o = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}') as Partial<View>
    const v = { ...DEFAULT_VIEW, ...o, figs: { ...DEFAULT_VIEW.figs, ...(o.figs ?? {}) } }
    v.fill = Math.min(1, Math.max(0.2, Number(v.fill) || DEFAULT_VIEW.fill))
    if (!(v.text in TEXT_SCALE)) v.text = 'M'
    if (!['pc', 'plan', 'allpcs'].includes(v.scope)) v.scope = 'pc'
    if (!['res', 'voters'].includes(v.colorBy)) v.colorBy = 'plan'
    v.refs = { ...DEFAULT_VIEW.refs, ...(o.refs ?? {}) }
    return v
  } catch { return DEFAULT_VIEW }
}
const pbtn = 'flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-bold shadow-lift ring-1'

export default function Planner() {
  const [lib, setLib] = useState<Library>(() => takeHandoff(loadLibrary()))
  // a plan sent from the Mapping models page while this tab is already open
  useEffect(() => {
    const f = (e: StorageEvent) => { if (e.key === HANDOFF_KEY && e.newValue) { setLib((l) => takeHandoff(l)); setHist(emptyHistory()) } }
    window.addEventListener('storage', f)
    return () => window.removeEventListener('storage', f)
  }, [])
  const plan = lib.plans.find((p) => p.id === lib.activeId) ?? lib.plans[0]
  const [hist, setHist] = useState<History>(emptyHistory)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [geoErr, setGeoErr] = useState('')
  const [level, setLevel] = useState<PickLevel>('mandal')
  const [activeAcId, setActiveAcId] = useState<string | null>(null)
  const [view, setView] = useState<View>(loadView)
  const setV = (patch: Partial<View>) => setView((v) => ({ ...v, ...patch }))
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)) } catch { /* ignore */ } }, [view])
  const [present, setPresent] = useState(false)
  const [group, setGroup] = useState<Group>('build')
  const [tourOn, setTourOn] = useState(false)
  const [tourPc, setTourPc] = useState<string | null>(null)
  const [showTools, setShowTools] = useState(false)
  const t = useT()
  const name = useName()
  const lang = useLang()
  const [showCalc, setShowCalc] = useState(true)
  const [showCustom, setShowCustom] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const enterPresent = () => {
    setPresent(true)
    setShowCustom(false)
    if (window.innerWidth < 640) setShowCalc(false)
    stage.current?.requestFullscreen?.().catch(() => { /* not allowed (e.g. in a frame): the page-filling view still works */ })
    fitAfterResize(presentPad)
  }
  // padding that keeps the whole state clear of the title bar and the figures box
  const presentPad = { top: 130, bottom: 40, left: 40, right: 40 }
  /** fit the whole state now, and again once the screen has finished changing size (full screen takes a moment) */
  const fitAfterResize = (padding: maplibregl.PaddingOptions | number) => {
    const m = mapObj.current
    if (!m) return
    const fit = () => m.fitBounds(regionBounds, { padding, duration: 500 })
    let t = setTimeout(fit, 120)
    const on = () => { clearTimeout(t); t = setTimeout(fit, 150) }
    m.on('resize', on)
    setTimeout(() => m.off('resize', on), 1500)
  }
  const wholeState = () => { setTourOn(false); fitAfterResize(present ? presentPad : 24) }
  const exitPresent = () => {
    setPresent(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    fitAfterResize(24)
  }
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setPresent(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setPresent(false) }
    document.addEventListener('fullscreenchange', f)
    window.addEventListener('keydown', k)
    return () => { document.removeEventListener('fullscreenchange', f); window.removeEventListener('keydown', k) }
  }, [])
  const [notice, setNotice] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const mapObj = useRef<maplibregl.Map | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const base = useRef<Plan | null>(null)
  const strokeAction = useRef<'add' | 'remove' | null>(null)
  const planRef = useRef(plan)
  planRef.current = plan

  useEffect(() => { loadGeo().then(setGeo, (e) => setGeoErr(String(e))) }, [])
  useEffect(() => {
    const t = setTimeout(() => { if (!saveLibrary(lib)) setNotice('This browser could not save the plan (storage full). Use "Save plan file" to keep it.') }, 400)
    return () => clearTimeout(t)
  }, [lib])
  useEffect(() => { document.title = `${plan.name} · Scenario planner` }, [plan.name])

  /** Replace the active plan (no undo step). */
  const put = useCallback((next: Plan) => {
    setLib((l) => ({ ...l, plans: l.plans.map((p) => (p.id === next.id ? { ...next, updatedAt: new Date().toISOString() } : p)) }))
  }, [])
  /** One undoable change. */
  const change = useCallback((fn: (p: Plan) => Plan) => {
    const prev = planRef.current
    const next = fn(prev)
    if (next === prev) return
    setHist((h) => record(h, makeStep(prev, next)))
    put(next)
  }, [put])
  const undo = useCallback(() => setHist((h) => {
    const s = h.past.at(-1)
    if (!s) return h
    put(undoStep(planRef.current, s))
    return { past: h.past.slice(0, -1), future: [...h.future, s] }
  }), [put])
  const redo = useCallback(() => setHist((h) => {
    const s = h.future.at(-1)
    if (!s) return h
    put(redoStep(planRef.current, s))
    return { past: [...h.past, s], future: h.future.slice(0, -1) }
  }), [put])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo() }
      else if (e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [undo, redo])

  // a stroke (click or Shift + drag) is one undo step; its first area decides add or remove
  const onStrokeStart = useCallback(() => { base.current = planRef.current; strokeAction.current = null }, [])
  const onArea = useCallback((ids: string[]) => {
    const ac = activeRef.current
    if (!ac) return
    const cur = planRef.current
    if (!strokeAction.current) strokeAction.current = toggleAction(cur, ids, ac)
    const next = strokeAction.current === 'add' ? assignVillages(cur, ids, ac) : unassignFrom(cur, ids, ac)
    if (next !== cur) { planRef.current = next; put(next) }
  }, [put])
  const onStrokeEnd = useCallback(() => {
    const b = base.current, cur = planRef.current
    base.current = null
    if (b) setHist((h) => record(h, makeStep(b, cur)))
  }, [])
  const activeRef = useRef(activeAcId)
  activeRef.current = activeAcId

  const roll = useMemo(() => rollup(plan), [plan])
  const check = useMemo(() => districtCheck(roll, plan.targets.acs), [roll, plan.targets.acs])
  const acs = useMemo(() => acList(plan), [plan])
  const tourPcId = tourPc && roll.pcs.some((p) => p.pc.id === tourPc) ? tourPc : (acs.find((r) => r.ac.id === activeAcId)?.pc.id ?? roll.pcs[0]?.pc.id ?? null)
  const tourSteps = useMemo(() => (tourOn ? plannerTour(roll, check, tourPcId, lang, {
    showNames: () => setView((v) => (v.labels ? v : { ...v, labels: true })),
    showMandals: () => setView((v) => (v.mandalNames ? v : { ...v, mandalNames: true })),
  }) : []), [tourOn, roll, check, tourPcId, lang])
  const bigCards = useMemo<BigCard[]>(() => {
    const withPeople = roll.acs.filter((a) => a.t.population)
    const ok = withPeople.filter((a) => devLevel(check.devOf.get(a.ac.id) ?? a.t.deviationPct) !== 'bad').length
    return [
      { label: t('Population'), value: fmt(roll.plan.population), sub: `${roll.acs.length} ACs · ${t('Census 2011')}`, accent: '#3d67e6' },
      { label: t('SC share'), value: pct(roll.plan.scPct), sub: `${fmt(roll.plan.sc)} people`, accent: '#7aa2ff' },
      { label: t('ST share'), value: pct(roll.plan.stPct), sub: `${fmt(roll.plan.st)} people`, accent: '#10b981' },
      { label: t('Seats within ±10%'), value: `${ok} / ${withPeople.length}`, sub: check.crossing.length ? `${check.crossing.length} cross a district line` : t('Inside one district'), accent: '#f2b632', level: ok === withPeople.length ? (check.crossing.length ? 'warn' : 'ok') : 'bad' },
    ]
  }, [roll, check, t])
  const voterColors = useMemo(() => (view.colorBy === 'voters' ? voterVillageColors() : null), [view.colorBy])
  const resColors = useMemo(() => (view.colorBy === 'res' ? new Map(roll.acs.map((r) => [r.ac.id, resColor(roll.acRes.seats.get(r.ac.id))])) : null), [roll, view.colorBy])
  useEffect(() => { if (activeAcId && !acs.some((r) => r.ac.id === activeAcId)) setActiveAcId(acs[0]?.ac.id ?? null) }, [acs, activeAcId])

  const switchPlan = (id: string) => { setLib((l) => ({ ...l, activeId: id })); setHist(emptyHistory()); setActiveAcId(null) }
  const newPlan = () => {
    const p = emptyPlan(`Scenario ${lib.plans.length + 1}`)
    setLib((l) => ({ activeId: p.id, plans: [...l.plans, p] })); setHist(emptyHistory()); setActiveAcId(null)
  }
  const duplicate = () => {
    const t = new Date().toISOString()
    const p = { ...plan, id: newId('plan'), name: `${plan.name} (copy)`, createdAt: t, updatedAt: t }
    setLib((l) => ({ activeId: p.id, plans: [...l.plans, p] })); setHist(emptyHistory())
  }
  const removePlan = () => {
    if (!window.confirm(`Delete "${plan.name}" from this browser? Save a plan file first if you want to keep it.`)) return
    setLib((l) => {
      const plans = l.plans.filter((p) => p.id !== plan.id)
      if (!plans.length) { const p = emptyPlan(); return { activeId: p.id, plans: [p] } }
      return { activeId: plans[0].id, plans }
    })
    setHist(emptyHistory())
  }
  const openFile = (f: File) => {
    readPlanFile(f).then(([p, rep]) => {
      const exists = lib.plans.some((x) => x.id === p.id)
      const plan2 = exists ? { ...p, id: newId('plan') } : p
      setLib((l) => ({ activeId: plan2.id, plans: [...l.plans, plan2] })); setHist(emptyHistory()); setActiveAcId(null)
      const bits = []
      if (rep.droppedVillages) bits.push(`${rep.droppedVillages} village ids not found in this dataset`)
      if (rep.droppedAssignments) bits.push(`${rep.droppedAssignments} assignments to missing ACs`)
      if (rep.dataChanged) bits.push('the plan was made with an older version of the data')
      setNotice(`Opened "${plan2.name}".${bits.length ? ` Note: ${bits.join('; ')}.` : ''}`)
    }, (e) => setNotice(`Could not open that file: ${e instanceof Error ? e.message : e}`))
  }
  const [pdfOpen, setPdfOpen] = useState(false)
  const [revOpen, setRevOpen] = useState(() => window.location.hash.startsWith('#/planner/reverse'))
  const [cmpOpen, setCmpOpen] = useState(false)
  const [simOpen, setSimOpen] = useState(false)
  const [numOpen, setNumOpen] = useState(false)
  const addPlans = (ps: Plan[]) => {
    if (!ps.length) return
    // a fresh empty default plan is replaced rather than kept beside the new ones
    setLib((l) => {
      const keep = l.plans.length === 1 && !l.plans[0].pcs.length && !Object.keys(l.plans[0].assign).length ? [] : l.plans
      return { activeId: ps[ps.length - 1].id, plans: [...keep, ...ps] }
    })
    setHist(emptyHistory()); setActiveAcId(null); setSimOpen(false)
    setNotice(`Added ${ps.length === 1 ? `"${ps[0].name}"` : `${ps.length} plans`} from the direction simulator. Seats are grouped by district; regroup them into PCs here, or compare them with "Compare plans".`)
  }
  const applyReverse = (ids: string[], name: string, to: ApplyTarget) => {
    let acId = ''
    change((p) => {
      let q = p
      if (to.mode === 'ac') acId = to.acId
      else {
        let pcId = to.mode === 'new-ac' ? to.pcId : ''
        if (to.mode === 'new-pc') { const r = addPc(q, `${name} PC`); q = r[0]; pcId = r[1] }
        const r = addAc(q, pcId, name); q = r[0]; acId = r[1]
      }
      return assignVillages(q, ids, acId)
    })
    setActiveAcId(acId || null)
    setRevOpen(false)
    if (window.location.hash.startsWith('#/planner/reverse')) history.replaceState(null, '', '#/planner')
    setNotice(`Put ${ids.length.toLocaleString('en-IN')} villages and urban areas from the list on the map as "${name}". Undo takes it back.`)
    const b = villagesBox(ids)
    if (b) setTimeout(() => mapObj.current?.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 60, duration: 700 }), 50)
  }
  const downloadPdf = async (o: PdfOptions) => {
    if (!geo) return
    setPdfBusy(true)
    await new Promise((r) => setTimeout(r, 30))
    try {
      const { exportPlanPdf } = await import('./pdf')
      await exportPlanPdf(plan, roll, geo, o)
      setPdfOpen(false)
    } catch (e) {
      setNotice(`PDF failed: ${e instanceof Error ? e.message : e}`)
    } finally { setPdfBusy(false) }
  }
  const startTour = () => { if (!present) enterPresent(); setTourOn(true) }
  const addPcAndAc = () => change((p) => { const [q, pcId] = addPc(p); const [r, acId] = addAc(q, pcId); setTimeout(() => setActiveAcId(acId)); return r })
  const addAcTo = (pcId: string) => change((p) => { const [q, acId] = addAc(p, pcId); setTimeout(() => setActiveAcId(acId)); return q })

  const active = acs.find((r) => r.ac.id === activeAcId)

  return (
    <div className="flex min-h-screen flex-col bg-ink-50">
      <header className="bg-ink-950 text-white">
        <div className="mx-auto flex max-w-[1760px] flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
          <div className="mr-2 min-w-0">
            <h1 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">Delimitation scenario planner · user-created proposal, not official boundaries</h1>
            <div className="flex items-center gap-2">
              <input value={plan.name} onChange={(e) => put({ ...plan, name: e.target.value })} aria-label="Plan name" className="w-[200px] min-w-0 rounded-md bg-transparent px-1 font-display text-[18px] font-extrabold tracking-tight hover:bg-glass/10 focus:bg-glass/10 focus:outline-none sm:w-[220px]" />
              <select value={plan.id} onChange={(e) => (e.target.value === '__new' ? newPlan() : switchPlan(e.target.value))} aria-label="Switch plan" className="max-w-[150px] rounded-md bg-glass/10 px-1.5 py-1 text-[12px] text-white ring-1 ring-glass/15">
                {lib.plans.map((p) => <option key={p.id} value={p.id} className="text-ink-900">{p.name || 'Untitled'}</option>)}
                <option value="__new" className="text-ink-900">+ New empty plan</option>
              </select>
              <button onClick={duplicate} title="Duplicate this plan" className="rounded-md p-1 text-ink-300 hover:bg-glass/10 hover:text-white"><Copy className="h-4 w-4" /></button>
              <button onClick={removePlan} title="Delete this plan from the browser" className="rounded-md p-1 text-ink-300 hover:bg-glass/10 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
          <ToolTabs value={group} onChange={setGroup} className="w-full xl:ml-auto xl:w-auto">
            {group === 'build' ? (
              <>
                <ToolButton icon={<Undo2 />} label="Undo" hint="Take back the last change (Ctrl+Z)" onClick={undo} disabled={!hist.past.length} />
                <ToolButton icon={<Redo2 />} label="Redo" hint="Put it back (Ctrl+Shift+Z)" onClick={redo} disabled={!hist.future.length} />
                <ToolButton icon={<FileDown />} label="Save plan file" hint="Download this plan to keep or share" onClick={() => downloadPlan(plan)} />
                <ToolButton icon={<FileUp />} label="Open plan file" hint="Load a plan file saved earlier" onClick={() => file.current?.click()} />
                <ToolButton icon={<FileSearch />} label="Reverse mapping" hint="Upload an Excel, PDF or photo of a list and see it on the map" onClick={() => setRevOpen(true)} tone="teal" testid="reverse-button" />
              </>
            ) : group === 'check' ? (
              <>
                <ToolButton icon={<ClipboardCheck />} label="Seat checks" hint="Status of every seat: ±10%, district line, reservation" onClick={() => document.getElementById('seat-checks')?.scrollIntoView({ behavior: 'smooth' })} tone="green" disabled={!roll.acs.length} testid="seat-checks-button" />
                <ToolButton icon={<Layers />} label="SC / ST colours" hint="Colour seats General, SC or ST by the rule" onClick={() => setV({ colorBy: view.colorBy === 'res' ? 'plan' : 'res' })} pressed={view.colorBy === 'res'} />
                <ToolButton icon={<Layers />} label="Study layers" hint="Old 10 districts, today's 119 seats, split seats" onClick={() => { const on = view.refs.oldDistricts || view.refs.seats2008 || view.refs.split; setV({ refs: { oldDistricts: !on, seats2008: !on, split: !on } }) }} pressed={view.refs.oldDistricts || view.refs.seats2008 || view.refs.split} />
                <ToolButton icon={<Compass />} label="Direction simulator" hint="Build seats the Commission way from each corner" onClick={() => setSimOpen(true)} disabled={!geo} testid="simulate-button" />
                <ToolButton icon={<Columns3 />} label="Compare plans" hint="Plans side by side: reservation, districts, places" onClick={() => setCmpOpen(true)} testid="compare-button" />
              </>
            ) : (
              <>
                <ToolButton icon={<Presentation />} label="Presentation mode" hint="Full-screen map with big figures for clients" onClick={enterPresent} tone="gold" disabled={!geo} testid="present-button" />
                <ToolButton icon={<Footprints />} label="Walkthrough" hint="Step from the state to a PC, its ACs and mandals" onClick={startTour} tone="blue" disabled={!geo || !roll.pcs.length} testid="tour-button" />
                <ToolButton icon={pdfBusy ? <Loader2 className="animate-spin" /> : <FileText />} label="Download PDF" hint="Branded report: cover, summary, maps and tables" onClick={() => setPdfOpen(true)} disabled={!geo || pdfBusy || !roll.acs.length} testid="pdf-button" />
                <ToolButton icon={<Layers />} label="Mapping models" hint="Finished plans from the imported analysis" href="#/models" newTab testid="planner-models-link" />
              </>
            )}
            <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
          </ToolTabs>
        </div>
      </header>
      {revOpen ? <ReverseDialog plan={plan} onClose={() => { setRevOpen(false); if (window.location.hash.startsWith('#/planner/reverse')) history.replaceState(null, '', '#/planner') }} onApply={applyReverse} /> : null}
      {simOpen && geo ? <SimulateDialog geo={geo} target={plan.targets.acs} onClose={() => setSimOpen(false)} onOpen={addPlans} /> : null}
      {numOpen ? <NumberDialog plan={plan} roll={roll} onClose={() => setNumOpen(false)} onApply={(p) => { change(() => p); setNumOpen(false) }} /> : null}
      {cmpOpen ? <CompareDialog plans={lib.plans} activeId={plan.id} onClose={() => setCmpOpen(false)} /> : null}
      {pdfOpen ? <PdfDialog roll={roll} busy={pdfBusy} onClose={() => setPdfOpen(false)} onDownload={downloadPdf} /> : null}
      {notice ? (
        <div className="mx-auto mt-2 flex w-full max-w-[1760px] items-start gap-2 px-4 text-[12px] text-ink-700 sm:px-6">
          <p className="flex-1 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200">{notice}</p>
          <button onClick={() => setNotice('')} className="rounded-lg px-2 py-2 text-ink-500 hover:bg-ink-100">Dismiss</button>
        </div>
      ) : null}

      <main className="mx-auto grid w-full max-w-[1760px] flex-1 gap-3 px-4 py-3 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="order-2 flex max-h-[calc(100vh-96px)] flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-ink-100 lg:order-none">
          <div className="space-y-2 border-b border-ink-100 p-3">
            <div className="rounded-xl bg-ink-50 p-2.5 text-[11.5px] leading-[1.45] text-ink-700">
              {active ? (
                <p><b className="text-ink-950">Building <span className="rounded px-1" style={{ background: active.ac.color, color: '#fff' }}>{active.no}. {active.ac.name}</span></b> in {active.pc.name}. Click an area to add it; click an area already in this AC to remove it. Hold <b>Shift</b> and drag to paint several. Drag to move the map.</p>
              ) : roll.acs.length ? <p>Pick an AC below, then click areas on the map.</p> : <p>Add a parliamentary constituency to start, or copy today's 17 PCs and 119 ACs and edit from there.</p>}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">A click picks</span>
              <div className="flex flex-1 gap-1 rounded-lg bg-ink-100 p-0.5" role="radiogroup" aria-label="What a click picks">
                {LEVELS.map(([v, l]) => (
                  <button key={v} role="radio" aria-checked={level === v} onClick={() => setLevel(v)} className={cx('flex-1 rounded-md py-1 text-[11.5px] font-bold transition', level === v ? 'bg-ink-900 text-white shadow' : 'text-ink-600 hover:bg-white')}>{l}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {!roll.pcs.length ? (
              <div className="mb-3 space-y-2">
                <button onClick={addPcAndAc} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink-900 py-2.5 text-[12.5px] font-bold text-white hover:bg-ink-800"><Plus className="h-4 w-4" />Start: add the first PC and AC</button>
                <button onClick={() => change((p) => seedFromCurrent(p))} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-[12px] font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50"><Copy className="h-4 w-4" />Copy today's 17 PCs and 119 ACs</button>
              </div>
            ) : null}
            {roll.pcs.length ? (
              <PlanTree
                plan={plan} roll={roll} activeAcId={activeAcId} onActive={setActiveAcId}
                onAddPc={addPcAndAc} onAddAc={addAcTo}
                onPc={(id, patch) => (patch.name !== undefined || patch.color !== undefined ? put(updatePc(plan, id, patch)) : change((p) => updatePc(p, id, patch)))}
                onAc={(id, patch) => (patch.name !== undefined || patch.color !== undefined ? put(updateAc(plan, id, patch)) : change((p) => updateAc(p, id, patch)))}
                onMovePc={(id, d) => change((p) => movePc(p, id, d))}
                onMoveAc={(id, d) => change((p) => moveAc(p, id, d))}
                onDeletePc={(id) => change((p) => deletePc(p, id))}
                onDeleteAc={(id) => change((p) => deleteAc(p, id))}
                onRenameStart={() => { base.current = planRef.current }}
                onRenameEnd={() => onStrokeEnd()}
              />
            ) : null}
          </div>
          <div className="space-y-1.5 border-t border-ink-100 p-3 text-[11.5px] text-ink-700">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Target seats</span>
              <label className="flex items-center gap-1">PCs<input type="number" min={1} max={999} value={plan.targets.pcs} onChange={(e) => change((p) => ({ ...p, targets: { ...p.targets, pcs: Math.max(1, Math.min(999, Number(e.target.value) || 1)) } }))} className="w-14 rounded border border-ink-200 px-1 py-0.5 tabular-nums" /></label>
              <label className="flex items-center gap-1">ACs<input type="number" min={1} max={999} value={plan.targets.acs} onChange={(e) => change((p) => ({ ...p, targets: { ...p.targets, acs: Math.max(1, Math.min(999, Number(e.target.value) || 1)) } }))} className="w-14 rounded border border-ink-200 px-1 py-0.5 tabular-nums" /></label>
            </div>
            <div className="flex flex-wrap items-center gap-1" data-testid="target-presets">
              <span className="text-[10px] text-ink-500">Quick:</span>
              {([[26, 179], [26, 182], [17, 119]] as const).map(([pcs, acs]) => (
                <button key={acs} onClick={() => change((p) => ({ ...p, targets: { pcs, acs } }))} className={cx('rounded-md px-1.5 py-0.5 text-[10.5px] font-bold ring-1', plan.targets.acs === acs && plan.targets.pcs === pcs ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200 hover:bg-ink-50')}>{acs} ACs / {pcs} PCs{acs === 119 ? ' (today)' : ''}</button>
              ))}
            </div>
            <p className="text-[10.5px] text-ink-500">Quota: {fmt(roll.pcQuota)} people per PC, {fmt(roll.acQuota)} per AC (Census 2011 state total ÷ seats).</p>
            <ResSummary roll={roll} />
            {roll.acs.length ? <button onClick={() => setNumOpen(true)} className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white py-1.5 text-[11.5px] font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50" data-testid="number-button"><ListOrdered className="h-3.5 w-3.5" />Number seats the Commission way</button> : null}
            <p className="text-[10.5px] text-ink-500">{fmt(roll.plan.villages)} of {fmt(roll.plan.villages + roll.unassigned.villages)} villages assigned · {fmt(roll.unassigned.population)} people not yet in any AC.</p>
          </div>
        </aside>

        <section className="order-1 flex min-w-0 flex-col gap-3 lg:order-none">
          <div ref={stage} className={cx('relative', present ? 'fixed inset-0 z-[60] bg-ink-50 p-0' : 'h-[62vh] min-h-[380px] lg:h-[calc(100vh-150px)] lg:min-h-[460px]')} data-testid="planner-stage" style={{ ['--pl-scale' as string]: TEXT_SCALE[view.text] }}>
            {geo ? (
              <PlannerMap geo={geo} plan={plan} roll={roll} level={level} activeAcId={activeAcId} basemap={view.basemap} showLabels={view.labels} showMandals={view.mandalNames} showVillages={view.villageNames}
                fill={view.fill} bold={view.bold} acColor={resColors} villageColor={voterColors} refs={view.refs}
                onStrokeStart={onStrokeStart} onArea={onArea} onStrokeEnd={onStrokeEnd} onMap={(m) => { mapObj.current = m }} />
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-white text-[13px] text-ink-500 ring-1 ring-ink-100">{geoErr ? `Could not load village boundaries: ${geoErr}` : 'Loading village boundaries…'}</div>
            )}
            {present ? (
              <div className="pointer-events-none absolute left-3 right-14 top-3 z-20 flex flex-col gap-2" data-testid="present-bar">
                <div className="flex flex-wrap items-start gap-2">
                  <PresentTitle title={plan.name} sub={`${roll.pcs.length} Parliament · ${roll.acs.length} Assembly seats · Census 2011`} warn={t('User-created proposal, not official boundaries')} style={{ zoom: TEXT_SCALE[view.text] }} />
                  <div className="pointer-events-auto ml-auto flex flex-wrap justify-end gap-1.5">
                    <button onClick={() => setTourOn((v) => !v)} aria-pressed={tourOn} disabled={!roll.pcs.length} className={cx(pbtn, tourOn ? 'bg-[#3d67e6] text-white ring-[#3d67e6]' : 'bg-white text-ink-800 ring-ink-200', 'disabled:opacity-40')} data-testid="present-tour"><Footprints className="h-4 w-4" /><span className="max-sm:hidden">{t('Walkthrough')}</span></button>
                    <button onClick={wholeState} className={cx(pbtn, 'bg-[#3d67e6] text-white ring-[#3d67e6]')} title="Show the whole state again" data-testid="present-whole"><Crosshair className="h-4 w-4" /><span className="max-sm:hidden">Whole Telangana</span></button>
                    <button onClick={() => setShowTools((v) => !v)} aria-pressed={showTools} className={cx(pbtn, showTools ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-800 ring-ink-200')} data-testid="present-tools"><PenTool className="h-4 w-4" /><span className="max-sm:hidden">{t(showTools ? 'Hide tools' : 'Show tools')}</span></button>
                    <button onClick={() => setShowCalc((v) => !v)} aria-pressed={showCalc} className={cx(pbtn, showCalc ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-800 ring-ink-200')}><Calculator className="h-4 w-4" /><span className="max-sm:hidden">Calculations</span></button>
                    <button onClick={() => setShowCustom((v) => !v)} aria-pressed={showCustom} className={cx(pbtn, showCustom ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-800 ring-ink-200')}><SlidersHorizontal className="h-4 w-4" /><span className="max-sm:hidden">Customize</span></button>
                    <button onClick={exitPresent} className={cx(pbtn, 'bg-gold-500 text-ink-950 ring-gold-500')} data-testid="exit-present"><Minimize2 className="h-4 w-4" />{t('Exit presentation')}</button>
                  </div>
                </div>
                {!tourOn && roll.acs.length ? <PresentCards cards={bigCards} className={showCalc ? 'sm:max-w-[calc(100%-380px)]' : ''} /> : null}
                {showTools ? (
                  <div className="pointer-events-auto flex w-fit flex-wrap items-center gap-1.5 rounded-xl bg-white/95 px-2 py-1.5 shadow-lift ring-1 ring-ink-200">
                    <select value={activeAcId ?? ''} onChange={(e) => setActiveAcId(e.target.value || null)} aria-label="AC to build" className="max-w-[220px] rounded-md border border-ink-200 bg-white px-1.5 py-1 text-[12px] font-semibold">
                      <option value="">View only (no editing)</option>
                      {roll.pcs.map((pc) => (
                        <optgroup key={pc.pc.id} label={`PC ${pc.no}. ${pc.pc.name}`}>
                          {pc.acs.map((r) => <option key={r.ac.id} value={r.ac.id}>{r.no}. {r.ac.name}</option>)}
                        </optgroup>
                      ))}
                    </select>
                    <div className="flex gap-0.5 rounded-md bg-ink-100 p-0.5">
                      {LEVELS.map(([v, l]) => <button key={v} onClick={() => setLevel(v)} className={cx('rounded px-2 py-0.5 text-[11px] font-bold', level === v ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{l}</button>)}
                    </div>
                    <button onClick={undo} disabled={!hist.past.length} title="Undo" className="rounded-md p-1 text-ink-600 hover:bg-ink-100 disabled:opacity-30"><Undo2 className="h-4 w-4" /></button>
                    <button onClick={redo} disabled={!hist.future.length} title="Redo" className="rounded-md p-1 text-ink-600 hover:bg-ink-100 disabled:opacity-30"><Redo2 className="h-4 w-4" /></button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5" data-testid="map-toggles">
                {([['Basemap', 'basemap', Layers], ['AC & PC names', 'labels', Tag], ['Mandal names', 'mandalNames', Tag], ['Village names', 'villageNames', Tag]] as const).map(([l, k, Icon]) => (
                  <button key={l} onClick={() => setV({ [k]: !view[k] })} aria-pressed={view[k]} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold shadow ring-1', view[k] ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200')}><Icon className="h-3.5 w-3.5" />{l}</button>
                ))}
                <button onClick={() => { const on = view.refs.oldDistricts || view.refs.seats2008 || view.refs.split; setV({ refs: { oldDistricts: !on, seats2008: !on, split: !on } }) }} aria-pressed={view.refs.oldDistricts || view.refs.seats2008 || view.refs.split} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold shadow ring-1', view.refs.oldDistricts || view.refs.seats2008 || view.refs.split ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200')} title="Old 10 districts, today's 119 seats and the seats split by new districts (more in Customize)" data-testid="study-layers"><Layers className="h-3.5 w-3.5" />Study layers</button>
                <button onClick={() => setV({ colorBy: view.colorBy === 'res' ? 'plan' : 'res' })} aria-pressed={view.colorBy === 'res'} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold shadow ring-1', view.colorBy === 'res' ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200')} data-testid="color-by-res"><Layers className="h-3.5 w-3.5" />SC / ST colours</button>
                <button onClick={() => setShowCustom((v) => !v)} aria-pressed={showCustom} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold shadow ring-1', showCustom ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200')}><SlidersHorizontal className="h-3.5 w-3.5" />Customize</button>
                <button onClick={enterPresent} className="flex items-center gap-1 rounded-lg bg-gold-500 px-2 py-1 text-[11px] font-bold text-ink-950 shadow ring-1 ring-gold-500" data-testid="enter-present"><Maximize2 className="h-3.5 w-3.5" />Full screen</button>
              </div>
            )}
            {!present ? <p className="pointer-events-none absolute bottom-[52px] left-3 z-10 rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-ink-500">Mandal names from zoom 7.5, village names when zoomed in</p> : null}
            {view.colorBy === 'res' ? <ResLegend present={present} /> : null}
            {view.colorBy === 'voters' || view.refs.oldDistricts || view.refs.seats2008 || view.refs.split ? <RefLegend view={view} present={present} /> : null}
            {showCustom ? <CustomizePanel view={view} setV={setV} present={present} onClose={() => setShowCustom(false)} /> : null}
            {tourOn && roll.pcs.length ? (
              <Tour steps={tourSteps} map={mapObj.current} onClose={() => setTourOn(false)} className={showCalc && present ? 'sm:right-[380px]' : ''}
                padding={present ? { top: 140, bottom: 260, left: 40, right: showCalc ? 400 : 40 } : { top: 60, bottom: 250, left: 30, right: 30 }}
                picker={<select value={tourPcId ?? ''} onChange={(e) => setTourPc(e.target.value)} aria-label="Parliament seat to walk through" className="max-w-[170px] rounded-md bg-glass/10 px-1.5 py-1 text-[11.5px] font-semibold text-white ring-1 ring-glass/15" data-testid="tour-pc">
                  {roll.pcs.map((p) => <option key={p.pc.id} value={p.pc.id}>PC {p.no}. {name(p.pc.name)}</option>)}
                </select>} />
            ) : null}
            {showCalc || !present ? <LivePanel roll={roll} activeAcId={activeAcId} showEstimates={plan.showEstimates} view={view} setV={setV} big={present} /> : null}
          </div>
          {roll.acs.length ? <SeatChecks roll={roll} check={check} /> : null}
          <div className="rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-100">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-[15px] font-extrabold text-ink-950">Totals by constituency</p>
              <label className="flex items-center gap-1.5 text-[11.5px] text-ink-700">
                <input type="checkbox" checked={plan.showEstimates} onChange={(e) => change((p) => ({ ...p, showEstimates: e.target.checked }))} className="accent-[#d6a93b]" />
                Show Muslim estimates for split tahsils
              </label>
            </div>
            {roll.acs.length ? <TotalsTable roll={roll} showEstimates={plan.showEstimates} check={check} /> : <p className="py-4 text-center text-[12px] text-ink-500">Totals appear here once the plan has ACs.</p>}
            <div className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                All figures are Census 2011, summed from village and urban-area polygons, so population, SC and ST are exact for any area. Muslim figures exist only for whole 2011 tahsils: <b>Exact</b> when every tahsil touched is wholly inside; <b>Partial</b> when a tahsil is split (the count covers only whole tahsils, and the % is of the people it covers); <b>Estimated</b> applies a split tahsil's Muslim share by population (only when switched on); <b>Unavailable</b> means no 2011 figure. Hover a badge for the reason. Hyderabad district is only 16 large polygons, so city ACs cannot be drawn finely. When today's 119 ACs are copied, each city polygon that several ACs share goes to one of them, so Hyderabad-area AC and PC totals here differ from the Dashboard (which leaves shared polygons out of a single AC). Charminar and Bahadurpura share one polygon, so one of them starts empty.
              </p>
            </div>
          </div>
          {roll.acs.length ? <DistrictPanel check={check} /> : null}
        </section>
      </main>
    </div>
  )
}

function Stat({ label, value, pctv, badge }: { label: string; value: string; pctv?: string; badge?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-[3px]">
      <span className="text-ink-500">{label}</span>
      <span className="text-right tabular-nums"><b className="text-ink-950">{value}</b>{pctv ? <span className="ml-1 text-ink-500">{pctv}</span> : null}{badge ? <span className="ml-1">{badge}</span> : null}</span>
    </div>
  )
}
function Figures({ t, est, f, res }: { t: Totals; est: boolean; f: View['figs']; res?: ResInfo }) {
  const m = muslimShown(t.muslim, est)
  return (
    <>
      {f.res && res ? <div className="flex items-baseline justify-between gap-2 py-[3px]"><span className="text-ink-500">Reserved (rule)</span><ResBadge r={res} /></div> : null}
      <Stat label="Population" value={fmt(t.population)} pctv={f.quota && t.deviationPct !== null ? `${signed(t.deviationPct)} vs quota` : undefined} />
      {f.sc ? <Stat label="SC" value={fmt(t.sc)} pctv={pct(t.scPct)} /> : null}
      {f.st ? <Stat label="ST" value={fmt(t.st)} pctv={pct(t.stPct)} /> : null}
      {f.muslim ? <Stat label="Muslim" value={m.value === null ? '—' : `${m.status === 'estimated' ? '~' : ''}${fmt(m.value)}`} pctv={pct(m.pct(t.population))} badge={<CoverageBadge c={t.population ? m.status : 'unavailable'} title={t.muslim.reason} />} /> : null}
      {f.villages ? <Stat label="Villages / towns" value={fmt(t.villages)} /> : null}
    </>
  )
}
function MiniTable({ rows, f, est, activeId }: { rows: Array<{ id: string; name: string; color: string; t: Totals; res?: ResInfo }>; f: View['figs']; est: boolean; activeId?: string }) {
  return (
    <table className="mt-2 w-full text-[10.5px] tabular-nums">
      <thead><tr className="text-ink-400"><th className="text-left font-semibold">Name</th><th className="text-right font-semibold">Pop.</th>{f.sc ? <th className="text-right font-semibold">SC%</th> : null}{f.st ? <th className="text-right font-semibold">ST%</th> : null}{f.muslim ? <th className="text-right font-semibold">Mus%</th> : null}{f.quota ? <th className="text-right font-semibold">vs quota</th> : null}{f.res ? <th className="pl-1 text-left font-semibold">Res.</th> : null}</tr></thead>
      <tbody>
        {rows.map((r) => {
          const m = muslimShown(r.t.muslim, est)
          return (
            <tr key={r.id} className={cx('border-t border-ink-100', r.id === activeId && 'font-bold text-ink-950')}>
              <td className="max-w-[120px] truncate py-0.5 pr-1"><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: r.color }} />{r.name}</td>
              <td className="text-right">{fmt(r.t.population)}</td>
              {f.sc ? <td className="text-right">{pct(r.t.scPct)}</td> : null}
              {f.st ? <td className="text-right">{pct(r.t.stPct)}</td> : null}
              {f.muslim ? <td className="text-right" title={r.t.muslim.reason}>{pct(m.pct(r.t.population))}{m.status !== 'exact' ? '*' : ''}</td> : null}
              {f.quota ? <td className="text-right">{r.t.deviationPct === null ? '' : signed(r.t.deviationPct)}</td> : null}
              {f.res ? <td className="pl-1"><ResBadge r={r.res} small /></td> : null}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
const scopeW = (s: View['scope'], big: boolean) => (s === 'allpcs' ? (big ? 'w-[500px]' : 'w-[450px]') : big ? 'w-[340px]' : 'w-[300px]')
/** Live totals (replaces the map legend), so figures never need a scroll. Scope: the PC being built, the whole plan, or every PC. */
function LivePanel({ roll, activeAcId, showEstimates, view, setV, big }: { roll: Rollup; activeAcId: string | null; showEstimates: boolean; view: View; setV: (p: Partial<View>) => void; big: boolean }) {
  const [open, setOpen] = useState(true)
  const f = view.figs
  const ac = roll.acs.find((r) => r.ac.id === activeAcId)
  const pc = ac ? roll.pcs.find((p) => p.pc.id === ac.pc.id) : undefined
  const scope = view.scope === 'pc' && !pc ? 'plan' : view.scope
  return (
    <div className={cx('absolute bottom-8 right-3 z-10 overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-ink-200', big ? 'max-h-[calc(100%-120px)]' : 'max-h-[calc(100%-110px)]', scopeW(view.scope, big))} style={{ zoom: big ? TEXT_SCALE[view.text] : 1 }} data-testid="live-panel">
      <div className="flex items-center justify-between border-b border-ink-100 px-2 py-1">
        <div className="flex gap-0.5 rounded-md bg-ink-100 p-0.5 text-[10.5px] font-bold">
          {([['pc', 'This PC'], ['plan', 'Whole plan'], ['allpcs', 'All PCs']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setV({ scope: k })} className={cx('rounded px-1.5 py-0.5', scope === k ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{l}</button>
          ))}
        </div>
        <button onClick={() => setOpen((o) => !o)} className="px-1 text-[13px] font-bold text-ink-500" aria-label={open ? 'Collapse' : 'Expand'}>{open ? '−' : '+'}</button>
      </div>
      {open ? (
        <div className="max-h-[calc(100vh-330px)] overflow-y-auto px-3 py-2 text-[11.5px]">
          {scope === 'pc' && pc && ac ? (
            <>
              <p className="flex items-center gap-1.5 font-display text-[13.5px] font-extrabold text-ink-950"><span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: pc.pc.color }} />PC {pc.no}. {pc.pc.name}</p>
              <p className="mb-1 text-[10.5px] text-ink-500">{pc.acs.length} AC{pc.acs.length === 1 ? '' : 's'} · PC quota {fmt(roll.pcQuota)}</p>
              <Figures t={pc.t} est={showEstimates} f={f} res={roll.pcRes.seats.get(pc.pc.id)} />
              <div className="mt-2 rounded-lg bg-gold-500/10 px-2 py-1.5 ring-1 ring-gold-500/40">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink-950"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: ac.ac.color }} />AC {ac.no}. {ac.ac.name} <span className="font-normal text-ink-500">(building)</span></p>
                <Figures t={ac.t} est={showEstimates} f={f} res={roll.acRes.seats.get(ac.ac.id)} />
              </div>
              {pc.acs.length > 1 ? <MiniTable rows={pc.acs.map((r) => ({ id: r.ac.id, name: r.ac.name, color: r.ac.color, t: r.t, res: roll.acRes.seats.get(r.ac.id) }))} f={f} est={showEstimates} activeId={ac.ac.id} /> : null}
            </>
          ) : scope === 'allpcs' ? (
            <>
              <p className="text-[10.5px] text-ink-500">{roll.pcs.length} PCs · PC quota {fmt(roll.pcQuota)}</p>
              <MiniTable rows={roll.pcs.map((r) => ({ id: r.pc.id, name: `${r.no}. ${r.pc.name}`, color: r.pc.color, t: r.t, res: roll.pcRes.seats.get(r.pc.id) }))} f={f} est={showEstimates} activeId={pc?.pc.id} />
              {f.muslim ? <p className="mt-1 text-[10px] text-ink-400">* Muslim figure not exact (hover for why)</p> : null}
            </>
          ) : (
            <>
              <p className="mb-1 text-[10.5px] text-ink-500">{roll.pcs.length} PCs · {roll.acs.length} ACs{pc ? '' : '. Pick an AC to see its PC.'}</p>
              <Figures t={roll.plan} est={showEstimates} f={{ ...f, quota: false }} />
              {roll.unassigned.villages ? <p className="mt-1 text-[10.5px] text-ink-500">{fmt(roll.unassigned.population)} people not yet assigned</p> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
function CustomizePanel({ view, setV, present, onClose }: { view: View; setV: (p: Partial<View>) => void; present: boolean; onClose: () => void }) {
  const chk = (label: string, on: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="accent-[#d6a93b]" />{label}</label>
  )
  return (
    <div className={cx('absolute right-3 z-20 w-[260px] rounded-xl bg-white p-3 text-[12px] text-ink-800 shadow-lift ring-1 ring-ink-200', present ? 'top-[84px]' : 'top-[84px]')} data-testid="customize-panel">
      <div className="mb-1 flex items-center justify-between"><p className="font-display text-[13px] font-extrabold text-ink-950">Customize</p><button onClick={onClose} className="rounded p-0.5 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-4 w-4" /></button></div>
      <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Map</p>
      {chk('Basemap', view.basemap, (v) => setV({ basemap: v }))}
      {chk('AC & PC names', view.labels, (v) => setV({ labels: v }))}
      {chk('Mandal names', view.mandalNames, (v) => setV({ mandalNames: v }))}
      {chk('Village names', view.villageNames, (v) => setV({ villageNames: v }))}
      {chk('Bold boundaries', view.bold, (v) => setV({ bold: v }))}
      {chk('Colour seats by SC / ST / General', view.colorBy === 'res', (v) => setV({ colorBy: v ? 'res' : 'plan' }))}
      <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Study layers</p>
      {chk('Old 10 districts (2008 units)', view.refs.oldDistricts, (v) => setV({ refs: { ...view.refs, oldDistricts: v } }))}
      {chk("Today's 119 seats with numbers", view.refs.seats2008, (v) => setV({ refs: { ...view.refs, seats2008: v } }))}
      {chk(`Today's seats split by new districts (${splitSeatIds.size})`, view.refs.split, (v) => setV({ refs: { ...view.refs, split: v } }))}
      {chk('Colour by 2025 voter gap (today\'s seats)', view.colorBy === 'voters', (v) => setV({ colorBy: v ? 'voters' : 'plan' }))}
      <label className="flex items-center gap-2 py-1">Fill
        <input type="range" min={0.2} max={1} step={0.05} value={view.fill} onChange={(e) => setV({ fill: Number(e.target.value) })} className="flex-1 accent-[#d6a93b]" />
        <span className="w-8 text-right tabular-nums">{Math.round(view.fill * 100)}%</span>
      </label>
      <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Calculations show</p>
      {chk('SC', view.figs.sc, (v) => setV({ figs: { ...view.figs, sc: v } }))}
      {chk('ST', view.figs.st, (v) => setV({ figs: { ...view.figs, st: v } }))}
      {chk('Muslim', view.figs.muslim, (v) => setV({ figs: { ...view.figs, muslim: v } }))}
      {chk('Difference from quota', view.figs.quota, (v) => setV({ figs: { ...view.figs, quota: v } }))}
      {chk('Villages / towns', view.figs.villages, (v) => setV({ figs: { ...view.figs, villages: v } }))}
      {chk('Reservation (SC / ST / General)', view.figs.res, (v) => setV({ figs: { ...view.figs, res: v } }))}
      <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-ink-500">Text size</p>
      <div className="mt-1 flex gap-1 rounded-md bg-ink-100 p-0.5">
        {(['S', 'M', 'L', 'XL'] as const).map((t) => <button key={t} onClick={() => setV({ text: t })} className={cx('flex-1 rounded py-0.5 text-[11px] font-bold', view.text === t ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{t}</button>)}
      </div>
    </div>
  )
}

/** Reservation counts and the rule, under the seat targets. */
function ResSummary({ roll }: { roll: Rollup }) {
  if (!roll.acs.length) return null
  const count = (m: Map<string, ResInfo>, r: string) => [...m.values()].filter((x) => x.res === r).length
  const edge = [...roll.acRes.seats.values(), ...roll.pcRes.seats.values()].filter((x) => x.edge).length
  return (
    <div className="rounded-lg bg-ink-50 px-2 py-1.5 text-[10.5px] leading-4 text-ink-600 ring-1 ring-ink-100" data-testid="res-summary">
      <p><b className="text-ink-900">Reserved by rule:</b> ACs {count(roll.acRes.seats, 'ST')} ST, {count(roll.acRes.seats, 'SC')} SC · PCs {count(roll.pcRes.seats, 'ST')} ST, {count(roll.pcRes.seats, 'SC')} SC{edge ? <> · <span className="font-bold text-amber-700">{edge} on the edge (under 1 point)</span></> : null}{roll.acRes.estimate ? <> · <span className="font-bold text-amber-700">estimate</span></> : null}</p>
      <p className="mt-0.5 text-ink-500">{roll.acRes.rule} {roll.pcRes.rule}</p>
    </div>
  )
}
function ResLegend({ present }: { present: boolean }) {
  const item = (c: string, l: string) => <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/10" style={{ background: c }} />{l}</span>
  return (
    <div className={cx('absolute left-3 z-10 flex flex-wrap gap-x-2.5 gap-y-1 rounded-lg bg-white/95 px-2 py-1 text-[10.5px] font-semibold text-ink-700 shadow ring-1 ring-ink-200', present ? 'bottom-8' : 'bottom-[74px]')} data-testid="res-legend">
      {item(RES_FILL.ST, 'ST')}{item(RES_EDGE.ST, 'ST, on the edge')}{item(RES_FILL.SC, 'SC')}{item(RES_EDGE.SC, 'SC, on the edge')}{item(RES_FILL.GEN, 'General')}{item(RES_EDGE.GEN, 'General, close to reserved')}
    </div>
  )
}

/** District seat check: seats each district should get for the target, the plan's ACs in it, ±10% of the district average, and ACs crossing district lines. */
function DistrictPanel({ check }: { check: DistrictCheck }) {
  const [open, setOpen] = useState<string | null>(null)
  const head = 'px-2 py-1.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-500'
  const off = check.rows.filter((r) => r.acs.length && r.acs.length !== r.seatsDue).length
  const stateAvg = check.rows.reduce((a, x) => a + x.pop, 0) / check.target
  return (
    <div className="rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-100" data-testid="district-check">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-[15px] font-extrabold text-ink-950">District seat check · {check.target} ACs</p>
        <p className="text-[11.5px] text-ink-600">
          <b className={check.crossing.length ? 'text-rose-700' : 'text-emerald-700'}>{check.crossing.length}</b> AC{check.crossing.length === 1 ? '' : 's'} cross a district line ·{' '}
          <b className={check.outside.length ? 'text-rose-700' : 'text-emerald-700'}>{check.outside.length}</b> outside ±{BAND}% of their district average ·{' '}
          <b className={off ? 'text-amber-700' : 'text-emerald-700'}>{off}</b> district{off === 1 ? '' : 's'} with a different number of ACs than due
        </p>
      </div>
      <p className="mb-2 text-[10.5px] leading-4 text-ink-500">Seats due: Census 2011 population shared to the 33 districts (Huntington-Hill, fair to small districts, as in the 179 vs 182 study). District average = district population ÷ seats due; with seats drawn inside districts, each AC should be within ±{BAND}%. An AC counts in the district holding most of its people. Tap a district to see its ACs.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-[12px] text-ink-800">
          <thead><tr className="border-b border-ink-200">
            <th className={cx(head, 'text-left')}>District</th><th className={head}>Population</th><th className={head}>Seats due</th><th className={head}>ACs in plan</th>
            <th className={head}>Average seat</th><th className={head}>±{BAND}% range</th><th className={head}>Outside ±{BAND}%</th><th className={head}>Crossing</th><th className={head}>SC %</th><th className={head}>SC seats due</th>
          </tr></thead>
          <tbody>
            {check.rows.map((r) => {
              const diff = r.acs.length - r.seatsDue
              const vsState = (r.avg / stateAvg - 1) * 100
              return (
                <Fragment key={r.district}>
                  <tr className="cursor-pointer border-t border-ink-100 hover:bg-ink-50" onClick={() => setOpen((o) => (o === r.district ? null : r.district))}>
                    <td className="px-2 py-1 font-semibold text-ink-950">{open === r.district ? '▾' : '▸'} {r.district}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{fmt(r.pop)}</td>
                    <td className="px-2 py-1 text-right font-bold tabular-nums">{r.seatsDue}</td>
                    <td className={cx('px-2 py-1 text-right tabular-nums', !r.acs.length ? 'text-ink-300' : diff ? 'font-bold text-amber-700' : 'text-emerald-700')}>{r.acs.length || '—'}{r.acs.length && diff ? ` (${diff > 0 ? '+' : ''}${diff})` : ''}</td>
                    <td className="px-2 py-1 text-right tabular-nums" title={`${signed(vsState)} vs the state average seat; over ±${BAND}% needs a Commission exception`}>{fmt(r.avg)}{Math.abs(vsState) > BAND ? <span className="ml-1 text-[10px] font-bold text-rose-700">{signed(vsState)}</span> : null}</td>
                    <td className="px-2 py-1 text-right tabular-nums text-ink-500">{fmt(r.lo)}–{fmt(r.hi)}</td>
                    <td className={cx('px-2 py-1 text-right tabular-nums', r.outside.length ? 'font-bold text-rose-700' : 'text-ink-300')}>{r.acs.length ? r.outside.length : ''}</td>
                    <td className={cx('px-2 py-1 text-right tabular-nums', r.crossing.length ? 'font-bold text-rose-700' : 'text-ink-300')}>{r.acs.length ? r.crossing.length : ''}</td>
                    <td className="px-2 py-1 text-right tabular-nums text-ink-500">{pct(r.scPct)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{r.scDue}</td>
                  </tr>
                  {open === r.district ? (
                    <tr className="bg-ink-50/70"><td colSpan={10} className="px-4 py-1.5 text-[11.5px]">
                      {r.acs.length ? r.acs.map((a) => {
                        const d = check.devOf.get(a.ac.id) ?? 0
                        return <span key={a.ac.id} className="mr-3 inline-block"><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: a.ac.color }} />{a.no}. {a.ac.name} <b className={Math.abs(d) <= BAND ? 'text-emerald-700' : 'text-rose-700'}>{signed(d)}</b>{a.districtShare < 0.995 ? <span className="ml-1 text-rose-700">({Math.round(a.districtShare * 100)}% here)</span> : null}</span>
                      }) : <span className="text-ink-500">No AC of the plan is mostly in this district yet. {fmt(r.covered)} of its people are in the plan.</span>}
                    </td></tr>
                  ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function RefLegend({ view, present }: { view: View; present: boolean }) {
  const line = (style: string, l: string) => <span className="flex items-center gap-1"><span className="inline-block w-5" style={{ borderTop: style }} />{l}</span>
  return (
    <div className={cx('absolute left-3 z-10 max-w-[560px] space-y-1 rounded-lg bg-white/95 px-2 py-1 text-[10.5px] font-semibold text-ink-700 shadow ring-1 ring-ink-200', present ? (view.colorBy === 'res' ? 'bottom-[64px]' : 'bottom-8') : view.colorBy === 'res' ? 'bottom-[106px]' : 'bottom-[74px]')} data-testid="ref-legend">
      <div className="flex flex-wrap gap-x-2.5 gap-y-1">
        {view.refs.oldDistricts ? line('3px dashed #7c3aed', 'Old 10 districts') : null}
        {view.refs.seats2008 ? line('2px dashed #0f172a', "Today's 119 seats (2008)") : null}
        {view.refs.split ? line('3px solid #e11d48', `Today's seat split by new districts (${splitSeatIds.size}, 10%+ of people)`) : null}
      </div>
      {view.colorBy === 'voters' ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="text-ink-500">2025 voters vs average {fmt(voterAvg)}:</span>
          {VOTER_STEPS.map(([, c, l]) => <span key={l} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/10" style={{ background: c }} />{l}</span>)}
        </div>
      ) : null}
    </div>
  )
}

/** At-a-glance status of the whole plan: population limits, district lines, reservation margins. */
function SeatChecks({ roll, check }: { roll: Rollup; check: DistrictCheck }) {
  const t = useT()
  const acs = roll.acs.filter((a) => a.t.population)
  const lv = acs.map((a) => devLevel(check.devOf.get(a.ac.id) ?? a.t.deviationPct))
  const bad = lv.filter((l) => l === 'bad').length, warn = lv.filter((l) => l === 'warn').length
  const edge = acs.filter((a) => roll.acRes.seats.get(a.ac.id)?.edge).length
  return (
    <div id="seat-checks" className="scroll-mt-4 rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-100" data-testid="seat-checks">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-[15px] font-extrabold text-ink-950">{t('Seat checks')}</p>
        <StatusKey />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <CheckTile level={bad ? 'bad' : warn ? 'warn' : 'ok'} value={`${acs.length - bad} / ${acs.length}`} label={t('Seats within ±10%')} sub={bad ? `${bad} outside, ${warn} close to the limit` : warn ? `${warn} close to the limit (8–10%)` : 'every seat is inside the band'} />
        <CheckTile level={check.crossing.length ? 'bad' : 'ok'} value={`${acs.length - check.crossing.length} / ${acs.length}`} label={t('Inside one district')} sub={check.crossing.length ? `${check.crossing.length} cross a district line` : 'no seat crosses a district line'} />
        <CheckTile level={edge ? 'warn' : 'ok'} value={`${acs.length - edge} / ${acs.length}`} label="Reservation settled" sub={edge ? `${edge} within 1 point of changing SC / ST / General` : 'no seat is close to changing'} />
      </div>
    </div>
  )
}
