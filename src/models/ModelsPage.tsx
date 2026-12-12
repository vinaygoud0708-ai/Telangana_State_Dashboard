import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ExternalLink, FileText, Layers, Loader2, Maximize2, Minimize2, PenTool, Shapes, SlidersHorizontal, Split, X } from 'lucide-react'
import { cx, fmt } from '../lib/format'
import type { Base, Catalog, ModelPlan, PcShapes, PlanGeo } from './data'
import { loadBase, loadCatalog, loadPcShapes, loadPlanGeo, resLabel, seatColors } from './data'
import { ModelMap } from './ModelMap'
import { downloadModelPdf } from './modelPdf'

const DrawTool = lazy(() => import('./draw/DrawTool'))
const PlanEditor = lazy(() => import('./edit/PlanEditor'))

/** "Mapping models": finished plans from the imported analysis, the Plan editor and the Adilabad seat-drawing tool. Route #/models. */
type Tab = 'plans' | 'draw' | 'edit'
// #/models/pc/... was the Lok Sabha seat editor; it now opens the Plan editor
const tabOf = (): Tab => { const h = window.location.hash; return h.startsWith('#/models/draw') ? 'draw' : h.startsWith('#/models/edit') || h.startsWith('#/models/pc') ? 'edit' : 'plans' }
/** Plans the Plan editor has (all except TS179-01, whose seats split villages that the mandal units cannot show). */
const editable = (code: string) => code !== 'TS179-01'
const spin = <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
const codeOf = () => decodeURIComponent(window.location.hash.match(/^#\/models\/plan\/([^/?]+)/)?.[1] ?? '')

export default function ModelsPage() {
  const [tab, setTab] = useState<Tab>(tabOf)
  useEffect(() => {
    const f = () => setTab(tabOf())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { document.title = tab === 'draw' ? 'Adilabad seat-drawing tool · Mapping models' : tab === 'edit' ? 'Plan editor · Mapping models' : 'Mapping models · Telangana' }, [tab])
  return (
    <div className="min-h-screen bg-ink-50 text-ink-900">
      <header className="bg-ink-950 text-white">
        <div className="mx-auto flex max-w-[1760px] flex-wrap items-center gap-3 px-4 py-3">
          <a href="#/" className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-semibold text-ink-200 ring-1 ring-white/15 hover:bg-white/10"><ArrowLeft className="h-3.5 w-3.5" />Dashboard</a>
          <div className="mr-auto">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300">Delimitation · imported analysis</p>
            <h1 className="font-display text-[19px] font-extrabold leading-tight">Mapping models</h1>
          </div>
          <nav className="flex gap-1 rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
            <a href="#/models" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'plans' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-white/10')} data-testid="tab-plans"><Layers className="h-4 w-4" />Ready plans</a>
            <a href="#/models/edit" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'edit' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-white/10')} data-testid="tab-edit"><Split className="h-4 w-4" />Plan editor</a>
            <a href="#/models/draw" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'draw' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-white/10')} data-testid="tab-draw"><Shapes className="h-4 w-4" />Adilabad seat-drawing tool</a>
          </nav>
          <a href="#/planner" target="_blank" rel="noopener" className="flex items-center gap-2 rounded-xl bg-teal-500 px-3 py-2 text-[12px] font-bold text-white hover:bg-teal-400"><PenTool className="h-4 w-4" />Scenario planner<ExternalLink className="h-3.5 w-3.5 opacity-80" /></a>
        </div>
      </header>
      <main className="mx-auto max-w-[1760px] px-4 py-4">
        {tab === 'draw'
          ? <Suspense fallback={spin}><DrawTool /></Suspense>
          : tab === 'edit' ? <Suspense fallback={spin}><PlanEditor /></Suspense>
          : <PlanViewer />}
      </main>
    </div>
  )
}

interface View { basemap: boolean; labels: boolean; mandalNames: boolean; fill: number; bold: boolean }
const VIEW_KEY = 'tsd-models-view-v1'
const DEFAULT_VIEW: View = { basemap: true, labels: true, mandalNames: true, fill: 0.75, bold: false }
const loadView = (): View => { try { return { ...DEFAULT_VIEW, ...JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}') } } catch { return DEFAULT_VIEW } }
const pctf = (n: number | null) => (n === null ? '—' : `${n.toFixed(1)}%`)
const sgn = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`)

function PlanViewer() {
  const [cat, setCat] = useState<Catalog | null>(null)
  const [base, setBase] = useState<Base | null>(null)
  const [err, setErr] = useState('')
  const [code, setCode] = useState(codeOf() || 'TSFD179-01')
  const [geo, setGeo] = useState<{ key: string; g: PlanGeo } | null>(null)
  const [pcShapes, setPcShapes] = useState<{ key: string; s: PcShapes } | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [pcFocus, setPcFocus] = useState<number | null>(null)
  const [acZoom, setAcZoom] = useState<number | null>(null)
  const [view, setView] = useState<View>(loadView)
  const setV = (p: Partial<View>) => setView((v) => ({ ...v, ...p }))
  useEffect(() => { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)) } catch { /* ignore */ } }, [view])
  const [present, setPresent] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [showPdf, setShowPdf] = useState(false)
  const [notice, setNotice] = useState('')
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => { Promise.all([loadCatalog(), loadBase()]).then(([c, b]) => { setCat(c); setBase(b) }, (e) => setErr(String(e))) }, [])
  const plan = cat?.plans.find((p) => p.code === code) ?? cat?.plans[0] ?? null
  useEffect(() => {
    if (!plan) return
    let live = true
    loadPlanGeo(plan.geo).then((g) => { if (live) setGeo({ key: plan.geo, g }) }, (e) => setErr(String(e)))
    loadPcShapes(plan).then((s) => { if (live) setPcShapes({ key: plan.code, s }) }, (e) => setErr(String(e)))
    return () => { live = false }
  }, [plan?.geo, plan?.code])
  useEffect(() => { setSelected(null); setPcFocus(null); setAcZoom(null); setNotice(''); if (plan) history.replaceState(null, '', `#/models/plan/${encodeURIComponent(plan.code)}`) }, [plan?.code])
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setPresent(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setPresent(false) }
    document.addEventListener('fullscreenchange', f); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('fullscreenchange', f); window.removeEventListener('keydown', k) }
  }, [])
  const enter = () => { setPresent(true); setShowCustom(false); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exit = () => { setPresent(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }

  const groups = useMemo(() => {
    const m = new Map<string, ModelPlan[]>()
    for (const p of cat?.plans ?? []) { if (!m.has(p.groupLabel)) m.set(p.groupLabel, []); m.get(p.groupLabel)!.push(p) }
    return [...m]
  }, [cat])
  const colors = useMemo(() => (plan ? seatColors(plan) : new Map<number, string>()), [plan])
  const focusPc = plan?.pcs.find((p) => p.no === pcFocus) ?? null
  const rows = plan ? (focusPc ? plan.seats.filter((s) => focusPc.acs.includes(s.no)) : plan.seats) : []

  if (err) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the models ({err}).</p>
  if (!cat || !base || !plan) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  const g0 = geo && geo.key === plan.geo ? geo.g : null
  const pcs = pcShapes && pcShapes.key === plan.code ? pcShapes.s : null
  const g = g0 && pcs ? g0 : null
  const pop = rows.reduce((a, s) => a + s.pop, 0)
  const cnt = (r: string) => rows.filter((s) => s.res === r).length
  const hasRes = rows.some((s) => s.res)
  const edit = async () => {
    if (!g) return
    const tab = window.open('about:blank', '_blank')
    setNotice('Preparing the plan for the Scenario planner…')
    const { handOff, toPlannerPlan } = await import('./toPlanner')
    const c = toPlannerPlan(plan, g)
    handOff(c.plan)
    const url = `${window.location.pathname}${window.location.search}#/planner`
    if (tab) tab.location.href = url; else window.open(url, '_blank')
    setNotice(`Opened in the Scenario planner as "${c.plan.name}": ${fmt(c.assigned)} villages placed in their seats${c.missed ? `; ${fmt(c.missed)} border villages (${fmt(c.missedPop)} people) were left unassigned because the model's lines do not cover them` : ''}. The planner recomputes totals from its own village data, so they can differ slightly from this model.`)
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      <aside className="space-y-3" data-testid="plan-list">
        {groups.map(([label, ps]) => (
          <div key={label} className="rounded-2xl bg-white p-2 ring-1 ring-ink-100">
            <p className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">{label}</p>
            {ps.map((p) => (
              <button key={p.code} onClick={() => setCode(p.code)} className={cx('block w-full rounded-xl px-2 py-1.5 text-left text-[12px]', p.code === plan.code ? 'bg-ink-950 text-white' : 'hover:bg-ink-50')} data-testid={`plan-${p.code}`}>
                <span className="flex items-center gap-2"><b>{p.code}</b>{p.status !== 'Reference' ? <span className={cx('rounded px-1.5 text-[10px] font-bold', p.code === plan.code ? 'bg-gold-500 text-ink-950' : 'bg-gold-500/20 text-ink-800')}>{p.status}</span> : null}</span>
                <span className={cx('block text-[11px]', p.code === plan.code ? 'text-ink-300' : 'text-ink-500')}>{p.seats.length} seats{p.pcs.length ? ` · ${p.pcs.length} Lok Sabha` : ''}</span>
              </button>
            ))}
          </div>
        ))}
        <p className="px-2 text-[11px] text-ink-500">Plans from the imported analysis (Census 2011). Studies without map files (Nirmal 90-plan family, ADB179-04, ADB13-01, D33-01/02/03/05 and others) are not shown; D33-01/02 and several ADB plans can be loaded in the seat-drawing tool.</p>
      </aside>

      <section className="min-w-0 space-y-3">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
          <div className="flex flex-wrap items-start gap-3">
            <div className="mr-auto min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">{plan.groupLabel} · {plan.status}</p>
              <h2 className="font-display text-[20px] font-extrabold leading-tight text-ink-950" data-testid="plan-title">{plan.code} · {plan.title}</h2>
              <p className="mt-0.5 text-[12px] text-ink-600">{plan.basis}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={edit} disabled={!g} className="flex items-center gap-1.5 rounded-xl bg-teal-500 px-3 py-2 text-[12px] font-bold text-white hover:bg-teal-400 disabled:opacity-50" data-testid="edit-in-planner"><PenTool className="h-4 w-4" />Edit in Scenario planner</button>
              {editable(plan.code) ? <a href={`#/models/edit/${encodeURIComponent(plan.code)}${pcFocus ? `/${pcFocus}` : ''}`} className="flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 hover:bg-gold-400" data-testid="edit-plan-button"><Split className="h-4 w-4" />Edit this plan</a> : null}
              <button onClick={() => setShowPdf(true)} disabled={!g} className="flex items-center gap-1.5 rounded-xl bg-ink-950 px-3 py-2 text-[12px] font-bold text-white disabled:opacity-50" data-testid="model-pdf"><FileText className="h-4 w-4" />Download PDF</button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-5">
            {[['Assembly seats', String(rows.length)], ['Lok Sabha seats', plan.pcs.length ? (focusPc ? `1 of ${plan.pcs.length}` : String(plan.pcs.length)) : '—'], ['Population', fmt(pop)], ['Average per seat', fmt(Math.round(pop / Math.max(rows.length, 1)))], ['SC / ST / General', hasRes ? `${cnt('SC')} / ${cnt('ST')} / ${cnt('GEN')}` : 'not in data']].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-ink-50 px-3 py-2"><p className="text-[10.5px] text-ink-500">{k}</p><p className="font-display text-[15px] font-extrabold tabular-nums text-ink-950">{v}</p></div>
            ))}
          </div>
          {notice ? <p className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-[12px] text-teal-900" data-testid="edit-notice">{notice}</p> : null}
        </div>

        <div ref={stage} className={cx('relative', present ? 'fixed inset-0 z-[60] bg-ink-50' : 'h-[68vh] min-h-[460px]')} data-testid="model-stage">
          {g ? <ModelMap base={base} plan={plan} geo={g} pcs={pcs!} selected={selected} onSelect={setSelected} focus={acZoom !== null ? [acZoom] : focusPc?.acs ?? null} padRight={present ? 400 : 0} {...view} /> : <div className="grid h-full place-items-center rounded-2xl bg-ink-100"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>}
          <div className={cx('absolute z-20 flex flex-wrap items-center gap-2', present ? 'left-3 right-14 top-3' : 'left-3 top-3')}>
            {present ? <span className="rounded-xl bg-ink-950/85 px-3 py-2 font-display text-[15px] font-extrabold text-white shadow-lift">{plan.code} · {plan.title}</span> : null}
            {plan.pcs.length ? (
              <label className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-ink-500 shadow-lift ring-1 ring-ink-200">Parliament (PC)
                <select value={pcFocus ?? ''} onChange={(e) => { setPcFocus(e.target.value ? +e.target.value : null); setAcZoom(null) }} className="max-w-[220px] rounded-lg bg-white px-1.5 py-1 text-[12px] font-semibold normal-case tracking-normal text-ink-900" data-testid="pc-focus">
                  <option value="">All {plan.pcs.length} PCs</option>
                  {plan.pcs.map((p) => <option key={p.no} value={p.no}>PC {p.no}. {p.name}{p.res && p.res !== 'GEN' ? ` (${p.res})` : ''}</option>)}
                </select>
              </label>
            ) : null}
            <label className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-ink-500 shadow-lift ring-1 ring-ink-200">Assembly (AC)
              <select value={selected ?? ''} onChange={(e) => { const no = e.target.value ? +e.target.value : null; setSelected(no); setAcZoom(no) }} className="max-w-[220px] rounded-lg bg-white px-1.5 py-1 text-[12px] font-semibold normal-case tracking-normal text-ink-900" data-testid="ac-focus">
                <option value="">All {(focusPc ? focusPc.acs.length : plan.seats.length)} ACs{focusPc ? ' in this PC' : ''}</option>
                {(focusPc ? plan.seats.filter((x) => focusPc.acs.includes(x.no)) : plan.seats).map((x) => <option key={x.no} value={x.no}>AC {x.no}. {x.name}{x.res && x.res !== 'GEN' ? ` (${x.res})` : ''}</option>)}
              </select>
            </label>
            <button onClick={() => setShowCustom((x) => !x)} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12px] font-bold shadow-lift ring-1 ring-ink-200"><SlidersHorizontal className="h-4 w-4" />Customize</button>
            {present
              ? <button onClick={exit} className="flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 shadow-lift" data-testid="model-exit-full"><Minimize2 className="h-4 w-4" />Exit full screen</button>
              : <button onClick={enter} className="flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 shadow-lift" data-testid="model-full"><Maximize2 className="h-4 w-4" />Full screen</button>}
          </div>
          {showCustom ? (
            <div className="absolute left-3 top-[60px] z-20 w-[250px] space-y-1.5 rounded-xl bg-white p-3 text-[12px] shadow-lift ring-1 ring-ink-200">
              <div className="flex items-center justify-between"><b>Customize the map</b><button onClick={() => setShowCustom(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
              {([['basemap', 'Background map'], ['labels', 'Seat names'], ['mandalNames', 'Mandal names (zoom in)'], ['bold', 'Bold lines']] as Array<[keyof View, string]>).map(([k, l]) => (
                <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!view[k]} onChange={(e) => setV({ [k]: e.target.checked } as Partial<View>)} />{l}</label>
              ))}
              <label className="block">Fill strength<input type="range" min={0.2} max={1} step={0.05} value={view.fill} onChange={(e) => setV({ fill: +e.target.value })} className="w-full" /></label>
              <p className="text-[11px] text-ink-500">Red = Lok Sabha line · black = Assembly line · blue = mandal line · dashed grey = district</p>
            </div>
          ) : null}
          {present ? (
            <div className="absolute bottom-4 right-4 top-16 z-10 w-[380px] overflow-y-auto rounded-xl bg-white/95 p-3 text-[12px] shadow-lift ring-1 ring-ink-200" data-testid="model-present-panel">
              <SeatList plan={plan} rows={rows} colors={colors} selected={selected} onSelect={setSelected} />
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[15px] font-extrabold">Assembly seats{focusPc ? ` in PC ${focusPc.no}. ${focusPc.name}` : ''}</h3>
            <p className="text-[11px] text-ink-500">Deviation vs {plan.devBasis}. Click a row to outline the seat on the map.</p>
          </div>
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[980px] text-[12px]" data-testid="seat-table">
              <thead className="sticky top-0 bg-ink-950 text-white"><tr>{['No', 'Seat', 'District', 'PC', 'Reserved', 'Population', 'Dev.', ...(plan.seats.some((s) => s.devState !== null) ? ['Dev. (state)'] : []), 'SC', 'ST', 'Muslim (est.)', 'OBC/OC (rest)', 'Mandals / units'].map((h) => <th key={h} className="px-2 py-1.5 text-left font-bold">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.no} onClick={() => setSelected(s.no === selected ? null : s.no)} className={cx('cursor-pointer border-b border-ink-100 align-top', s.no === selected ? 'bg-gold-500/15' : 'hover:bg-ink-50')}>
                    <td className="px-2 py-1 tabular-nums"><i className="mr-1 inline-block h-3 w-3 rounded-sm align-middle ring-1 ring-ink-300" style={{ background: colors.get(s.no) }} />{s.no}</td>
                    <td className="px-2 py-1 font-semibold">{s.name}</td><td className="px-2 py-1">{s.district}</td><td className="px-2 py-1">{s.pc ?? '—'}</td>
                    <td className={cx('px-2 py-1 font-bold', s.res === 'SC' ? 'text-violet-700' : s.res === 'ST' ? 'text-emerald-700' : '')}>{resLabel(s.res)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{fmt(s.pop)}</td>
                    <td className={cx('px-2 py-1 text-right tabular-nums', s.dev !== null && Math.abs(s.dev) > 10 ? 'font-bold text-rose-700' : '')}>{sgn(s.dev)}</td>
                    {plan.seats.some((x) => x.devState !== null) ? <td className="px-2 py-1 text-right tabular-nums text-ink-500">{sgn(s.devState)}</td> : null}
                    <td className="px-2 py-1 text-right tabular-nums">{pctf(s.sc)}</td><td className="px-2 py-1 text-right tabular-nums">{pctf(s.st)}</td><td className="px-2 py-1 text-right tabular-nums">{pctf(s.mu)}</td><td className="px-2 py-1 text-right tabular-nums">{pctf(s.rest)}</td>
                    <td className="px-2 py-1 text-[11px] text-ink-600">{s.units.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {plan.pcs.length ? (
          <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
            <h3 className="mb-2 font-display text-[15px] font-extrabold">Lok Sabha seats</h3>
            <div className="overflow-auto">
              <table className="w-full min-w-[720px] text-[12px]">
                <thead className="bg-rose-700 text-white"><tr>{['PC', 'Lok Sabha seat', 'Reserved', 'Population', 'SC', 'ST', 'Assembly seats'].map((h) => <th key={h} className="px-2 py-1.5 text-left font-bold">{h}</th>)}</tr></thead>
                <tbody>{plan.pcs.map((p) => (
                  <tr key={p.no} onClick={() => setPcFocus(p.no === pcFocus ? null : p.no)} className={cx('cursor-pointer border-b border-ink-100', p.no === pcFocus ? 'bg-rose-50' : 'hover:bg-ink-50')}>
                    <td className="px-2 py-1">{p.no}</td><td className="px-2 py-1 font-semibold">{p.name}</td><td className="px-2 py-1 font-bold">{resLabel(p.res)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{p.pop === null ? '—' : fmt(p.pop)}</td><td className="px-2 py-1 text-right">{pctf(p.sc)}</td><td className="px-2 py-1 text-right">{pctf(p.st)}</td>
                    <td className="px-2 py-1 text-[11px] text-ink-600">{p.acs.join(', ')}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl bg-white p-3 text-[12px] ring-1 ring-ink-100">
          <h3 className="mb-1 font-display text-[14px] font-extrabold">About this plan</h3>
          <ul className="list-disc space-y-0.5 pl-5 text-ink-700">
            <li>Numbers are the model's own: Census 2011 (user's V1 village file) summed to mandal units, as delivered with the plan. They are not recomputed on this dashboard's village polygons.</li>
            {plan.group === 'state' ? <li>The statewide unit file adds up to 3,49,35,444 people, 68,231 fewer than the state total of 3,50,03,674 used for the averages. This gap is in the source model.</li> : null}
            {plan.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>
      </section>
      {showPdf && g ? <PdfDialog plan={plan} onClose={() => setShowPdf(false)} onDownload={(o) => { downloadModelPdf(plan, g, pcs!, base, o); setShowPdf(false) }} initialPc={pcFocus} /> : null}
    </div>
  )
}

function SeatList({ plan, rows, colors, selected, onSelect }: { plan: ModelPlan; rows: ModelPlan['seats']; colors: Map<number, string>; selected: number | null; onSelect: (n: number | null) => void }) {
  return (
    <>
      <p className="font-display text-[15px] font-extrabold">{rows.length} Assembly seats</p>
      <table className="mt-1 w-full">
        <tbody>{rows.map((s) => (
          <tr key={s.no} onClick={() => onSelect(s.no === selected ? null : s.no)} className={cx('cursor-pointer border-b border-ink-100 align-top', s.no === selected ? 'bg-gold-500/15' : '')}>
            <td className="py-0.5 pr-1 tabular-nums"><i className="inline-block h-3 w-3 rounded-sm ring-1 ring-ink-300" style={{ background: colors.get(s.no) }} /> {s.no}</td>
            <td className="py-0.5"><b>{s.name}</b> <span className="text-ink-500">{[s.res ? resLabel(s.res) : '', plan.pcs.length ? `PC ${s.pc}` : ''].filter(Boolean).join(' · ')}</span></td>
            <td className="py-0.5 text-right tabular-nums">{fmt(s.pop)}<br /><span className="text-[10.5px] text-ink-500">{sgn(s.dev)}</span></td>
          </tr>
        ))}</tbody>
      </table>
    </>
  )
}

function PdfDialog({ plan, initialPc, onClose, onDownload }: { plan: ModelPlan; initialPc: number | null; onClose: () => void; onDownload: (o: { pc: number | null; units: boolean; mandalNames: boolean }) => void }) {
  const [pc, setPc] = useState<number | null>(initialPc)
  const [units, setUnits] = useState(true)
  const [mandalNames, setMandalNames] = useState(true)
  const [busy, setBusy] = useState(false)
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink-950/50 p-4" onClick={onClose}>
      <div className="w-full max-w-[460px] rounded-2xl bg-white p-4 text-[12.5px] shadow-lift" onClick={(e) => e.stopPropagation()} data-testid="model-pdf-dialog">
        <div className="flex items-center justify-between"><p className="font-display text-[16px] font-extrabold">Download PDF · {plan.code}</p><button onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button></div>
        {plan.pcs.length ? (
          <label className="mt-3 block">What to show
            <select value={pc ?? ''} onChange={(e) => setPc(e.target.value ? +e.target.value : null)} className="mt-1 block w-full rounded-lg px-2 py-1.5 ring-1 ring-ink-200">
              <option value="">Whole plan</option>
              {plan.pcs.map((p) => <option key={p.no} value={p.no}>Only PC {p.no}. {p.name}</option>)}
            </select>
          </label>
        ) : null}
        <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={units} onChange={(e) => setUnits(e.target.checked)} />List the mandals of each seat in the table</label>
        <label className="mt-1 flex items-center gap-2"><input type="checkbox" checked={mandalNames} onChange={(e) => setMandalNames(e.target.checked)} />Mandal names on the map (up to 30 seats)</label>
        <p className="mt-2 text-[11px] text-ink-500">A4 landscape: page 1 is the map with key numbers, then the seat and Lok Sabha tables. Marked "Analysis model - not official boundaries".</p>
        <button disabled={busy} onClick={() => { setBusy(true); setTimeout(() => onDownload({ pc, units, mandalNames }), 30) }} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-ink-950 px-3 py-2 font-bold text-white disabled:opacity-60" data-testid="model-pdf-go">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download PDF
        </button>
      </div>
    </div>
  )
}
