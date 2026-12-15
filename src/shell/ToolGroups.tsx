import type { ReactNode } from 'react'
import { ClipboardCheck, Hammer, Presentation } from 'lucide-react'
import { cx } from '../lib/format'
import { useT } from '../theme/i18n'

export type Group = 'build' | 'check' | 'present'
const GROUPS: Array<[Group, string, typeof Hammer, string]> = [
  ['build', 'Build', Hammer, 'Draw and change seats, and keep your work'],
  ['check', 'Check', ClipboardCheck, 'Test the plan: population limits, districts, reservation'],
  ['present', 'Present', Presentation, 'Show the plan to clients: full screen, walkthrough, PDF'],
]

/** Build / Check / Present tabs: one group of tools shows at a time, with a line saying what the group is for. */
export function ToolTabs({ value, onChange, children, className, compact }: { value: Group; onChange: (g: Group) => void; children: ReactNode; className?: string; compact?: boolean }) {
  const t = useT()
  const cur = GROUPS.find((g) => g[0] === value)!
  return (
    <div className={cx('min-w-0', compact && 'flex flex-wrap items-center gap-x-2 gap-y-1.5', className)} data-testid="tool-groups">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <div className="flex gap-0.5 rounded-xl bg-glass/5 p-0.5 ring-1 ring-glass/10" role="tablist" aria-label="Tool groups">
          {GROUPS.map(([id, label, Icon]) => (
            <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)} data-testid={`group-${id}`}
              className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-extrabold transition',
                value === id ? (id === 'build' ? 'bg-[#3d67e6] text-white' : id === 'check' ? 'bg-[#10b981] text-[#04170f]' : 'bg-[#f2b632] text-[#1a1204]') : 'text-[#b3bfd6] hover:bg-glass/10 hover:text-white')}>
              <Icon className="h-4 w-4" />{t(label)}
            </button>
          ))}
        </div>
        {compact ? null : <p className="hidden text-[11.5px] text-[#9babc8] md:block">{t(cur[3])}</p>}
      </div>
      <div className={cx('-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible', compact ? 'max-w-full' : 'mt-2')} role="tabpanel">{children}</div>
    </div>
  )
}

/** A tool button with a short line underneath saying what it does (line hidden on phones; it is also the tooltip). */
export function ToolButton({ icon, label, hint, onClick, href, disabled, tone = 'plain', testid, pressed, newTab, compact }: {
  icon: ReactNode; label: ReactNode; hint: string; onClick?: () => void; href?: string; disabled?: boolean
  tone?: 'plain' | 'blue' | 'green' | 'gold' | 'teal'; testid?: string; pressed?: boolean; newTab?: boolean
  /** one line, no hint underneath (the hint stays as the tooltip) */
  compact?: boolean
}) {
  const t = useT()
  if (typeof label === 'string') label = t(label)
  const cls = cx(
    'group flex shrink-0 items-start gap-2 rounded-xl px-2.5 py-1.5 text-left ring-1 transition disabled:cursor-not-allowed disabled:opacity-40 sm:max-w-[230px]',
    compact && '!items-center !rounded-lg !py-1',
    tone === 'gold' ? 'bg-[#f2b632] text-[#1a1204] ring-[#f2b632] hover:bg-[#f6c654]'
      : tone === 'blue' ? 'bg-[#3d67e6] text-white ring-[#3d67e6] hover:bg-[#4f77ee]'
      : tone === 'green' ? 'bg-[#10b981] text-[#04170f] ring-[#10b981] hover:bg-[#34d399]'
      : tone === 'teal' ? 'bg-[#0f766e] text-white ring-[#0f766e] hover:bg-[#0d9488]'
      : pressed ? 'bg-glass/15 text-white ring-[#f2b632]' : 'bg-glass/5 text-[#eef2fa] ring-glass/15 hover:bg-glass/10',
  )
  const body = (
    <>
      <span className="mt-0.5 shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <span className="min-w-0">
        <span className="block whitespace-nowrap text-[12.5px] font-bold leading-5">{label}</span>
        {compact ? null : <span className={cx('hidden text-[10.5px] leading-[13px] sm:block', tone === 'plain' ? 'text-[#9babc8]' : 'opacity-95')}>{hint}</span>}
      </span>
    </>
  )
  if (href) return <a href={href} title={hint} className={cls} data-testid={testid} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}>{body}</a>
  return <button type="button" onClick={onClick} disabled={disabled} title={hint} aria-pressed={pressed} className={cls} data-testid={testid}>{body}</button>
}
