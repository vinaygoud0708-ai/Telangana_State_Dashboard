import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { cx } from '../lib/format'
import { useT } from '../theme/i18n'

export type Level = 'ok' | 'warn' | 'bad'

/** ±10% rule: green within 8%, amber from 8% to 10% (close to the limit), red beyond 10%. */
export const devLevel = (d: number | null | undefined, band = 10): Level | null =>
  d == null || !Number.isFinite(d) ? null : Math.abs(d) <= band * 0.8 ? 'ok' : Math.abs(d) <= band ? 'warn' : 'bad'

const ICON = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle }
const TONE = {
  ok: 'bg-emerald-600 text-white',
  warn: 'bg-amber-400 text-[#2a1a00]',
  bad: 'bg-rose-600 text-white',
}

/** One status: green tick, amber warning or red cross, with an optional short word. Hover gives the reason. */
export function StatusBadge({ level, children, title, size = 'sm' }: { level: Level; children?: ReactNode; title?: string; size?: 'sm' | 'md' }) {
  const Icon = ICON[level]
  return (
    <span title={title} aria-label={title} data-status={level}
      className={cx('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-bold', TONE[level],
        children ? (size === 'md' ? 'px-2 py-0.5 text-[11.5px]' : 'px-1.5 py-px text-[10px]') : 'p-[2px]')}>
      <Icon className={size === 'md' ? 'h-3.5 w-3.5' : 'h-3 w-3'} strokeWidth={2.6} />
      {children}
    </span>
  )
}

/** The three checks of a seat side by side: population (±10%), district line, reservation margin. */
export function SeatStatus({ dev, crosses, resEdge, devTitle, crossTitle, resTitle }: {
  dev: number | null; crosses: boolean | null; resEdge: boolean | null; devTitle?: string; crossTitle?: string; resTitle?: string
}) {
  const t = useT()
  const d = devLevel(dev)
  return (
    <span className="inline-flex items-center gap-0.5" data-testid="seat-status">
      {d ? <StatusBadge level={d} title={devTitle ?? `${t(d === 'bad' ? 'Outside ±10%' : d === 'warn' ? 'Watch: close to the limit' : 'Within ±10%')}${dev != null ? ` (${dev > 0 ? '+' : ''}${dev.toFixed(1)}%)` : ''}`}>±</StatusBadge> : null}
      {crosses != null ? <StatusBadge level={crosses ? 'bad' : 'ok'} title={crossTitle ?? t(crosses ? 'Crosses a district line' : 'Inside one district')}>D</StatusBadge> : null}
      {resEdge != null ? <StatusBadge level={resEdge ? 'warn' : 'ok'} title={resTitle ?? (resEdge ? 'Reservation could change: within 1 point of the next seat' : 'Reservation by rule is settled')}>R</StatusBadge> : null}
    </span>
  )
}

/** Small key for the three letters. */
export function StatusKey() {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-ink-500">
      <span className="inline-flex items-center gap-1"><StatusBadge level="ok">±</StatusBadge>population within ±10% of the average</span>
      <span className="inline-flex items-center gap-1"><StatusBadge level="ok">D</StatusBadge>inside one district</span>
      <span className="inline-flex items-center gap-1"><StatusBadge level="ok">R</StatusBadge>reservation settled</span>
      <span className="inline-flex items-center gap-1"><StatusBadge level="ok" /> fine <StatusBadge level="warn" /> watch <StatusBadge level="bad" /> fix</span>
    </span>
  )
}

/** A big check tile used in the seat-check summary and presentation mode. */
export function CheckTile({ level, value, label, sub }: { level: Level; value: ReactNode; label: string; sub?: ReactNode }) {
  const Icon = ICON[level]
  return (
    <div className={cx('flex min-w-0 items-center gap-3 rounded-2xl px-3.5 py-3 ring-1',
      level === 'ok' ? 'bg-emerald-50 ring-emerald-200' : level === 'warn' ? 'bg-amber-50 ring-amber-200' : 'bg-rose-50 ring-rose-200')}>
      <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', TONE[level])}><Icon className="h-5 w-5" strokeWidth={2.4} /></span>
      <div className="min-w-0">
        <p className="font-display text-[22px] font-extrabold leading-6 tabular-nums text-ink-950">{value}</p>
        <p className="truncate text-[12px] font-semibold text-ink-700">{label}</p>
        {sub ? <p className="text-[10.5px] text-ink-500">{sub}</p> : null}
      </div>
    </div>
  )
}
