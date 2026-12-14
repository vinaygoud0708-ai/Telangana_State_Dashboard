import type { ReactNode } from 'react'
import { cx } from '../lib/format'
import { usePrefs } from '../theme/prefs'
import type { Level } from './Status'
import { StatusBadge } from './Status'
import { BrandMark } from './SiteBar'

export interface BigCard { label: string; value: string; sub?: ReactNode; accent: string; level?: Level | null }

/** 3 or 4 big number cards for presentation mode. */
export function PresentCards({ cards, className, column }: { cards: BigCard[]; className?: string; column?: boolean }) {
  return (
    <div className={cx('pointer-events-auto gap-2', column ? 'flex w-[230px] flex-col' : 'grid grid-cols-2 sm:flex sm:flex-wrap', className)} data-testid="present-cards">
      {cards.map((c) => (
        <div key={c.label} className="relative min-w-0 overflow-hidden rounded-2xl bg-[#071022]/90 px-3 py-2 sm:min-w-[150px] sm:px-4 sm:py-2.5 text-white shadow-2xl ring-1 ring-glass/15 backdrop-blur-md">
          <span className="absolute inset-x-0 top-0 h-1" style={{ background: c.accent }} />
          <p className="text-[11.5px] font-semibold text-[#b3bfd6]">{c.label}</p>
          <p className="flex items-center gap-2 font-display text-[19px] font-extrabold leading-7 tabular-nums sm:text-[30px] sm:leading-8">{c.value}{c.level ? <StatusBadge level={c.level} size="md" /> : null}</p>
          {c.sub ? <p className="hidden text-[11px] text-[#9babc8] sm:block">{c.sub}</p> : null}
        </div>
      ))}
    </div>
  )
}

/** Clean title bar for presentation mode: brand, title and a short line. */
export function PresentTitle({ title, sub, warn, style }: { title: ReactNode; sub?: ReactNode; warn?: ReactNode; style?: React.CSSProperties }) {
  const { brand } = usePrefs()
  return (
    <div className="pointer-events-auto flex min-w-0 items-center gap-3 rounded-2xl bg-[#071022]/92 px-3.5 py-2.5 text-white shadow-2xl ring-1 ring-glass/15 backdrop-blur-md" style={style} data-testid="present-title">
      <BrandMark size={36} />
      <div className="min-w-0">
        <p className="truncate text-[11px] font-semibold text-[#f2d27a]">{brand.name}</p>
        <p className="truncate font-display text-[20px] font-extrabold leading-tight sm:text-[22px]">{title}</p>
        {sub ? <p className="truncate text-[11.5px] text-[#b3bfd6]">{sub}</p> : null}
        {warn ? <p className="text-[10.5px] font-bold text-[#fda4af]">{warn}</p> : null}
      </div>
    </div>
  )
}
