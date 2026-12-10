import { useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react'
import { cx, fmt, signed } from '../lib/format'
import type { Plan } from './model'
import type { Rollup } from './rollup'
import { PC_COLORS } from './colors'

interface Props {
  plan: Plan
  roll: Rollup
  activeAcId: string | null
  onActive: (acId: string) => void
  onAddPc: () => void
  onAddAc: (pcId: string) => void
  onPc: (pcId: string, patch: { name?: string; color?: string; hidden?: boolean }) => void
  onAc: (acId: string, patch: { name?: string; color?: string; hidden?: boolean }) => void
  onMovePc: (pcId: string, d: -1 | 1) => void
  onMoveAc: (acId: string, d: -1 | 1) => void
  onDeletePc: (pcId: string) => void
  onDeleteAc: (acId: string) => void
  onRenameStart: () => void
  onRenameEnd: () => void
}

function Swatch({ color, onPick, label, onStart, onEnd }: { color: string; onPick: (c: string) => void; label: string; onStart: () => void; onEnd: () => void }) {
  return (
    <label className="relative h-5 w-5 shrink-0 cursor-pointer rounded-md shadow ring-2 ring-white" style={{ backgroundColor: color }} title={`Change colour of ${label}`} onClick={(e) => e.stopPropagation()}>
      <input type="color" value={color} onChange={(e) => onPick(e.target.value)} onFocus={onStart} onBlur={onEnd} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label={`Colour of ${label}`} />
    </label>
  )
}
const dev = (d: number | null) => (d === null ? '' : signed(d, 1))
const devCls = (d: number | null) => (d === null ? 'text-ink-400' : Math.abs(d) <= 10 ? 'text-emerald-700' : Math.abs(d) <= 20 ? 'text-amber-700' : 'text-rose-700')
const ibtn = 'rounded p-0.5 text-ink-400 hover:text-ink-800 disabled:opacity-30'

export function PlanTree(p: Props) {
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setClosed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const nameInput = (value: string, onChange: (v: string) => void, label: string, cls: string) => (
    <input value={value} onChange={(e) => onChange(e.target.value)} onFocus={p.onRenameStart} onBlur={p.onRenameEnd} onClick={(e) => e.stopPropagation()}
      className={cx('min-w-0 flex-1 rounded-md bg-transparent px-1 py-0.5 hover:bg-white focus:bg-white focus:outline-none focus:ring-1 focus:ring-ink-300', cls)} aria-label={label} />
  )
  return (
    <div className="space-y-1.5" data-testid="plan-tree">
      {p.roll.pcs.map((row, pi) => {
        const pc = row.pc
        const open = !closed.has(pc.id)
        return (
          <div key={pc.id} className="rounded-xl bg-white/80 ring-1 ring-ink-100">
            <div className="flex items-center gap-1 px-1.5 py-1.5">
              <button onClick={() => toggle(pc.id)} className={ibtn} aria-label={open ? 'Collapse' : 'Expand'}>{open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}</button>
              <Swatch color={pc.color} label={pc.name} onPick={(c) => p.onPc(pc.id, { color: c })} onStart={p.onRenameStart} onEnd={p.onRenameEnd} />
              <span className="text-[10px] font-bold text-ink-400">PC{row.no}</span>
              {nameInput(pc.name, (v) => p.onPc(pc.id, { name: v }), 'PC name', 'text-[12.5px] font-bold text-ink-950')}
              <button onClick={() => p.onPc(pc.id, { hidden: !pc.hidden })} title={pc.hidden ? 'Show on map' : 'Hide on map'} className={ibtn}>{pc.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
              <button onClick={() => p.onMovePc(pc.id, -1)} disabled={pi === 0} title="Move up" className={ibtn}><ChevronUp className="h-3.5 w-3.5" /></button>
              <button onClick={() => p.onMovePc(pc.id, 1)} disabled={pi === p.roll.pcs.length - 1} title="Move down" className={ibtn}><ChevronDown className="h-3.5 w-3.5" /></button>
              <button onClick={() => p.onDeletePc(pc.id)} title="Delete PC and its ACs (areas become unassigned)" className="rounded p-0.5 text-ink-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
            <p className="-mt-1 pb-1 pl-[3.6rem] pr-2 text-[10.5px] tabular-nums text-ink-500">
              {row.acs.length} AC{row.acs.length === 1 ? '' : 's'} · {fmt(row.t.population)} people{row.t.deviationPct !== null ? <> · <span className={devCls(row.t.deviationPct)}>{dev(row.t.deviationPct)} vs quota</span></> : null}
            </p>
            {open ? (
              <ul className="space-y-0.5 px-1.5 pb-1.5">
                {row.acs.map((r, ai) => {
                  const active = p.activeAcId === r.ac.id
                  return (
                    <li key={r.ac.id} onClick={() => p.onActive(r.ac.id)} data-testid="ac-row"
                      className={cx('cursor-pointer rounded-lg px-1.5 py-1 ring-1 transition', active ? 'bg-gold-500/15 ring-gold-500/70' : 'ring-transparent hover:bg-ink-50 hover:ring-ink-100')}>
                      <div className="flex items-center gap-1">
                        <input type="radio" checked={active} onChange={() => p.onActive(r.ac.id)} className="h-3.5 w-3.5 accent-[#d6a93b]" aria-label={`Build ${r.ac.name}`} />
                        <Swatch color={r.ac.color} label={r.ac.name} onPick={(c) => p.onAc(r.ac.id, { color: c })} onStart={p.onRenameStart} onEnd={p.onRenameEnd} />
                        <span className="w-6 text-right text-[10.5px] font-bold tabular-nums text-ink-500">{r.no}</span>
                        {nameInput(r.ac.name, (v) => p.onAc(r.ac.id, { name: v }), 'AC name', 'text-[12px] font-semibold text-ink-900')}
                        <button onClick={(e) => { e.stopPropagation(); p.onAc(r.ac.id, { hidden: !r.ac.hidden }) }} title={r.ac.hidden ? 'Show on map' : 'Hide on map'} className={ibtn}>{r.ac.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                        <button onClick={(e) => { e.stopPropagation(); p.onMoveAc(r.ac.id, -1) }} disabled={pi === 0 && ai === 0} title="Move up (into the PC above at the top)" className={ibtn}><ChevronUp className="h-3.5 w-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); p.onMoveAc(r.ac.id, 1) }} disabled={pi === p.roll.pcs.length - 1 && ai === row.acs.length - 1} title="Move down (into the PC below at the bottom)" className={ibtn}><ChevronDown className="h-3.5 w-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); p.onDeleteAc(r.ac.id) }} title="Delete AC (its areas become unassigned)" className="rounded p-0.5 text-ink-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                      <p className="pl-[4.1rem] text-[10.5px] tabular-nums text-ink-500">
                        {r.t.villages ? <>{fmt(r.t.population)} people · {fmt(r.t.villages)} villages · <span className={devCls(r.t.deviationPct)}>{dev(r.t.deviationPct)}</span></> : active ? 'Click areas on the map to add them' : 'Empty'}
                      </p>
                    </li>
                  )
                })}
                <li>
                  <button onClick={() => p.onAddAc(pc.id)} className="ml-1 mt-0.5 flex items-center gap-0.5 rounded-md px-1.5 py-1 text-[11px] font-bold text-teal-500 hover:bg-teal-400/10"><Plus className="h-3.5 w-3.5" />Add AC to {pc.name || 'this PC'}</button>
                </li>
              </ul>
            ) : null}
          </div>
        )
      })}
      <button onClick={p.onAddPc} className="flex w-full items-center justify-center gap-1 rounded-xl border border-dashed border-ink-300 py-2 text-[12px] font-bold text-ink-700 hover:border-ink-500 hover:bg-white" style={{ color: PC_COLORS[p.roll.pcs.length % PC_COLORS.length] }}>
        <Plus className="h-4 w-4" />Add parliamentary constituency
      </button>
    </div>
  )
}
