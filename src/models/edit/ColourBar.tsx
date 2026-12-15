import { Eraser, Hand, Pipette, Redo2, Undo2 } from 'lucide-react'
import { cx, fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'

/** One colour of the bar: an Assembly seat (AC) when mandals or villages are moved, a Parliament seat (PC) for whole ACs. */
export interface Swatch {
  key: number; no: string; name: string; color: string; pop: number; dev: number; extra?: string
  /** full figures for the live seat list: SC / ST / Muslim share (null = no data), people, reservation, one piece, mandals, districts */
  scp?: number; stp?: number; mup?: number | null; sc?: number; st?: number; res?: string; one?: boolean; units?: number; districts?: number; seats?: number
}
export type MoveWhat = 'mandal' | 'village' | 'ac'
/** the four move levels: PCs (whole ACs between PCs), ACs (mandals between ACs), Mandals (villages between mandals), Villages (villages between ACs) */
export type MoveLevel = 'pcs' | 'acs' | 'mandals' | 'villages'
export const LEVELS: Array<[MoveLevel, string, string]> = [['pcs', 'PCs', 'ACs between PCs'], ['acs', 'ACs', 'mandals between ACs'], ['mandals', 'Mandals', 'villages between mandals'], ['villages', 'Villages', 'villages between ACs']]
/** the mandal villages are being moved into */
export interface MandalTarget { name: string; seat: string; color: string; pop: number }

const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const TONE = { ok: 'text-emerald-300', warn: 'text-amber-300', bad: 'text-rose-300' } as const
const seg = (on: boolean) => cx('h-8 rounded-md px-3 text-[12.5px] font-semibold', on ? 'bg-[#eef2fa] text-[#0b1220]' : 'text-ink-200 hover:bg-white/10')
const chip = (on: boolean) => cx('flex h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-left text-[12px] ring-1', on ? 'bg-[#eef2fa] text-[#0b1220] ring-[#eef2fa]' : 'bg-white/[0.06] text-ink-100 ring-white/10 hover:bg-white/10')
const icon = 'grid h-8 w-8 place-items-center rounded-md text-ink-200 hover:bg-white/10 disabled:opacity-30'

/**
 * Move by colour. Choose what to move, tap a colour (the seat it goes into, or "No seat"), then tap the map: everything
 * tapped takes that colour. Villages can also go into another mandal: tap that mandal on the map first, then the villages.
 * "Drag" makes one finger (or the mouse) paint instead of moving the map; two fingers still zoom.
 */
export function ColourBar(p: {
  what: MoveWhat; canWholeAc: boolean; onLevel: (l: MoveLevel) => void
  into: 'seat' | 'mandal'; mandal: MandalTarget | null
  swatches: Swatch[]; brush: number | null; erase: boolean; picking: boolean
  onBrush: (key: number) => void; onErase: () => void; onPickFromMap: () => void
  more: { shown: number; total: number; all: boolean; onAll: (v: boolean) => void } | null
  dragPaint: boolean; onDragPaint: (v: boolean) => void
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void; onDone: () => void
  villagesReady: boolean; villageZoom: boolean
  /** the last tap or stroke and the figures it changed */
  last?: string
}) {
  const toMandal = p.what === 'village' && p.into === 'mandal'
  const thing = p.what === 'ac' ? 'ACs' : p.what === 'village' ? 'villages' : 'mandals'
  const cur = p.swatches.find((s) => s.key === p.brush)
  const step = toMandal
    ? p.picking || !p.mandal ? 'Tap the mandal the villages should go into.'
      : p.erase ? 'Tap villages to put them back in their own mandal.'
      : `Tap villages to move them into ${p.mandal.name} mandal.`
    : p.picking ? `Tap a ${p.what === 'ac' ? 'seat' : p.what} on the map to use its colour.`
      : p.erase ? `Tap ${thing} to take them out of their ${p.what === 'ac' ? 'PC' : 'seat'}.`
      : cur ? `Tap ${thing} to move them into ${cur.no}. ${cur.name}.`
      : `Pick a colour, then tap ${thing} on the map.`
  const wait = p.what === 'village' && !p.villagesReady ? ' Loading villages…' : p.what === 'village' && !p.villageZoom ? ' Zoom in to see the villages.' : ''
  return (
    <div className="pointer-events-auto rounded-xl bg-ink-950 p-2 text-white shadow-lift ring-1 ring-white/10" data-testid="colour-bar">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex rounded-lg bg-white/[0.06] p-0.5" role="radiogroup" aria-label="What to move" data-testid="move-what">
          {LEVELS.filter(([v]) => v !== 'pcs' || p.canWholeAc).map(([v, l, h]) => {
            const on = v === 'pcs' ? p.what === 'ac' : v === 'acs' ? p.what === 'mandal' : v === 'mandals' ? toMandal : p.what === 'village' && !toMandal
            return <button key={v} role="radio" aria-checked={on} title={`Move ${h}`} onClick={() => p.onLevel(v)} className={seg(on)} data-testid={`move-${v}`}>{l}</button>
          })}
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          <button onClick={() => p.onDragPaint(!p.dragPaint)} aria-pressed={p.dragPaint} title="Paint by dragging: one finger (or the mouse) paints, two fingers move the map" className={cx('flex h-8 items-center gap-1 rounded-md px-2 text-[12px] font-semibold', p.dragPaint ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-white/10')} data-testid="drag-paint"><Hand className="h-4 w-4" />Drag</button>
          <button onClick={p.onUndo} disabled={!p.canUndo} title="Undo" aria-label="Undo" className={icon} data-testid="bar-undo"><Undo2 className="h-4 w-4" /></button>
          <button onClick={p.onRedo} disabled={!p.canRedo} title="Redo" aria-label="Redo" className={icon} data-testid="bar-redo"><Redo2 className="h-4 w-4" /></button>
          <button onClick={p.onDone} title="Stop moving (Esc)" className="h-8 rounded-md bg-white/10 px-3 text-[12px] font-semibold hover:bg-white/20" data-testid="bar-done">Done</button>
        </div>
      </div>
      <p className="mt-1.5 px-0.5 text-[12px] text-ink-200" data-testid="bar-step">{step}{wait}</p>
      {p.last ? <p className="truncate px-0.5 text-[11px] text-ink-400" title={p.last} data-testid="bar-last">{p.last}</p> : null}
      <div className="mt-1.5 flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:thin]" role="radiogroup" aria-label="Colours" data-testid="swatches">
        {toMandal ? (
          <>
            {p.mandal ? (
              <span className={chip(!p.erase && !p.picking)} data-testid="mandal-target">
                <i className="h-5 w-5 shrink-0 rounded ring-1 ring-black/20" style={{ background: p.mandal.color }} />
                <span className="leading-tight"><b className="block">{p.mandal.name}</b><span className="text-[11px] opacity-70">{p.mandal.seat} · {fmt(p.mandal.pop)}</span></span>
              </span>
            ) : null}
            <button role="radio" aria-checked={p.picking || !p.mandal} onClick={p.onPickFromMap} className={chip(p.picking || !p.mandal)} data-testid="mandal-choose"><Pipette className="h-4 w-4" />{p.mandal ? 'Choose another mandal' : 'Tap a mandal on the map'}</button>
            <button role="radio" aria-checked={p.erase} onClick={p.onErase} className={chip(p.erase)} data-testid="mandal-home"><Eraser className="h-4 w-4" />Back to own mandal</button>
          </>
        ) : (
          <>
            <button role="radio" aria-checked={p.picking} onClick={p.onPickFromMap} title="Use the colour of a seat you tap on the map" className={chip(p.picking)} data-testid="swatch-pick"><Pipette className="h-4 w-4" />From map</button>
            <button role="radio" aria-checked={p.erase} onClick={p.onErase} title={p.what === 'ac' ? 'Take ACs out of their Parliament seat' : 'Take mandals or villages out of every seat'} className={chip(p.erase)} data-testid="swatch-none">
              <i className="h-5 w-5 shrink-0 rounded ring-1 ring-black/20" style={{ background: 'repeating-linear-gradient(45deg,#94a3b8 0 3px,#e2e8f0 3px 6px)' }} />{p.what === 'ac' ? 'No PC' : 'No seat'}
            </button>
            {p.swatches.map((s) => {
              const on = !p.erase && !p.picking && p.brush === s.key, lv = devLevel(s.dev)
              return (
                <button key={s.key} role="radio" aria-checked={on} onClick={() => p.onBrush(s.key)} title={`${s.no}. ${s.name}${s.extra ? ` (${s.extra})` : ''}: ${fmt(s.pop)} people, ${sg(s.dev)}% vs average`} className={cx(chip(on), 'max-w-[170px]')} data-testid="swatch">
                  <i className="h-5 w-5 shrink-0 rounded ring-1 ring-black/20" style={{ background: s.color }} />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-semibold">{s.no}. {s.name}</span>
                    <span className={cx('text-[11px] tabular-nums', on ? 'text-[#475569]' : lv ? TONE[lv] : 'text-ink-300')}>{sg(s.dev)}%</span>
                  </span>
                </button>
              )
            })}
            {p.more && p.more.total > p.more.shown && !p.more.all ? <button onClick={() => p.more!.onAll(true)} className={chip(false)} data-testid="swatch-all">All {p.more.total}</button>
              : p.more?.all ? <button onClick={() => p.more!.onAll(false)} className={chip(false)} data-testid="swatch-near">Nearby only</button> : null}
          </>
        )}
      </div>
    </div>
  )
}
