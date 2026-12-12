import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { Copy, FileText, Loader2, Maximize2, Minimize2, RotateCcw, Undo2 } from 'lucide-react'
import { cx } from '../../lib/format'
import type { AcEval, Ctx, PcData, PPlan, Prepared } from './logic'
import { acsOfPc, evaluate, makeCtx, pcRes, prepare, startPc } from './logic'
import { downloadPcPdf } from './pcPdf'

/**
 * Lok Sabha seat editor (port of the imported pc-editor page): pick a plan, see which Lok Sabha seats are ST / SC /
 * general, pick one, tap a mandal and move it to another Assembly seat of that Lok Sabha seat; every check updates at once.
 * Route #/models/pc[/<plan code>[/<PC no>]]. Moves are kept per plan in this browser.
 */
const MOVES_KEY = 'tsd-pc-editor-moves-v1'
export const COL = ['#fde68a', '#bfdbfe', '#bbf7d0', '#fecaca', '#ddd6fe', '#fed7aa', '#a5f3fc', '#f5d0fe', '#d9f99d', '#fbcfe8', '#c7d2fe', '#99f6e4', '#fef08a', '#e9d5ff']
const RCOL = { ST: '#16a34a', SC: '#2563eb', GEN: '#d1d5db' }
export const f0 = (n: number) => Math.round(n).toLocaleString('en-IN')
export const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
export const f2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)
export const sg = (n: number) => (n >= 0 ? '+' : '') + f1(n)
export const resName = (r: string) => (r === 'GEN' ? 'General' : r)

let dataPromise: Promise<PcData> | null = null
const loadData = () => (dataPromise ??= fetch(`${import.meta.env.BASE_URL}models/pc-editor.json`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() }))
const routeArgs = () => {
  const m = window.location.hash.match(/^#\/models\/pc\/([^/?]+)(?:\/(\d+))?/)
  return { code: m ? decodeURIComponent(m[1]) : '', pc: m?.[2] ? +m[2] : null }
}
type Saved = Record<string, Array<[number, number]>>
const loadSaved = (): Saved => { try { return JSON.parse(localStorage.getItem(MOVES_KEY) ?? '{}') } catch { return {} } }

export default function PcEditor() {
  const [data, setData] = useState<PcData | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { loadData().then(setData, (e) => { dataPromise = null; setErr(String(e)) }) }, [])
  const prepared = useMemo(() => (data ? Object.fromEntries(Object.entries(data.datasets).map(([k, d]) => [k, prepare(d)])) as Record<string, Prepared> : null), [data])
  if (err) return <p className="rounded-xl bg-rose-50 p-4 text-[13px] text-rose-800">Could not load the Lok Sabha seat editor ({err}).</p>
  if (!data || !prepared) return <div className="grid h-[60vh] place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>
  return <Editor data={data} prepared={prepared} />
}

function Editor({ data, prepared }: { data: PcData; prepared: Record<string, Prepared> }) {
  const [code, setCode] = useState(() => { const c = routeArgs().code; return data.plans.some((p) => p.code === c) ? c : data.plans[0].code })
  const plan = data.plans.find((p) => p.code === code)!
  const ctx: Ctx = useMemo(() => makeCtx(plan, prepared[plan.ds]), [plan, prepared])
  const picker = (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-ink-100">
      <label className="flex items-center gap-2 font-semibold">Plan
        <select value={code} onChange={(e) => setCode(e.target.value)} className="max-w-[460px] rounded-lg bg-white px-2 py-1.5 font-normal ring-1 ring-ink-200" data-testid="pc-plan">
          {data.plans.map((p) => <option key={p.code} value={p.code}>{p.code} · {p.title}</option>)}
        </select>
      </label>
      <span className="text-[11px] text-ink-500">TS179-01 is not editable here: its seats split villages that the mandal layer cannot show.</span>
    </div>
  )
  // keyed by plan so a new plan starts from its own saved moves
  return <PlanEditor key={code} ctx={ctx} picker={picker} />
}

function PlanEditor({ ctx, picker }: { ctx: Ctx; picker: ReactElement }) {
  const plan = ctx.plan
  const [own, setOwn] = useState<Int32Array>(() => ownFrom(ctx, loadSaved()[plan.code]))
  const [hist, setHist] = useState<Array<[number, number]>>(() => (loadSaved()[plan.code] ?? []).filter(([i]) => i >= 0 && i < ctx.orig.length).map(([i]) => [i, ctx.orig[i]]))
  const [pc, setPc] = useState<number>(() => { const a = routeArgs(); return a.code === plan.code && a.pc && plan.pcs.some((p) => p.no === a.pc) ? a.pc : startPc(plan) })
  const [sel, setSel] = useState<number | null>(null)
  const [names, setNames] = useState(true)
  const [full, setFull] = useState(false)
  const [flash, setFlash] = useState('')
  const [busy, setBusy] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const mapRef = useRef<SVGSVGElement>(null)

  useEffect(() => { history.replaceState(null, '', `#/models/pc/${encodeURIComponent(plan.code)}/${pc}`) }, [plan.code, pc])
  useEffect(() => {
    const moves: Array<[number, number]> = []
    own.forEach((k, i) => { if (k !== ctx.orig[i]) moves.push([i, k]) })
    const s = loadSaved()
    if (moves.length) s[plan.code] = moves; else delete s[plan.code]
    try { localStorage.setItem(MOVES_KEY, JSON.stringify(s)) } catch { /* ignore */ }
  }, [own]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  const E = useMemo(() => evaluate(ctx, own), [ctx, own])
  const base = useMemo(() => evaluate(ctx, ctx.orig), [ctx])
  const PR = useMemo(() => pcRes(ctx, E), [ctx, E])
  const ks = acsOfPc(plan, pc)
  const kset = new Set(ks)
  const col: Record<number, string> = {}
  ks.forEach((k, j) => { col[k] = COL[j % COL.length] })
  const U = ctx.ds.units

  const move = (i: number, k: number) => { if (own[i] === k) return; setHist((h) => [...h, [i, own[i]]]); setOwn((o) => { const n = o.slice(); n[i] = k; return n }) }
  const undo = () => { const h = hist.at(-1); if (!h) return; setHist(hist.slice(0, -1)); setOwn((o) => { const n = o.slice(); n[h[0]] = h[1]; return n }) }
  const resetPc = () => {
    setOwn((o) => { const n = o.slice(); U.forEach((_, i) => { if (kset.has(ctx.orig[i])) n[i] = ctx.orig[i] }); return n })
    setHist((h) => h.filter(([i]) => !kset.has(ctx.orig[i])))
  }
  const pickPc = (n: number) => { setPc(n); setSel(null) }
  const say = (t: string) => { setFlash(t); setTimeout(() => setFlash(''), 1800) }
  const copy = () => {
    let t = `${plan.code} | Lok Sabha seat ${pc}\n`
    ks.forEach((k) => { const s = E[k]; t += `${plan.acs[k].no}. ${plan.acs[k].name}: ${s.u.map((i) => U[i].n).join(', ')} | population ${f0(s.p)} (${sg(s.dev)}%) SC ${f2(s.scp)} ST ${f2(s.stp)} ${resName(s.res)}${s.maybe ? ` (${s.maybe} possible)` : ''}\n` })
    navigator.clipboard?.writeText(t).then(() => say('Copied'), () => say('Copy not allowed here'))
  }
  const enterFull = () => { setFull(true); stage.current?.requestFullscreen?.().catch(() => {}) }
  const exitFull = () => { setFull(false); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }

  // units of this PC (by original or current owner) and grey neighbours for context
  const mine: number[] = []
  U.forEach((_, i) => { if (kset.has(own[i]) || kset.has(ctx.orig[i])) mine.push(i) })
  const ctxUnits = new Set<number>()
  mine.forEach((i) => ctx.ds.nb[i].forEach((j) => { if (!kset.has(own[j]) && !mine.includes(j)) ctxUnits.add(j) }))
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  mine.forEach((i) => { const b = ctx.ds.bb[i]; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]) })
  const pad = Math.max(x1 - x0, y1 - y0) * 0.04
  x0 -= pad; y0 -= pad; x1 += pad; y1 += pad
  const W = x1 - x0, H = y1 - y0, fs = Math.max(W, H) / 60, sw = Math.max(W, H) / 700
  const changes: string[] = []
  own.forEach((k, i) => { if (k !== ctx.orig[i] && kset.has(ctx.orig[i])) changes.push(`${U[i].n}: ${plan.acs[ctx.orig[i]].no} → ${plan.acs[k].no}`) })
  const R = plan.rule
  const avgTxt = R.band === 'district' ? 'the district average' : R.avg && Math.round(R.avg) === 177355 ? 'the Nirmal district average 1,77,354' : 'the state average 1,95,551'
  const pp = ks.reduce((s, k) => s + E[k].p, 0), psc = ks.reduce((s, k) => s + E[k].sc, 0), pst = ks.reduce((s, k) => s + E[k].st, 0)
  const pcName = plan.pcs.find((p) => p.no === pc)?.name ?? ''
  const pdf = async () => {
    if (!mapRef.current) return
    setBusy(true)
    try { await downloadPcPdf(mapRef.current, plan, pc, pcName, PR[pc]?.res ?? 'GEN', ks.map((k) => ({ ac: plan.acs[k], s: E[k], b: base[k], color: col[k] })), changes, ctx.ds.muslim, avgTxt, R.tol) }
    finally { setBusy(false) }
  }

  return (
    <div className="space-y-3 text-[12.5px]" data-testid="pc-editor">
      {picker}

      {plan.pcs.length > 1 ? <Overview ctx={ctx} own={own} PR={PR} pc={pc} onPick={pickPc} /> : null}

      <div ref={stage} className={cx('rounded-2xl bg-white p-3 ring-1 ring-ink-100', full && 'fixed inset-0 z-[60] overflow-auto rounded-none')} data-testid="pc-stage">
        {full ? <p className="mb-2 font-display text-[17px] font-extrabold text-ink-950">{plan.code} · Lok Sabha seat {pc}. {pcName} <span className="ml-2 rounded bg-rose-100 px-2 py-0.5 align-middle text-[11px] font-bold text-rose-800">Analysis model, not official boundaries</span></p> : null}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 font-semibold">Lok Sabha seat
            <select value={pc} onChange={(e) => pickPc(+e.target.value)} className="max-w-[360px] rounded-lg bg-white px-2 py-1.5 font-normal ring-1 ring-ink-200" data-testid="pc-select">
              {plan.pcs.map((p) => <option key={p.no} value={p.no}>{p.no}. {p.name}{PR[p.no] && PR[p.no].res !== 'GEN' ? ` (${PR[p.no].res})` : ''}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} />Mandal names</label>
          <button onClick={undo} disabled={!hist.length} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ring-1 ring-ink-200 disabled:opacity-40" data-testid="pc-undo"><Undo2 className="h-3.5 w-3.5" />Undo</button>
          <button onClick={resetPc} disabled={!changes.length} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ring-1 ring-ink-200 disabled:opacity-40"><RotateCcw className="h-3.5 w-3.5" />Reset this Lok Sabha seat</button>
          <button onClick={copy} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ring-1 ring-ink-200"><Copy className="h-3.5 w-3.5" />Copy result</button>
          <button onClick={pdf} disabled={busy} className="flex items-center gap-1 rounded-lg bg-ink-950 px-2.5 py-1.5 font-bold text-white disabled:opacity-50" data-testid="pc-pdf">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}Download PDF</button>
          {full
            ? <button onClick={exitFull} className="flex items-center gap-1 rounded-lg bg-gold-500 px-2.5 py-1.5 font-bold text-ink-950" data-testid="pc-exit-full"><Minimize2 className="h-3.5 w-3.5" />Exit full screen</button>
            : <button onClick={enterFull} className="flex items-center gap-1 rounded-lg bg-gold-500 px-2.5 py-1.5 font-bold text-ink-950" data-testid="pc-full"><Maximize2 className="h-3.5 w-3.5" />Full screen</button>}
          {flash ? <span className="text-emerald-700">{flash}</span> : null}
        </div>
        <div className="mt-2 flex flex-wrap gap-1">{ks.map((k) => <span key={k} className="rounded-lg px-2 py-0.5 text-[12px] ring-1 ring-black/5" style={{ background: col[k] }}><b>{plan.acs[k].no}</b> {plan.acs[k].name}</span>)}</div>

        <div className={cx('mt-2 grid gap-3', full ? 'grid-cols-[minmax(0,1.1fr)_minmax(420px,1fr)]' : 'xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]')}>
          <div>
            <svg ref={mapRef} viewBox={`${x0} ${y0} ${W} ${H}`} className={cx('block w-full rounded-xl bg-ink-50', full ? 'max-h-[80vh]' : 'max-h-[72vh]')} data-testid="pc-map">
              {[...ctxUnits].map((i) => <path key={`c${i}`} d={U[i].path} fill="#ffffff" stroke="#cbd5e1" strokeWidth={sw * 0.8} />)}
              {mine.map((i) => {
                const k = own[i], moved = k !== ctx.orig[i]
                return <path key={i} d={U[i].path} fill={kset.has(k) ? col[k] : '#e5e7eb'} stroke={moved ? '#c2410c' : '#2563eb'} strokeWidth={sw * (moved ? 2.5 : 1)} strokeDasharray={moved ? `${sw * 6} ${sw * 4}` : undefined} onClick={() => setSel(i)} className="cursor-pointer hover:opacity-80" data-unit={U[i].n}><title>{U[i].n}</title></path>
              })}
              {sel !== null && mine.includes(sel) ? <path d={U[sel].path} fill="none" stroke="#000" strokeWidth={sw * 3.5} pointerEvents="none" /> : null}
              {ks.map((k) => { const s = E[k]; if (!s.p) return null; let cx2 = 0, cy2 = 0; s.u.forEach((i) => { cx2 += U[i].cx * U[i].p; cy2 += U[i].cy * U[i].p })
                return <text key={`a${k}`} x={cx2 / s.p} y={cy2 / s.p} fontSize={fs * 1.8} fontWeight={800} textAnchor="middle" fill="#111" stroke="#fff" strokeWidth={fs * 0.3} paintOrder="stroke" pointerEvents="none" fontFamily="Inter, system-ui">{plan.acs[k].no}</text> })}
              {names ? mine.map((i) => { const u = U[i]; return u.p ? <text key={`n${i}`} x={u.cx} y={u.cy + fs * 1.6} fontSize={fs * 0.75} textAnchor="middle" fill="#374151" stroke="#fff" strokeWidth={fs * 0.2} paintOrder="stroke" pointerEvents="none" fontFamily="Inter, system-ui">{u.n.length > 18 ? `${u.n.slice(0, 17)}…` : u.n}</text> : null }) : null}
            </svg>
            <div className="mt-2 rounded-xl bg-ink-50 p-2" data-testid="pc-panel">
              {sel !== null && mine.includes(sel) ? (() => {
                const u = U[sel], k = own[sel], near = new Set(ctx.ds.nb[sel].map((j) => own[j]))
                return (
                  <>
                    <p><b>{u.n}</b> ({u.d}) · population {f0(u.p)} · SC {f1((u.sc / u.p) * 100)}% · ST {f1((u.st / u.p) * 100)}%{u.mu != null ? ` · Muslim ${f1((u.mu / u.p) * 100)}%` : ''}</p>
                    <p>Now in: <b>{plan.acs[k].no}. {plan.acs[k].name}</b>{k !== ctx.orig[sel] ? ` (originally ${plan.acs[ctx.orig[sel]].no})` : ''}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">Move to:
                      {ks.filter((x) => x !== k).map((x) => (
                        <button key={x} onClick={() => move(sel, x)} className={cx('rounded-lg px-2 py-1 ring-1 ring-black/10', !near.has(x) && 'opacity-60')} style={{ background: col[x] }} data-testid="pc-move">{plan.acs[x].no}. {plan.acs[x].name}{near.has(x) ? '' : ' (not touching)'}</button>
                      ))}
                    </div>
                  </>
                )
              })() : <span className="text-ink-500">Tap a mandal on the map. Its seat and where it can move will show here.</span>}
            </div>
          </div>
          <div className="min-w-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[12px]" data-testid="pc-table">
                <thead><tr className="border-b border-ink-200 text-left text-[11px] text-ink-500">{['Seat', 'Population', 'Dev. %', 'SC %', 'ST %', ...(ctx.ds.muslim ? ['Muslim %*'] : []), 'Rest (OBC+OC) %', 'Reservation', 'One piece?'].map((h) => <th key={h} className="px-1.5 py-1 font-semibold">{h}</th>)}</tr></thead>
                <tbody>{ks.map((k) => {
                  const s = E[k], b = base[k], a = plan.acs[k]
                  const rest = 100 - s.scp - s.stp - (ctx.ds.muslim ? s.mup : 0)
                  const resChg = s.res !== b.res || s.maybe !== b.maybe
                  return (
                    <tr key={k} className="border-b border-ink-100 align-top">
                      <td className="px-1.5 py-1"><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle ring-1 ring-black/10" style={{ background: col[k] }} /><b>{a.no}</b> {a.name}</td>
                      <td className="px-1.5 py-1 text-right tabular-nums">{f0(s.p)}{s.p !== b.p ? <span className="block text-[10.5px] text-ink-500">{sg((s.p - b.p) / 1000)} thousand</span> : null}</td>
                      <td className={cx('px-1.5 py-1 text-right font-semibold tabular-nums', s.ok ? 'text-emerald-700' : 'text-rose-700')}>{sg(s.dev)} {s.ok ? '✓' : '✗'}</td>
                      <td className="px-1.5 py-1 text-right tabular-nums">{f2(s.scp)}<span className="block text-[10.5px] text-ink-500">rank {s.scRank}</span></td>
                      <td className="px-1.5 py-1 text-right tabular-nums">{f2(s.stp)}<span className="block text-[10.5px] text-ink-500">rank {s.stRank}</span></td>
                      {ctx.ds.muslim ? <td className="px-1.5 py-1 text-right tabular-nums">{f1(s.mup)}</td> : null}
                      <td className="px-1.5 py-1 text-right tabular-nums">{f1(rest)}</td>
                      <td className={cx('px-1.5 py-1', resChg && 'bg-orange-50 font-semibold')}>{resName(s.res)}{s.maybe ? <span className="text-[10.5px]"> ({s.maybe} possible)</span> : null}
                        {resChg ? <span className="block text-[10.5px] font-normal text-ink-500">before: {resName(b.res)}{b.maybe ? ` / ${b.maybe} possible` : ''}</span> : null}
                        {s.scTouch ? <span className="block text-[10.5px] text-rose-700">SC seats touch</span> : null}</td>
                      <td className={cx('px-1.5 py-1', s.one ? 'text-emerald-700' : 'text-rose-700')}>{s.one ? 'Yes' : 'No ✗'}
                        {s.multiD ? <span className="block text-[10.5px] text-rose-700">crosses a district</span> : null}
                        {s.basar ? <span className="block text-[10.5px] text-rose-700">Basar not with Mudhole</span> : null}</td>
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
            <p className="mt-1 text-[11px] text-ink-500">This Lok Sabha seat in total: population {f0(pp)} · SC {f2((psc / Math.max(pp, 1)) * 100)}% · ST {f2((pst / Math.max(pp, 1)) * 100)}% (moves inside the seat do not change these). Dev. % is against {avgTxt}; ✓ = within ±{Math.round(R.tol * 100)}%.</p>
            <div className="mt-2 rounded-xl bg-ink-50 p-2" data-testid="pc-changes">{changes.length ? <><b>Your changes:</b> {changes.join(' · ')}</> : <span className="text-ink-500">No changes yet (showing the plan as delivered).</span>}</div>
          </div>
        </div>
      </div>

      <p className="px-1 text-[11px] text-ink-500">
        Data: Census 2011 (user's village file). Muslim % is an estimate (2011 tahsil Muslim count spread over the non-SC/ST population). "One piece" uses mandal border contacts.
        Seat reservation rule: state plans ST = the 16 seats with the highest ST % statewide, SC = each district's share given to its highest-SC % seats; erstwhile Adilabad plans ST 2 (3rd possible), SC 2 (3rd possible), SC seats must not touch;
        Nirmal D33-04 the highest-SC % seat is SC. Changes are kept in this browser only.
      </p>
    </div>
  )
}

function ownFrom(ctx: Ctx, moves?: Array<[number, number]>) {
  const own = ctx.orig.slice()
  for (const [i, k] of moves ?? []) if (i >= 0 && i < own.length && k >= 0 && k < ctx.plan.acs.length) own[i] = k
  return own
}

function Overview({ ctx, own, PR, pc, onPick }: { ctx: Ctx; own: Int32Array; PR: ReturnType<typeof pcRes>; pc: number; onPick: (n: number) => void }) {
  const P: PPlan = ctx.plan, U = ctx.ds.units
  const pcOf = (i: number) => (own[i] >= 0 ? P.acs[own[i]].pc : null)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  U.forEach((_, i) => {
    if (pcOf(i) == null) return
    const b = ctx.ds.bb[i]
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3])
  })
  const W = x1 - x0, H = y1 - y0, fs = Math.max(W, H) / 38, sw = Math.max(W, H) / 700
  const paths: ReactElement[] = [], top: ReactElement[] = []
  U.forEach((u, i) => {
    const p = pcOf(i)
    if (p == null) return
    const r = PR[p]?.res ?? 'GEN'
    ;(p === pc ? top : paths).push(<path key={i} d={u.path} fill={RCOL[r]} fillOpacity={p % 2 ? 1 : 0.8} stroke={p === pc ? '#111' : '#fff'} strokeWidth={sw * (p === pc ? 2.2 : 0.6)} onClick={() => onPick(p)} className="cursor-pointer" />)
  })
  const labels = P.pcs.map((x) => {
    let cx = 0, cy = 0, p = 0
    U.forEach((u, i) => { if (pcOf(i) === x.no) { cx += u.cx * u.p; cy += u.cy * u.p; p += u.p } })
    return p ? <text key={`l${x.no}`} x={cx / p} y={cy / p} fontSize={fs} fontWeight={800} textAnchor="middle" fill="#111" stroke="#fff" strokeWidth={fs * 0.25} paintOrder="stroke" pointerEvents="none" fontFamily="Inter, system-ui">{x.no}</text> : null
  })
  const L = Object.values(PR)
  const line = (r: 'ST' | 'SC' | 'GEN') => L.filter((x) => x.res === r).map((x) => (
    <button key={x.no} onClick={() => onPick(x.no)} className={cx('m-0.5 rounded-lg bg-white px-2 py-1 text-left ring-1', x.no === pc ? 'ring-2 ring-ink-950' : 'ring-ink-200 hover:bg-ink-50')} data-testid="pc-pick">
      {x.no}. {x.name} <span className="text-[11px] text-ink-500">{r === 'ST' ? `ST ${f1(x.stp)}%` : r === 'SC' ? `SC ${f1(x.scp)}%` : ''}{x.note ? ` · ${x.note}` : ''}</span>
    </button>
  ))
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
      <h3 className="mb-2 font-display text-[15px] font-extrabold">Lok Sabha reservation in this plan</h3>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <svg viewBox={`${x0} ${y0} ${W} ${H}`} className="block max-h-[62vh] w-full rounded-xl bg-ink-50" data-testid="pc-overview">{paths}{top}{labels}</svg>
        <div className="space-y-2">
          <div><span className="mr-1 inline-block rounded-md px-2 py-0.5 font-bold text-white" style={{ background: RCOL.ST }}>ST Lok Sabha</span>{line('ST').length ? line('ST') : <span className="text-ink-500">none</span>}</div>
          <div><span className="mr-1 inline-block rounded-md px-2 py-0.5 font-bold text-white" style={{ background: RCOL.SC }}>SC Lok Sabha</span>{line('SC').length ? line('SC') : <span className="text-ink-500">none</span>}</div>
          <div><span className="mr-1 inline-block rounded-md bg-ink-400 px-2 py-0.5 font-bold text-white">General</span>{line('GEN')}</div>
          <p className="text-[11px] text-ink-500">{ctx.plan.rule.pcres === 'rank'
            ? 'Rule: the 2 Lok Sabha seats with the highest ST % are ST; of the rest, the 4 with the highest SC % are SC (26 × 9.09% = 2.36 → 2; 26 × 15.45% = 4.02 → 4). "On the edge" = very close to the next seat.'
            : 'This plan has only this region\'s 2 Lok Sabha seats. From the statewide comparison: PC 1 general, PC 2 possibly SC (no ST seat here: Bhadradri–Khammam 31.8% and the Mahabubabad side 30.9% are higher).'} Tap a seat to edit it.</p>
        </div>
      </div>
    </div>
  )
}
export type { AcEval }
