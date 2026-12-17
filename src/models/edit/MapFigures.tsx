import { fmt } from '../../lib/format'
import { devLevel } from '../../shell/Status'
import type { Doc, Result } from './state'
import { NO_PC, resWord } from './state'

/** a seat changed by the last click or stroke: its population and distance from the average, before and after */
export interface Changed { label: string; color: string; p0: number; p1: number; d0: number; d1: number }
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}`
const TONE = { ok: '#34d399', warn: '#fbbf24', bad: '#f87171' } as const
const tone = (d: number) => TONE[devLevel(d) ?? 'ok']

/**
 * Figures on the map while editing, so nobody has to look away from the map: the seat being edited (population, how far
 * from the average seat with the ±10% band drawn, SC, ST, reservation, mandals, its Parliament seat) and what the last
 * click changed, seat by seat, before → after. Updated with every click. Readable on the dark map and in full screen.
 */
export function MapFigures(p: {
  doc: Doc; R: Result; seatNo: (k: number) => number; palette: string[]; pcFill: (no: number) => string
  /** 'ac': a PC is being edited (whole ACs move); otherwise an AC */
  pick: 'ac' | 'mandal' | 'village'; ac: number | null; pc: number | null
  changed: Changed[]; big: boolean
  /** the AC's own quota (the district's average seat in district plans), the allowed distance from it (%), and its name */
  acQuota: number; tol: number; quotaWord: string
}) {
  const { doc, R } = p
  const E = R.E
  const avgOf = (xs: Array<{ p: number; dev: number }>) => { const x = xs.find((y) => y.p > 0 && y.dev > -100); return x ? x.p / (1 + x.dev / 100) : 0 }
  let head: { kicker: string; title: string; color: string; pop: number; dev: number; avg: number; rows: Array<[string, string, string?]> } | null = null
  if (p.pick === 'ac' && p.pc !== null && p.pc !== NO_PC && R.PR[p.pc]) {
    const st = R.PR[p.pc], ks = st.acs
    const sc = ks.reduce((a, k) => a + E[k].sc, 0), stt = ks.reduce((a, k) => a + E[k].st, 0)
    head = {
      kicker: 'Parliament seat (PC) being edited', title: `PC ${p.pc}. ${doc.pcs.find((x) => x.no === p.pc)?.name ?? ''}${st.res !== 'GEN' ? ` (${st.res})` : ''}`,
      color: p.pcFill(p.pc), pop: st.p, dev: st.dev, avg: avgOf(Object.values(R.PR)),
      rows: [['SC', `${f1(st.scp)}%`, fmt(sc)], ['ST', `${f1(st.stp)}%`, fmt(stt)], ['ACs', String(ks.length)], ['Reserved', resWord(st.res)], ['One piece', st.one ? 'Yes' : 'No']],
    }
  } else if (p.pick !== 'ac' && p.ac !== null && p.ac >= 0 && E[p.ac]) {
    const k = p.ac, s = E[k], pc = doc.acs[k].pc, ps = pc !== NO_PC ? R.PR[pc] : null
    head = {
      kicker: 'Assembly seat (AC) being edited', title: `AC ${p.seatNo(k)}. ${doc.acs[k].name}${s.res !== 'GEN' ? ` (${s.res})` : ''}`,
      color: p.palette[k], pop: s.p, dev: s.dev, avg: p.acQuota,
      rows: [['SC', `${f1(s.scp)}%`, fmt(s.sc)], ['ST', `${f1(s.stp)}%`, fmt(s.st)], ['Mandals', `${s.u.length}${s.v.length ? ` + ${s.v.length} villages` : ''}`, `${Object.keys(s.ds).length} district${Object.keys(s.ds).length === 1 ? '' : 's'}`], ['Reserved', resWord(s.res)],
        ['PC', ps ? `PC ${pc}` : 'none', ps ? `${fmt(ps.p)} · ${sg(ps.dev)}%` : undefined]],
    }
  }
  if (!head && !p.changed.length) return null
  const big = p.big
  const t = p.tol || 10, span = Math.max(20, t * 2)
  const lo = head ? head.avg * (1 - t / 100) : 0, hi = head ? head.avg * (1 + t / 100) : 0
  // the band from -2×tol to +2×tol around the quota; the middle half is the allowed range
  const pos = head ? Math.max(0, Math.min(100, ((head.dev + span) / (2 * span)) * 100)) : 0
  const word = p.pick === 'ac' ? 'Average PC' : p.quotaWord
  return (
    <div className={`pointer-events-none absolute left-3 top-14 z-10 rounded-xl text-white shadow-lift ring-1 ring-white/15 ${big ? 'w-[360px] p-4' : 'w-[290px] p-3'}`} style={{ background: 'rgba(9, 14, 26, 0.94)' }} data-testid="map-figures">
      {head ? (
        <>
          <p className={`font-semibold uppercase tracking-wide text-white/55 ${big ? 'text-[11px]' : 'text-[10px]'}`}>{head.kicker}</p>
          <p className={`mt-0.5 flex items-center gap-2 font-display font-extrabold leading-tight ${big ? 'text-[19px]' : 'text-[15px]'}`}><i className="h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-white/40" style={{ background: head.color }} /><span className="truncate">{head.title}</span></p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className={`font-display font-extrabold tabular-nums leading-none ${big ? 'text-[30px]' : 'text-[25px]'}`} data-testid="map-figures-pop">{fmt(head.pop)}</p>
            <p className={`font-bold tabular-nums ${big ? 'text-[18px]' : 'text-[15px]'}`} style={{ color: tone(head.dev) }}>{sg(head.dev)}%</p>
          </div>
          <div className="relative mt-2 h-2 rounded-full bg-white/10" title={`The green part is within ±${t}% of the ${word.toLowerCase()}`}>
            <div className="absolute inset-y-0 rounded-full bg-emerald-400/35" style={{ left: `${((span - t) / (2 * span)) * 100}%`, right: `${((span - t) / (2 * span)) * 100}%` }} />
            <div className="absolute -top-1 h-4 w-1 -translate-x-1/2 rounded bg-white" style={{ left: `${pos}%` }} />
          </div>
          <p className={`mt-1 tabular-nums text-white/55 ${big ? 'text-[11.5px]' : 'text-[10.5px]'}`}>{word} {fmt(Math.round(head.avg))} · within ±{t}%: {fmt(Math.round(lo))} – {fmt(Math.round(hi))}</p>
          <div className="mt-2 grid grid-cols-3 gap-1">
            {head.rows.slice(0, 3).map(([k, v, sub]) => (
              <div key={k} className="rounded-md bg-white/[0.07] px-2 py-1">
                <p className={`text-white/55 ${big ? 'text-[11px]' : 'text-[10px]'}`}>{k}</p>
                <p className={`font-bold tabular-nums leading-tight ${big ? 'text-[16px]' : 'text-[13.5px]'}`}>{v}</p>
                {sub ? <p className={`truncate tabular-nums text-white/50 ${big ? 'text-[11px]' : 'text-[10px]'}`}>{sub}</p> : null}
              </div>
            ))}
          </div>
          <p className={`mt-1.5 text-white/75 ${big ? 'text-[13px]' : 'text-[11.5px]'}`}>
            {head.rows.slice(3).map(([k, v, sub]) => <span key={k} className="mr-3 inline-block"><span className="text-white/50">{k} </span><b className="tabular-nums text-white">{v}</b>{sub ? <span className="tabular-nums text-white/55"> · {sub}</span> : null}</span>)}
          </p>
        </>
      ) : null}
      {p.changed.length ? (
        <div className={head ? 'mt-2.5 border-t border-white/15 pt-2' : ''} data-testid="map-figures-changed">
          <p className={`font-semibold uppercase tracking-wide text-white/55 ${big ? 'text-[11px]' : 'text-[10px]'}`}>Last change</p>
          {p.changed.slice(0, 3).map((c) => (
            <p key={c.label} className={`mt-1 flex items-center gap-2 tabular-nums ${big ? 'text-[13.5px]' : 'text-[12px]'}`}>
              <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.color }} />
              <span className="min-w-0 flex-1 truncate font-semibold">{c.label}</span>
              <span className="text-white/60">{fmt(c.p0)}</span><span className="text-white/40">→</span>
              <span className="font-bold">{fmt(c.p1)}</span>
              <span className="w-12 text-right text-[11px] font-bold" style={{ color: tone(c.d1) }}>{sg(c.d1)}%</span>
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}
