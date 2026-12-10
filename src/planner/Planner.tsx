import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type maplibregl from 'maplibre-gl'
import { ArrowLeft, Copy, FileDown, FileText, FileUp, Info, Layers, Loader2, Plus, Redo2, Tag, Trash2, Undo2 } from 'lucide-react'
import { cx, fmt, pct, signed } from '../lib/format'
import type { Geo } from './geo'
import { loadGeo } from './geo'
import type { PickLevel, Plan } from './model'
import { acList, addAc, addPc, assignVillages, deleteAc, deletePc, emptyPlan, moveAc, movePc, newId, seedFromCurrent, toggleAction, unassignFrom, updateAc, updatePc } from './model'
import type { History } from './history'
import { emptyHistory, makeStep, record, redoStep, undoStep } from './history'
import { muslimShown, rollup } from './rollup'
import type { Rollup, Totals } from './rollup'
import { downloadPlan, loadLibrary, readPlanFile, saveLibrary } from './store'
import type { Library } from './store'
import { PlannerMap } from './PlannerMap'
import { PlanTree } from './PlanTree'
import { CoverageBadge, TotalsTable } from './TotalsTable'

const LEVELS: Array<[PickLevel, string]> = [['district', 'District'], ['mandal', 'Mandal'], ['village', 'Village']]

export default function Planner() {
  const [lib, setLib] = useState<Library>(loadLibrary)
  const plan = lib.plans.find((p) => p.id === lib.activeId) ?? lib.plans[0]
  const [hist, setHist] = useState<History>(emptyHistory)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [geoErr, setGeoErr] = useState('')
  const [level, setLevel] = useState<PickLevel>('mandal')
  const [activeAcId, setActiveAcId] = useState<string | null>(null)
  const [basemap, setBasemap] = useState(true)
  const [labels, setLabels] = useState(true)
  const [mandalNames, setMandalNames] = useState(true)
  const [villageNames, setVillageNames] = useState(true)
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
  const acs = useMemo(() => acList(plan), [plan])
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
  const downloadPdf = async () => {
    if (!geo) return
    setPdfBusy(true)
    try {
      const { exportPlanPdf } = await import('./pdf')
      await exportPlanPdf(plan, roll, geo)
    } catch (e) {
      setNotice(`PDF failed: ${e instanceof Error ? e.message : e}`)
    } finally { setPdfBusy(false) }
  }
  const addPcAndAc = () => change((p) => { const [q, pcId] = addPc(p); const [r, acId] = addAc(q, pcId); setTimeout(() => setActiveAcId(acId)); return r })
  const addAcTo = (pcId: string) => change((p) => { const [q, acId] = addAc(p, pcId); setTimeout(() => setActiveAcId(acId)); return q })

  const active = acs.find((r) => r.ac.id === activeAcId)
  const btn = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ring-1 transition disabled:opacity-40'
  const lite = cx(btn, 'bg-white/5 text-ink-100 ring-white/15 hover:bg-white/10')

  return (
    <div className="flex min-h-screen flex-col bg-ink-50">
      <header className="bg-ink-950 text-white">
        <div className="mx-auto flex max-w-[1760px] flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
          <a href="#/" className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-semibold text-ink-200 hover:bg-white/10"><ArrowLeft className="h-4 w-4" />Dashboard</a>
          <div className="mr-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-300">Delimitation scenario planner · user-created proposal, not official boundaries</p>
            <div className="flex items-center gap-2">
              <input value={plan.name} onChange={(e) => put({ ...plan, name: e.target.value })} aria-label="Plan name" className="w-[220px] rounded-md bg-transparent px-1 font-display text-[18px] font-extrabold tracking-tight hover:bg-white/10 focus:bg-white/10 focus:outline-none" />
              <select value={plan.id} onChange={(e) => (e.target.value === '__new' ? newPlan() : switchPlan(e.target.value))} aria-label="Switch plan" className="max-w-[170px] rounded-md bg-white/10 px-1.5 py-1 text-[12px] text-white ring-1 ring-white/15">
                {lib.plans.map((p) => <option key={p.id} value={p.id} className="text-ink-900">{p.name || 'Untitled'}</option>)}
                <option value="__new" className="text-ink-900">+ New empty plan</option>
              </select>
              <button onClick={duplicate} title="Duplicate this plan" className="rounded-md p-1 text-ink-300 hover:bg-white/10 hover:text-white"><Copy className="h-4 w-4" /></button>
              <button onClick={removePlan} title="Delete this plan from the browser" className="rounded-md p-1 text-ink-300 hover:bg-white/10 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button onClick={undo} disabled={!hist.past.length} className={lite} title="Undo (Ctrl+Z)"><Undo2 className="h-4 w-4" />Undo</button>
            <button onClick={redo} disabled={!hist.future.length} className={lite} title="Redo (Ctrl+Shift+Z)"><Redo2 className="h-4 w-4" />Redo</button>
            <button onClick={() => downloadPlan(plan)} className={lite} title="Download this plan as a file"><FileDown className="h-4 w-4" />Save plan file</button>
            <button onClick={() => file.current?.click()} className={lite} title="Open a plan file"><FileUp className="h-4 w-4" />Open plan file</button>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); e.target.value = '' }} />
            <button onClick={downloadPdf} disabled={!geo || pdfBusy || !roll.acs.length} className={cx(btn, 'bg-gold-500 font-bold text-ink-950 ring-gold-500 hover:bg-gold-400')} data-testid="pdf-button">
              {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download PDF
            </button>
          </div>
        </div>
      </header>
      {notice ? (
        <div className="mx-auto mt-2 flex w-full max-w-[1760px] items-start gap-2 px-4 text-[12px] text-ink-700 sm:px-6">
          <p className="flex-1 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200">{notice}</p>
          <button onClick={() => setNotice('')} className="rounded-lg px-2 py-2 text-ink-500 hover:bg-ink-100">Dismiss</button>
        </div>
      ) : null}

      <main className="mx-auto grid w-full max-w-[1760px] flex-1 gap-3 px-4 py-3 sm:px-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="flex max-h-[calc(100vh-96px)] flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-ink-100">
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
            <p className="text-[10.5px] text-ink-500">Quota: {fmt(roll.pcQuota)} people per PC, {fmt(roll.acQuota)} per AC (Census 2011 state total ÷ seats).</p>
            <p className="text-[10.5px] text-ink-500">{fmt(roll.plan.villages)} of {fmt(roll.plan.villages + roll.unassigned.villages)} villages assigned · {fmt(roll.unassigned.population)} people not yet in any AC.</p>
          </div>
        </aside>

        <section className="flex min-w-0 flex-col gap-3">
          <div className="relative h-[calc(100vh-150px)] min-h-[460px]">
            {geo ? (
              <PlannerMap geo={geo} plan={plan} roll={roll} level={level} activeAcId={activeAcId} basemap={basemap} showLabels={labels} showMandals={mandalNames} showVillages={villageNames}
                onStrokeStart={onStrokeStart} onArea={onArea} onStrokeEnd={onStrokeEnd} onMap={(m) => { mapObj.current = m }} />
            ) : (
              <div className="grid h-full place-items-center rounded-2xl bg-white text-[13px] text-ink-500 ring-1 ring-ink-100">{geoErr ? `Could not load village boundaries: ${geoErr}` : 'Loading village boundaries…'}</div>
            )}
            <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5" data-testid="map-toggles">
              {([['Basemap', basemap, setBasemap, Layers], ['AC & PC names', labels, setLabels, Tag], ['Mandal names', mandalNames, setMandalNames, Tag], ['Village names', villageNames, setVillageNames, Tag]] as const).map(([l, on, set, Icon]) => (
                <button key={l} onClick={() => set((b: boolean) => !b)} aria-pressed={on} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold shadow ring-1', on ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200')}><Icon className="h-3.5 w-3.5" />{l}</button>
              ))}
            </div>
            <p className="pointer-events-none absolute bottom-[52px] left-3 z-10 rounded bg-white/80 px-1.5 py-0.5 text-[10px] text-ink-500">Mandal names from zoom 7.5, village names when zoomed in</p>
            <LivePanel roll={roll} activeAcId={activeAcId} showEstimates={plan.showEstimates} />
          </div>
          <div className="rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-100">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-[15px] font-extrabold text-ink-950">Totals by constituency</p>
              <label className="flex items-center gap-1.5 text-[11.5px] text-ink-700">
                <input type="checkbox" checked={plan.showEstimates} onChange={(e) => change((p) => ({ ...p, showEstimates: e.target.checked }))} className="accent-[#d6a93b]" />
                Show Muslim estimates for split tahsils
              </label>
            </div>
            {roll.acs.length ? <TotalsTable roll={roll} showEstimates={plan.showEstimates} /> : <p className="py-4 text-center text-[12px] text-ink-500">Totals appear here once the plan has ACs.</p>}
            <div className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-4 text-ink-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>
                All figures are Census 2011, summed from village and urban-area polygons, so population, SC and ST are exact for any area. Muslim figures exist only for whole 2011 tahsils: <b>Exact</b> when every tahsil touched is wholly inside; <b>Partial</b> when a tahsil is split (the count covers only whole tahsils, and the % is of the people it covers); <b>Estimated</b> applies a split tahsil's Muslim share by population (only when switched on); <b>Unavailable</b> means no 2011 figure. Hover a badge for the reason. Hyderabad district is only 16 large polygons, so city ACs cannot be drawn finely.
              </p>
            </div>
          </div>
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
function Figures({ t, est }: { t: Totals; est: boolean }) {
  const m = muslimShown(t.muslim, est)
  return (
    <>
      <Stat label="Population" value={fmt(t.population)} pctv={t.deviationPct === null ? undefined : `${signed(t.deviationPct)} vs quota`} />
      <Stat label="SC" value={fmt(t.sc)} pctv={pct(t.scPct)} />
      <Stat label="ST" value={fmt(t.st)} pctv={pct(t.stPct)} />
      <Stat label="Muslim" value={m.value === null ? '—' : `${m.status === 'estimated' ? '~' : ''}${fmt(m.value)}`} pctv={pct(m.pct(t.population))} badge={<CoverageBadge c={t.population ? m.status : 'unavailable'} title={t.muslim.reason} />} />
      <Stat label="Villages / towns" value={fmt(t.villages)} />
    </>
  )
}
/** Live totals for the PC being built (replaces the map legend), so figures never need a scroll. */
function LivePanel({ roll, activeAcId, showEstimates }: { roll: Rollup; activeAcId: string | null; showEstimates: boolean }) {
  const [open, setOpen] = useState(true)
  const ac = roll.acs.find((r) => r.ac.id === activeAcId)
  const pc = ac ? roll.pcs.find((p) => p.pc.id === ac.pc.id) : undefined
  return (
    <div className="absolute bottom-8 right-3 z-10 max-h-[calc(100%-110px)] w-[300px] overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-ink-200" data-testid="live-panel">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between border-b border-ink-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-600">
        {pc ? 'Live totals · PC you are building' : 'Live totals · whole plan'} <span>{open ? '−' : '+'}</span>
      </button>
      {open ? (
        <div className="max-h-[calc(100vh-330px)] overflow-y-auto px-3 py-2 text-[11.5px]">
          {pc && ac ? (
            <>
              <p className="flex items-center gap-1.5 font-display text-[13.5px] font-extrabold text-ink-950"><span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: pc.pc.color }} />PC {pc.no}. {pc.pc.name}</p>
              <p className="mb-1 text-[10.5px] text-ink-500">{pc.acs.length} AC{pc.acs.length === 1 ? '' : 's'} · PC quota {fmt(roll.pcQuota)}</p>
              <Figures t={pc.t} est={showEstimates} />
              <div className="mt-2 rounded-lg bg-gold-500/10 px-2 py-1.5 ring-1 ring-gold-500/40">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink-950"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: ac.ac.color }} />AC {ac.no}. {ac.ac.name} <span className="font-normal text-ink-500">(building)</span></p>
                <Figures t={ac.t} est={showEstimates} />
              </div>
              {pc.acs.length > 1 ? (
                <table className="mt-2 w-full text-[10.5px] tabular-nums">
                  <thead><tr className="text-ink-400"><th className="text-left font-semibold">AC</th><th className="text-right font-semibold">Pop.</th><th className="text-right font-semibold">SC%</th><th className="text-right font-semibold">ST%</th><th className="text-right font-semibold">vs quota</th></tr></thead>
                  <tbody>
                    {pc.acs.map((r) => (
                      <tr key={r.ac.id} className={cx('border-t border-ink-100', r.ac.id === ac.ac.id && 'font-bold text-ink-950')}>
                        <td className="max-w-[110px] truncate py-0.5 pr-1"><span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: r.ac.color }} />{r.ac.name}</td>
                        <td className="text-right">{fmt(r.t.population)}</td>
                        <td className="text-right">{pct(r.t.scPct)}</td>
                        <td className="text-right">{pct(r.t.stPct)}</td>
                        <td className="text-right">{r.t.deviationPct === null ? '' : signed(r.t.deviationPct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </>
          ) : (
            <>
              <p className="mb-1 text-[10.5px] text-ink-500">{roll.pcs.length} PCs · {roll.acs.length} ACs. Pick an AC to see its PC here.</p>
              <Figures t={roll.plan} est={showEstimates} />
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
