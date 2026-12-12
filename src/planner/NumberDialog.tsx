import { useMemo, useState } from 'react'
import { ListOrdered, X } from 'lucide-react'
import { cx } from '../lib/format'
import type { Plan } from './model'
import type { Rollup } from './rollup'
import type { Start } from './numbering'
import { applyNumbers, commissionNumbers } from './numbering'

/** Preview and apply Commission-style numbering to the plan (one undo step). */
export function NumberDialog({ plan, roll, onClose, onApply }: { plan: Plan; roll: Rollup; onClose: () => void; onApply: (p: Plan) => void }) {
  const [start, setStart] = useState<Start>('NE')
  const [rename, setRename] = useState(true)
  const n = useMemo(() => commissionNumbers(plan, roll, start), [plan, roll, start])
  const acName = new Map(roll.acs.map((a) => [a.ac.id, a.ac.name]))
  const pcName = new Map(roll.pcs.map((p) => [p.pc.id, p.pc.name]))
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4" onClick={onClose} data-testid="number-dialog">
      <div className="flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-white shadow-lift" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
          <p className="flex items-center gap-2 font-display text-[16px] font-extrabold text-ink-950"><ListOrdered className="h-5 w-5" />Number seats the Commission way</p>
          <button onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-2 border-b border-ink-100 px-4 py-2 text-[12px]">
          <p className="text-[11px] leading-4 text-ink-500">ACs are numbered district by district in census order (Adilabad first, Khammam last); inside each district from the chosen corner, zig-zagging south row by row. PCs then follow their ACs (ordered by the average number of their ACs), as in 2008. An AC counts in the district holding most of its people.</p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Start in each district</span>
            <div className="flex gap-0.5 rounded-lg bg-ink-100 p-0.5">
              {([['NE', 'North-east (2008)'], ['N', 'North'], ['NW', 'North-west']] as const).map(([k, l]) => <button key={k} onClick={() => setStart(k)} className={cx('rounded-md px-2 py-1 font-bold', start === k ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{l}</button>)}
            </div>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={rename} onChange={(e) => setRename(e.target.checked)} className="accent-[#d6a93b]" />Write the numbers into the names</label>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-[10px] font-bold uppercase tracking-wider text-ink-500"><th className="py-1">AC no.</th><th>AC</th><th>District</th><th className="text-right">PC no.</th></tr></thead>
            <tbody>
              {n.order.map((o) => (
                <tr key={o.acId} className="border-t border-ink-100"><td className="py-0.5 font-bold tabular-nums">{o.no}</td><td>{acName.get(o.acId)}</td><td className="text-ink-500">{o.district}</td><td className="text-right tabular-nums" title={pcName.get(o.pcId)}>{n.pc.get(o.pcId) ?? ''}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-ink-100 px-4 py-2.5">
          <span className="mr-auto text-[11px] text-ink-500">Reorders the plan's PCs and ACs; boundaries do not change. Undo reverses it.</span>
          <button onClick={onClose} className="rounded-lg px-3 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200">Cancel</button>
          <button onClick={() => onApply(applyNumbers(plan, n, rename))} disabled={!n.order.length} className="rounded-lg bg-ink-900 px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-40" data-testid="number-apply">Apply numbers</button>
        </div>
      </div>
    </div>
  )
}
