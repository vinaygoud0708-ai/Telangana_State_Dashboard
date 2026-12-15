import { Check, Eraser, Hand, Paintbrush, Pipette, Redo2, Undo2, X } from 'lucide-react'
import { cx, fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'
import { inkOn } from '../../planner/colors'

/** One colour of the bar: an Assembly seat (AC) when mandals or villages are moved, a Parliament seat (PC) for whole ACs. */
export interface Swatch { key: number; no: string; name: string; color: string; pop: number; dev: number; extra?: string }
export type MoveWhat = 'mandal' | 'village' | 'ac'

const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const lakh = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(2)} L` : fmt(n))
const TONE = { ok: 'text-emerald-300', warn: 'text-amber-300', bad: 'text-rose-300' } as const

/**
 * Move by colour: a see-through bar over the bottom of the Plan editor map. Choose what to move (mandals, villages or
 * whole ACs), tap a colour (= the seat it goes into, or "No seat"), then tap the map: everything tapped takes that
 * colour. Works by touch: "Drag to paint" makes one finger paint instead of moving the map (two fingers still zoom).
 */
export function ColourBar(p: {
  what: MoveWhat; canWholeAc: boolean; onWhat: (w: MoveWhat) => void
  swatches: Swatch[]; brush: number | null; erase: boolean; picking: boolean
  onBrush: (key: number) => void; onErase: () => void; onPickFromMap: () => void
  more: { shown: number; total: number; all: boolean; onAll: (v: boolean) => void } | null
  dragPaint: boolean; onDragPaint: (v: boolean) => void
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void; onDone: () => void
  villagesReady: boolean; villageZoom: boolean
  /** the last tap or stroke and the figures it changed */
  last?: string
}) {
  const seatWord = p.what === 'ac' ? 'Parliament seat (PC)' : 'Assembly seat (AC)'
  const thing = p.what === 'ac' ? 'ACs' : p.what === 'village' ? 'villages' : 'mandals'
  const cur = p.swatches.find((s) => s.key === p.brush)
  const step = p.picking
    ? <>Tap a {p.what === 'ac' ? 'seat' : p.what} on the map to take its colour.</>
    : p.erase
      ? <><b className="text-rose-300">Taking out</b>: tap {thing} on the map to put them in no {p.what === 'ac' ? 'PC' : 'seat'}.</>
      : cur
        ? <><b className="text-gold-300">Painting {cur.no}. {cur.name}</b>: tap {thing} on the map to move them into this {p.what === 'ac' ? 'PC' : 'AC'}.{p.dragPaint ? ' Drag a finger to paint many.' : ''}</>
        : <><b className="text-gold-300">1.</b> Tap a colour below (the {seatWord} to fill). <b className="text-gold-300">2.</b> Tap {thing} on the map.</>
  return (
    <div className="pointer-events-auto rounded-2xl bg-ink-950/85 p-2 text-white shadow-lift ring-1 ring-white/15 backdrop-blur-md" data-testid="colour-bar">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-300"><Paintbrush className="h-3.5 w-3.5" />Move by colour</span>
        <div className="flex rounded-lg bg-white/10 p-0.5" role="radiogroup" aria-label="What to move" data-testid="move-what">
          {([['mandal', 'Mandals'], ['village', 'Villages'], ...(p.canWholeAc ? [['ac', 'Whole ACs']] : [])] as Array<[MoveWhat, string]>).map(([v, l]) => (
            <button key={v} role="radio" aria-checked={p.what === v} onClick={() => p.onWhat(v)} className={cx('min-h-[34px] rounded-md px-3 text-[12.5px] font-bold', p.what === v ? 'bg-white text-ink-950' : 'text-ink-100 hover:bg-white/10')} data-testid={`move-${v}`}>{l}</button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => p.onDragPaint(!p.dragPaint)} aria-pressed={p.dragPaint} title="On: one finger (or the mouse) paints as it drags; two fingers move and zoom the map" className={cx('flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-[12px] font-bold', p.dragPaint ? 'bg-gold-500 text-ink-950' : 'bg-white/10 hover:bg-white/20')} data-testid="drag-paint"><Hand className="h-4 w-4" />Drag to paint</button>
          <button onClick={p.onUndo} disabled={!p.canUndo} title="Undo" aria-label="Undo" className="grid min-h-[34px] min-w-[34px] place-items-center rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35" data-testid="bar-undo"><Undo2 className="h-4 w-4" /></button>
          <button onClick={p.onRedo} disabled={!p.canRedo} title="Redo" aria-label="Redo" className="grid min-h-[34px] min-w-[34px] place-items-center rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35" data-testid="bar-redo"><Redo2 className="h-4 w-4" /></button>
          <button onClick={p.onDone} title="Stop moving (Esc)" className="flex min-h-[34px] items-center gap-1 rounded-lg bg-white/10 px-2 text-[12px] font-bold hover:bg-white/20" data-testid="bar-done"><X className="h-4 w-4" />Done</button>
        </div>
      </div>
      <p className="mt-1 text-[12px] leading-snug text-ink-100" data-testid="bar-step">
        {step}
        {p.what === 'village' && !p.villagesReady ? ' Loading villages…' : p.what === 'village' && !p.villageZoom ? ' Zoom in to see the villages clearly.' : ''}
      </p>
      {p.last ? <p className="mt-0.5 truncate text-[11px] text-ink-200" title={p.last} data-testid="bar-last">{p.last}</p> : null}
      <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]" role="radiogroup" aria-label={`Colours: ${seatWord}`} data-testid="swatches">
        <button role="radio" aria-checked={p.picking} onClick={p.onPickFromMap} title="Take the colour of a seat on the map" className={cx('flex min-h-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-2 text-[10.5px] font-bold', p.picking ? 'bg-gold-500 text-ink-950' : 'bg-white/10 hover:bg-white/20')} data-testid="swatch-pick">
          <Pipette className="h-4 w-4" />From map
        </button>
        <button role="radio" aria-checked={p.erase} onClick={p.onErase} title={p.what === 'ac' ? 'Take ACs out of their Parliament seat' : 'Take mandals or villages out of every seat'}
          className={cx('flex min-h-[52px] shrink-0 items-center gap-1.5 rounded-xl px-2 text-left text-[11px] ring-2', p.erase ? 'bg-white text-ink-950 ring-rose-400' : 'bg-white/10 ring-transparent hover:bg-white/20')} data-testid="swatch-none">
          <i className="grid h-7 w-7 place-items-center rounded-md ring-1 ring-white/40" style={{ background: 'repeating-linear-gradient(45deg,#94a3b8 0 4px,#e2e8f0 4px 8px)' }}><Eraser className="h-4 w-4 text-ink-900" /></i>
          <span className="font-bold leading-tight">{p.what === 'ac' ? 'No PC' : 'No seat'}<br /><span className="font-normal opacity-75">take out</span></span>
        </button>
        {p.swatches.map((s) => {
          const on = !p.erase && !p.picking && p.brush === s.key, lv = devLevel(s.dev)
          return (
            <button key={s.key} role="radio" aria-checked={on} onClick={() => p.onBrush(s.key)} title={`${s.no}. ${s.name}: ${fmt(s.pop)} people, ${sg(s.dev)}% vs average`}
              className={cx('flex min-h-[52px] w-[132px] shrink-0 items-center gap-1.5 rounded-xl px-1.5 text-left ring-2 transition', on ? 'bg-white text-ink-950 ring-gold-400' : 'bg-white/10 ring-transparent hover:bg-white/20')} data-testid="swatch">
              <i className="relative grid h-8 w-8 shrink-0 place-items-center rounded-md text-[11px] font-extrabold ring-1 ring-black/25" style={{ background: s.color, color: inkOn(s.color) }}>
                {s.no}{on ? <Check className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-gold-400 p-0.5 text-ink-950" /> : null}
              </i>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[11.5px] font-bold">{s.name}</span>
                <span className="block text-[10.5px] tabular-nums opacity-90">{lakh(s.pop)} <b className={on ? '' : lv ? TONE[lv] : 'text-emerald-300'}>{sg(s.dev)}%</b></span>
                {s.extra ? <span className="block truncate text-[10px] opacity-70">{s.extra}</span> : null}
              </span>
            </button>
          )
        })}
        {p.more && p.more.total > p.more.shown && !p.more.all ? (
          <button onClick={() => p.more!.onAll(true)} className="min-h-[52px] shrink-0 rounded-xl bg-white/10 px-3 text-[11.5px] font-bold hover:bg-white/20" data-testid="swatch-all">All {p.more.total}…</button>
        ) : p.more?.all ? (
          <button onClick={() => p.more!.onAll(false)} className="min-h-[52px] shrink-0 rounded-xl bg-white/10 px-3 text-[11.5px] font-bold hover:bg-white/20" data-testid="swatch-near">Only nearby</button>
        ) : null}
      </div>
    </div>
  )
}

