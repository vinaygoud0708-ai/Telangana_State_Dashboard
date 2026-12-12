import { Fragment } from 'react'
import { cx, fmt, pct, signed } from '../lib/format'
import type { Coverage, Rollup, Totals } from './rollup'
import { coverageLabel, muslimShown } from './rollup'
import type { ResInfo } from './reservation'
import { marginText, resWord } from './reservation'
import type { DistrictCheck } from './districts'
import { BAND, crosses } from './districts'
import type { AcRow } from './rollup'
import { SeatStatus } from '../shell/Status'

const resBadge = { ST: 'bg-emerald-700 text-white ring-emerald-700', SC: 'bg-blue-700 text-white ring-blue-700', GEN: 'bg-ink-100 text-ink-600 ring-ink-200' }
/** SC / ST / General badge with its margin in points; amber ring when the seat is within 1 point of changing. */
export function ResBadge({ r, small }: { r?: ResInfo; small?: boolean }) {
  if (!r) return null
  return (
    <span title={r.why} className="inline-flex items-center gap-1 whitespace-nowrap">
      <span className={cx('inline-block rounded px-1 py-px font-bold uppercase tracking-wide ring-1', small ? 'text-[9px]' : 'text-[9.5px]', resBadge[r.res])}>{resWord(r.res)}</span>
      {r.margin !== null ? <span className={cx('tabular-nums', small ? 'text-[9.5px]' : 'text-[10.5px]', r.edge ? 'rounded bg-amber-100 px-0.5 font-bold text-amber-800' : 'text-ink-500')}>{marginText(r)}</span> : null}
    </span>
  )
}

const badge: Record<Coverage, string> = {
  exact: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  partial: 'bg-amber-50 text-amber-800 ring-amber-200',
  estimated: 'bg-sky-50 text-sky-800 ring-sky-200',
  unavailable: 'bg-ink-100 text-ink-500 ring-ink-200',
}
export function CoverageBadge({ c, title }: { c: Coverage; title?: string }) {
  return <span title={title} className={cx('inline-block rounded px-1 py-px text-[9.5px] font-bold uppercase tracking-wide ring-1', badge[c])}>{coverageLabel[c]}</span>
}

const devTone = (d: number) => (Math.abs(d) <= BAND ? 'text-emerald-700' : Math.abs(d) <= 20 ? 'text-amber-700' : 'text-rose-700')
/** Red chip when an AC crosses a district line (hover lists the districts and their people). */
export function CrossChip({ r }: { r: AcRow }) {
  if (!crosses(r)) return null
  return <span title={`Crosses district lines: ${r.districts.map(([d, p]) => `${d} ${Math.round((p / r.t.population) * 100)}%`).join(', ')}`} className="ml-1.5 rounded bg-rose-50 px-1 text-[9.5px] font-bold uppercase tracking-wide text-rose-700 ring-1 ring-rose-200">{r.districts.length} districts</span>
}
function Cells({ t, est, strong, res, dist }: { t: Totals; est: boolean; strong?: boolean; res?: ResInfo | null; dist?: number | null }) {
  const m = muslimShown(t.muslim, est)
  const mp = m.pct(t.population)
  return (
    <>
      <td className={cx('px-2 py-1 text-right tabular-nums', strong && 'font-bold')}>{fmt(t.population)}</td>
      <td className="px-2 py-1 text-right tabular-nums">{fmt(t.sc)}</td>
      <td className="px-2 py-1 text-right tabular-nums text-ink-500">{pct(t.scPct)}</td>
      <td className="px-2 py-1 text-right tabular-nums">{fmt(t.st)}</td>
      <td className="px-2 py-1 text-right tabular-nums text-ink-500">{pct(t.stPct)}</td>
      <td className="px-2 py-1 text-right tabular-nums">{m.value === null ? '—' : `${m.status === 'estimated' ? '~' : ''}${fmt(m.value)}`}</td>
      <td className="px-2 py-1 text-right tabular-nums text-ink-500">{pct(mp)}</td>
      <td className="px-2 py-1"><CoverageBadge c={t.population ? m.status : 'unavailable'} title={t.muslim.reason} /></td>
      <td className={cx('px-2 py-1 text-right tabular-nums', t.deviationPct === null ? 'text-ink-300' : Math.abs(t.deviationPct) <= 10 ? 'text-emerald-700' : Math.abs(t.deviationPct) <= 20 ? 'text-amber-700' : 'text-rose-700')}>{t.deviationPct === null ? '' : signed(t.deviationPct)}</td>
      <td className={cx('px-2 py-1 text-right tabular-nums', dist == null ? '' : devTone(dist))}>{dist == null ? '' : signed(dist)}</td>
      <td className="px-2 py-1">{res && t.population ? <ResBadge r={res} /> : null}</td>
    </>
  )
}

export function TotalsTable({ roll, showEstimates, check }: { roll: Rollup; showEstimates: boolean; check?: DistrictCheck }) {
  const head = 'px-2 py-1.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-500'
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1140px] text-[12px] text-ink-800" data-testid="totals-table">
        <thead className="sticky top-0 bg-white">
          <tr className="border-b border-ink-200">
            <th className={cx(head, 'text-left')}>Constituency</th>
            <th className={cx(head, 'text-left')} title="± population within 10% of the average · D inside one district · R reservation settled (green fine, amber watch, red fix)">Status</th>
            <th className={head}>Population</th>
            <th className={head}>SC</th>
            <th className={head}>SC %</th>
            <th className={head}>ST</th>
            <th className={head}>ST %</th>
            <th className={head}>Muslim</th>
            <th className={head}>Muslim %</th>
            <th className={cx(head, 'text-left')}>Muslim data</th>
            <th className={head} title="Difference from the average seat size (state population divided by the target number of seats)">vs quota</th>
            <th className={head} title="Difference from the average seat in the AC's own district (district population ÷ the seats it should get); within ±10% is green">vs district</th>
            <th className={cx(head, 'text-left')} title="SC / ST / General by the Commission rule, and how many percentage points the seat is from changing (hover a badge for why)">Reserved · margin</th>
          </tr>
        </thead>
        <tbody>
          {roll.pcs.map((pc) => (
            <Fragment key={pc.pc.id}>
              <tr className="border-t border-ink-200 bg-ink-50/80">
                <td className="px-2 py-1.5 font-bold text-ink-950"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: pc.pc.color }} />PC {pc.no}. {pc.pc.name} <span className="font-normal text-ink-400">· {pc.acs.length} ACs</span></td>
                <td className="px-2 py-1">{pc.t.population ? <SeatStatus dev={pc.t.deviationPct} crosses={null} resEdge={roll.pcRes.seats.get(pc.pc.id)?.edge ?? null} devTitle={pc.t.deviationPct == null ? undefined : `${signed(pc.t.deviationPct)} vs the average Parliament seat`} /> : null}</td>
                <Cells t={pc.t} est={showEstimates} strong res={roll.pcRes.seats.get(pc.pc.id)} />
              </tr>
              {pc.acs.map((r) => (
                <tr key={r.ac.id} className="border-t border-ink-100">
                  <td className="py-1 pl-6 pr-2"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: r.ac.color }} />{r.no}. {r.ac.name}{r.t.population ? <span className="ml-1 text-[10px] text-ink-400">{r.district}</span> : null}<CrossChip r={r} /></td>
                  <td className="px-2 py-1">{r.t.population ? <SeatStatus dev={check?.devOf.get(r.ac.id) ?? r.t.deviationPct} crosses={crosses(r)} resEdge={roll.acRes.seats.get(r.ac.id)?.edge ?? null}
                    crossTitle={crosses(r) ? `Crosses district lines: ${r.districts.map(([d, p]) => `${d} ${Math.round((p / r.t.population) * 100)}%`).join(', ')}` : `Inside ${r.district}`} /> : null}</td>
                  <Cells t={r.t} est={showEstimates} res={roll.acRes.seats.get(r.ac.id)} dist={check?.devOf.get(r.ac.id) ?? null} />
                </tr>
              ))}
            </Fragment>
          ))}
          <tr className="border-t-2 border-ink-300 bg-gold-500/10">
            <td className="px-2 py-1.5 font-extrabold text-ink-950">Whole plan · {roll.acs.length} ACs in {roll.pcs.length} PCs</td>
            <td />
            <Cells t={roll.plan} est={showEstimates} strong res={null} />
          </tr>
          <tr className="border-t border-ink-100 text-ink-500">
            <td className="px-2 py-1.5 italic">Not yet assigned · {fmt(roll.unassigned.villages)} villages</td>
            <td />
            <Cells t={roll.unassigned} est={showEstimates} res={null} />
          </tr>
        </tbody>
      </table>
    </div>
  )
}
