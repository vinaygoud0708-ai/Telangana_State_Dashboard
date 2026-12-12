import { useMemo, useState } from 'react'
import { Compass, FolderPlus, X } from 'lucide-react'
import { cx, fmt, pct, signed } from '../lib/format'
import type { Geo } from './geo'
import type { Plan } from './model'
import { rollup } from './rollup'
import { BAND, DISTRICT_ORDER } from './districts'
import type { Dir, Units } from './simulate'
import { buildUnits, DIRS, simulate, toPlan } from './simulate'
import { ResBadge } from './TotalsTable'

const DEFAULT_DIRS: Dir[] = ['NE', 'N', 'NW', 'SW', 'SE']
let unitsCache: { topo: unknown; u: Units } | null = null
const unitsFor = (geo: Geo) => (unitsCache && unitsCache.topo === geo.topo ? unitsCache.u : (unitsCache = { topo: geo.topo, u: buildUnits(geo.topo) }).u)

/**
 * Commission direction simulator: build every district's seats from whole mandals, starting at a chosen corner,
 * and see which seats come out and which become SC / ST. Each result can be opened as a plan.
 */
export function SimulateDialog({ geo, target, onClose, onOpen }: { geo: Geo; target: number; onClose: () => void; onOpen: (plans: Plan[]) => void }) {
  const [seats, setSeats] = useState(target === 182 ? 182 : 179)
  const [dirs, setDirs] = useState<Dir[]>(DEFAULT_DIRS)
  const [focus, setFocus] = useState('Nirmal')
  const U = useMemo(() => unitsFor(geo), [geo])
  const runs = useMemo(() => dirs.map((d) => {
    const r = simulate(U, d, seats)
    const plan = toPlan(U, r)
    return { d, r, plan, roll: rollup(plan) }
  }), [U, dirs, seats])
  const flip = (d: Dir) => setDirs((x) => (x.includes(d) ? x.filter((y) => y !== d) : DIRS.map(([k]) => k).filter((k) => k === d || x.includes(k))))
  const label = (d: Dir) => DIRS.find(([k]) => k === d)![1]

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink-950/50 p-2 sm:p-4" onClick={onClose} data-testid="simulate-dialog">
      <div className="flex w-full max-w-[1500px] flex-col overflow-hidden rounded-2xl bg-white shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
          <p className="flex items-center gap-2 font-display text-[16px] font-extrabold text-ink-950"><Compass className="h-5 w-5" />Commission direction simulator</p>
          <button onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 px-4 py-2 text-[12px]">
          <div className="flex gap-0.5 rounded-lg bg-ink-100 p-0.5">
            {[179, 182].map((n) => <button key={n} onClick={() => setSeats(n)} className={cx('rounded-md px-2 py-1 font-bold', seats === n ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{n} seats</button>)}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Start corner</span>
          {DIRS.map(([d, l]) => <label key={d} className="flex items-center gap-1" title={l}><input type="checkbox" checked={dirs.includes(d)} onChange={() => flip(d)} className="accent-[#d6a93b]" />{d}</label>)}
          <label className="ml-auto flex items-center gap-1.5"><span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Show district</span>
            <select value={focus} onChange={(e) => setFocus(e.target.value)} className="rounded-md border border-ink-200 px-1.5 py-1" data-testid="simulate-district">{DISTRICT_ORDER.map((d) => <option key={d}>{d}</option>)}</select>
          </label>
          <button onClick={() => onOpen(runs.map((x) => x.plan))} disabled={!runs.length} className="flex items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1.5 font-bold text-white disabled:opacity-40" data-testid="simulate-open-all"><FolderPlus className="h-4 w-4" />Add all {runs.length} as plans</button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-3">
          <p className="mb-2 text-[11px] leading-4 text-ink-500">In each district (seats due for {seats} by Huntington-Hill): seat 1 starts at the mandal nearest the corner; neighbouring mandals are added until the seat is within ±{BAND}% of the district average; the seat closest to the corner is taken only if the rest can still be made within ±{BAND}%; the next seat starts at the remaining mandal nearest the corner; the last seat is what is left. Whole mandals only (a mandal in two pieces on the ground is two units). Seat number = order built. Reservation by rule across the whole state (ST highest in the state, SC by district quota), with points from changing. A simulation of the method, not the Commission's result.</p>
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(runs.length, 3))}, minmax(0, 1fr))` }}>
            {runs.map(({ d, r, plan, roll }) => {
              const dist = r.districts.find((x) => x.district === focus)!
              const pc = roll.pcs.find((p) => p.pc.name === `${focus} district`)
              const bad = r.districts.filter((x) => !x.ok)
              return (
                <div key={d} className="rounded-xl p-2.5 ring-1 ring-ink-200" data-testid={`sim-${d}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-[14px] font-extrabold text-ink-950">DIR-{d} · {label(d)}</p>
                      <p className="text-[10.5px] text-ink-500">{r.districts.reduce((a, x) => a + x.seats.length, 0)} seats statewide · {bad.length ? <span className="text-amber-700" title={bad.map((x) => `${x.district}: ${x.note}`).join('\n')}>{bad.length} district{bad.length === 1 ? '' : 's'} cannot be done cleanly with whole mandals (hover)</span> : 'every district within ±10%'}</p>
                    </div>
                    <button onClick={() => onOpen([plan])} className="shrink-0 rounded-md px-2 py-1 text-[11px] font-bold ring-1 ring-ink-200 hover:bg-ink-50">Open as plan</button>
                  </div>
                  {!dist.ok ? <p className="mt-1 rounded bg-amber-50 px-1.5 py-1 text-[10.5px] text-amber-800">{dist.note}</p> : null}
                  <table className="mt-1.5 w-full text-[11.5px]">
                    <tbody>
                      {(pc?.acs ?? []).map((a, k) => {
                        const s = dist.seats[k]
                        return (
                          <tr key={a.ac.id} className="border-t border-ink-100 align-top">
                            <td className="py-1 pr-1 font-bold text-ink-950">{k + 1}</td>
                            <td className="py-1 pr-1">
                              <p className="leading-4">{s.units.map((i) => U.units[i].name).join(', ')}</p>
                              <p className="text-[10.5px] text-ink-500">{fmt(s.pop)} ({signed(s.dev)}) · SC {pct(a.t.scPct)} · ST {pct(a.t.stPct)}</p>
                            </td>
                            <td className="py-1 text-right"><ResBadge r={roll.acRes.seats.get(a.ac.id)} small /></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )
            })}
          </div>
          {!runs.length ? <p className="py-10 text-center text-ink-500">Tick at least one start corner.</p> : null}
        </div>
      </div>
    </div>
  )
}
