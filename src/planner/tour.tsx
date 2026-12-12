import { regionBounds, villageById } from '../lib/data'
import { fmt, pct, signed } from '../lib/format'
import type { Lang } from '../theme/prefs'
import { nameIn, tr } from '../theme/i18n'
import type { TourStep } from '../shell/Tour'
import { unionBox } from '../shell/Tour'
import { devLevel } from '../shell/Status'
import type { Rollup } from './rollup'
import type { DistrictCheck } from './districts'
import { crosses } from './districts'
import { resWord } from './reservation'
import { villagesBox } from './bounds'

/** Walkthrough of a plan: whole state, one PC, its ACs one by one, then the mandals inside the first AC. */
export function plannerTour(roll: Rollup, check: DistrictCheck, pcId: string | null | undefined, lang: Lang, hooks: { showNames: () => void; showMandals: () => void }): TourStep[] {
  const t = (s: string) => tr(lang, s)
  const n = (s: string) => nameIn(lang, s)
  const pc = roll.pcs.find((p) => p.pc.id === pcId) ?? roll.pcs[0]
  const okAcs = roll.acs.filter((a) => a.t.population && devLevel(check.devOf.get(a.ac.id) ?? a.t.deviationPct) !== 'bad').length
  const withPeople = roll.acs.filter((a) => a.t.population).length
  const steps: TourStep[] = [{
    kicker: t('Whole state'),
    title: n('Telangana State'),
    caption: <>{roll.pcs.length} Parliament seats and {roll.acs.length} Assembly seats cover {fmt(roll.plan.population)} people (Census 2011). An average Assembly seat has {fmt(roll.acQuota)} people.</>,
    bounds: regionBounds,
    maxZoom: 7,
    figures: [
      { label: t('Population'), value: fmt(roll.plan.population) },
      { label: t('Parliament (PC)'), value: String(roll.pcs.length) },
      { label: t('Assembly (AC)'), value: String(roll.acs.length) },
      { label: t('Within ±10%'), value: `${okAcs} / ${withPeople}`, level: withPeople && okAcs === withPeople ? 'ok' : 'warn' },
    ],
    onEnter: hooks.showNames,
  }]
  if (!pc) return steps
  const pcBox = unionBox(pc.acs.map((a) => villagesBox(a.ids)))
  const pres = roll.pcRes.seats.get(pc.pc.id)
  steps.push({
    kicker: t('Parliament (PC)'),
    title: `PC ${pc.no}. ${n(pc.pc.name)}`,
    color: pc.pc.color,
    caption: <>{pc.acs.length} Assembly seats, {fmt(pc.t.population)} people. {pres ? <>By the rule this seat is <b className="text-white">{resWord(pres.res)}</b>.</> : null}</>,
    bounds: pcBox,
    figures: [
      { label: t('Population'), value: fmt(pc.t.population) },
      { label: t('vs average'), value: pc.t.deviationPct == null ? '—' : signed(pc.t.deviationPct), level: devLevel(pc.t.deviationPct) },
      { label: t('SC'), value: pct(pc.t.scPct) },
      { label: t('ST'), value: pct(pc.t.stPct) },
    ],
  })
  steps.push({
    kicker: t('Its Assembly seats'),
    title: `${pc.acs.length} ${t('Assembly seats')}`,
    caption: (
      <span className="flex flex-wrap gap-1">
        {pc.acs.map((a) => (
          <span key={a.ac.id} className="inline-flex items-center gap-1 rounded-md bg-glass/10 px-1.5 py-0.5 text-[12px]">
            <i className="h-2.5 w-2.5 rounded-sm" style={{ background: a.ac.color }} />{a.no}. {n(a.ac.name)}
          </span>
        ))}
      </span>
    ),
    bounds: pcBox,
    onEnter: hooks.showNames,
  })
  for (const a of pc.acs) {
    if (!a.t.population) continue
    const d = check.devOf.get(a.ac.id) ?? a.t.deviationPct
    const r = roll.acRes.seats.get(a.ac.id)
    const x = crosses(a)
    steps.push({
      kicker: t('Assembly (AC)'),
      title: `${a.no}. ${n(a.ac.name)}`,
      color: a.ac.color,
      caption: <>In {n(a.district)} district{x ? <>, and crosses into {a.districts.slice(1).map(([dn]) => n(dn)).join(', ')}</> : ''}. {r ? <>Reserved by the rule: <b className="text-white">{resWord(r.res)}</b>{r.edge ? ' (close to changing)' : ''}.</> : null}</>,
      bounds: villagesBox(a.ids),
      maxZoom: 10.5,
      figures: [
        { label: t('Population'), value: fmt(a.t.population) },
        { label: t('vs average'), value: d == null ? '—' : signed(d), level: devLevel(d) },
        { label: t('SC'), value: pct(a.t.scPct) },
        { label: t('ST'), value: pct(a.t.stPct) },
      ],
    })
  }
  const first = pc.acs.find((a) => a.t.population)
  if (first) {
    const m = new Map<string, number>()
    for (const id of first.ids) { const v = villageById.get(id); if (v) m.set(v.mandalName, (m.get(v.mandalName) ?? 0) + v.population) }
    const list = [...m].sort((a, b) => b[1] - a[1])
    steps.push({
      kicker: t('Mandals inside'),
      title: `${first.no}. ${n(first.ac.name)}: ${list.length} ${t('Mandals').toLowerCase()}`,
      color: first.ac.color,
      caption: (
        <span className="flex flex-wrap gap-1">
          {list.slice(0, 12).map(([name, p]) => <span key={name} className="rounded-md bg-glass/10 px-1.5 py-0.5 text-[12px]">{name} <span className="text-[#9babc8]">{fmt(p)}</span></span>)}
          {list.length > 12 ? <span className="text-[12px] text-[#9babc8]">+{list.length - 12} more</span> : null}
        </span>
      ),
      bounds: villagesBox(first.ids),
      maxZoom: 11.5,
      onEnter: hooks.showMandals,
    })
  }
  return steps
}
