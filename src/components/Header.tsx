import { Download, ExternalLink, Landmark, Layers, PenTool, ShieldCheck, FileSearch } from 'lucide-react'
import { data } from '../lib/data'
import { fmt } from '../lib/format'
import { useT } from '../theme/i18n'

export function Header({ onExport, issueCount, onAudit }: { onExport: () => void; issueCount: number; onAudit: () => void }) {
  const t = useT()
  return (
    <header className="relative overflow-hidden bg-ink-950 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_-40%,rgba(214,169,59,0.35),transparent_45%),radial-gradient(circle_at_90%_120%,rgba(20,184,166,0.18),transparent_40%)]" />
      <div className="relative mx-auto flex max-w-[1760px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gold-500/15 ring-1 ring-gold-500/40">
            <Landmark className="h-5 w-5 text-gold-300" />
          </div>
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-gold-300">{t("Telangana · Census 2011 on today's map")}</p>
            <h1 className="font-display text-[19px] font-extrabold leading-tight tracking-tight sm:text-[22px]">{t('Telangana State — 33 Districts, {m} Mandals, 119 Assembly Constituencies', { m: data.region.mandalCount })}</h1>
            <p className="mt-0.5 hidden text-[12px] text-ink-300 sm:block">
              {t('Census 2011 baseline · {p} people · {v} villages & urban areas · ECI 2023 · SSR-2025', { p: fmt(data.region.population), v: fmt(data.villages.length) })}
            </p>
          </div>
        </div>
        <div className="-mx-4 flex w-[calc(100%+2rem)] items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&>*]:shrink-0 [&>*]:whitespace-nowrap">
          <a href="#/planner" target="_blank" rel="noopener" title="Opens the Delimitation Scenario Planner in a new tab" className="flex items-center gap-2 rounded-xl bg-teal-500 px-3 py-2 text-[12px] font-bold text-white shadow-lift transition hover:bg-teal-400" data-testid="open-planner">
            <PenTool className="h-4 w-4" />
            {t('Delimitation Scenario Planner')}
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
          <a href="#/models" target="_blank" rel="noopener" title="Finished plans from the imported analysis and the Adilabad seat-drawing tool (opens in a new tab)" className="flex items-center gap-2 rounded-xl bg-glass/10 px-3 py-2 text-[12px] font-bold text-white ring-1 ring-gold-400/60 transition hover:bg-glass/15" data-testid="open-models">
            <Layers className="h-4 w-4 text-gold-300" />
            {t('Mapping models')}
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
          <a href="#/planner/reverse" target="_blank" rel="noopener" title="Upload an Excel, PDF or photo of a list of mandals or villages and see it on the map (opens in a new tab)" className="flex items-center gap-2 rounded-xl bg-glass/10 px-3 py-2 text-[12px] font-bold text-white ring-1 ring-teal-400/60 transition hover:bg-glass/15" data-testid="open-reverse">
            <FileSearch className="h-4 w-4 text-teal-300" />
            {t('Reverse mapping')}
            <ExternalLink className="h-3.5 w-3.5 opacity-80" />
          </a>
          <button onClick={onAudit} className="flex items-center gap-2 rounded-xl bg-glass/5 px-3 py-2 text-[12px] font-semibold text-ink-100 ring-1 ring-glass/15 transition hover:bg-glass/10">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            {t('Verified data · {n} audit notes', { n: issueCount })}
          </button>
          <button onClick={onExport} className="flex items-center gap-2 rounded-xl bg-gold-500 px-3 py-2 text-[12px] font-bold text-ink-950 shadow-lift transition hover:bg-gold-400">
            <Download className="h-4 w-4" />
            {t('Export CSV')}
          </button>
        </div>
      </div>
    </header>
  )
}
