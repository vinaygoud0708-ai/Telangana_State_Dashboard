import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Columns3, Download, Loader2, Plus, Search, X } from 'lucide-react'
import { cx, fmt } from '../lib/format'
import { data, mandalById } from '../lib/data'
import type { Plan } from './model'
import type { Place, Summary } from './compare'
import { placeIn, summarize } from './compare'
import { BAND } from './districts'
import type { ResInfo } from './reservation'
import { marginText, resWord } from './reservation'
import { ResBadge } from './TotalsTable'

const MAX = 6
const PLACE_KEY = 'tsd-compare-places-v1'
const loadPlaces = (): string[] => { try { const x = JSON.parse(localStorage.getItem(PLACE_KEY) ?? '[]'); return Array.isArray(x) ? x.filter((k) => mandalById.has(k)).slice(0, 12) : [] } catch { return [] } }
interface ReadyItem { code: string; title: string; seats: number }

/**
 * Compare plans side by side: your saved plans and the ready plans. Each column is a plan; rows show which PCs
 * become ST / SC and by how many points, the district checks, and where the places you track land.
 */
export function CompareDialog({ plans, activeId, onClose }: { plans: Plan[]; activeId: string; onClose: () => void }) {
  const own = plans.filter((p) => Object.keys(p.assign).length)
  const [ready, setReady] = useState<ReadyItem[] | null>(null)
  const [readyPlans, setReadyPlans] = useState<Record<string, Plan>>({})
  const [loading, setLoading] = useState<string>('')
  const [err, setErr] = useState('')
  const [chosen, setChosen] = useState<string[]>(() => (own.some((p) => p.id === activeId) ? [activeId] : own.slice(0, 1).map((p) => p.id)))
  const [places, setPlaces] = useState<string[]>(loadPlaces)
  const [q, setQ] = useState('')
  useEffect(() => { try { localStorage.setItem(PLACE_KEY, JSON.stringify(places)) } catch { /* ignore */ } }, [places])
  useEffect(() => {
    import('../models/data').then(({ loadCatalog }) => loadCatalog()).then((c) => setReady(c.plans.map((p) => ({ code: p.code, title: p.title, seats: p.seats.length })))).catch(() => setReady([]))
  }, [])

  const addReady = async (code: string) => {
    if (readyPlans[code]) { toggle(`ready:${code}`); return }
    setLoading(code); setErr('')
    try {
      const [{ loadCatalog, loadPlanGeo }, { toPlannerPlan }] = await Promise.all([import('../models/data'), import('../models/toPlanner')])
      const m = (await loadCatalog()).plans.find((p) => p.code === code)!
      const g = await loadPlanGeo(m.geo)
      const c = toPlannerPlan(m, g, `${code} (ready plan)`)
      const targets = m.seats.length >= 100 ? { pcs: 26, acs: 179 } : c.plan.targets
      setReadyPlans((r) => ({ ...r, [code]: { ...c.plan, id: `ready:${code}`, targets } }))
      toggle(`ready:${code}`, true)
    } catch (e) { setErr(`Could not load ${code}: ${String((e as Error).message ?? e)}`) }
    setLoading('')
  }
  const toggle = (id: string, on?: boolean) => setChosen((c) => (c.includes(id) ? (on ? c : c.filter((x) => x !== id)) : c.length >= MAX ? c : [...c, id]))
  const all = useMemo(() => [...own, ...Object.values(readyPlans)], [own, readyPlans])
  const sums = useMemo(() => chosen.map((id) => all.find((p) => p.id === id)).filter((p): p is Plan => !!p).map(summarize), [chosen, all])
  const hits = useMemo(() => (q.trim().length < 2 ? [] : data.mandals.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase()) && !places.includes(m.id)).slice(0, 8)), [q, places])
  const placeRows = useMemo(() => places.map((id) => ({ id, m: mandalById.get(id)!, cells: sums.map((s) => placeIn(s, id)) })), [places, sums])

  const csv = () => {
    const rows: string[][] = [['', ...sums.map((s) => s.plan.name)]]
    for (const [label, , t] of ROWS) rows.push([label, ...sums.map(t)])
    for (const p of placeRows) {
      rows.push([`${p.m.name} (${p.m.district}): AC`, ...p.cells.map((c) => (c.ac ? `${c.ac.ac.name} ${rz(c.acRes)}` : '-'))])
      rows.push([`${p.m.name} (${p.m.district}): PC`, ...p.cells.map((c) => (c.pc ? `${c.pc.pc.name} ${rz(c.pcRes)}` : '-'))])
    }
    const text = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }))
    a.download = `plan-comparison-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink-950/50 p-2 sm:p-4" onClick={onClose} data-testid="compare-dialog">
      <div className="flex w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl bg-white shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
          <p className="flex items-center gap-2 font-display text-[16px] font-extrabold text-ink-950"><Columns3 className="h-5 w-5" />Compare plans side by side</p>
          <div className="flex items-center gap-2">
            <button onClick={csv} disabled={!sums.length} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-40"><Download className="h-4 w-4" />CSV</button>
            <button onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[280px_1fr]">
          <aside className="min-h-0 overflow-y-auto border-b border-ink-100 p-3 text-[12px] lg:border-b-0 lg:border-r">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Your plans</p>
            {own.length ? own.map((p) => (
              <label key={p.id} className="flex items-center gap-2 py-0.5"><input type="checkbox" checked={chosen.includes(p.id)} onChange={() => toggle(p.id)} className="accent-[#d6a93b]" />{p.name || 'Untitled'}</label>
            )) : <p className="text-ink-500">No plan with seats yet.</p>}
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Ready plans</p>
            {ready === null ? <p className="text-ink-500">Loading…</p> : ready.map((r) => (
              <label key={r.code} className="flex items-start gap-2 py-0.5" title={r.title}>
                {loading === r.code ? <Loader2 className="mt-0.5 h-3.5 w-3.5 animate-spin" /> : <input type="checkbox" checked={chosen.includes(`ready:${r.code}`)} onChange={() => addReady(r.code)} className="mt-0.5 accent-[#d6a93b]" />}
                <span><b>{r.code}</b> <span className="text-ink-500">· {r.seats} seats</span></span>
              </label>
            ))}
            {err ? <p className="mt-1 text-rose-700">{err}</p> : null}
            <p className="mt-1 text-[10.5px] text-ink-500">Up to {MAX} plans. Ready plans are placed on this dashboard's villages, so their figures can differ slightly from the delivered ones.</p>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Places to track</p>
            <div className="relative mt-1">
              <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-ink-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a mandal, e.g. Narsapur (G)" className="w-full rounded-lg border border-ink-200 py-1.5 pl-7 pr-2" data-testid="compare-place-search" />
              {hits.length ? (
                <div className="absolute z-10 mt-1 w-full rounded-lg bg-white shadow-lift ring-1 ring-ink-200">
                  {hits.map((m) => <button key={m.id} onClick={() => { setPlaces((p) => [...p, m.id].slice(0, 12)); setQ('') }} className="flex w-full items-center gap-1 px-2 py-1 text-left hover:bg-ink-50"><Plus className="h-3 w-3" />{m.name} <span className="text-ink-400">· {m.district}</span></button>)}
                </div>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {places.map((id) => <span key={id} className="flex items-center gap-1 rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold">{mandalById.get(id)?.name}<button onClick={() => setPlaces((p) => p.filter((x) => x !== id))} aria-label="Remove"><X className="h-3 w-3" /></button></span>)}
            </div>
          </aside>
          <div className="min-h-0 overflow-auto p-3">
            {!sums.length ? <p className="py-10 text-center text-[13px] text-ink-500">Tick plans on the left to compare them.</p> : (
              <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[12px] text-ink-800" data-testid="compare-table">
                <thead className="sticky top-0 z-[1] bg-white">
                  <tr>
                    <th className="w-[170px] border-b border-ink-200 px-2 py-1.5" />
                    {sums.map((s) => <th key={s.plan.id} className="border-b border-ink-200 px-2 py-1.5 text-left align-bottom font-display text-[13px] font-extrabold text-ink-950">{s.plan.name}{s.estimate ? <span className="ml-1 rounded bg-amber-100 px-1 text-[9.5px] font-bold uppercase text-amber-800" title="The plan covers only part of the state, so reservation counts are scaled to the people it covers">estimate</span> : null}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map(([label, f]) => (
                    <tr key={label}>
                      <th className="border-b border-ink-100 px-2 py-1.5 text-left align-top text-[11px] font-bold text-ink-500">{label}</th>
                      {sums.map((s) => <td key={s.plan.id} className="border-b border-ink-100 px-2 py-1.5 align-top">{f(s)}</td>)}
                    </tr>
                  ))}
                  {placeRows.map((p) => (
                    <tr key={p.id} className="bg-gold-500/5">
                      <th className="border-b border-ink-100 px-2 py-1.5 text-left align-top text-[11px] font-bold text-ink-700">{p.m.name}<span className="block font-normal text-ink-400">{p.m.district} · {fmt(p.m.population)} people</span></th>
                      {p.cells.map((c, i) => <td key={sums[i].plan.id} className="border-b border-ink-100 px-2 py-1.5 align-top"><PlaceCell c={c} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-2 text-[10.5px] leading-4 text-ink-500">Reservation by rule, not official: ACs ST = highest ST % in the state, SC shared to districts by SC population; PCs 2 ST then 4 SC for 26. "pts" = points from changing (a reserved seat's lead over the first seat that misses out; a General seat's gap to the last reserved seat). Amber = under 1 point. District checks use the target number of ACs (seats due by Huntington-Hill, ±{BAND}% of the district average).</p>
          </div>
        </div>
      </div>
    </div>
  )
}

const rz = (r?: ResInfo) => (r ? `${resWord(r.res)}${r.margin !== null ? ` ${marginText(r)}` : ''}` : '')
const pcText = (xs: Summary['stPcs']) => xs.map((x) => `${x.pc.pc.name} ${rz(x.r)}`).join('; ') || '-'
const pcList = (xs: Summary['stPcs']) => (xs.length ? (
  <span className="flex flex-col gap-0.5">
    {xs.map((x) => <span key={x.pc.pc.id} className="flex items-center gap-1"><span className="truncate">{x.pc.pc.name}</span><ResBadge r={x.r} small /></span>)}
  </span>
) : '—')
const ok = (a: number, b: number, good: boolean) => <span className={cx('font-bold tabular-nums', good ? 'text-emerald-700' : 'text-rose-700')}>{a} / {b}</span>
const seats = (s: Summary) => `${s.acs} ACs in ${s.pcs} PCs (target ${s.plan.targets.acs} / ${s.plan.targets.pcs})`
const ROWS: Array<[string, (s: Summary) => ReactNode, (s: Summary) => string]> = [
  ['Seats drawn', seats, seats],
  [`ACs within ±${BAND}% of district avg`, (s) => ok(s.withinBand, s.acs, s.withinBand === s.acs), (s) => `${s.withinBand} / ${s.acs}`],
  ['ACs crossing a district line', (s) => <span className={cx('font-bold tabular-nums', s.crossing ? 'text-rose-700' : 'text-emerald-700')}>{s.crossing}</span>, (s) => String(s.crossing)],
  ['ST / SC ACs', (s) => `${s.stAcs} ST · ${s.scAcs} SC`, (s) => `${s.stAcs} ST, ${s.scAcs} SC`],
  ['ST PCs', (s) => pcList(s.stPcs), (s) => pcText(s.stPcs)],
  ['SC PCs', (s) => pcList(s.scPcs), (s) => pcText(s.scPcs)],
  ['General PCs close to reserved', (s) => pcList(s.closePcs), (s) => pcText(s.closePcs)],
  ['ACs on the edge (under 1 pt)', (s) => String(s.edgeAcs), (s) => String(s.edgeAcs)],
]

function PlaceCell({ c }: { c: Place }) {
  if (!c.ac) return <span className="text-ink-400">Not in this plan</span>
  return (
    <div className="space-y-0.5">
      <p className="flex flex-wrap items-center gap-1"><span className="text-ink-400">AC</span> <b className="text-ink-950">{c.ac.ac.name}</b><ResBadge r={c.acRes} small /></p>
      {c.pc ? <p className="flex flex-wrap items-center gap-1"><span className="text-ink-400">PC</span> {c.pc.pc.name}<ResBadge r={c.pcRes} small /></p> : null}
      {c.split > 1 ? <p className="text-[10.5px] text-amber-700">Split over {c.split} ACs ({Math.round(c.share * 100)}% in this one)</p> : null}
    </div>
  )
}
