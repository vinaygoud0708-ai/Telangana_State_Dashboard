import { BadgeCheck, Building2, Users, UserCheck, Vote, Mountain } from 'lucide-react'
import type { ReactNode } from 'react'
import { fmt, pct } from '../lib/format'
import { useT } from '../theme/i18n'

export interface Kpis {
  scopeLabel: string
  population: number
  sc: number
  scPct: number
  st: number
  stPct: number
  electors: number
  electorsEstimated: boolean
  votes: number
  turnout: number | null
  urbanPct: number
  urban: number
}

function Kpi({ icon, label, value, sub, accent }: { icon: ReactNode; label: string; value: string; sub: ReactNode; accent: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-100 bg-white px-4 py-3 shadow-card">
      <div className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: accent }} />
      <div className="flex items-center justify-between">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-400">{label}</p>
        <span className="text-ink-300">{icon}</span>
      </div>
      <p className="mt-1.5 font-display text-[24px] font-extrabold leading-7 tracking-tight text-ink-950 tabular-nums">{value}</p>
      <p className="mt-0.5 text-[11.5px] text-ink-500">{sub}</p>
    </div>
  )
}

export function KpiStrip({ k }: { k: Kpis }) {
  const t = useT()
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold text-ink-500">
        {t('Showing')}: <span className="text-ink-900">{k.scopeLabel}</span>
      </p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Users className="h-4 w-4" />} label={t('Total population')} value={fmt(k.population)} sub={t('Census 2011')} accent="#3d67e6" />
        <Kpi icon={<UserCheck className="h-4 w-4" />} label={t('SC population')} value={fmt(k.sc)} sub={`${pct(k.scPct)} ${t("of population")}`} accent="#7aa2ff" />
        <Kpi icon={<Mountain className="h-4 w-4" />} label={t('ST population')} value={fmt(k.st)} sub={`${pct(k.stPct)} ${t('of population')}`} accent="#10b981" />
        <Kpi
          icon={<Vote className="h-4 w-4" />}
          label={t('2023 Assembly electors')}
          value={fmt(k.electors)}
          sub={k.electorsEstimated ? 'Estimate: share of AC totals' : 'ECI 2023 official'}
          accent="#d6a93b"
        />
        <Kpi
          icon={<BadgeCheck className="h-4 w-4" />}
          label={t('Votes polled 2023')}
          value={fmt(k.votes)}
          sub={k.electorsEstimated ? 'Estimate: share of AC totals' : `Turnout ${pct(k.turnout, 2)}`}
          accent="#be123c"
        />
        <Kpi icon={<Building2 className="h-4 w-4" />} label={t('Urban share')} value={pct(k.urbanPct)} sub={`${fmt(k.urban)} in towns`} accent="#7c3aed" />
      </div>
    </div>
  )
}
