import { useDark } from '../../theme/prefs'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, FileText, Loader2, Lock, Maximize2, Minimize2, Minus, Play, Plus, RotateCcw, Save, Square, Trash2, X } from 'lucide-react'
import { cx } from '../../lib/format'
import type { Basis, Core, DrawData, Region } from './core'
import { DIST, makeCore, SCPER, STATE, STPER } from './core'
import type { Evaluated, Filters, PcOption, SortKey } from './logic'
import { BASES, code, DCOL, evalRegion, f0, f1, f2, filterSort, NM, pcOptions, PRESETS, regionName, rivals, rl, SCOL, seatCheck, sg, SORTS } from './logic'
import { downloadDrawPdf } from './drawPdf'

/**
 * Adilabad seat-drawing tool (port of the imported adilabad-dashboard page): tap mandals, lock seats, and the computer
 * lists every way to draw the remaining seats that keeps the rules (band, one piece, Basar with Mudhole).
 */
const SAVE_KEY = 'tsd-adb-draw-saved-v1'
interface SavedPlan { code: string; basis: Basis; tol: number; seats: string[][]; at: string }
interface Combined { seats: Evaluated['seats']; res: Evaluated['res']; regs: Region[]; code: string }

let dataPromise: Promise<DrawData> | null = null
const loadData = () => (dataPromise ??= fetch(`${import.meta.env.BASE_URL}models/adilabad-draw.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }))

export default function DrawTool() {
  const [D, setD] = useState<DrawData | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { loadData().then(setD, (e) => { dataPromise = null; setErr(String(e)) }) }, [])
  if (err) return <p className="p-6 text-[13px] text-rose-700">Could not load the seat-drawing data ({err}).</p>
  if (!D) return <div className="grid h-[60vh] place-items-center text-[13px] text-ink-500"><Loader2 className="h-5 w-5 animate-spin" /></div>
  return <Tool D={D} />
}

function Tool({ D }: { D: DrawData }) {
  const dk = useDark()
  const C = useMemo<Core>(() => makeCore(D), [D])
  const U = C.U
  const [basis, setBasis] = useState<Basis>('E179')
  const [tol, setTol] = useState(0.1)
  const RG = useMemo(() => C.regions(basis, tol), [C, basis, tol])
  const regOf = (i: number) => RG.list.find((r) => r.dists.includes(U[i].d))!
  const [cur, setCur] = useState<number[]>([])
  const [locked, setLocked] = useState<number[][]>([])
  const [f, setF] = useState<Filters>({ adj: true, adj3: false, gen: false, road: false })
  const [sort, setSort] = useState<SortKey>('nat')
  const [cap, setCap] = useState(5000)
  const searches = useRef<Record<string, InstanceType<Core['Search']> & { ev?: Evaluated[] }> | null>(null)
  const timer = useRef<number | null>(null)
  const lockedRef = useRef<number[][]>([])
  const [tick, setTick] = useState(0)
  const [running, setRunning] = useState(false)
  const [msg, setMsg] = useState('')
  const [pick, setPick] = useState<Record<string, string>>({})
  const [page, setPage] = useState<Record<string, number>>({})
  const [view, setView] = useState<'build' | 'plan'>('build')
  const [pcSel, setPcSel] = useState<number | null>(null)
  const [pcPage, setPcPage] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [names, setNames] = useState(true)
  const [info, setInfo] = useState<number | null>(null)
  const [full, setFull] = useState(false)
  const [saved, setSaved] = useState<SavedPlan[]>(() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) ?? '[]') } catch { return [] } })
  const [flash, setFlash] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  useEffect(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saved)) } catch { /* ignore */ } }, [saved])
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => {
    const fx = () => { if (!document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', fx)
    return () => document.removeEventListener('fullscreenchange', fx)
  }, [])
  const say = (t: string) => { setFlash(t); setTimeout(() => setFlash(''), 2200) }

  const reset = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; searches.current = null; setRunning(false); setPick({}); setPage({}); setPcSel(null); setPcPage(0); setMsg(''); setView('build') }
  const chooseBasis = (b: Basis) => { setBasis(b); reset() }

  // ---------------------------------------------------------------- search
  const evaluated = (reg: Region) => {
    const s = searches.current?.[reg.id]
    if (!s) return []
    if (!s.ev) s.ev = []
    if (s.ev.length < s.sols.size) { const arr = [...s.sols.values()]; for (let i = s.ev.length; i < arr.length; i++) s.ev.push(evalRegion(C, basis, reg, lockedRef.current, arr[i])) }
    return s.ev
  }
  const lists = useMemo(() => {
    if (!searches.current) return null
    return Object.fromEntries(RG.list.map((reg) => [reg.id, filterSort(evaluated(reg), basis, f, sort)]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, f, sort, RG, basis, locked])
  const loop = (capNow: number) => {
    const s = searches.current
    if (!s) return
    let all = true
    for (const reg of RG.list) { const x = s[reg.id]; if (!x.done && x.sols.size < capNow) { x.step(60 / RG.list.length, capNow); all = all && (x.done || x.sols.size >= capNow) } }
    setTick((t) => t + 1)
    if (!all) timer.current = window.setTimeout(() => loop(capNow), 15)
    else { timer.current = null; setRunning(false) }
  }
  const run = (lockedNow = locked, curNow = cur) => {
    let L = lockedNow
    if (curNow.length) { L = [...lockedNow, curNow]; setLocked(L); setCur([]) }
    reset()
    for (const s of L) if (basis !== 'E179' && new Set(s.map((i) => U[i].d)).size > 1) { setMsg('A locked seat crosses a district line. That is not allowed when seats stay inside the 33 districts: choose "old Adilabad as one unit" or change the seat.'); return }
    const S: Record<string, InstanceType<Core['Search']>> = {}
    let bad = ''
    for (const reg of RG.list) {
      const lk = L.filter((s) => reg.dists.includes(U[s[0]].d)), used = new Set(lk.flat())
      const avail = U.map((_, i) => i).filter((i) => reg.dists.includes(U[i].d) && !used.has(i)), R = reg.seats - lk.length
      if (R < 0) bad += `${regionName(reg.id)} gets only ${reg.seats} seats but ${lk.length} are locked. `
      S[reg.id] = new C.Search(reg, avail, R)
    }
    if (bad) { setMsg(bad); return }
    searches.current = S
    // locked seats must be evaluated with the locked list used for this run
    lockedRef.current = L
    setRunning(true)
    timer.current = window.setTimeout(() => loop(cap), 10)
  }
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; setRunning(false); setTick((t) => t + 1) }
  const more = () => { const c = cap * 2; setCap(c); setRunning(true); timer.current = window.setTimeout(() => loop(c), 10) }

  // ---------------------------------------------------------------- combined plan from the picked option of each region
  const plan: Combined | null = useMemo(() => {
    if (!lists) return null
    const parts: Evaluated[] = []
    for (const reg of RG.list) {
      const L = lists[reg.id] ?? []
      const p = L.find((x) => x.code === pick[reg.id]) ?? L[0]
      if (!p) return null
      parts.push(p)
    }
    const seats: Combined['seats'] = [], res: Combined['res'] = [], regs: Region[] = []
    parts.forEach((p) => p.seats.forEach((s, k) => { seats.push(s); res.push(p.res[k]); regs.push(p.reg) }))
    const key = seats.map((s) => s.k).sort().join('|')
    return { seats, res, regs, code: parts.length === 1 ? parts[0].code : code(basis, key) }
  }, [lists, pick, RG, basis])
  const pcList: PcOption[] = useMemo(() => (plan ? pcOptions(C, basis, plan.seats) : []), [plan, C, basis])
  const pcOpt = pcSel !== null ? pcList[pcSel] ?? null : null

  // ---------------------------------------------------------------- map
  const showPlan = view === 'plan' && plan
  const seatOf = useMemo(() => {
    const m = new Map<number, number>()
    if (showPlan) plan!.seats.forEach((s, k) => s.u.forEach((i) => m.set(i, k)))
    else locked.forEach((s, k) => s.forEach((i) => m.set(i, k)))
    return m
  }, [showPlan, plan, locked])
  const pcOf = useMemo(() => {
    if (!showPlan || !pcOpt) return null
    const m = new Map<number, number>()
    pcOpt.groups.forEach((g, k) => g.forEach((si) => plan!.seats[si].u.forEach((i) => m.set(i, k))))
    return m
  }, [showPlan, pcOpt, plan])
  const clickUnit = (i: number) => {
    if (view === 'plan') setView('build')
    setInfo(i)
    if (locked.some((s) => s.includes(i))) { setMsg('This mandal is already in a locked seat. Remove that seat first.'); return }
    setMsg('')
    setCur((c) => (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]))
  }
  const fs = 10.5 / zoom
  const sel = cur.length ? seatCheck(C, basis, regOf(cur[0]), cur) : null

  const applyPreset = (k: number) => {
    const p = PRESETS[k]
    if (!p) return
    setBasis(p[1])
    const L = p[2].map((ms) => ms.map((n) => C.IDX[n]))
    setLocked(L); setCur([])
    // run after the basis state applies
    setTimeout(() => runWith(p[1], L), 0)
  }
  const runWith = (b: Basis, L: number[][]) => { pendingRun.current = { b, L }; setTick((t) => t + 1) }
  const pendingRun = useRef<{ b: Basis; L: number[][] } | null>(null)
  useEffect(() => { const p = pendingRun.current; if (p && p.b === basis) { pendingRun.current = null; run(p.L, []) } })

  const enterFull = () => { setFull(true); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exitFull = () => { setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }

  const planText = () => {
    if (!plan) return ''
    let t = `Plan ${plan.code} | ${BASES[basis]} | ±${Math.round(tol * 100)}%\n`
    plan.seats.forEach((s, k) => { t += `${k + 1}. ${NM(s.name)} [${rl(plan.res[k].r) || 'General'}] ${f0(s.p)} | SC ${f1(s.scp)}% ST ${f1(s.stp)}% | BJP 2023 ${sg(s.m23)} 2024 ${sg(s.m24)} | ${s.u.map((i) => NM(U[i].n)).join(', ')}\n` })
    if (pcOpt) pcOpt.groups.forEach((g, gi) => { t += `PC ${pcOpt.info[gi].nm}: seats ${g.map((x) => x + 1).join(', ')} [${pcOpt.res[gi].r || 'General'}] ST ${f1(pcOpt.info[gi].stp)}% SC ${f1(pcOpt.info[gi].scp)}%\n` })
    return t
  }
  const savePlan = () => {
    if (!plan) return
    if (saved.some((s) => s.code === plan.code)) { say('Already saved'); return }
    setSaved((x) => [{ code: plan.code, basis, tol, seats: plan.seats.map((s) => s.u.map((i) => U[i].n)), at: new Date().toISOString() }, ...x].slice(0, 40))
    say('Saved in this browser')
  }
  const openSaved = (s: SavedPlan) => {
    setTol(s.tol); setBasis(s.basis)
    const L = s.seats.map((ms) => ms.map((n) => C.IDX[n]).filter((x) => x !== undefined))
    setLocked(L); setCur([])
    setTimeout(() => runWith(s.basis, L), 0)
  }

  const sc = DIST.reduce((s, d) => s + C.DSC[d], 0), st = DIST.reduce((s, d) => s + C.DST[d], 0)
  const searching = searches.current

  return (
    <div className="space-y-4" data-testid="draw-tool">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(BASES) as Basis[]).map((b) => (
          <button key={b} onClick={() => chooseBasis(b)} aria-pressed={basis === b} className={cx('rounded-xl px-3 py-2 text-[12px] font-bold ring-1', basis === b ? 'bg-ink-950 text-white ring-ink-950' : 'bg-white text-ink-800 ring-ink-200 hover:bg-ink-50')}>{BASES[b]}</button>
        ))}
        <select value={tol} onChange={(e) => { setTol(+e.target.value); reset() }} className="max-w-full rounded-xl bg-white px-2 py-2 text-[12px] font-semibold ring-1 ring-ink-200" aria-label="Population band">
          {[0.05, 0.1, 0.15, 0.2].map((t) => <option key={t} value={t}>Population band ±{Math.round(t * 100)}%</option>)}
        </select>
        <select value="" onChange={(e) => applyPreset(+e.target.value)} className="max-w-full rounded-xl bg-white px-2 py-2 text-[12px] font-semibold ring-1 ring-ink-200" aria-label="Load a coded plan" data-testid="draw-preset">
          <option value="">Load a coded plan…</option>
          {PRESETS.map((p, k) => <option key={p[0]} value={k}>{p[0]} ({BASES[p[1]]})</option>)}
        </select>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(360px,1fr)]">
        <div ref={stage} className={cx('relative rounded-2xl bg-white ring-1 ring-ink-100', full ? 'fixed inset-0 z-[60] flex flex-col rounded-none p-3' : 'p-3')} data-testid="draw-stage">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
            <button onClick={() => setZoom((z) => Math.max(1, z / 1.4))} className="rounded-lg p-1.5 ring-1 ring-ink-200" aria-label="Zoom out"><Minus className="h-4 w-4" /></button>
            <button onClick={() => setZoom((z) => Math.min(6, z * 1.4))} className="rounded-lg p-1.5 ring-1 ring-ink-200" aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} />Mandal names</label>
            {showPlan ? <span className="rounded-lg bg-gold-500/15 px-2 py-1 font-bold text-ink-900">Showing plan {plan!.code}{pcOpt ? ' with its Lok Sabha split' : ''}</span> : <span className="text-ink-500">Tap mandals to pick a seat (orange)</span>}
            <span className="flex-1" />
            {plan ? <button onClick={() => setView(view === 'plan' ? 'build' : 'plan')} className="rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200">{view === 'plan' ? 'Back to my selection' : 'Show chosen plan'}</button> : null}
            {full
              ? <button onClick={exitFull} className="flex items-center gap-1 rounded-lg bg-gold-500 px-2 py-1 font-bold text-ink-950"><Minimize2 className="h-3.5 w-3.5" />Exit full screen</button>
              : <button onClick={enterFull} className="flex items-center gap-1 rounded-lg bg-gold-500 px-2 py-1 font-bold text-ink-950" data-testid="draw-full"><Maximize2 className="h-3.5 w-3.5" />Full screen</button>}
          </div>
          <div className={cx('overflow-auto rounded-xl', dk ? 'bg-[#0b1528]' : 'bg-[#f8f7f4]', full ? 'min-h-0 flex-1' : 'max-h-[72vh]')}>
            <svg ref={svgRef} viewBox={`0 0 ${D.W} ${D.H}`} style={{ width: `${zoom * 100}%`, height: 'auto', display: 'block' }} data-testid="draw-map">
              {U.map((u, i) => {
                const k = seatOf.get(i)
                const fill = !showPlan && cur.includes(i) ? '#f97316' : k !== undefined ? SCOL[k % SCOL.length] : dk ? '#1b2a4a' : '#ffffff'
                return <path key={i} d={u.path} fill={fill} stroke="#3b82f6" strokeWidth={0.7} vectorEffect="non-scaling-stroke" onClick={() => clickUnit(i)} className="cursor-pointer hover:opacity-80"><title>{NM(u.n)} ({u.d}) · {f0(u.p)}</title></path>
              })}
              {DIST.map((d) => <path key={d} d={D.dist[d]} fill="none" stroke={DCOL[d]} strokeWidth={5} strokeOpacity={0.55} strokeDasharray="10 6" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
              {pcOf ? D.adj.map((e, n) => (pcOf.get(e[0]) !== pcOf.get(e[1]) && e[6] ? <path key={`p${n}`} d={e[6]} fill="none" stroke="#dc2626" strokeWidth={7} strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents="none" /> : null)) : null}
              {D.adj.map((e, n) => { const a = seatOf.get(e[0]), b = seatOf.get(e[1]); return (a !== undefined || b !== undefined) && a !== b && e[6] ? <path key={`a${n}`} d={e[6]} fill="none" stroke={dk ? '#e6ecf7' : '#111'} strokeWidth={2.4} strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents="none" /> : null })}
              <path d={D.outline} fill="none" stroke={dk ? '#e6ecf7' : '#111'} strokeWidth={2.4} vectorEffect="non-scaling-stroke" pointerEvents="none" />
              {names ? U.map((u, i) => <text key={`t${i}`} x={u.cx} y={u.cy} fontSize={Math.min(fs * (full ? 1.3 : 1), 22)} textAnchor="middle" fill={dk ? '#e6ecf7' : '#1e293b'} stroke={dk ? '#0a1324' : '#fff'} strokeWidth={2.5} paintOrder="stroke" pointerEvents="none" fontFamily="Inter, system-ui">{NM(u.n).replace(' (west)', ' W').replace(' (east)', ' E')}</text>) : null}
              {showPlan ? plan!.seats.map((s, k) => {
                const big = s.u.slice().sort((a, b) => U[b].area - U[a].area)[0], u = U[big], r = plan!.res[k].r, z = fs * 1.2
                return <g key={`s${k}`} pointerEvents="none"><circle cx={u.cx} cy={u.cy - z * 1.4} r={z * 1.15} fill="#111" /><text x={u.cx} y={u.cy - z * 1.4 + z * 0.4} fontSize={z * 1.1} textAnchor="middle" fill="#fff" fontWeight={800} fontFamily="Inter, system-ui">{k + 1}</text>{r ? <text x={u.cx} y={u.cy - z * 2.9} fontSize={z} textAnchor="middle" fill="#b91c1c" stroke="#fff" strokeWidth={3} paintOrder="stroke" fontWeight={800} fontFamily="Inter, system-ui">{r}</text> : null}</g>
              }) : null}
            </svg>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-ink-600">
            {DIST.map((d) => <span key={d} className="flex items-center gap-1"><i className="inline-block h-0 w-5 border-t-[3px] border-dashed" style={{ borderColor: DCOL[d] }} />{d} district</span>)}
            <span className="flex items-center gap-1"><i className="inline-block h-0 w-5 border-t-[3px] border-black" />Assembly line</span>
            <span className="flex items-center gap-1"><i className="inline-block h-0 w-5 border-t-[3px] border-red-600" />Lok Sabha line</span>
            <span className="flex items-center gap-1"><i className="inline-block h-0 w-5 border-t border-blue-500" />Mandal line</span>
          </div>
          {info !== null ? <UnitInfo C={C} i={info} onClose={() => setInfo(null)} /> : null}
          {full && plan && showPlan ? <FullPanel plan={plan} pcOpt={pcOpt} U={U} /> : null}
        </div>

        <div className="space-y-3 text-[12.5px]">
          <Card title="1. Pick mandals">
            {!cur.length ? <p className="text-ink-500">Tap mandals on the map. Picked ones turn orange.</p> : sel ? (
              <>
                <div className="flex flex-wrap gap-1">{cur.map((i) => <span key={i} className="rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-900">{NM(U[i].n)}</span>)}</div>
                <StatLine s={sel.st} reg={regOf(cur[0])} />
                <p className="text-[11px] text-ink-500">Allowed: {f0(regOf(cur[0]).lo)} – {f0(regOf(cur[0]).hi)} ({regionName(regOf(cur[0]).id)} average {f0(regOf(cur[0]).avg)} ±{Math.round(tol * 100)}%)</p>
                <ul className="mt-1 space-y-0.5">{sel.out.map(([c, t], k) => <li key={k} className={cx('text-[11.5px]', c === 'ok' ? 'text-emerald-700' : c === 'warn' ? 'text-amber-700' : 'text-rose-700')}>{c === 'ok' ? '✓' : c === 'warn' ? '!' : '✕'} {t}</li>)}</ul>
              </>
            ) : null}
            <div className="mt-2 flex gap-2">
              <button disabled={!cur.length} onClick={() => { setLocked((l) => [...l, cur]); setCur([]); reset() }} className="flex items-center gap-1 rounded-lg bg-orange-500 px-3 py-1.5 font-bold text-white disabled:opacity-40" data-testid="draw-lock"><Lock className="h-3.5 w-3.5" />Lock this seat</button>
              <button disabled={!cur.length} onClick={() => setCur([])} className="rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200 disabled:opacity-40">Clear pick</button>
            </div>
            {msg ? <p className="mt-2 rounded-lg bg-rose-50 px-2 py-1 text-[11.5px] text-rose-800">{msg}</p> : null}
          </Card>

          <Card title="2. Locked seats">
            {!locked.length ? <p className="text-ink-500">No seat locked yet. Locking even one seat is enough; the computer draws the rest.</p> : (
              <ul className="space-y-1">{locked.map((s, k) => { const x = C.stat(s); return (
                <li key={k} className="flex items-start gap-2"><i className="mt-1 inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: SCOL[k % SCOL.length] }} />
                  <span className="flex-1"><b>My seat {k + 1}</b>: {s.map((i) => NM(U[i].n)).join(', ')} <span className="text-ink-500">({f0(x.p)}, SC {f1(x.scp)}%, ST {f1(x.stp)}%)</span></span>
                  <button onClick={() => { setLocked((l) => l.filter((_, j) => j !== k)); reset() }} aria-label="Remove" className="rounded p-0.5 text-ink-500 hover:bg-ink-100"><X className="h-3.5 w-3.5" /></button></li>) })}</ul>
            )}
            <button onClick={() => { setCur([]); setLocked([]); reset() }} className="mt-2 flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200"><RotateCcw className="h-3.5 w-3.5" />Clear all</button>
          </Card>

          <Card title="3. Draw the remaining seats">
            <div className="space-y-1">
              <Chk on={f.adj} set={(v) => setF({ ...f, adj: v })} label="The 2 certain SC seats must not touch (old-district basis)" />
              <Chk on={f.adj3} set={(v) => setF({ ...f, adj3: v })} label='A 3rd "SC possible" seat must not touch them either (strict: few plans remain)' />
              <Chk on={f.gen} set={(v) => setF({ ...f, gen: v })} label="My locked seats must stay General (not reserved)" />
              <Chk on={f.road} set={(v) => setF({ ...f, road: v })} label="Every seat must have road links between its mandals" />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-ink-200" aria-label="Sort">{(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>Sort: {SORTS[k]}</option>)}</select>
              <select value={cap} onChange={(e) => setCap(+e.target.value)} className="rounded-lg bg-white px-2 py-1.5 ring-1 ring-ink-200" aria-label="Stop after">{[2000, 5000, 20000, 100000].map((c) => <option key={c} value={c}>Stop after {f0(c)}</option>)}</select>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => run()} className="flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 font-bold text-white" data-testid="draw-run"><Play className="h-3.5 w-3.5" />Draw remaining seats</button>
              {running ? <button onClick={stop} className="flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200"><Square className="h-3.5 w-3.5" />Stop</button> : null}
              {!running && searching && RG.list.some((r) => !searching[r.id]?.done) ? <button onClick={more} className="rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200">Find more</button> : null}
            </div>
            {searching ? <p className="mt-2 text-[11.5px] text-ink-600" data-testid="draw-progress">{RG.list.map((r) => { const s = searching[r.id]; return `${regionName(r.id)}: ${f0(s.sols.size)} ${s.done ? '(all possible found)' : running ? '(searching…)' : '(stopped here; more exist)'}` }).join(' · ')}</p> : null}
          </Card>
        </div>
      </div>

      {lists && searching ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {RG.list.map((reg) => {
            const L = lists[reg.id] ?? [], tot = searching[reg.id]?.ev?.length ?? 0, pg = page[reg.id] ?? 0
            const chosen = pick[reg.id] ?? L[0]?.code
            return (
              <Card key={reg.id} title={`${regionName(reg.id)} · ${reg.seats} seats · ${f0(tot)} plans found${tot !== L.length ? `, ${f0(L.length)} with your conditions` : ''}`}>
                {!tot ? <p className={searching[reg.id].done ? 'text-rose-700' : 'text-ink-500'}>{searching[reg.id].done ? `The remaining mandals cannot be split into ${searching[reg.id].R} seats of ${f0(reg.lo)}–${f0(reg.hi)}. Change a mandal or widen the band to ±15%.` : 'Searching…'}</p>
                  : !L.length ? <p className="text-amber-700">{f0(tot)} plans found but none meets your conditions. Untick a condition.</p>
                  : <>
                    <Summary L={L} reg={reg} />
                    <div className="grid gap-2 sm:grid-cols-2">
                      {L.slice(pg * 12, pg * 12 + 12).map((p, k) => {
                        const rs = p.res.map((r, j) => (r.r ? `${j + 1}:${rl(r.r)}` : '')).filter(Boolean).join(', ')
                        return (
                          <button key={p.code} onClick={() => { setPick((x) => ({ ...x, [reg.id]: p.code })); setView('plan'); setPcSel(null); setPcPage(0) }} className={cx('rounded-xl p-2 text-left text-[11.5px] ring-1', chosen === p.code ? 'bg-gold-500/15 ring-gold-500' : 'bg-white ring-ink-200 hover:bg-ink-50')} data-testid="draw-option">
                            <b className="block text-[12.5px]">{pg * 12 + k + 1}. {p.code}</b>
                            <span className="block">BJP lead: {p.b24} seats with 2024 votes, {p.b23} with 2023</span>
                            <span className="block text-ink-600">Largest population gap {f1(p.maxd)}% · seats without road link {p.noroad}{basis === 'E179' ? ` · seats crossing districts ${p.cross}` : ''}</span>
                            <span className="block text-ink-500">{rs || 'No reservation'}{p.scAdj ? ' · SC seats touch' : p.scAdj3 ? ' · 3rd possible SC touches an SC seat' : ''}</span>
                          </button>
                        )
                      })}
                    </div>
                    {L.length > 12 ? (
                      <div className="mt-2 flex items-center justify-center gap-3 text-[11.5px]">
                        <button disabled={!pg} onClick={() => setPage((x) => ({ ...x, [reg.id]: pg - 1 }))} className="rounded px-2 py-1 ring-1 ring-ink-200 disabled:opacity-40">← Previous</button>
                        <span>{pg * 12 + 1}–{Math.min(L.length, pg * 12 + 12)} of {f0(L.length)}</span>
                        <button disabled={pg * 12 + 12 >= L.length} onClick={() => setPage((x) => ({ ...x, [reg.id]: pg + 1 }))} className="rounded px-2 py-1 ring-1 ring-ink-200 disabled:opacity-40">Next →</button>
                      </div>
                    ) : null}
                  </>}
              </Card>
            )
          })}
        </div>
      ) : null}

      {plan ? (
        <Card title={`Plan ${plan.code}`}>
          <p className="text-ink-600">{BASES[basis]} · ±{Math.round(tol * 100)}% · BJP lead with 2024 votes in <b>{plan.seats.filter((s) => s.m24 > 0).length}/{plan.seats.length}</b>, with 2023 votes in <b>{plan.seats.filter((s) => s.m23 > 0).length}/{plan.seats.length}</b> seats</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => { navigator.clipboard?.writeText(planText()).then(() => say('Copied'), () => say('Copy not allowed here')) }} className="flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200"><Copy className="h-3.5 w-3.5" />Copy details</button>
            <button onClick={savePlan} className="flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ring-1 ring-ink-200"><Save className="h-3.5 w-3.5" />Save this plan</button>
            <button onClick={() => { setView('plan'); setTimeout(() => svgRef.current && downloadDrawPdf(svgRef.current, plan, pcOpt, U, BASES[basis], tol), 60) }} className="flex items-center gap-1 rounded-lg bg-ink-950 px-3 py-1.5 font-bold text-white" data-testid="draw-pdf"><FileText className="h-3.5 w-3.5" />Download PDF</button>
            {flash ? <span className="self-center text-emerald-700">{flash}</span> : null}
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[980px] text-[11.5px]">
              <thead className="bg-ink-950 text-white"><tr>{['#', 'Seat and mandals', 'Population', 'vs average', 'SC %', 'ST %', 'OBC+OC %', 'Muslim %', 'BJP 2023', 'BJP 2024', 'Reservation', 'Why'].map((h) => <th key={h} className="px-2 py-1.5 text-left font-bold">{h}</th>)}</tr></thead>
              <tbody>{plan.seats.map((s, k) => { const r = plan.res[k], dev = (s.p / plan.regs[k].avg - 1) * 100; return (
                <tr key={k} className="border-b border-ink-100 align-top">
                  <td className="px-2 py-1"><i className="mr-1 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: SCOL[k % SCOL.length] }} />{k + 1}</td>
                  <td className="px-2 py-1"><b>{NM(s.name)}</b><br /><span className="text-ink-500">{s.u.map((i) => NM(U[i].n)).join(', ')}</span>{s.one ? null : <><br /><span className="text-rose-700">Not one piece</span></>}{s.road ? null : <><br /><span className="text-amber-700">No road link</span></>}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{f0(s.p)}</td><td className="px-2 py-1 text-right tabular-nums">{sg(dev)}%</td>
                  <td className="px-2 py-1 text-right">{f1(s.scp)}</td><td className="px-2 py-1 text-right">{f1(s.stp)}</td><td className="px-2 py-1 text-right">{f1(100 - s.scp - s.stp)}</td><td className="px-2 py-1 text-right">{f1(s.mup)}</td>
                  <td className={cx('px-2 py-1 text-right font-semibold', s.m23 > 0 ? 'text-emerald-700' : 'text-rose-700')}>{sg(s.m23)}</td><td className={cx('px-2 py-1 text-right font-semibold', s.m24 > 0 ? 'text-emerald-700' : 'text-rose-700')}>{sg(s.m24)}</td>
                  <td className="px-2 py-1 font-bold">{rl(r.r) || 'General'}</td><td className="px-2 py-1 text-ink-600">{r.why}</td>
                </tr>) })}</tbody>
            </table>
          </div>
          <h4 className="mt-4 font-display text-[14px] font-extrabold">Lok Sabha groupings</h4>
          {!pcList.length ? <p className="text-ink-500">No Lok Sabha split fits this plan.</p> : (
            <>
              <p className="text-ink-600">This Assembly plan can be grouped into Lok Sabha seats in <b>{f0(pcList.length)}</b> ways{plan.seats.length === 15 ? ' (15 seats: 7 + 7 with one going to a neighbouring PC, or 6 + 7 with two going out)' : ' (14 seats: 7 + 7)'}. Those that split districts least come first. Tap one to see its red line on the map.</p>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {pcList.slice(pcPage * 6, pcPage * 6 + 6).map((o, j) => { const k = pcPage * 6 + j; return (
                  <button key={k} onClick={() => { setPcSel(k); setView('plan') }} className={cx('rounded-xl p-2 text-left text-[11.5px] ring-1', pcSel === k ? 'bg-rose-50 ring-rose-400' : 'bg-white ring-ink-200 hover:bg-ink-50')} data-testid="draw-pc-option">
                    <b className="block text-[12.5px]">Lok Sabha option {k + 1}</b>
                    {o.groups.map((g, gi) => <span key={gi} className="mt-0.5 block"><b>{o.info[gi].nm} ({g.length})</b>: seats {g.map((x) => x + 1).join(', ')} · ST {f1(o.info[gi].stp)}% · SC {f1(o.info[gi].scp)}% · <b>{o.res[gi].r || 'General'}</b> · BJP 2024 {sg(o.info[gi].m24)}, 2023 {sg(o.info[gi].m23)}<span className="block text-ink-500">{o.res[gi].why}</span></span>)}
                    {o.left.length ? <span className="block text-ink-500">To a neighbouring PC: {o.left.map((x) => `seat ${x + 1} (${NM(plan.seats[x].name)} → ${plan.seats[x].ds.Nirmal ? 'Nizamabad/Jagtial side' : 'Peddapalli side'})`).join(', ')}</span> : null}
                  </button>) })}
              </div>
              {pcList.length > 6 ? (
                <div className="mt-2 flex items-center justify-center gap-3 text-[11.5px]">
                  <button disabled={!pcPage} onClick={() => setPcPage(pcPage - 1)} className="rounded px-2 py-1 ring-1 ring-ink-200 disabled:opacity-40">← Previous</button>
                  <span>{pcPage * 6 + 1}–{Math.min(pcList.length, pcPage * 6 + 6)} of {f0(pcList.length)}</span>
                  <button disabled={pcPage * 6 + 6 >= pcList.length} onClick={() => setPcPage(pcPage + 1)} className="rounded px-2 py-1 ring-1 ring-ink-200 disabled:opacity-40">Next →</button>
                </div>
              ) : null}
            </>
          )}
        </Card>
      ) : null}

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Saved plans (this browser)">
          {!saved.length ? <p className="text-ink-500">None yet. Use "Save this plan" on a plan.</p> : (
            <ul className="space-y-1">{saved.map((s) => (
              <li key={s.code} className="flex items-center gap-2"><button onClick={() => openSaved(s)} className="flex-1 text-left underline decoration-ink-300 hover:decoration-ink-900"><b>{s.code}</b> · {BASES[s.basis]} · ±{Math.round(s.tol * 100)}% · {new Date(s.at).toLocaleDateString('en-IN')}</button>
                <button onClick={() => setSaved((x) => x.filter((y) => y.code !== s.code))} aria-label="Delete" className="rounded p-1 text-ink-500 hover:bg-ink-100"><Trash2 className="h-3.5 w-3.5" /></button></li>))}</ul>
          )}
        </Card>
        <Card title="How the numbers work">
          <div className="space-y-1.5 text-[11.5px] text-ink-700">
            <p><b>Average per seat:</b> state population {f0(STATE)} ÷ {RG.acs} = <b>{f0(RG.avg)}</b>.</p>
            {basis === 'E179' ? (
              <>
                <p><b>Number of seats:</b> erstwhile Adilabad {f0(C.TOT)} ÷ {f0(RG.avg)} = {f1(C.TOT / RG.avg)} → <b>{RG.list[0].seats} seats</b>. Each seat must be {f0(RG.list[0].lo)} – {f0(RG.list[0].hi)}. Seats may cross today's district lines.</p>
                <p><b>SC seats:</b> SC population {f0(sc)} ÷ {f0(SCPER)} (SC people per SC seat statewide = 54,08,800 ÷ 28) = {f2(sc / SCPER)} → 2 certain, a 3rd near the state cut-off ("SC possible"). After ST seats, they go to the seats with the highest SC share.</p>
                <p><b>ST seats:</b> ST population {f0(st)} ÷ {f0(STPER)} = {f2(st / STPER)} → 2 certain, a 3rd "ST possible". They go to the seats with the highest ST share.</p>
              </>
            ) : (
              <>
                <p><b>Seats per district:</b> {RG.list.map((g) => `${g.id} ${f0(C.DPOP[g.id])} ÷ ${f0(RG.avg)} = ${f1(C.DPOP[g.id] / RG.avg)} → ${g.seats}`).join('; ')}. Each seat within ±{Math.round(tol * 100)}% of its district average (as the 2008 Commission did). Seats never cross district lines.</p>
                <p><b>SC seats:</b> district SC population ÷ {f0(SCPER)}: {DIST.map((d) => `${d} ${f2(C.DSC[d] / SCPER)}`).join(', ')}. 28 SC seats statewide; by largest remainder the cut-off is 0.53, so Nirmal 1, Mancherial 1; Adilabad just below (possible), Asifabad 0.</p>
                <p><b>ST seats:</b> where ST people are most concentrated (state study): Adilabad 2, Asifabad 1; Nirmal near the cut-off (possible){basis === 'D182' ? '; on 182 the state has 17 ST seats, so a 2nd Asifabad ST seat is also possible' : ''}.</p>
              </>
            )}
            <p><b>Lok Sabha reservation:</b> 26 PCs, 2 ST and 4 SC. Our PCs are ranked against competing PCs elsewhere (state study estimates: ST {rivals(basis).st.map((x) => `${x[0]} ${x[1]}`).join(', ')}; SC {rivals(basis).sc.map((x) => `${x[0]} ${x[1]}`).join(', ')}).</p>
            <p className="text-ink-500">Data: Census 2011 (V1 village file) on 2011 mandals; Naspur/Mancherial split from the older file (known V1 error). Party leads: Form 20 by mandal in Nirmal, AC-level ECI shares elsewhere, so they are rough outside Nirmal. Muslim % is an estimate.</p>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl bg-white p-3 ring-1 ring-ink-100"><h3 className="mb-2 font-display text-[14px] font-extrabold text-ink-950">{title}</h3>{children}</section>
}
function Chk({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return <label className="flex items-start gap-2"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-0.5 accent-orange-600" /><span>{label}</span></label>
}
function StatLine({ s, reg }: { s: ReturnType<Core['stat']>; reg: Region }) {
  const dev = (s.p / reg.avg - 1) * 100
  const cell = (k: string, v: string, cls = '') => <div className="rounded-lg bg-ink-50 px-2 py-1"><p className="text-[10px] text-ink-500">{k}</p><p className={cx('font-bold tabular-nums', cls)}>{v}</p></div>
  return (
    <div className="mt-2 grid grid-cols-4 gap-1 text-[11.5px] sm:grid-cols-7">
      {cell('Population', `${f0(s.p)} (${sg(dev)}%)`)}{cell('SC', `${f1(s.scp)}%`)}{cell('ST', `${f1(s.stp)}%`)}{cell('OBC+OC', `${f1(100 - s.scp - s.stp)}%`)}{cell('Muslim', `${f1(s.mup)}%`)}
      {cell('BJP 2023', sg(s.m23), s.m23 > 0 ? 'text-emerald-700' : 'text-rose-700')}{cell('BJP 2024', sg(s.m24), s.m24 > 0 ? 'text-emerald-700' : 'text-rose-700')}
    </div>
  )
}
function Summary({ L, reg }: { L: Evaluated[]; reg: Region }) {
  const hist: Record<number, number> = {}
  L.forEach((p) => { hist[p.b24] = (hist[p.b24] || 0) + 1 })
  const ks = Object.keys(hist).map(Number).sort((a, b) => a - b), mx = Math.max(...Object.values(hist))
  const nl = L[0].nl
  return (
    <div className="mb-2 rounded-xl bg-ink-50 p-2 text-[11.5px]">
      <p className="font-bold">Seats with a BJP lead (2024 votes), across the plans found:</p>
      {ks.map((k) => <div key={k} className="flex items-center gap-2"><span className="w-[70px]">{k}/{reg.seats} seats</span><i className="block h-2 rounded bg-orange-400" style={{ width: `${(hist[k] / mx) * 60}%` }} /><em className="not-italic tabular-nums">{f0(hist[k])}</em></div>)}
      {Array.from({ length: nl }, (_, k) => {
        const c: Record<string, number> = {}
        L.forEach((p) => { const r = p.res[k].r || 'General'; c[r] = (c[r] || 0) + 1 })
        return <p key={k} className="mt-1"><b>Your seat "{NM(L[0].seats[k].name)}" reservation:</b> {Object.entries(c).map(([r, n]) => `${rl(r)} ${f1((n / L.length) * 100)}%`).join(' · ')} <span className="text-ink-500">(of the plans found)</span></p>
      })}
    </div>
  )
}
function UnitInfo({ C, i, onClose }: { C: Core; i: number; onClose: () => void }) {
  const u = C.U[i]
  return (
    <div className="mt-2 rounded-xl bg-ink-50 p-2 text-[11.5px]">
      <div className="flex items-start justify-between"><p><b>{NM(u.n)}</b> · {u.d} · {f0(u.p)} people · SC {f1((u.sc / u.p) * 100)}% · ST {f1((u.st / u.p) * 100)}% · Muslim {f1((u.mu / u.p) * 100)}% · BJP 2023 {sg(u.v23[0] - Math.max(u.v23[1], u.v23[2]))} · 2024 {sg(u.v24[0] - u.v24[1])}</p>
        <button onClick={onClose} aria-label="Close" className="rounded p-0.5 text-ink-500 hover:bg-ink-100"><X className="h-3.5 w-3.5" /></button></div>
      <p className="mt-1 text-ink-600">Touches: {C.NB[i].map((j) => { const e = C.edge(i, j); return `${NM(C.U[j].n)} (${['no road', 'weak road', 'medium road', 'strong road'][e[3]] ?? 'road'})` }).join(', ')}</p>
    </div>
  )
}
function FullPanel({ plan, pcOpt, U }: { plan: Combined; pcOpt: PcOption | null; U: Core['U'] }) {
  return (
    <div className="absolute bottom-4 right-4 top-16 z-10 w-[380px] overflow-y-auto rounded-xl bg-white/95 p-3 text-[12px] shadow-lift ring-1 ring-ink-200">
      <p className="font-display text-[15px] font-extrabold">Plan {plan.code}</p>
      <table className="mt-1 w-full">
        <tbody>{plan.seats.map((s, k) => (
          <tr key={k} className="border-b border-ink-100 align-top"><td className="py-0.5 pr-1"><i className="inline-block h-3 w-3 rounded-sm" style={{ background: SCOL[k % SCOL.length] }} /> {k + 1}</td>
            <td className="py-0.5"><b>{NM(s.name)}</b> <span className="text-ink-500">{rl(plan.res[k].r) || 'General'}</span><br /><span className="text-[10.5px] text-ink-500">{s.u.slice(0, 7).map((i) => NM(U[i].n)).join(', ')}{s.u.length > 7 ? '…' : ''}</span></td>
            <td className="py-0.5 text-right tabular-nums">{f0(s.p)}<br /><span className="text-[10.5px] text-ink-500">SC {f1(s.scp)} · ST {f1(s.stp)}</span></td></tr>
        ))}</tbody>
      </table>
      {pcOpt ? <div className="mt-2">{pcOpt.groups.map((g, gi) => <p key={gi}><b>{pcOpt.info[gi].nm}</b>: seats {g.map((x) => x + 1).join(', ')} · {pcOpt.res[gi].r || 'General'}</p>)}</div> : null}
    </div>
  )
}
