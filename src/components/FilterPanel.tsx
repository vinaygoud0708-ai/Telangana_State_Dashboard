import { useMemo, useState } from 'react'
import { Check, Download, Eraser, Layers, Minus, Plus, Search, X } from 'lucide-react'
import type { LayerKey, LayerVisibility, MixedTab, SelectionMode, Village, Workspace } from '../types'
import { acColors, coveredBy, data, mandalById, mandalParts, partsOn, pcAcs, unitKey, unitLabel, unitPopulation, wsMandalName } from '../lib/data'
import { cx, fmt } from '../lib/format'
import { useT } from '../theme/i18n'
import { Badge, Card, SectionLabel, Segmented } from './ui'

const LIMIT = 300

interface Props {
  district: string
  acId: string
  mandalId: string
  onDistrict: (v: string) => void
  onAc: (v: string) => void
  onMandal: (v: string) => void
  mode: SelectionMode
  onMode: (m: SelectionMode) => void
  mixedTab: MixedTab
  onMixedTab: (t: MixedTab) => void
  ws: Workspace
  wsIds: Set<string>
  onToggleMandal: (id: string) => void
  onTogglePart: (id: string) => void
  onToggleVillage: (id: string) => void
  onSelectMandals: (ids: string[]) => void
  onClear: () => void
  onToggleUnit: (key: string) => void
  onSelectUnits: (keys: string[]) => void
  onRemoveUnits: (keys: string[]) => void
  layers: LayerVisibility
  onLayer: (k: LayerKey, v: boolean) => void
  exportLabel: string
  onExport: () => void
}

const layerLabels: Array<{ key: LayerKey; label: string }> = [
  { key: 'mandals', label: 'Mandal boundaries' },
  { key: 'villages', label: 'Village boundaries' },
  { key: 'acBorders', label: 'AC borders' },
  { key: 'districtBoundary', label: 'District boundary' },
  { key: 'labels', label: 'Labels' },
]

const geoLayerLabels: Array<{ key: LayerKey; label: string; swatch: string }> = [
  { key: 'highways', label: 'Highways (NH / SH)', swatch: '#f59e0b' },
  { key: 'roads', label: 'Other roads', swatch: '#cbd5e1' },
  { key: 'forest', label: 'Forests & reserves', swatch: '#2f855a' },
  { key: 'rivers', label: 'Rivers & canals', swatch: '#2563eb' },
  { key: 'lakes', label: 'Lakes & tanks', swatch: '#60a5fa' },
]

const selectCls = 'w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-[12.5px] font-medium text-ink-800 shadow-sm focus:border-ink-400 focus:outline-none'

type QuickTab = 'ac' | 'pc' | 'd'
interface QuickRow { key: string; label: string; sub: string; color?: string; pop: number }
const unitPop = new Map<string, number>()
const popOf = (key: string) => {
  let n = unitPop.get(key)
  if (n === undefined) { n = unitPopulation(key); unitPop.set(key, n) }
  return n
}

export function FilterPanel(p: Props) {
  const t = useT()
  const [query, setQuery] = useState('')
  const [qTab, setQTab] = useState<QuickTab>('ac')
  const [qQuery, setQQuery] = useState('')
  const units = new Set(p.ws.units)
  const qq = qQuery.trim().toLowerCase()
  const quickRows = useMemo((): QuickRow[] => {
    let rows: QuickRow[]
    if (qTab === 'ac') {
      rows = [...data.constituencies].sort((a, b) => a.no - b.no)
        .filter((c) => p.district === 'all' || c.districts.includes(p.district))
        .map((c) => ({ key: unitKey('ac', c.id), label: `${c.no}. ${c.name}`, sub: `${c.parliamentConstituency} PC · ${c.districts.join(', ')}`, color: acColors[c.id], pop: c.populationReliable ? c.population : -1 }))
    } else if (qTab === 'pc') {
      rows = [...pcAcs.entries()].map(([pc, acs]) => ({ key: unitKey('pc', pc), label: pc, sub: `ACs ${acs.map((c) => c.no).join(', ')}`, pop: popOf(unitKey('pc', pc)) }))
    } else {
      rows = data.districts.map((d) => ({ key: unitKey('d', d.name), label: d.name, sub: `${d.mandalCount} mandals · ${d.acIds.length} ACs touch it`, pop: d.population }))
    }
    if (!qq) return rows
    const byName = rows.filter((r) => r.label.toLowerCase().includes(qq))
    return [...byName, ...rows.filter((r) => !byName.includes(r) && r.sub.toLowerCase().includes(qq))]
  }, [qTab, qq, p.district])
  const shownOn = quickRows.filter((r) => units.has(r.key)).length
  const acs = data.constituencies.filter((c) => p.district === 'all' || c.districts.includes(p.district))
  const mandalOptions = data.mandals.filter(
    (m) => (p.district === 'all' || m.district === p.district) && (p.acId === 'all' || m.acIds.includes(p.acId)),
  )
  const showMandalList = p.mode === 'mandal' || (p.mode === 'mixed' && p.mixedTab === 'mandals')
  const selectedM = new Set(p.ws.mandals)
  const excluded = new Set(p.ws.excluded)
  const extra = new Set(p.ws.extra)
  const q = query.trim().toLowerCase()

  const mandalList = useMemo(
    () => mandalOptions.filter((m) => !q || m.name.toLowerCase().includes(q) || m.acName.toLowerCase().includes(q)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.district, p.acId, q],
  )
  const villageList = useMemo(() => {
    const out: Village[] = []
    for (const v of data.villages) {
      if (p.district !== 'all' && v.district !== p.district) continue
      if (p.acId !== 'all' && v.acId !== p.acId) continue
      if (p.mandalId !== 'all' && v.mandalId !== p.mandalId) continue
      if (q && !v.name.toLowerCase().includes(q) && !v.mandalName.toLowerCase().includes(q) && !(v.censusCode ?? v.id).includes(q)) continue
      out.push(v)
    }
    return out.sort((a, b) => a.mandalName.localeCompare(b.mandalName) || a.name.localeCompare(b.name))
  }, [p.district, p.acId, p.mandalId, q])

  const wsMandalVillages = p.ws.mandals.reduce((s, id) => s + (mandalById.get(id)?.villageCount ?? 0), 0)

  return (
    <Card className="flex flex-col gap-4 p-4">
      <div>
        <SectionLabel>{t('Scope & filters')}</SectionLabel>
        <div className="mt-2 space-y-2">
          <select className={selectCls} value={p.district} onChange={(e) => p.onDistrict(e.target.value)} aria-label="District">
            <option value="all">All {data.districts.length} districts</option>
            {data.districts.map((d) => (
              <option key={d.name} value={d.name}>{d.name}</option>
            ))}
          </select>
          <select className={selectCls} value={p.acId} onChange={(e) => p.onAc(e.target.value)} aria-label="Assembly segment">
            <option value="all">All assembly segments ({acs.length})</option>
            {acs.map((c) => (
              <option key={c.id} value={c.id}>{c.no}. {c.name}</option>
            ))}
          </select>
          <select className={selectCls} value={p.mandalId} onChange={(e) => p.onMandal(e.target.value)} aria-label="Mandal">
            <option value="all">All mandals ({mandalOptions.length})</option>
            {mandalOptions.map((m) => (
              <option key={m.id} value={m.id}>{m.name}{p.district === 'all' ? ` (${m.district})` : ''}{m.split ? ' • split' : ''}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <SectionLabel>{t('Quick select · whole areas')}</SectionLabel>
        <p className="mt-0.5 text-[10.5px] leading-4 text-ink-400">Tick any number of constituencies or districts. They add up with mandals and villages in the workspace below.</p>
        <div className="mt-2">
          <Segmented
            size="sm"
            value={qTab}
            onChange={(v) => { setQTab(v); setQQuery('') }}
            options={[
              { value: 'ac', label: `Assembly (${p.ws.units.filter((u) => u.startsWith('ac:')).length})`, title: 'Assembly constituencies' },
              { value: 'pc', label: `Parliament (${p.ws.units.filter((u) => u.startsWith('pc:')).length})`, title: 'Parliamentary constituencies' },
              { value: 'd', label: `District (${p.ws.units.filter((u) => u.startsWith('d:')).length})`, title: 'Districts' },
            ]}
          />
        </div>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-400" />
          <input value={qQuery} onChange={(e) => setQQuery(e.target.value)} placeholder={qTab === 'ac' ? 'Search AC name, number or PC' : qTab === 'pc' ? 'Search parliamentary constituency' : 'Search district'} aria-label={qTab === 'ac' ? 'Search assembly constituencies' : qTab === 'pc' ? 'Search parliamentary constituencies' : 'Search districts'} className="w-full rounded-xl border border-ink-200 bg-white py-2 pl-8 pr-3 text-[12.5px] placeholder:text-ink-400 focus:border-ink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/70" />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px]">
          <span className="text-ink-400">{quickRows.length} shown · {shownOn} ticked</span>
          <span className="flex gap-3">
            <button onClick={() => p.onSelectUnits(quickRows.map((r) => r.key))} className="font-semibold text-teal-500 hover:underline">Tick all shown</button>
            <button onClick={() => p.onRemoveUnits(quickRows.map((r) => r.key))} disabled={!shownOn} className="font-semibold text-ink-500 hover:text-rose-600 disabled:opacity-40">Untick shown</button>
          </span>
        </div>
        <ul className="mt-1 max-h-60 space-y-0.5 overflow-y-auto rounded-xl border border-ink-100 p-1" data-testid="quick-list">
          {quickRows.map((r) => {
            const on = units.has(r.key)
            return (
              <li key={r.key}>
                <button onClick={() => p.onToggleUnit(r.key)} className={cx('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition', on ? 'bg-gold-500/15' : 'hover:bg-ink-50')}>
                  <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-gold-500 bg-gold-500 text-ink-950' : 'border-ink-300 bg-white')}>
                    {on ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-800">
                      {r.color ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: r.color }} /> : null}
                      <span className="truncate">{r.label}</span>
                    </span>
                    <span className="block truncate text-[10.5px] text-ink-400">{r.sub}</span>
                  </span>
                  <span className={cx('text-[11px] font-semibold tabular-nums', r.pop >= 0 ? 'text-ink-500' : 'text-ink-300')} title={r.pop < 0 ? '2011 population not exact for this city AC' : '2011 population'}>{r.pop >= 0 ? fmt(r.pop) : 'city AC'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div>
        <SectionLabel>Selection granularity</SectionLabel>
        <div className="mt-2">
          <Segmented
            value={p.mode}
            onChange={p.onMode}
            options={[
              { value: 'mandal', label: 'Mandal', title: 'Pick whole mandals only' },
              { value: 'village', label: 'Village', title: 'Pick individual villages only' },
              { value: 'mixed', label: 'Mixed', title: 'Whole mandals plus extra villages' },
            ]}
          />
        </div>
        <div className="mt-1.5">
          <Segmented
            size="sm"
            value={p.mode}
            onChange={p.onMode}
            options={[
              { value: 'ac', label: 'Map: click ACs', title: 'Click assembly constituencies on the map' },
              { value: 'pc', label: 'PCs', title: 'Click the map to pick whole parliamentary constituencies' },
              { value: 'district', label: 'Districts', title: 'Click districts on the map' },
            ]}
          />
        </div>
        {p.mode === 'mixed' ? (
          <div className="mt-2">
            <Segmented
              size="sm"
              value={p.mixedTab}
              onChange={p.onMixedTab}
              options={[
                { value: 'mandals', label: `Pick whole mandals (${p.ws.mandals.length})` },
                { value: 'villages', label: `Add villages (${p.ws.extra.length})` },
              ]}
            />
          </div>
        ) : null}
      </div>

      <div className="rounded-xl border border-gold-500/30 bg-gold-500/[0.06] p-3">
        <div className="flex items-center justify-between">
          <SectionLabel className="text-gold-700">Workspace</SectionLabel>
          <button onClick={p.onClear} disabled={!p.wsIds.size && !p.ws.mandals.length && !p.ws.units.length} className="flex items-center gap-1 text-[11px] font-semibold text-ink-500 hover:text-rose-600 disabled:opacity-40">
            <Eraser className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
        <p className="mt-1 font-display text-[20px] font-extrabold text-ink-950 tabular-nums">{fmt(p.wsIds.size)} <span className="text-[12px] font-semibold text-ink-500">unique villages</span></p>
        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
          {p.ws.units.length ? <Badge tone="gold">{p.ws.units.length} whole area{p.ws.units.length > 1 ? 's' : ''}</Badge> : null}
          <Badge tone="gold">{p.ws.mandals.length} mandals ({wsMandalVillages} villages)</Badge>
          <Badge tone="slate">− {p.ws.excluded.length} excluded</Badge>
          <Badge tone="gold">+ {p.ws.extra.length} added</Badge>
        </div>
        {p.ws.units.length || p.ws.mandals.length ? (
          <div className="mt-2 flex max-h-32 flex-wrap gap-1 overflow-y-auto">
            {p.ws.units.map((u) => (
              <button key={u} onClick={() => p.onToggleUnit(u)} title="Remove" className="flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-700 ring-1 ring-gold-500/40 hover:ring-rose-400">
                {unitLabel(u)} <X className="h-3 w-3 text-ink-400" />
              </button>
            ))}
            {p.ws.mandals.map((m) => (
              <button key={m} onClick={() => p.onToggleMandal(m)} title="Remove" className="flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-700 ring-1 ring-ink-200 hover:ring-rose-400">
                {wsMandalName(p.ws, m)} <X className="h-3 w-3 text-ink-400" />
              </button>
            ))}
          </div>
        ) : null}
        <p className="mt-2 text-[10.5px] leading-4 text-ink-500">(Whole areas ∪ mandals − excluded) ∪ added, each village counted once.</p>
      </div>

      <div className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between">
          <SectionLabel>{showMandalList ? `Mandals (${mandalList.length})` : `Villages (${fmt(villageList.length)})`}</SectionLabel>
          {showMandalList ? (
            <button onClick={() => p.onSelectMandals(mandalList.map((m) => m.id))} className="text-[11px] font-semibold text-teal-500 hover:underline">
              Select all shown
            </button>
          ) : null}
        </div>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-300" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={showMandalList ? 'Search mandals or ACs' : 'Search village, mandal or Census code'}
            aria-label={showMandalList ? 'Search mandals or ACs' : 'Search villages, mandals or Census codes'}
            className="w-full rounded-xl border border-ink-200 bg-white py-2 pl-8 pr-3 text-[12.5px] focus:border-ink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/70"
          />
        </div>
        <ul className="mt-2 max-h-[340px] space-y-0.5 overflow-y-auto pr-1">
          {showMandalList
            ? mandalList.map((m) => {
                const on = selectedM.has(m.id)
                const parts = mandalParts.get(m.id)
                const pOn = partsOn(p.ws, m.id)
                return (
                  <li key={m.id}>
                    <button onClick={() => p.onToggleMandal(m.id)} className={cx('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition', on ? 'bg-gold-500/15' : 'hover:bg-ink-50')}>
                      <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-gold-500 bg-gold-500 text-ink-950' : 'border-ink-300 bg-white')}>{on ? (pOn && !pOn.every(Boolean) ? <Minus className="h-3 w-3" strokeWidth={3} /> : <Check className="h-3 w-3" strokeWidth={3} />) : null}</span>
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: acColors[m.acId] }} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-800">
                          {m.name}
                          {m.split ? <span title={`Split across ${m.acIds.length} ACs`} className="h-1.5 w-1.5 rounded-full bg-amber-500" /> : null}
                        </span>
                        <span className="block truncate text-[10.5px] text-ink-400">{m.acIds.map((a) => data.constituencies.find((c) => c.id === a)?.name).join(' + ')} · {m.villageCount} villages</span>
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-ink-500">{fmt(m.population)}</span>
                    </button>
                    {parts ? (
                      <div className="ml-[34px] mt-0.5 flex flex-wrap gap-1 pb-1">
                        {parts.map((pt, i) => {
                          const po = pOn ? pOn[i] : false
                          return (
                            <button key={pt.id} onClick={() => p.onTogglePart(pt.id)} title={`${pt.villageIds.length} villages · ${fmt(pt.population)} people`}
                              className={cx('rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold transition', po ? 'border-gold-500 bg-gold-500/20 text-ink-900' : 'border-ink-200 text-ink-500 hover:bg-ink-50')}>
                              {pt.label} · {fmt(pt.population)}
                            </button>
                          )
                        })}
                      </div>
                    ) : null}
                  </li>
                )
              })
            : villageList.slice(0, LIMIT).map((v) => {
                const viaMandal = selectedM.has(v.mandalId) || (p.ws.units.length > 0 && coveredBy(p.ws, v))
                const isExcluded = viaMandal && excluded.has(v.id)
                const isAdded = !viaMandal && extra.has(v.id)
                const on = (viaMandal && !isExcluded) || extra.has(v.id)
                return (
                  <li key={v.id}>
                    <button onClick={() => p.onToggleVillage(v.id)} className={cx('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition', on ? 'bg-gold-500/15' : 'hover:bg-ink-50')}>
                      <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-gold-500 bg-gold-500 text-ink-950' : isExcluded ? 'border-ink-400 bg-ink-200 text-ink-600' : 'border-ink-300 bg-white')}>
                        {on ? <Check className="h-3 w-3" strokeWidth={3} /> : isExcluded ? <Minus className="h-3 w-3" strokeWidth={3} /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-800">
                          <span className="truncate">{v.name}</span>
                          {isExcluded ? <Badge tone="slate">Excluded</Badge> : null}
                          {isAdded ? <Badge tone="gold"><Plus className="h-3 w-3" />Added</Badge> : null}
                          {v.urban ? <Badge tone="violet">Town</Badge> : null}
                        </span>
                        <span className="block truncate text-[10.5px] text-ink-400">{v.mandalName} · {v.acName} · {v.censusCode}</span>
                      </span>
                      <span className={cx('text-[11px] font-semibold tabular-nums', v.population ? 'text-ink-500' : 'text-ink-300')}>{v.population ? fmt(v.population) : 'uninhabited'}</span>
                    </button>
                  </li>
                )
              })}
        </ul>
        {!showMandalList && villageList.length > LIMIT ? (
          <p className="mt-1.5 text-[10.5px] text-ink-400">Showing first {LIMIT} of {fmt(villageList.length)}. Narrow with search or the filters.</p>
        ) : null}
      </div>

      <div>
        <SectionLabel className="flex items-center gap-1.5"><Layers className="h-3 w-3" /> Map layers</SectionLabel>
        <div className="mt-2 grid grid-cols-1 gap-1">
          {layerLabels.map((l) => (
            <label key={l.key} className="flex cursor-pointer items-center gap-2 text-[12px] text-ink-700">
              <input type="checkbox" checked={p.layers[l.key]} onChange={(e) => p.onLayer(l.key, e.target.checked)} className="h-3.5 w-3.5 accent-[#d6a93b]" />
              {l.label}
            </label>
          ))}
          <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">Roads, forest &amp; water</p>
          {geoLayerLabels.map((l) => (
            <label key={l.key} className="flex cursor-pointer items-center gap-2 text-[12px] text-ink-700">
              <input type="checkbox" checked={p.layers[l.key]} onChange={(e) => p.onLayer(l.key, e.target.checked)} className="h-3.5 w-3.5 accent-[#d6a93b]" />
              <span className="h-2 w-3.5 rounded-sm" style={{ backgroundColor: l.swatch }} />
              {l.label}
            </label>
          ))}
          <p className="text-[10px] leading-4 text-ink-400">Source: OpenStreetMap via OpenFreeMap. Reference only, not official boundaries.</p>
        </div>
      </div>

      <button onClick={p.onExport} className="flex items-center justify-center gap-2 rounded-xl bg-ink-900 px-3 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-ink-800">
        <Download className="h-4 w-4" /> {p.exportLabel}
      </button>
    </Card>
  )
}
