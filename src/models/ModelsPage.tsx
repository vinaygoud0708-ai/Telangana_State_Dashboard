import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Footprints, Presentation, Crosshair, ExternalLink, FileText, Layers, Loader2, FolderOpen, Download, Upload, Maximize2, Minimize2, PenTool, Trash2, Shapes, SlidersHorizontal, Split, X } from 'lucide-react'
import { PresentCards, PresentTitle } from '../shell/PresentCards'
import { useKept } from '../lib/keep'
import { Tour } from '../shell/Tour'
import type { TourStep } from '../shell/Tour'
import { devLevel, StatusBadge } from '../shell/Status'
import { useName, useT } from '../theme/i18n'
import { cx, fmt } from '../lib/format'
import type { Base, Catalog, ModelPlan, PcShapes, PlanGeo } from './data'
import { loadBase, loadCatalog, loadPcShapes, loadPlanGeo, ownSeatColors, planOrder, resLabel, seatColors } from './data'
import { ModelMap } from './ModelMap'
import { LookPanel } from './LookPanel'
import type { Look } from './lod'
import { loadLook, saveLook, SHADE_MIX } from './lod'
import { downloadModelPdf } from './modelPdf'

const DrawTool = lazy(() => import('./draw/DrawTool'))
const PlanEditor = lazy(() => import('./edit/PlanEditor'))
const OneSeat = lazy(() => import('./OneSeat'))

/** "Mapping models": finished plans from the imported analysis, the Plan editor and the Adilabad seat-drawing tool. Route #/models. */
type Tab = 'plans' | 'draw' | 'edit'
// #/models/pc/... was the Lok Sabha seat editor; it now opens the Plan editor
const tabOf = (): Tab => { const h = window.location.hash; return h.startsWith('#/models/draw') ? 'draw' : h.startsWith('#/models/edit') || h.startsWith('#/models/pc') ? 'edit' : 'plans' }
/** Plans the Plan editor has mandal data for (all except TS179-01, whose seats split villages the mandal units cannot show). */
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
          <div className="mr-auto">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300">Delimitation · imported analysis</p>
            <h1 className="font-display text-[19px] font-extrabold leading-tight">Mapping models</h1>
          </div>
          <nav className="flex gap-1 rounded-xl bg-glass/5 p-1 ring-1 ring-glass/10">
            <a href="#/models" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'plans' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="tab-plans"><Layers className="h-4 w-4" />Ready plans</a>
            <a href="#/models/edit" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'edit' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="tab-edit"><Split className="h-4 w-4" />Plan editor</a>
            <a href="#/models/draw" className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-bold', tab === 'draw' ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-glass/10')} data-testid="tab-draw"><Shapes className="h-4 w-4" />Adilabad seat-drawing tool</a>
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

/** Census 2011 state total on the Dashboard (TGRAC polygons) */
const STATE_TOTAL = 35003674
const pctf = (n: number | null) => (n === null ? '—' : `${n.toFixed(1)}%`)
const sgn = (n: number | null) => (n === null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`)

function PlanViewer() {
  const [cat, setCat] = useState<Catalog | null>(null)
  const [base, setBase] = useState<Base | null>(null)
  const [err, setErr] = useState('')
  const [code, setCode] = useState(codeOf() || 'TSFD179-01')
  const [geo, setGeo] = useState<{ key: string; g: PlanGeo } | null>(null)
  const [pcShapes, setPcShapes] = useState<{ key: string; s: PcShapes } | null>(null)
  const [selected, setSelected] = useKept<number | null>('models.sel', null)
  const [pcFocus, setPcFocus] = useKept<number | null>('models.pc', null)
  const [acZoom, setAcZoom] = useKept<number | null>('models.acZoom', null)
  /** one AC or one district shown alone on the map (like a picked PC) */
  const [solo, setSolo] = useKept<{ kind: 'ac'; no: number; from?: string } | { kind: 'district'; name: string } | null>('models.solo', null)
  const [look, setLook] = useState<Look>(loadLook)
  useEffect(() => saveLook(look), [look])
  const [present, setPresent] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [showPdf, setShowPdf] = useState(false)
  const [notice, setNotice] = useState('')
  const [tourOn, setTourOn] = useState(false)
  const [tourPc, setTourPc] = useState<number | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const t = useT()
  const name = useName()

  useEffect(() => { Promise.all([loadCatalog(), loadBase()]).then(([c, b]) => { setCat(c); setBase(b) }, (e) => setErr(String(e))) }, [])
  const plan = cat?.plans.find((p) => p.code === code) ?? cat?.plans[0] ?? null
  useEffect(() => {
    if (!plan) return
    let live = true
    loadPlanGeo(plan.geo).then((g) => { if (live) setGeo({ key: plan.geo, g }) }, (e) => setErr(String(e)))
    loadPcShapes(plan).then((s) => { if (live) setPcShapes({ key: plan.code, s }) }, (e) => setErr(String(e)))
    return () => { live = false }
  }, [plan?.geo, plan?.code])
  // a new plan starts from the whole map (but a rebuild of the page for Dark/Light or Telugu keeps the selection)
  const [shownCode, setShownCode] = useKept('models.code', '')
  useEffect(() => {
    if (!plan) return
    if (shownCode !== plan.code) { setSelected(null); setPcFocus(null); setAcZoom(null); setSolo(null); setNotice(''); setShownCode(plan.code) }
    history.replaceState(null, '', `#/models/plan/${encodeURIComponent(plan.code)}`)
  }, [plan?.code]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setPresent(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setPresent(false) }
    document.addEventListener('fullscreenchange', f); window.addEventListener('keydown', k)
    return () => { document.removeEventListener('fullscreenchange', f); window.removeEventListener('keydown', k) }
  }, [])
  const enter = () => { setPresent(true); setShowCustom(false); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exit = () => { setPresent(false); setTourOn(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }
  // one step back: AC -> its PC -> the whole map
  const back = () => {
    if (solo?.kind === 'ac' && solo.from) { setSolo({ kind: 'district', name: solo.from }); setSelected(null) }
    else if (solo) { setSolo(null); setSelected(null); setAcZoom(null) }
    else if (acZoom !== null || selected !== null) { setAcZoom(null); setSelected(null) }
    else if (pcFocus !== null) setPcFocus(null)
  }
  /** show one seat alone: from the AC menu, or a tap on a seat inside a picked PC or district */
  const pickAc = (no: number) => {
    const seat = plan?.seats.find((x) => x.no === no)
    setSolo({ kind: 'ac', no, from: solo?.kind === 'district' ? solo.name : solo?.kind === 'ac' ? solo.from : undefined })
    setSelected(no); setAcZoom(null)
    if (plan?.pcs.length && seat && !(solo?.kind === 'district')) setPcFocus(seat.pc)
  }
  const backRef = useRef(back)
  backRef.current = back
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === 'Backspace' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') { e.preventDefault(); backRef.current() }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const groups = useMemo(() => {
    const m = new Map<string, ModelPlan[]>()
    for (const p of cat?.plans ?? []) { if (!m.has(p.groupLabel)) m.set(p.groupLabel, []); m.get(p.groupLabel)!.push(p) }
    return [...m]
  }, [cat])
  const pcsNow = plan && pcShapes && pcShapes.key === plan.code ? pcShapes.s : null
  const order = useMemo(() => (plan && pcsNow ? planOrder(plan, pcsNow) : null), [plan, pcsNow])
  const geoNow = plan && geo && geo.key === plan.geo ? geo.g : null
  const colors = useMemo(() => (!plan ? new Map<number, string>() : look.acColors === 'own' && geoNow ? ownSeatColors(plan, geoNow, SHADE_MIX[look.shade]) : seatColors(plan, SHADE_MIX[look.shade], order)), [plan, geoNow, look.shade, look.acColors, order])
  const focusPc = plan?.pcs.find((p) => p.no === pcFocus) ?? null
  const soloAcs = plan && solo ? (solo.kind === 'ac' ? [solo.no] : plan.seats.filter((s) => s.district === solo.name).map((s) => s.no)) : null
  const rows = plan ? (soloAcs ? plan.seats.filter((s) => soloAcs.includes(s.no)) : focusPc ? plan.seats.filter((s) => focusPc.acs.includes(s.no)) : plan.seats) : []
  const districts = plan ? [...new Set(plan.seats.map((s) => s.district))].sort() : []

  if (err) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the models ({err}).</p>
  if (!cat || !base || !plan) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  const g0 = geo && geo.key === plan.geo ? geo.g : null
  const pcs = pcShapes && pcShapes.key === plan.code ? pcShapes.s : null
  const g = g0 && pcs ? g0 : null
  const pop = rows.reduce((a, s) => a + s.pop, 0)
  const planTotal = plan.seats.reduce((a, s) => a + s.pop, 0)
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

  const wpct = (k: 'sc' | 'st') => { let a = 0, b = 0; for (const x of rows) if (x[k] !== null) { a += (x[k]! / 100) * x.pop; b += x.pop } return b ? (a / b) * 100 : null }
  const devOk = rows.filter((x) => devLevel(x.dev) !== 'bad').length
  const cards = [
    { label: t('Population'), value: fmt(pop), sub: `${rows.length} ${t('Assembly seats').toLowerCase()} · ${t('Census 2011')}`, accent: '#3d67e6' },
    { label: t('SC share'), value: pctf(wpct('sc')), sub: hasRes ? `${cnt('SC')} SC seats` : undefined, accent: '#7aa2ff' },
    { label: t('ST share'), value: pctf(wpct('st')), sub: hasRes ? `${cnt('ST')} ST seats` : undefined, accent: '#10b981' },
    { label: t('Seats within ±10%'), value: `${devOk} / ${rows.length}`, sub: `vs ${plan.devBasis}`, accent: '#f2b632', level: (devOk === rows.length ? 'ok' : 'bad') as 'ok' | 'bad' },
  ]
  if (rows.length === 1) cards[3] = { label: t('vs average'), value: sgn(rows[0].dev), sub: `vs ${plan.devBasis}`, accent: '#f2b632', level: (devLevel(rows[0].dev) === 'bad' ? 'bad' : 'ok') as 'ok' | 'bad' }
  const soloSeat = solo?.kind === 'ac' ? rows[0] ?? null : null
  const focusTitle = soloSeat ? `AC ${soloSeat.no}. ${name(soloSeat.name)}` : solo?.kind === 'district' ? `${name(solo.name)} district` : focusPc ? `PC ${focusPc.no}. ${name(focusPc.name)}` : null
  const focusKicker = soloSeat ? `${t('Assembly (AC)')}${soloSeat.pc !== null && plan.pcs.length ? ` · PC ${soloSeat.pc}` : plan.pcs.length ? ' · not in any PC' : ''} · ${name(soloSeat.district)}` : solo?.kind === 'district' ? `District · ${rows.length} ${t('Assembly seats').toLowerCase()}` : t('Parliament (PC)')
  const focusFigures: Array<[string, string, string?]> = soloSeat
    ? [[t('Population'), fmt(soloSeat.pop)], [t('vs average'), sgn(soloSeat.dev), devLevel(soloSeat.dev) ?? undefined], ['Reserved', resLabel(soloSeat.res)], ['SC', pctf(soloSeat.sc)], ['ST', pctf(soloSeat.st)], [t('Mandals'), String(soloSeat.units.length)]]
    : [[t('Population'), fmt(pop)], [t('Assembly (AC)'), String(rows.length)], ['Average per seat', fmt(Math.round(pop / Math.max(rows.length, 1)))], ['SC', pctf(wpct('sc'))], ['ST', pctf(wpct('st'))], [t('Within ±10%'), `${devOk} / ${rows.length}`, devOk === rows.length ? 'ok' : 'bad'], ...(hasRes ? [['SC / ST / General', `${cnt('SC')} / ${cnt('ST')} / ${cnt('GEN')}`] as [string, string]] : []), ...(focusPc && !solo ? [['Reserved', resLabel(focusPc.res)] as [string, string]] : [])]
  const showFocusCard = !!focusTitle && !present && !showCustom && !tourOn
  if (focusTitle) cards[0] = { ...cards[0], sub: `${focusTitle} · ${cards[0].sub}` }
  const tPc = plan.pcs.find((x) => x.no === (tourPc ?? pcFocus)) ?? plan.pcs[0] ?? null
  const tourSteps: TourStep[] = [{
    kicker: t('Whole state'), title: plan.group === 'state' ? name('Telangana State') : plan.code,
    caption: <>{plan.title}. {plan.seats.length} Assembly seats{plan.pcs.length ? ` in ${plan.pcs.length} Parliament seats` : ''}.</>,
    bounds: null, onEnter: () => { setPcFocus(null); setAcZoom(null); setSelected(null) },
    figures: [{ label: t('Population'), value: fmt(plan.seats.reduce((a, x) => a + x.pop, 0)) }, { label: t('Assembly (AC)'), value: String(plan.seats.length) }, { label: t('Parliament (PC)'), value: String(plan.pcs.length || '—') }, { label: t('Within ±10%'), value: `${plan.seats.filter((x) => devLevel(x.dev) !== 'bad').length} / ${plan.seats.length}` }],
  }]
  if (tPc) {
    const acs = plan.seats.filter((x) => tPc.acs.includes(x.no))
    tourSteps.push({
      kicker: t('Parliament (PC)'), title: `PC ${tPc.no}. ${name(tPc.name)}`, color: undefined,
      caption: <>{acs.length} Assembly seats{tPc.res ? <>; reserved: <b className="text-white">{resLabel(tPc.res)}</b></> : null}.</>,
      bounds: null, onEnter: () => { setPcFocus(tPc.no); setAcZoom(null); setSelected(null) },
      figures: [{ label: t('Population'), value: tPc.pop === null ? '—' : fmt(tPc.pop) }, { label: t('SC'), value: pctf(tPc.sc) }, { label: t('ST'), value: pctf(tPc.st) }, { label: t('Assembly (AC)'), value: String(acs.length) }],
    })
    for (const x of acs) tourSteps.push({
      kicker: t('Assembly (AC)'), title: `${x.no}. ${name(x.name)}`, color: colors.get(x.no),
      caption: <>In {name(x.district)}. {x.res ? <>Reserved: <b className="text-white">{resLabel(x.res)}</b>.</> : null}</>,
      bounds: null, onEnter: () => { setPcFocus(tPc.no); setSelected(x.no); setAcZoom(x.no) },
      figures: [{ label: t('Population'), value: fmt(x.pop) }, { label: t('vs average'), value: sgn(x.dev), level: devLevel(x.dev) }, { label: t('SC'), value: pctf(x.sc) }, { label: t('ST'), value: pctf(x.st) }],
    })
    if (acs[0]) tourSteps.push({
      kicker: t('Mandals inside'), title: `${acs[0].no}. ${name(acs[0].name)}: ${acs[0].units.length} ${t('Mandals').toLowerCase()}`, color: colors.get(acs[0].no),
      caption: <span className="flex flex-wrap gap-1">{acs[0].units.map((u) => <span key={u} className="rounded-md bg-glass/10 px-1.5 py-0.5 text-[12px]">{u}</span>)}</span>,
      bounds: null, onEnter: () => { setPcFocus(tPc.no); setSelected(acs[0].no); setAcZoom(acs[0].no) },
    })
  }
  const startTour = () => { if (!present) enter(); setTourOn(true) }

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      <label className="block rounded-2xl bg-white p-3 ring-1 ring-ink-100 lg:hidden"><span className="text-[11px] font-bold text-ink-500">Plan</span>
        <select value={plan.code} onChange={(e) => setCode(e.target.value)} className="mt-1 block w-full rounded-lg bg-ink-50 px-2 py-2 text-[13px] font-semibold text-ink-900 ring-1 ring-ink-200" data-testid="plan-pick-phone">
          {groups.map(([label, ps]) => <optgroup key={label} label={label}>{ps.map((p) => <option key={p.code} value={p.code}>{p.code}{p.status !== 'Reference' ? ` (${p.status})` : ''} · {p.seats.length} seats</option>)}</optgroup>)}
        </select>
      </label>
      <aside className="hidden space-y-3 lg:block" data-testid="plan-list">
        <MySaved />
        {groups.map(([label, ps]) => (
          <div key={label} className="rounded-2xl bg-white p-2 ring-1 ring-ink-100">
            <p className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">{label}</p>
            {ps.map((p) => (
              <button key={p.code} onClick={() => setCode(p.code)} className={cx('block w-full rounded-xl px-2 py-1.5 text-left text-[12px]', p.code === plan.code ? 'bg-ink-950 text-white' : 'hover:bg-ink-50')} data-testid={`plan-${p.code}`}>
                <span className="flex items-center gap-2"><b>{p.code}</b>{p.status !== 'Reference' ? <span className={cx('rounded px-1.5 text-[10px] font-bold', p.code === plan.code ? 'bg-gold-500 text-ink-950' : 'bg-gold-500/20 text-ink-800')}>{p.status}</span> : null}</span>
                <span className={cx('block text-[11px]', p.code === plan.code ? 'text-ink-300' : 'text-ink-500')}>{p.seats.length} seats{p.pcs.length ? ` · ${p.pcs.length} PCs` : ''}</span>
              </button>
            ))}
          </div>
        ))}
        <p className="px-2 text-[11px] text-ink-500">Plans from the imported analysis (Census 2011). Studies without map files (Nirmal 90-plan family, D33-01/02/03/05 and others) are not shown; D33-01/02 can be loaded in the seat-drawing tool.</p>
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
              <button onClick={() => setShowPdf(true)} disabled={!g} className="flex items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-[12px] font-bold text-white disabled:opacity-50" data-testid="model-pdf"><FileText className="h-4 w-4" />Download PDF</button>
              <button onClick={enter} disabled={!g} className="flex items-center gap-1.5 rounded-xl bg-[#f2b632] px-3 py-2 text-[12px] font-bold text-[#1a1204] disabled:opacity-50" data-testid="model-present"><Presentation className="h-4 w-4" />{t('Presentation mode')}</button>
              <button onClick={startTour} disabled={!g} className="flex items-center gap-1.5 rounded-xl bg-[#3d67e6] px-3 py-2 text-[12px] font-bold text-white disabled:opacity-50" data-testid="model-tour"><Footprints className="h-4 w-4" />{t('Walkthrough')}</button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-5">
            {[['Assembly (AC)', String(rows.length)], ['Parliament (PC)', plan.pcs.length ? (focusPc ? `1 of ${plan.pcs.length}` : String(plan.pcs.length)) : '—'], ['Population', fmt(pop), plan.group === 'state' && rows.length === plan.seats.length ? `${fmt(STATE_TOTAL - pop)} below the Dashboard total (source gap)` : undefined], ['Average per seat', fmt(Math.round(pop / Math.max(rows.length, 1)))], ['SC / ST / General', hasRes ? `${cnt('SC')} / ${cnt('ST')} / ${cnt('GEN')}` : 'not in data']].map(([k, v, note]) => (
              <div key={k} className="rounded-xl bg-ink-50 px-3 py-2" title={note}><p className="text-[10.5px] text-ink-500">{k}</p><p className="font-display text-[15px] font-extrabold tabular-nums text-ink-950">{v}</p>{note ? <p className="text-[10px] leading-3 text-ink-500">{note}</p> : null}</div>
            ))}
          </div>
          {notice ? <p className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-[12px] text-teal-900" data-testid="edit-notice">{notice}</p> : null}
        </div>

        <div ref={stage} className={cx('relative', present ? 'fixed inset-0 z-[60] bg-ink-50' : 'h-[68vh] min-h-[460px]')} data-testid="model-stage">
          {g ? <ModelMap base={base} plan={plan} geo={g} pcs={pcs!} selected={selected} onSelect={setSelected} pcPick={pcFocus} onPickPc={(n) => { setPcFocus(n); setAcZoom(null); setSelected(null) }} acZoom={acZoom} only={soloAcs} onPickAc={pickAc} look={look} onLook={setLook} order={order} pad={present ? { top: 164, bottom: tourOn ? 190 : 44, right: 400, left: tourOn || showCustom ? 24 : 250 } : showFocusCard ? { top: 110, left: 280 } : undefined} onBack={back} /> : <div className="grid h-full place-items-center rounded-2xl bg-ink-100"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>}
          <div className="absolute left-3 right-14 top-3 z-20 flex flex-wrap items-center gap-2" data-map-overlay>
            {present ? <PresentTitle title={`${plan.code} · ${plan.title}`} sub={plan.basis} warn="Analysis model, not official boundaries" /> : null}
            {plan.pcs.length ? (
              <label className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-ink-500 shadow-lift ring-1 ring-ink-200">Parliament (PC)
                <select value={pcFocus ?? ''} onChange={(e) => { setPcFocus(e.target.value ? +e.target.value : null); setAcZoom(null); setSolo(null); setSelected(null) }} className="max-w-[220px] rounded-lg bg-white px-1.5 py-1 text-[12px] font-semibold normal-case tracking-normal text-ink-900" data-testid="pc-focus">
                  <option value="">All {plan.pcs.length} PCs</option>
                  {plan.pcs.map((p) => <option key={p.no} value={p.no}>PC {p.no}. {p.name}{p.res && p.res !== 'GEN' ? ` (${p.res})` : ''}</option>)}
                </select>
              </label>
            ) : null}
            <label className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-ink-500 shadow-lift ring-1 ring-ink-200">Assembly (AC)
              <select value={solo?.kind === 'ac' ? solo.no : ''} onChange={(e) => { const no = e.target.value ? +e.target.value : null; setSelected(no); setAcZoom(null); setSolo(no === null ? null : { kind: 'ac', no }); const pc = no !== null ? plan.seats.find((x) => x.no === no)?.pc ?? null : null; if (plan.pcs.length) setPcFocus(pc) }} className="max-w-[220px] rounded-lg bg-white px-1.5 py-1 text-[12px] font-semibold normal-case tracking-normal text-ink-900" data-testid="ac-focus">
                <option value="">All {(focusPc ? focusPc.acs.length : plan.seats.length)} ACs{focusPc ? ' in this PC' : ''}</option>
                {(focusPc ? plan.seats.filter((x) => focusPc.acs.includes(x.no)) : plan.seats).map((x) => <option key={x.no} value={x.no}>AC {x.no}. {x.name}{x.res && x.res !== 'GEN' ? ` (${x.res})` : ''}</option>)}
              </select>
            </label>
            {districts.length > 1 ? (
              <label className="flex items-center gap-1.5 rounded-xl bg-white py-1 pl-2.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-ink-500 shadow-lift ring-1 ring-ink-200">District
                <select value={solo?.kind === 'district' ? solo.name : ''} onChange={(e) => { const d = e.target.value; setSolo(d ? { kind: 'district', name: d } : null); setPcFocus(null); setAcZoom(null); setSelected(null) }} className="max-w-[200px] rounded-lg bg-white px-1.5 py-1 text-[12px] font-semibold normal-case tracking-normal text-ink-900" data-testid="district-focus">
                  <option value="">All {districts.length} districts</option>
                  {districts.map((d) => <option key={d} value={d}>{name(d)} ({plan.seats.filter((s) => s.district === d).length})</option>)}
                </select>
              </label>
            ) : null}
            {pcFocus !== null || acZoom !== null || selected !== null || solo ? <>
              <button onClick={back} title="One step back (Backspace key, or tap outside the seat)" className="flex items-center gap-1.5 rounded-xl bg-[#3d67e6] px-3 py-2 text-[12px] font-bold text-white shadow-lift" data-testid="model-back"><ArrowLeft className="h-4 w-4" />Back</button>
              {pcFocus !== null || solo ? <button onClick={() => { setPcFocus(null); setAcZoom(null); setSelected(null); setSolo(null) }} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12px] font-bold shadow-lift ring-1 ring-ink-200" data-testid="model-whole"><Crosshair className="h-4 w-4" />{plan.group === 'state' ? 'Whole Telangana' : 'Whole plan'}</button> : null}
            </> : null}
            <button onClick={() => setShowCustom((x) => !x)} className={cx('flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold shadow-lift ring-1 ring-ink-200', showCustom ? 'bg-ink-950 text-white' : 'bg-white')} data-testid="model-customize"><SlidersHorizontal className="h-4 w-4" />Customize</button>
            {present
              ? <>
                  <button onClick={() => setTourOn((v) => !v)} aria-pressed={tourOn} className={cx('flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] font-bold shadow-lift ring-1', tourOn ? 'bg-[#3d67e6] text-white ring-[#3d67e6]' : 'bg-white ring-ink-200')} data-testid="model-present-tour"><Footprints className="h-4 w-4" />{t('Walkthrough')}</button>
                  <button onClick={exit} className="flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 shadow-lift" data-testid="model-exit-full"><Minimize2 className="h-4 w-4" />{t('Exit presentation')}</button>
                </>
              : <button onClick={enter} className="flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 shadow-lift" data-testid="model-full"><Maximize2 className="h-4 w-4" />Full screen</button>}
          </div>
          {showCustom ? (
            <div className={cx('absolute left-3 z-20', present ? 'bottom-4 top-[60px]' : 'bottom-3 top-[60px]')} data-map-overlay>
              <LookPanel look={look} onChange={setLook} onClose={() => setShowCustom(false)} />
            </div>
          ) : null}
          {showFocusCard ? (
            <div className="pointer-events-none absolute left-3 top-[108px] z-10 w-[256px] rounded-2xl bg-ink-950/55 p-3 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md" data-testid="focus-card" data-map-overlay>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-gold-300">{focusKicker}</p>
              <p className="font-display text-[16px] font-extrabold leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">{focusTitle}</p>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-white/15 pt-2">
                {focusFigures.map(([k, v, lvl]) => (
                  <div key={k} className="min-w-0">
                    <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-white/65">{k}</p>
                    <p className={cx('font-display text-[15px] font-extrabold tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,.5)]', lvl === 'bad' ? 'text-rose-300' : lvl === 'warn' ? 'text-amber-300' : '')}>{v}</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-white/60">Census 2011 · model's own figures</p>
            </div>
          ) : null}
          {present && !tourOn && !showCustom ? <div className="pointer-events-none absolute left-3 top-[168px] z-10" data-map-overlay><PresentCards cards={cards} column /></div> : null}
          {tourOn && g ? (
            <div data-map-overlay><Tour steps={tourSteps} map={null} onClose={() => setTourOn(false)} className={present ? 'sm:right-[400px]' : ''}
              picker={plan.pcs.length ? <select value={tPc?.no ?? ''} onChange={(e) => setTourPc(+e.target.value)} aria-label="Parliament seat to walk through" className="max-w-[170px] rounded-md bg-glass/10 px-1.5 py-1 text-[11.5px] font-semibold text-white ring-1 ring-glass/15">
                {plan.pcs.map((x) => <option key={x.no} value={x.no}>PC {x.no}. {name(x.name)}</option>)}
              </select> : null} /></div>
          ) : null}
          {present ? (
            <div tabIndex={0} aria-label="Assembly seats list" className="absolute bottom-4 right-4 top-[150px] z-10 w-[380px] overflow-y-auto rounded-xl bg-white/95 p-3 text-[12px] shadow-lift ring-1 ring-ink-200" data-testid="model-present-panel" data-map-overlay>
              <SeatList plan={plan} rows={rows} colors={colors} selected={selected} onSelect={setSelected} />
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-[15px] font-extrabold">Assembly seats{focusPc ? ` in PC ${focusPc.no}. ${focusPc.name}` : ''}</h3>
            <p className="text-[11px] text-ink-500">Deviation vs {plan.devBasis}. Click a row to outline the seat on the map.</p>
          </div>
          <div tabIndex={0} aria-label="Assembly seats table, scrolls" className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[980px] text-[12px]" data-testid="seat-table">
              <thead className="sticky top-0 bg-ink-950 text-white"><tr>{['No', 'Seat', 'Status', 'District', 'PC', 'Reserved', 'Population', 'Dev.', ...(plan.seats.some((s) => s.devState !== null) ? ['Dev. (state)'] : []), 'SC', 'ST', 'Muslim (est.)', 'OBC/OC (rest)', 'Mandals / units'].map((h) => <th key={h} className="px-2 py-1.5 text-left font-bold">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.no} onClick={() => setSelected(s.no === selected ? null : s.no)} className={cx('cursor-pointer border-b border-ink-100 align-top', s.no === selected ? 'bg-gold-500/15' : 'hover:bg-ink-50')}>
                    <td className="px-2 py-1 tabular-nums"><i className="mr-1 inline-block h-3 w-3 rounded-sm align-middle ring-1 ring-ink-300" style={{ background: colors.get(s.no) }} />{s.no}</td>
                    <td className="px-2 py-1 font-semibold">{s.name}</td>
                    <td className="px-2 py-1">{devLevel(s.dev) ? <StatusBadge level={devLevel(s.dev)!} title={`${sgn(s.dev)} vs ${plan.devBasis}`}>±10%</StatusBadge> : null}</td>
                    <td className="px-2 py-1">{s.district}</td><td className="px-2 py-1">{s.pc ?? '—'}</td>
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
            <h3 className="mb-2 font-display text-[15px] font-extrabold">Parliament (PC) seats</h3>
            <div className="overflow-auto">
              <table className="w-full min-w-[720px] text-[12px]">
                <thead className="bg-rose-700 text-white"><tr>{['PC', 'Parliament seat', 'Reserved', 'Population', 'SC', 'ST', 'Assembly seats'].map((h) => <th key={h} className="px-2 py-1.5 text-left font-bold">{h}</th>)}</tr></thead>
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
            {plan.group === 'state' ? <li>The statewide unit file adds up to {fmt(planTotal)} people, {fmt(STATE_TOTAL - planTotal)} fewer than the state total of {fmt(STATE_TOTAL)} used for the averages and shown on the Dashboard. This gap is in the source model.</li> : null}
            {plan.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </div>

        {/* below the plans: one ADBM seat across all 10 models (from the other chat's standalone page, 15 Dec) */}
        <Suspense fallback={spin}><OneSeat /></Suspense>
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
            <td className="py-0.5"><b>{s.name}</b> <span className="text-ink-500">{[s.res ? resLabel(s.res) : '', plan.pcs.length ? (s.pc === null ? 'no PC' : `PC ${s.pc}`) : ''].filter(Boolean).join(' · ')}</span></td>
            <td className="py-0.5 text-right tabular-nums">{fmt(s.pop)}<br /><span className="inline-flex items-center gap-1 text-[10.5px] text-ink-500">{sgn(s.dev)}{devLevel(s.dev) ? <StatusBadge level={devLevel(s.dev)!} /> : null}</span></td>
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
        <p className="mt-2 text-[11px] text-ink-500">A4 landscape: page 1 is the map with key numbers, then the AC and PC tables. Marked "Analysis model - not official boundaries".</p>
        <button disabled={busy} onClick={() => { setBusy(true); setTimeout(() => onDownload({ pc, units, mandalNames }), 30) }} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-ink-950 px-3 py-2 font-bold text-white disabled:opacity-60" data-testid="model-pdf-go">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download PDF
        </button>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ plans saved in the Plan editor (this browser)
interface SavedPlan { id: string; name: string; code: string; saved: string }
const STORE_KEY = 'tsd-model-edit-v1'
function readSaved(): SavedPlan[] {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as { versions?: SavedPlan[] } | null
    return Array.isArray(s?.versions) ? s!.versions.map(({ id, name, code, saved }) => ({ id, name, code, saved })) : []
  } catch { return [] }
}
function dropSaved(id: string) {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as { versions?: SavedPlan[] } | null
    if (s && Array.isArray(s.versions)) { s.versions = s.versions.filter((v) => v.id !== id); localStorage.setItem(STORE_KEY, JSON.stringify(s)) }
  } catch { /* ignore */ }
}
/** the whole saved plan (with its seats), as the plan file the Plan editor reads */
function savedFile(id: string): { name: string; code: string; text: string } | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null') as { versions?: Array<SavedPlan & { doc: unknown }> } | null
    const v = s?.versions?.find((x) => x.id === id)
    return v ? { name: v.name, code: v.code, text: JSON.stringify({ kind: 'tsd-model-plan', v: 1, name: v.name, doc: v.doc }, null, 1) } : null
  } catch { return null }
}
/** "My saved plans": every plan saved under a name in the Plan editor, one click opens it ready to show or edit;
 * each can be downloaded as a file or deleted, and a plan file can be uploaded into the list */
function MySaved() {
  const [list, setList] = useState(readSaved)
  const [note, setNote] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const download = (id: string) => {
    const f = savedFile(id)
    if (!f) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([f.text], { type: 'application/json' }))
    a.download = `${f.code}-${f.name.replace(/[^a-z0-9]+/gi, '-')}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const upload = async (f: File) => {
    setNote('Reading the file…')
    try {
      const st = await import('./edit/state')
      const loaded = await st.loadEditorData()
      const { doc, name } = st.parseImport(await f.text(), loaded.data.plans, (p) => st.ctxFor(loaded, p))
      const v = st.saveVersion(doc, name)
      setList(readSaved())
      setNote(`Uploaded "${v.name}". Click it to open it in the Plan editor.`)
    } catch (e) { setNote(e instanceof Error ? e.message : 'Could not read that file.') }
  }
  const btn = 'rounded-lg p-1 text-ink-500 hover:bg-ink-100 hover:text-ink-900'
  return (
    <div className="rounded-2xl bg-white p-2 ring-1 ring-ink-100" data-testid="my-saved">
      <div className="flex items-center gap-1.5 px-2 pb-1 pt-1">
        <p className="flex flex-1 items-center gap-1.5 text-[12px] font-bold text-ink-800"><FolderOpen className="h-4 w-4" />My saved plans</p>
        <button onClick={() => file.current?.click()} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold text-ink-800 ring-1 ring-ink-200 hover:bg-ink-50" title="Add a plan file (.json) downloaded from the Plan editor" data-testid="my-saved-upload"><Upload className="h-3.5 w-3.5" />Upload</button>
        <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
      </div>
      {note ? <p className="mx-2 mb-1 rounded-lg bg-amber-50 px-2 py-1 text-[11.5px] text-amber-900 ring-1 ring-amber-200" data-testid="my-saved-note">{note}</p> : null}
      {list.length ? list.map((v) => (
        <div key={v.id} className="flex items-center gap-0.5 rounded-xl hover:bg-ink-50">
          <a href={`#/models/edit/${encodeURIComponent(v.code)}/v/${v.id}`} className="min-w-0 flex-1 px-2 py-1.5 text-[12px]" data-testid="my-saved-open">
            <b className="block truncate text-ink-950">{v.name}</b>
            <span className="block truncate text-[11px] text-ink-500">{v.code} · {new Date(v.saved).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          </a>
          <button onClick={() => download(v.id)} title="Download as a file" className={btn} data-testid="my-saved-download"><Download className="h-3.5 w-3.5" /></button>
          <button onClick={() => { if (window.confirm(`Delete "${v.name}" from this browser?`)) { dropSaved(v.id); setList(readSaved()); setNote(`Deleted "${v.name}".`) } }} title="Delete" className="mr-1 rounded-lg p-1 text-ink-500 hover:bg-rose-50 hover:text-rose-700" data-testid="my-saved-delete"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      )) : <p className="px-2 pb-1.5 text-[11.5px] text-ink-500">None yet. In the Plan editor, press Save, or upload a plan file here.</p>}
    </div>
  )
}
