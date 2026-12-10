import { Fragment } from 'react'
import { cx, fmt, pct, signed } from '../lib/format'
import type { Coverage, Rollup, Totals } from './rollup'
import { coverageLabel, muslimShown } from './rollup'

const badge: Record<Coverage, string> = {
  exact: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  partial: 'bg-amber-50 text-amber-800 ring-amber-200',
  estimated: 'bg-sky-50 text-sky-800 ring-sky-200',
  unavailable: 'bg-ink-100 text-ink-500 ring-ink-200',
}
export function CoverageBadge({ c, title }: { c: Coverage; title?: string }) {
  return <span title={title} className={cx('inline-block rounded px-1 py-px text-[9.5px] font-bold uppercase tracking-wide ring-1', badge[c])}>{coverageLabel[c]}</span>
}

function Cells({ t, est, strong }: { t: Totals; est: boolean; strong?: boolean }) {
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
    </>
  )
}

export function TotalsTable({ roll, showEstimates }: { roll: Rollup; showEstimates: boolean }) {
  const head = 'px-2 py-1.5 text-right text-[10px] font-bold uppercase tracking-wider text-ink-500'
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-[12px] text-ink-800" data-testid="totals-table">
        <thead className="sticky top-0 bg-white">
          <tr className="border-b border-ink-200">
            <th className={cx(head, 'text-left')}>Constituency</th>
            <th className={head}>Population</th>
            <th className={head}>SC</th>
            <th className={head}>SC %</th>
            <th className={head}>ST</th>
            <th className={head}>ST %</th>
            <th className={head}>Muslim</th>
            <th className={head}>Muslim %</th>
            <th className={cx(head, 'text-left')}>Muslim data</th>
            <th className={head} title="Difference from the average seat size (state population divided by the target number of seats)">vs quota</th>
          </tr>
        </thead>
        <tbody>
          {roll.pcs.map((pc) => (
            <Fragment key={pc.pc.id}>
              <tr className="border-t border-ink-200 bg-ink-50/80">
                <td className="px-2 py-1.5 font-bold text-ink-950"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: pc.pc.color }} />PC {pc.no}. {pc.pc.name} <span className="font-normal text-ink-400">· {pc.acs.length} ACs</span></td>
                <Cells t={pc.t} est={showEstimates} strong />
              </tr>
              {pc.acs.map((r) => (
                <tr key={r.ac.id} className="border-t border-ink-100">
                  <td className="py-1 pl-6 pr-2"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: r.ac.color }} />{r.no}. {r.ac.name}</td>
                  <Cells t={r.t} est={showEstimates} />
                </tr>
              ))}
            </Fragment>
          ))}
          <tr className="border-t-2 border-ink-300 bg-gold-500/10">
            <td className="px-2 py-1.5 font-extrabold text-ink-950">Whole plan · {roll.acs.length} ACs in {roll.pcs.length} PCs</td>
            <Cells t={roll.plan} est={showEstimates} strong />
          </tr>
          <tr className="border-t border-ink-100 text-ink-500">
            <td className="px-2 py-1.5 italic">Not yet assigned · {fmt(roll.unassigned.villages)} villages</td>
            <Cells t={roll.unassigned} est={showEstimates} />
          </tr>
        </tbody>
      </table>
    </div>
  )
}
