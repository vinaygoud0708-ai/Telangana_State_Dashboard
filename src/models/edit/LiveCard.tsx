import { X } from 'lucide-react'
import { cx, fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'
import type { Doc, Result } from './state'
import { NO_PC, resWord } from './state'

/** The last click or stroke in Move mode: what moved, and the figures of the seat being filled before and after. */
export interface LastMove { text: string; seat: string; p0: number; p1: number; d0: number; d1: number }

const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const lakh = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(2)} L` : fmt(n))
const TONE = { ok: 'text-emerald-300', warn: 'text-amber-300', bad: 'text-rose-300' } as const

/**
 * See-through figures card over the Plan editor map. It follows the seat being filled in Move mode (or the selected
 * seat), and every click: population, deviation from the average, SC / ST, reservation, and how many seats are
 * within ±10%. Readable on the dark map and in presentation mode.
 */
export function LiveCard(p: {
  doc: Doc; R: Result; seatNo: (k: number) => number; palette: string[]; pcFill: (no: number) => string
  editing: boolean; pick: 'ac' | 'mandal' | 'village'; ac: number | null; pc: number | null
  last: LastMove | null; big: boolean; onClose: () => void
}) {
  const { doc, R } = p
  const E = R.E, pcs = Object.values(R.PR)
  const acOk = E.filter((x) => x.ok).length, pcOk = pcs.filter((x) => Math.abs(x.dev) <= 10).length
  const outPc = doc.acs.filter((a) => a.pc === NO_PC).length
  let kicker = 'Whole plan', title = `${doc.acs.length} Assembly · ${doc.pcs.length} Parliament seats`, swatch: string | null = null
  let figs: Array<[string, string, ('ok' | 'warn' | 'bad' | null)?]> = []
  const showAc = p.ac !== null && (!p.editing || p.pick !== 'ac')
  const showPc = !showAc && p.pc !== null && R.PR[p.pc]
  if (showAc) {
    const k = p.ac!, s = E[k]
    kicker = p.editing ? `Painting this colour · tap ${p.pick === 'village' ? 'villages' : 'mandals'}` : 'Assembly seat (AC)'
    title = `AC ${p.seatNo(k)}. ${doc.acs[k].name}`
    swatch = p.palette[k]
    figs = [
      ['Population', lakh(s.p)],
      ['vs average', `${sg(s.dev)}%`, devLevel(s.dev)],
      ['SC', `${f1(s.scp)}%`],
      ['ST', `${f1(s.stp)}%`],
      ['Reserved', resWord(s.res)],
      ['Mandals', `${s.u.length}${s.v.length ? ` + ${s.v.length} vill.` : ''}`],
      ['Parliament', doc.acs[k].pc === NO_PC ? 'none' : `PC ${doc.acs[k].pc}`],
      ['One piece', s.one ? 'Yes' : 'No', s.one ? null : 'bad'],
    ]
  } else if (showPc) {
    const no = p.pc!, st = R.PR[no]
    kicker = p.editing ? 'Painting this colour · tap ACs' : 'Parliament seat (PC)'
    title = `PC ${no}. ${doc.pcs.find((x) => x.no === no)?.name ?? ''}`
    swatch = p.pcFill(no)
    const okIn = st.acs.filter((k) => E[k].ok).length
    figs = [
      ['Population', lakh(st.p)],
      ['vs PC average', `${sg(st.dev)}%`, devLevel(st.dev)],
      ['SC', `${f1(st.scp)}%`],
      ['ST', `${f1(st.stp)}%`],
      ['Reserved', resWord(st.res)],
      ['Assembly seats', String(st.acs.length)],
      ['ACs ±10%', `${okIn} / ${st.acs.length}`, okIn === st.acs.length ? null : 'warn'],
      ['One piece', st.one ? 'Yes' : 'No', st.one ? null : 'bad'],
    ]
  } else {
    figs = [
      ['Population', lakh(R.total)],
      ['ACs ±10%', `${acOk} / ${E.length}`, acOk === E.length ? 'ok' : 'warn'],
      ['PCs ±10%', `${pcOk} / ${pcs.length}`, pcOk === pcs.length ? 'ok' : 'warn'],
      ['ST / SC ACs', `${E.filter((x) => x.res === 'ST').length} / ${E.filter((x) => x.res === 'SC').length}`],
    ]
  }
  const hint = p.editing && !showAc && !showPc
    ? (p.pick === 'ac' ? 'Tap a Parliament seat colour in the bar under the map, then tap ACs.' : 'Tap a seat colour in the bar under the map, then tap ' + (p.pick === 'village' ? 'villages.' : 'mandals.'))
    : ''
  return (
    <div className={cx('pointer-events-none rounded-2xl bg-ink-950/50 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md', p.big ? 'w-[360px] p-3.5' : 'w-[300px] p-2.5')} data-testid="live-card" data-map-overlay>
      <div className="flex items-start gap-2">
        {swatch ? <i className="mt-1 h-4 w-4 shrink-0 rounded ring-2 ring-white/70" style={{ background: swatch }} /> : null}
        <div className="min-w-0 flex-1">
          <p className={cx('text-[9.5px] font-bold uppercase tracking-[0.16em]', p.editing ? 'text-gold-300' : 'text-white/70')}>{kicker}</p>
          <p className={cx('font-display font-extrabold leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,.6)]', p.big ? 'text-[18px]' : 'text-[15px]')} data-testid="live-title">{title}</p>
        </div>
        <button onClick={p.onClose} aria-label="Hide the figures card" className="pointer-events-auto rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white"><X className="h-3.5 w-3.5" /></button>
      </div>
      {hint ? <p className="mt-1.5 rounded-lg bg-gold-500/20 px-2 py-1 text-[11px] font-semibold text-gold-300">{hint}</p> : null}
      <div className="mt-1.5 grid grid-cols-3 gap-x-2.5 gap-y-1 border-t border-white/15 pt-1.5" data-testid="live-figures">
        {figs.map(([k, v, lvl]) => (
          <div key={k} className="min-w-0">
            <p className="truncate text-[9.5px] font-semibold uppercase tracking-wide text-white/65">{k}</p>
            <p className={cx('font-display font-extrabold tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,.5)]', p.big ? 'text-[17px]' : 'text-[13.5px]', lvl ? TONE[lvl] : '')}>{v}</p>
          </div>
        ))}
      </div>
      {showAc || showPc ? (
        <p className="mt-2 border-t border-white/15 pt-1.5 text-[11px] tabular-nums text-white/85" data-testid="live-plan">
          Whole plan: <b className={acOk === E.length ? 'text-emerald-300' : 'text-amber-300'}>{acOk}/{E.length}</b> ACs and <b className={pcOk === pcs.length ? 'text-emerald-300' : 'text-amber-300'}>{pcOk}/{pcs.length}</b> PCs within ±10%{outPc ? <> · <b className="text-rose-300">{outPc} AC{outPc === 1 ? '' : 's'} in no PC</b></> : null}{R.unassigned.length ? <> · <b className="text-rose-300">{R.unassigned.length} mandal{R.unassigned.length === 1 ? '' : 's'} in no AC</b></> : null}
        </p>
      ) : null}
      {p.last && p.last.text ? (
        <div className="mt-1.5 rounded-lg bg-white/10 px-2 py-1.5 text-[11px] leading-snug" data-testid="live-last">
          <p className="truncate text-white/80">Last: {p.last.text}</p>
          {p.last.seat ? <p className="tabular-nums">{p.last.seat}: {lakh(p.last.p0)} <span className={devLevel(p.last.d0) ? TONE[devLevel(p.last.d0)!] : ''}>({sg(p.last.d0)}%)</span> → <b>{lakh(p.last.p1)}</b> <b className={devLevel(p.last.d1) ? TONE[devLevel(p.last.d1)!] : ''}>({sg(p.last.d1)}%)</b></p> : null}
        </div>
      ) : null}
      <p className="mt-1 text-[9px] text-white/50">Census 2011 · model's own figures · updates with every tap</p>
    </div>
  )
}
