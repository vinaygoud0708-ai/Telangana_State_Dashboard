import { useEffect, useRef } from 'react'
import { Pipette, Redo2, Undo2 } from 'lucide-react'
import { cx, fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'
import type { MandalTarget, MoveLevel, Swatch } from './ColourBar'

/**
 * The live seat list beside the map: it is the brush (click a seat, then click or Shift+drag on the map) and the
 * figures at the same time (population and distance from the average seat, updated with every stroke). The same panel
 * is used in presentation mode, only with bigger type.
 */
export type Lock = 'auto' | MoveLevel
const LOCKS: Array<[Lock, string, string]> = [
  ['auto', 'Auto', 'Follows the zoom: whole state = whole ACs, closer = mandals, closest = villages'],
  ['pcs', 'Whole ACs', 'Move whole ACs between Parliament seats'],
  ['acs', 'Mandals', 'Move mandals between Assembly seats'],
  ['villages', 'Villages', 'Move single villages between Assembly seats'],
  ['mandals', 'Village → mandal', 'Move villages into another mandal'],
]
const WHAT: Record<MoveLevel, string> = { pcs: 'whole ACs', acs: 'mandals', villages: 'villages', mandals: 'villages into another mandal' }
const sg = (n: number) => `${n >= 0 ? '+' : ''}${(Math.round(n * 10) / 10).toFixed(1)}`
const TONE = { ok: '#16a34a', warn: '#d97706', bad: '#dc2626' } as const

export function LivePanel(p: {
  lock: Lock; level: MoveLevel; canPcs: boolean; onLock: (l: Lock) => void
  swatches: Swatch[]; brush: number | null; erase: boolean; picking: boolean; touched: Set<number>
  onBrush: (key: number) => void; onErase: () => void; onPick: () => void
  more: { shown: number; total: number; all: boolean; onAll: (v: boolean) => void } | null
  mandal: MandalTarget | null; mandalChoosing: boolean; onMandalHome: () => void; onMandalChoose: () => void
  villagesReady: boolean
  ok: number; one: number; n: number; changes: number; unassigned: number; last: string
  dragPaint: boolean; onDragPaint: (v: boolean) => void
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void
  onDetails: () => void; big: boolean
}) {
  const pcs = p.level === 'pcs'
  const intoMandal = p.level === 'mandals'
  const brushName = p.erase ? (pcs ? 'Not in any PC' : 'No seat') : p.brush === null ? null : p.swatches.find((s) => s.key === p.brush)
  const max = Math.max(1, ...p.swatches.map((s) => s.pop))
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }) }, [p.brush, p.level, p.erase])
  const row = p.big ? 'py-2 text-[14px]' : 'py-1.5 text-[12.5px]'
  return (
    <div className={cx('flex h-full min-h-0 flex-col', p.big && 'text-[14px]')} data-testid="live-panel">
      {/* what a click moves: follows the zoom unless fixed here */}
      <div className="border-b border-ink-100 p-2">
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="What a click on the map moves">
          {LOCKS.filter(([l]) => l !== 'pcs' || p.canPcs).map(([l, label, hint]) => (
            <button key={l} role="radio" aria-checked={p.lock === l} title={hint} onClick={() => p.onLock(l)}
              className={cx('rounded-md px-2 py-1 font-semibold ring-1', p.big ? 'text-[13px]' : 'text-[11.5px]', p.lock === l ? 'bg-[#f2b632] text-[#1a1204] ring-[#f2b632]' : 'text-ink-700 ring-ink-200 hover:bg-ink-50')}
              data-testid={`lock-${l}`}>{label}</button>
          ))}
        </div>
        <p className={cx('mt-1.5 text-ink-600', p.big ? 'text-[13px]' : 'text-[11.5px]')} data-testid="live-what">
          A click moves <b className="text-ink-950">{WHAT[p.level]}</b>{p.lock === 'auto' ? ' (set by zoom)' : ''}.
          {(p.level === 'villages' || intoMandal) && !p.villagesReady ? ' Loading villages…' : ''}
        </p>
      </div>

      {intoMandal ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-2.5" data-testid="live-mandal">
          {p.mandal && !p.mandalChoosing ? (
            <>
              <p className="text-ink-600">Villages you click go into</p>
              <div className="mt-1 flex items-center gap-2 rounded-lg bg-[#f2b632]/15 p-2 ring-2 ring-[#f2b632]">
                <i className="h-5 w-5 shrink-0 rounded" style={{ background: p.mandal.color }} />
                <div className="min-w-0 flex-1"><p className="truncate font-bold text-ink-950">{p.mandal.name} mandal</p><p className="text-[11px] text-ink-600">{p.mandal.seat} · {fmt(p.mandal.pop)} people now</p></div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                <button onClick={p.onMandalChoose} className="rounded-md px-2 py-1 text-[11.5px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="mandal-choose">Choose another mandal</button>
                <button onClick={p.onMandalHome} className="rounded-md px-2 py-1 text-[11.5px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="mandal-home">Click sends villages back home</button>
              </div>
            </>
          ) : <p className="rounded-lg bg-amber-50 p-2 text-amber-900 ring-1 ring-amber-200">Click the mandal on the map that villages should go into. Then click the villages.</p>}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5 border-b border-ink-100 px-2.5 py-1.5">
            <p className="min-w-0 flex-1 truncate text-ink-600" data-testid="live-brush">
              {p.picking ? <b className="text-amber-700">Click the map to take a seat's colour</b>
                : brushName ? <>Painting: <b className="text-ink-950">{typeof brushName === 'string' ? brushName : `${pcs ? '' : 'AC '}${brushName.no}. ${brushName.name}`}</b></>
                  : <b className="text-amber-700">Click a seat below (or on the map) to start</b>}
            </p>
            <button onClick={p.onPick} aria-pressed={p.picking} title="Take the colour of a seat on the map" className={cx('flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold ring-1', p.picking ? 'bg-amber-100 ring-amber-300' : 'ring-ink-200 hover:bg-ink-50')} data-testid="live-from-map"><Pipette className="h-3.5 w-3.5" />From map</button>
          </div>
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1" data-testid="live-seats">
            {p.swatches.map((s) => {
              const on = !p.erase && p.brush === s.key, lv = devLevel(s.dev) ?? 'ok'
              return (
                <button key={s.key} onClick={() => p.onBrush(s.key)} aria-pressed={on}
                  className={cx('mb-0.5 flex w-full items-center gap-2 rounded-lg px-2 text-left transition-colors duration-700', row, on ? 'bg-[#f2b632]/15 ring-2 ring-[#f2b632]' : p.touched.has(s.key) ? 'bg-amber-100' : 'hover:bg-ink-50')}
                  data-testid="live-seat">
                  <i className={cx('shrink-0 rounded ring-1 ring-black/15', p.big ? 'h-5 w-5' : 'h-4 w-4')} style={{ background: s.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink-950">{s.no}. {s.name}</span>
                    <span className="mt-0.5 block h-1 rounded-full bg-ink-100"><span className="block h-1 rounded-full bg-ink-400" style={{ width: `${(s.pop / max) * 100}%` }} /></span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block font-semibold text-ink-900">{fmt(s.pop)}</span>
                    <span className="block text-[11px] font-bold" style={{ color: TONE[lv] }}>{sg(s.dev)}%</span>
                  </span>
                </button>
              )
            })}
            <button onClick={p.onErase} aria-pressed={p.erase} className={cx('mt-1 flex w-full items-center gap-2 rounded-lg px-2 text-left', row, p.erase ? 'bg-[#f2b632]/15 ring-2 ring-[#f2b632]' : 'hover:bg-ink-50')} data-testid="live-erase">
              <i className={cx('shrink-0 rounded border border-dashed border-ink-400 bg-white', p.big ? 'h-5 w-5' : 'h-4 w-4')} />
              <span className="font-semibold text-ink-700">{pcs ? 'Take out of every PC' : 'Take out of every seat'}</span>
            </button>
            {p.more ? <button onClick={() => p.more!.onAll(!p.more!.all)} className="mt-1 w-full rounded-lg px-2 py-1 text-left text-[11.5px] font-semibold text-ink-600 hover:bg-ink-50" data-testid="live-all">{p.more.all ? 'Only this PC and its neighbours' : `Show all ${p.more.total} ACs`}</button> : null}
          </div>
        </>
      )}

      {/* the whole plan at a glance, undo, and the way to the full details */}
      <div className="border-t border-ink-100 p-2">
        {p.last ? <p className={cx('mb-1.5 rounded-md bg-ink-50 px-2 py-1 text-ink-700', p.big ? 'text-[13px]' : 'text-[11.5px]')} data-testid="live-last">{p.last}</p> : null}
        <div className="grid grid-cols-3 gap-1 text-center">
          <Tile big={p.big} label="Within ±10%" value={`${p.ok}/${p.n}`} good={p.ok === p.n} />
          <Tile big={p.big} label="In one piece" value={`${p.one}/${p.n}`} good={p.one === p.n} />
          <Tile big={p.big} label={p.unassigned ? 'Not in a seat' : 'Changes'} value={String(p.unassigned || p.changes)} good={!p.unassigned} />
        </div>
        <div className="mt-1.5 flex items-center gap-1">
          <button onClick={p.onUndo} disabled={!p.canUndo} title="Undo (Ctrl+Z)" className="flex items-center gap-1 rounded-md bg-[#f2b632] px-2.5 py-1.5 text-[12px] font-bold text-[#1a1204] disabled:opacity-40" data-testid="live-undo"><Undo2 className="h-4 w-4" />Undo</button>
          <button onClick={p.onRedo} disabled={!p.canRedo} title="Redo (Ctrl+Y)" className="rounded-md px-2 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-40" data-testid="live-redo"><Redo2 className="h-4 w-4" /></button>
          <label className="ml-1 flex items-center gap-1 text-[11px] text-ink-600" title="Drag on the map paints instead of moving the map (Shift+drag always paints)">
            <input type="checkbox" checked={p.dragPaint} onChange={(e) => p.onDragPaint(e.target.checked)} data-testid="live-drag" />Drag paints
          </label>
          <button onClick={p.onDetails} className="ml-auto flex items-center gap-1 rounded-md px-2 py-1.5 text-[11.5px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="live-details">Details</button>
        </div>
      </div>
    </div>
  )
}

const Tile = ({ label, value, good, big }: { label: string; value: string; good: boolean; big: boolean }) => (
  <div className="rounded-md bg-ink-50 px-1 py-1">
    <p className={cx('font-display font-extrabold tabular-nums', big ? 'text-[17px]' : 'text-[14px]', good ? 'text-emerald-700' : 'text-rose-700')}>{value}</p>
    <p className="text-[10px] text-ink-500">{label}</p>
  </div>
)
