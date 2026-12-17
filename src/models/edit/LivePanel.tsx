import { Fragment, useEffect, useRef, useState } from 'react'
import { AC36 } from '../lod'
import { Redo2, Undo2 } from 'lucide-react'
import { cx, fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'
import type { MandalTarget, MoveLevel, Swatch } from './ColourBar'

/**
 * The live seat list beside the map: it is the brush (click a seat, then click or Shift+drag on the map) and the
 * figures at the same time (population and distance from the average seat, updated with every stroke). The same panel
 * is used in presentation mode, only with bigger type.
 */
export type Lock = MoveLevel
/** inside Edit ACs: what a click on the map moves */
const AC_PARTS: Array<[Lock, string, string]> = [
  ['acs', 'Mandals', 'Click a mandal to add it to the AC (click again to take it out)'],
  ['villages', 'Villages', 'Click a village to add it to the AC (click again to take it out)'],
  ['mandals', 'Village to mandal', 'Move villages into another mandal'],
]
const HOW: Record<MoveLevel, string> = {
  pcs: 'Pick a PC below. Click an AC on the map to add it to that PC; click one of its own ACs to take it out.',
  acs: 'Pick an AC below. Click a mandal on the map to add it to that AC; click one of its own mandals to take it out.',
  villages: 'Pick an AC below, then zoom in. Click a village to add it to that AC; click one of its own villages to take it out.',
  mandals: 'Click the mandal that villages should go into, then click the villages.',
}
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const RES_TONE: Record<string, string> = { SC: '#2563eb', ST: '#16a34a' }
const sg = (n: number) => `${n >= 0 ? '+' : ''}${(Math.round(n * 10) / 10).toFixed(1)}`
const TONE = { ok: '#16a34a', warn: '#d97706', bad: '#dc2626' } as const

export function LivePanel(p: {
  lock: Lock; level: MoveLevel; canPcs: boolean; onLock: (l: Lock) => void
  /** the Edit ACs choice last used (Mandals / Villages / Village to mandal), restored when going back to Edit ACs */
  lastAcPart: Lock
  swatches: Swatch[]; brush: number | null; erase: boolean; picking: boolean; touched: Set<number>
  onBrush: (key: number) => void; onErase: () => void; onPick: () => void
  more: { shown: number; total: number; all: boolean; onAll: (v: boolean) => void } | null
  mandal: MandalTarget | null; mandalChoosing: boolean; onMandalHome: () => void; onMandalChoose: () => void
  villagesReady: boolean
  resSeats: string; ok: number; one: number; n: number; changes: number; unassigned: number; last: string
  /** stop editing: no seat picked, clicks on the map change nothing */
  onStop: () => void
  /** Edit PCs: the ACs of the PC being edited (shown under it); a click edits that AC */
  sub: Swatch[]; onSub: (k: number) => void
  /** a colour chosen for a seat (null = back to its default colour) */
  onColour: (key: number, kind: 'pc' | 'ac', c: string | null) => void
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void
  onDetails: () => void; big: boolean
}) {
  const pcs = p.level === 'pcs'
  const intoMandal = p.level === 'mandals'
  const brushName = p.erase ? (pcs ? 'Not in any PC' : 'No seat') : p.brush === null ? null : p.swatches.find((s) => s.key === p.brush)
  const max = Math.max(1, ...p.swatches.map((s) => s.pop))
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }) }, [p.brush, p.level, p.erase])
  /** the seat whose colour choice is open (s<key> = list row, a<key> = AC under the PC being edited) */
  const [picker, setPicker] = useState<string | null>(null)
  const row = p.big ? 'py-2 text-[14px]' : 'py-1.5 text-[12.5px]'
  return (
    <div className={cx('flex h-full min-h-0 flex-col', p.big && 'text-[14px]')} data-testid="live-panel">
      {/* the one choice that matters: edit Parliament seats (move whole ACs) or Assembly seats (move mandals / villages) */}
      <div className="border-b border-ink-100 p-2">
        {p.canPcs ? (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-ink-100 p-1" role="radiogroup" aria-label="What you are editing">
            {([['pcs', 'Edit PCs', 'Parliament seats: move whole ACs'], ['acs', 'Edit ACs', 'Assembly seats: move mandals and villages']] as const).map(([l, label, sub]) => {
              const on = l === 'pcs' ? pcs : !pcs
              return (
                <button key={l} role="radio" aria-checked={on} onClick={() => p.onLock(l === 'pcs' ? 'pcs' : p.lastAcPart)}
                  className={cx('rounded-md px-2 py-1.5 text-left', on ? 'bg-[#f2b632] text-[#1a1204] shadow-sm' : 'hover:bg-ink-50')} data-testid={`mode-${l}`}>
                  <span className={cx('block font-bold', on ? 'text-[#1a1204]' : 'text-ink-950', p.big ? 'text-[15px]' : 'text-[13.5px]')}>{label}</span>
                  <span className={cx('block', on ? 'text-[#1a1204]/75' : 'text-ink-500', p.big ? 'text-[12px]' : 'text-[10.5px]')}>{sub}</span>
                </button>
              )
            })}
          </div>
        ) : null}
        {!pcs ? (
          <div className="mt-1.5 flex items-center gap-1" role="radiogroup" aria-label="What a click on the map moves">
            <span className={cx('mr-1 text-ink-500', p.big ? 'text-[12.5px]' : 'text-[11px]')}>Click moves</span>
            {AC_PARTS.map(([l, label, hint]) => (
              <button key={l} role="radio" aria-checked={p.lock === l} title={hint} onClick={() => p.onLock(l)}
                className={cx('rounded-md px-2 py-0.5 font-semibold ring-1', p.big ? 'text-[13px]' : 'text-[11.5px]', p.lock === l ? 'bg-ink-900 text-white ring-ink-900' : 'text-ink-700 ring-ink-200 hover:bg-ink-50')}
                data-testid={`lock-${l}`}>{label}</button>
            ))}
          </div>
        ) : null}
        <p className={cx('mt-1.5 text-ink-600', p.big ? 'text-[13px]' : 'text-[11.5px]')} data-testid="live-what">
          {HOW[p.level]}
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
              </div>
            </>
          ) : <p className="rounded-lg bg-amber-50 p-2 text-amber-900 ring-1 ring-amber-200">Click the mandal on the map that villages should go into. Then click the villages.</p>}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5 border-b border-ink-100 px-2.5 py-1.5">
            {brushName && typeof brushName !== 'string' ? <i className="h-4 w-4 shrink-0 rounded ring-1 ring-black/15" style={{ background: brushName.color }} /> : null}
            <p className={cx('min-w-0 flex-1 truncate text-ink-600', p.big ? 'text-[14px]' : 'text-[12.5px]')} data-testid="live-brush">
              {brushName && typeof brushName !== 'string' ? <>Editing <b className="text-ink-950">{pcs ? '' : 'AC '}{brushName.no}. {brushName.name}</b></>
                : <b className="text-amber-700">Pick the {pcs ? 'PC' : 'AC'} to edit below, or right-click it on the map</b>}
            </p>
            {brushName && typeof brushName !== 'string' ? <button onClick={p.onStop} title="Stop editing: clicks on the map change nothing (Esc)" className="rounded-md px-2 py-0.5 text-[11.5px] font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50" data-testid="live-stop">Stop (Esc)</button> : null}
          </div>
          {brushName && typeof brushName !== 'string' && brushName.scp !== undefined ? <Figures s={brushName} pcs={pcs} big={p.big} /> : null}
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto px-1.5 py-1" data-testid="live-seats">
            {p.swatches.map((s) => {
              const on = !p.erase && p.brush === s.key, lv = devLevel(s.dev) ?? 'ok'
              return (
                <Fragment key={s.key}>
                <button onClick={() => p.onBrush(s.key)} aria-pressed={on}
                  className={cx('mb-0.5 flex w-full items-center gap-2 rounded-lg px-2 text-left transition-colors duration-700', row, on ? 'bg-[#f2b632]/15 ring-2 ring-[#f2b632]' : p.touched.has(s.key) ? 'bg-amber-100' : 'hover:bg-ink-50')}
                  data-testid="live-seat">
                  <span role="button" tabIndex={0} title="Change this colour" aria-label={`Colour of ${s.no}. ${s.name}`}
                    onClick={(e) => { e.stopPropagation(); setPicker(picker === `s${s.key}` ? null : `s${s.key}`) }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setPicker(picker === `s${s.key}` ? null : `s${s.key}`) } }}
                    className={cx('shrink-0 cursor-pointer rounded ring-1 ring-black/15 hover:ring-2 hover:ring-[#f2b632]', p.big ? 'h-6 w-6' : 'h-5 w-5')} style={{ background: s.color }} data-testid="live-colour" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink-950">{s.no}. {s.name}</span>
                    <span className="mt-0.5 block h-1 rounded-full bg-ink-100"><span className="block h-1 rounded-full bg-ink-400" style={{ width: `${(s.pop / max) * 100}%` }} /></span>
                    {s.scp !== undefined ? (
                      <span className={cx('mt-0.5 flex flex-wrap items-center gap-x-2 tabular-nums text-ink-600', p.big ? 'text-[12px]' : 'text-[10.5px]')} data-testid="live-seat-figs">
                        <span>SC {f1(s.scp)}%</span><span>ST {f1(s.stp ?? 0)}%</span>{s.mup != null ? <span>Mus {f1(s.mup)}%</span> : null}
                        {s.res && s.res !== 'GEN' ? <b className="rounded px-1 text-white" style={{ background: RES_TONE[s.res] }}>{s.res}</b> : null}
                        {s.one === false ? <b className="text-rose-600">2+ pieces</b> : null}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block font-semibold text-ink-900">{fmt(s.pop)}</span>
                    <span className="block text-[11px] font-bold" style={{ color: TONE[lv] }}>{sg(s.dev)}%</span>
                  </span>
                </button>
                {picker === `s${s.key}` ? <Swatches current={s.color} onPick={(c) => { p.onColour(s.key, pcs ? 'pc' : 'ac', c); setPicker(null) }} /> : null}
                {on && pcs && p.sub.length ? (
                  <div className="mb-1 ml-6 border-l-2 border-[#f2b632]/60 pl-1.5" data-testid="live-sub">
                    <p className={cx('px-1 pt-0.5 font-semibold text-ink-500', p.big ? 'text-[12px]' : 'text-[10.5px]')}>Assembly seats (AC) in this PC: click one to edit its mandals</p>
                    {p.sub.map((a) => (
                      <button key={a.key} onClick={() => p.onSub(a.key)} className={cx('flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-ink-50', p.big ? 'text-[13px]' : 'text-[11.5px]')} data-testid="live-sub-ac">
                        <span role="button" tabIndex={0} title="Change this colour" aria-label={`Colour of AC ${a.no}`}
                          onClick={(e) => { e.stopPropagation(); setPicker(picker === `a${a.key}` ? null : `a${a.key}`) }}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded-sm ring-1 ring-black/15 hover:ring-2 hover:ring-[#f2b632]" style={{ background: a.color }} data-testid="live-sub-colour" />
                        <span className="min-w-0 flex-1 truncate text-ink-900">{a.no}. {a.name}{a.res && a.res !== 'GEN' ? <b className="ml-1 rounded px-1 text-[10px] text-white" style={{ background: RES_TONE[a.res] }}>{a.res}</b> : null}</span>
                        <span className="shrink-0 tabular-nums text-ink-700">{fmt(a.pop)}</span>
                        <span className="w-12 shrink-0 text-right text-[10.5px] font-bold tabular-nums" style={{ color: TONE[devLevel(a.dev) ?? 'ok'] }}>{sg(a.dev)}%</span>
                      </button>
                    ))}
                    {p.sub.filter((a) => picker === `a${a.key}`).map((a) => <Swatches key={a.key} current={a.color} onPick={(c) => { p.onColour(a.key, 'ac', c); setPicker(null) }} />)}
                  </div>
                ) : null}
                </Fragment>
              )
            })}
            {p.more ? <button onClick={() => p.more!.onAll(!p.more!.all)} className="mt-1 w-full rounded-lg px-2 py-1 text-left text-[11.5px] font-semibold text-ink-600 hover:bg-ink-50" data-testid="live-all">{p.more.all ? 'Only this PC and its neighbours' : `Show all ${p.more.total} ACs`}</button> : null}
          </div>
        </>
      )}

      {/* the whole plan at a glance, undo, and the way to the full details */}
      <div className="border-t border-ink-100 p-2">
        {p.last ? <p className={cx('mb-1.5 rounded-md bg-ink-50 px-2 py-1 text-ink-700', p.big ? 'text-[13px]' : 'text-[11.5px]')} data-testid="live-last">{p.last}</p> : null}
        <div className="grid grid-cols-4 gap-1 text-center">
          <Tile big={p.big} label="ST / SC seats" value={p.resSeats} good />
          <Tile big={p.big} label="Within ±10%" value={`${p.ok}/${p.n}`} good={p.ok === p.n} />
          <Tile big={p.big} label="In one piece" value={`${p.one}/${p.n}`} good={p.one === p.n} />
          <Tile big={p.big} label={p.unassigned ? 'Not in a seat' : 'Changes'} value={String(p.unassigned || p.changes)} good={!p.unassigned} />
        </div>
        <div className="mt-1.5 flex items-center gap-1">
          <button onClick={p.onUndo} disabled={!p.canUndo} title="Undo (Ctrl+Z)" className="flex items-center gap-1 rounded-md bg-[#f2b632] px-2.5 py-1.5 text-[12px] font-bold text-[#1a1204] disabled:opacity-40" data-testid="live-undo"><Undo2 className="h-4 w-4" />Undo</button>
          <button onClick={p.onRedo} disabled={!p.canRedo} title="Redo (Ctrl+Y)" className="rounded-md px-2 py-1.5 text-[12px] font-semibold ring-1 ring-ink-200 hover:bg-ink-50 disabled:opacity-40" data-testid="live-redo"><Redo2 className="h-4 w-4" /></button>
          <span className="ml-1 text-[11px] text-ink-500">Shift+drag paints many</span>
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

/** every figure of the seat being painted, updated with each click (two rows, so the seat list keeps its room) */
function Figures({ s, pcs, big }: { s: Swatch; pcs: boolean; big: boolean }) {
  const rest = 100 - (s.scp ?? 0) - (s.stp ?? 0) - (s.mup ?? 0)
  const lv = devLevel(s.dev) ?? 'ok'
  const cell = (k: string, v: string, sub?: string, tone?: string) => (
    <div className="rounded-md bg-ink-50 px-1.5 py-1">
      <p className={cx('truncate text-ink-500', big ? 'text-[11px]' : 'text-[9.5px]')}>{k}</p>
      <p className={cx('font-display font-extrabold leading-tight tabular-nums', big ? 'text-[15px]' : 'text-[12.5px]')} style={tone ? { color: tone } : undefined}>{v}</p>
      {sub ? <p className={cx('truncate tabular-nums text-ink-500', big ? 'text-[11px]' : 'text-[9.5px]')}>{sub}</p> : null}
    </div>
  )
  return (
    <div className="border-b border-ink-100 px-2 py-1.5" data-testid="live-figures">
      <div className="grid grid-cols-4 gap-1">
        {cell('Population', fmt(s.pop), `${sg(s.dev)}% vs avg`, TONE[lv])}
        {cell('SC', `${f1(s.scp ?? 0)}%`, `${fmt(s.sc ?? 0)} people`)}
        {cell('ST', `${f1(s.stp ?? 0)}%`, `${fmt(s.st ?? 0)} people`)}
        {cell('Reserved', s.res === 'GEN' || !s.res ? 'General' : s.res, undefined, s.res && s.res !== 'GEN' ? RES_TONE[s.res] : undefined)}
        {s.mup != null ? cell('Muslim (est.)', `${f1(s.mup)}%`) : null}
        {cell('Rest (OBC+OC)', `${f1(rest)}%`)}
        {cell(pcs ? 'ACs' : 'Mandals', String(pcs ? s.seats ?? 0 : s.units ?? 0), `${s.districts ?? 0} district${s.districts === 1 ? '' : 's'}`, (s.districts ?? 0) > 1 && !pcs ? TONE.warn : undefined)}
        {cell('One piece', s.one ? 'Yes' : 'No', undefined, s.one ? TONE.ok : TONE.bad)}
      </div>
    </div>
  )
}

/** the dark colours to choose from (each deep enough for white names), plus the seat's default colour */
function Swatches({ current, onPick }: { current: string; onPick: (c: string | null) => void }) {
  const cur = current.slice(0, 7).toLowerCase()
  return (
    <div className="mb-1 rounded-lg bg-ink-50 p-1.5 ring-1 ring-ink-200" data-testid="live-swatches">
      <div className="grid grid-cols-12 gap-1">
        {AC36.map((c) => (
          <button key={c} onClick={() => onPick(c)} title={c} aria-label={`Colour ${c}`} className={cx('aspect-square rounded ring-1 ring-black/20 hover:scale-110', c.toLowerCase() === cur && 'ring-2 ring-[#f2b632]')} style={{ background: c }} data-testid="live-swatch" />
        ))}
      </div>
      <button onClick={() => onPick(null)} className="mt-1 text-[11px] font-semibold text-ink-600 underline">Default colour</button>
    </div>
  )
}
