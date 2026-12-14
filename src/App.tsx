import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type maplibregl from 'maplibre-gl'
import { Info } from 'lucide-react'
import type { BasemapMode, DataTabKey, LayerKey, LayerVisibility, MixedTab, SelectionMode, Village, Workspace } from './types'
import { acBounds, acById, acPopCaveat, acsPopCaveat, coveredBy, data, issues, mandalById, villageById, villagesByMandal, mandalParts, partById, partsOn, unitHas, unitLabel, wsMandalName, wsOfficialAcs } from './lib/data'
import { aggregate, resolveWorkspace } from './lib/aggregate'
import { downloadCsv } from './lib/csv'
import type { CsvColumn } from './lib/csv'
import { todayStamp } from './lib/format'
import { Header } from './components/Header'
import { useKept } from './lib/keep'
import { KpiStrip } from './components/KpiStrip'
import { FilterPanel } from './components/FilterPanel'
import { MapView } from './components/MapView'
import { Inspector } from './components/Inspector'
import type { ScopeKind } from './components/Inspector'
import { DataTabs } from './components/DataTabs'
import { ReallocationPanel } from './components/ReallocationPanel'
import { PaintLegend, PaintPanel } from './components/PaintPanel'
import type { PaintState, PaintTool } from './lib/paint'
import { applyPaint, groupTotals, loadStoredPaint, resolvePaint, sanitizePaint, storePaint } from './lib/paint'
import { downloadJson, exportPaintPng } from './lib/paintExport'

const villageColumns: Array<CsvColumn<Village>> = [
  { label: 'Unit ID (Census 2011 code or U + polygon id)', value: (v) => v.id },
  { label: 'Census 2011 code', value: (v) => v.censusCode ?? '' },
  { label: 'Village / town', value: (v) => v.name },
  { label: 'Current mandal', value: (v) => v.mandalName },
  { label: '2011 tahsil', value: (v) => v.oldMandal },
  { label: 'District', value: (v) => v.district },
  { label: 'Assembly constituency', value: (v) => v.acName },
  { label: 'Parliamentary constituency', value: (v) => v.pcName },
  { label: 'Area type', value: (v) => v.areaType },
  { label: 'Households', value: (v) => v.households },
  { label: 'Population 2011', value: (v) => v.population },
  { label: 'Male', value: (v) => v.male },
  { label: 'Female', value: (v) => v.female },
  { label: 'SC', value: (v) => v.sc },
  { label: 'SC male', value: (v) => v.scMale },
  { label: 'SC female', value: (v) => v.scFemale },
  { label: 'ST', value: (v) => v.st },
  { label: 'ST male', value: (v) => v.stMale },
  { label: 'ST female', value: (v) => v.stFemale },
  { label: 'Children 0-6', value: (v) => v.child06 },
  { label: 'Roll electors (Nirmal enumeration)', value: (v) => v.casteProfile?.records ?? '' },
  { label: 'Roll Hindu', value: (v) => v.casteProfile?.religion.hindu ?? '' },
  { label: 'Roll Muslim', value: (v) => v.casteProfile?.religion.muslim ?? '' },
  { label: 'Roll Christian', value: (v) => v.casteProfile?.religion.christian ?? '' },
  { label: 'Roll SC', value: (v) => v.casteProfile?.social.sc ?? '' },
  { label: 'Roll ST', value: (v) => v.casteProfile?.social.st ?? '' },
  { label: 'Roll Hindu BC', value: (v) => v.casteProfile?.social.bcHindu ?? '' },
  { label: 'Roll OC', value: (v) => v.casteProfile?.social.oc ?? '' },
  { label: 'Urban local body', value: (v) => v.ulb ?? '' },
]

const EMPTY_WS: Workspace = { units: [], mandals: [], excluded: [], extra: [] }

const initialLayers: LayerVisibility = { mandals: true, villages: true, acBorders: true, districtBoundary: true, labels: true, highways: true, roads: false, forest: false, rivers: true, lakes: true }

export default function App() {
  const [district, setDistrict] = useKept('dash.district', 'all')
  const [acId, setAcId] = useKept('dash.ac', 'all')
  const [mandalId, setMandalId] = useKept('dash.mandal', 'all')
  const [mode, setMode] = useKept<SelectionMode>('dash.mode', 'mixed')
  const [mixedTab, setMixedTab] = useKept<MixedTab>('dash.mixedTab', 'mandals')
  const [ws, setWs] = useKept<Workspace>('dash.ws', EMPTY_WS)
  const [layers, setLayers] = useKept<LayerVisibility>('dash.layers', initialLayers)
  const [basemap, setBasemap] = useKept<BasemapMode>('dash.basemap', 'light')
  const [tab, setTab] = useKept<DataTabKey>('dash.tab', 'crosswalk')
  const [realloc, setRealloc] = useState(false)
  const [locateNonce, setLocateNonce] = useState(0)

  // ---- paint mode
  const [paint, setPaint] = useState<PaintState>(loadStoredPaint)
  const [paintOn, setPaintOn] = useState(false)
  const [paintTool, setPaintTool] = useState<PaintTool>('brush')
  const history = useRef<PaintState[]>([])
  const [histLen, setHistLen] = useState(0)
  const mapObj = useRef<maplibregl.Map | null>(null)
  const pushHistory = useCallback((s: PaintState) => {
    history.current = [...history.current.slice(-49), s]
    setHistLen(history.current.length)
  }, [])
  const changePaint = useCallback((fn: (s: PaintState) => PaintState, hist = false) => {
    setPaint((s) => { if (hist) pushHistory(s); return fn(s) })
  }, [pushHistory])
  useEffect(() => { const t = setTimeout(() => storePaint(paint), 300); return () => clearTimeout(t) }, [paint])
  const paintByVillage = useMemo(() => resolvePaint(paint), [paint.paints])
  const paintTotals = useMemo(() => groupTotals(paint, paintByVillage), [paint, paintByVillage])
  const onPaintStart = useCallback(() => setPaint((s) => { pushHistory(s); return s }), [pushHistory])
  const onPaintKey = useCallback((key: string) => {
    const tool = paintToolRef.current
    setPaint((s) => ({ ...s, paints: applyPaint(s.paints, key, tool === 'eraser' ? null : s.active) }))
  }, [])
  const paintToolRef = useRef(paintTool)
  paintToolRef.current = paintTool
  const undoPaint = () => {
    const prev = history.current.pop()
    setHistLen(history.current.length)
    if (prev) setPaint((s) => {
      const same = prev.groups.map((g) => g.id).join() === s.groups.map((g) => g.id).join()
      return same ? { ...s, paints: prev.paints } : { ...prev, style: s.style }
    })
  }
  const togglePaint = () => {
    if (!paintOn && (mode === 'village' || mode === 'mixed')) setMode('ac')
    setPaintOn(!paintOn)
  }
  const paintStamp = () => (paint.style.title ? paint.style.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : 'telangana-painted-map')
  const exportPaintCsv = () =>
    downloadCsv(`${paintStamp()}-${todayStamp()}.csv`, paintTotals.filter((t) => t.agg.villageCount), [
      { label: 'Group', value: (t) => t.group.name },
      { label: 'Colour', value: (t) => t.group.color },
      { label: 'Districts painted', value: (t) => t.areas.d },
      { label: 'ACs painted', value: (t) => t.areas.ac },
      { label: 'Mandals painted', value: (t) => t.areas.m },
      { label: 'Villages painted', value: (t) => t.areas.v },
      { label: 'Villages / towns', value: (t) => t.agg.villageCount },
      { label: 'Population 2011', value: (t) => t.agg.population },
      { label: 'Male', value: (t) => t.agg.male },
      { label: 'Female', value: (t) => t.agg.female },
      { label: 'SC', value: (t) => t.agg.sc },
      { label: 'SC %', value: (t) => t.agg.scPct.toFixed(2) },
      { label: 'ST', value: (t) => t.agg.st },
      { label: 'ST %', value: (t) => t.agg.stPct.toFixed(2) },
      { label: 'Urban', value: (t) => t.agg.urban },
      { label: 'Urban %', value: (t) => t.agg.urbanPct.toFixed(2) },
      { label: 'Muslim (Census 2011, exact units only)', value: (t) => t.agg.muslim ?? 'unavailable' },
      { label: 'Electors 2023', value: (t) => t.electors },
      { label: 'Electors basis', value: (t) => (t.electorsOfficial ? 'ECI official (whole ACs)' : 'estimate') },
      { label: 'ACs', value: (t) => t.agg.acIds.map((a) => acById.get(a)?.name ?? a).join('; ') },
    ])
  const loadPaintFile = (f: File) => {
    f.text().then((txt) => {
      try {
        const obj = JSON.parse(txt)
        pushHistory(paint)
        setPaint(sanitizePaint(obj.paint ?? obj))
      } catch (e) {
        console.warn('Not a painted-map file', e)
      }
    })
  }

  const wsList = useMemo(() => resolveWorkspace(ws), [ws])
  const wsIds = useMemo(() => new Set(wsList), [wsList])

  const onDistrict = (d: string) => {
    setDistrict(d)
    if (acId !== 'all' && d !== 'all' && !acById.get(acId)!.districts.includes(d)) setAcId('all')
    if (mandalId !== 'all' && d !== 'all' && mandalById.get(mandalId)!.district !== d) setMandalId('all')
  }
  const onAc = (a: string) => {
    setAcId(a)
    if (mandalId !== 'all' && a !== 'all' && !mandalById.get(mandalId)!.acIds.includes(a)) setMandalId('all')
  }

  const toggleMandal = useCallback((id: string) => {
    setWs((w) => {
      if (w.mandals.includes(id)) {
        const inM = new Set((villagesByMandal.get(id) ?? []).map((v) => v.id))
        return { ...w, mandals: w.mandals.filter((m) => m !== id), excluded: w.excluded.filter((x) => !inM.has(x)) }
      }
      return { ...w, mandals: [...w.mandals, id], extra: w.extra.filter((x) => villageById.get(x)?.mandalId !== id) }
    })
  }, [])
  const togglePart = useCallback((partId: string) => {
    const part = partById.get(partId)
    if (!part) return
    const mid = part.mandalId
    const siblings = mandalParts.get(mid)!
    setWs((w) => {
      const inM = new Set((villagesByMandal.get(mid) ?? []).map((v) => v.id))
      if (!w.mandals.includes(mid)) {
        const others = siblings.filter((p) => p.id !== partId).flatMap((p) => p.villageIds)
        return { ...w, mandals: [...w.mandals, mid], excluded: [...w.excluded.filter((x) => !inM.has(x)), ...others], extra: w.extra.filter((x) => !inM.has(x)) }
      }
      const ex = new Set(w.excluded)
      const on = part.villageIds.some((id) => !ex.has(id))
      if (on) part.villageIds.forEach((id) => ex.add(id))
      else part.villageIds.forEach((id) => ex.delete(id))
      if ([...inM].every((id) => ex.has(id))) {
        return { ...w, mandals: w.mandals.filter((m) => m !== mid), excluded: w.excluded.filter((x) => !inM.has(x)) }
      }
      return { ...w, excluded: [...ex] }
    })
  }, [])
  const toggleVillage = useCallback((id: string) => {
    const v = villageById.get(id)
    if (!v) return
    setWs((w) => {
      if (coveredBy(w, v)) {
        return { ...w, excluded: w.excluded.includes(id) ? w.excluded.filter((x) => x !== id) : [...w.excluded, id] }
      }
      return { ...w, extra: w.extra.includes(id) ? w.extra.filter((x) => x !== id) : [...w.extra, id] }
    })
  }, [])
  const selectMandals = (ids: string[]) => setWs((w) => {
    const set = new Set([...w.mandals, ...ids])
    return { ...w, mandals: [...set], extra: w.extra.filter((x) => !set.has(villageById.get(x)?.mandalId ?? '')) }
  })
  const clearWs = () => setWs(EMPTY_WS)
  /** Add or remove a whole AC ('ac:<id>'), parliamentary constituency ('pc:<name>') or district ('d:<name>'). */
  const toggleUnit = useCallback((key: string) => {
    setWs((w) => {
      if (w.units.includes(key)) {
        const next = { ...w, units: w.units.filter((u) => u !== key) }
        return { ...next, excluded: next.excluded.filter((x) => { const v = villageById.get(x); return !!v && coveredBy(next, v) }) }
      }
      return { ...w, units: [...w.units, key], extra: w.extra.filter((x) => { const v = villageById.get(x); return !v || !unitHas(key, v) }) }
    })
  }, [])
  const selectUnits = (keys: string[]) => setWs((w) => {
    const units = [...new Set([...w.units, ...keys])]
    return { ...w, units, extra: w.extra.filter((x) => { const v = villageById.get(x); return !v || !units.some((u) => unitHas(u, v)) }) }
  })
  const removeUnits = (keys: string[]) => setWs((w) => {
    const drop = new Set(keys)
    const next = { ...w, units: w.units.filter((u) => !drop.has(u)) }
    return { ...next, excluded: next.excluded.filter((x) => { const v = villageById.get(x); return !!v && coveredBy(next, v) }) }
  })

  // scope resolution
  const scope = useMemo(() => {
    let kind: ScopeKind
    let villages: Village[]
    let title: string
    let eyebrow: string
    if (wsList.length) {
      kind = 'workspace'
      villages = wsList.map((id) => villageById.get(id)!)
      const partEx = new Set(ws.mandals.flatMap((m) => (mandalParts.get(m) ?? []).filter((_, i) => partsOn(ws, m)?.[i] === false).flatMap((p) => p.villageIds)))
      const onlyPartExclusions = ws.excluded.every((x) => partEx.has(x))
      const names = [...ws.units.map((u) => unitLabel(u).replace(/^\d+\. /, '')), ...ws.mandals.map((m) => wsMandalName(ws, m))]
      const nAc = ws.units.filter((u) => u.startsWith('ac:')).length
      const nPc = ws.units.filter((u) => u.startsWith('pc:')).length
      const nD = ws.units.filter((u) => u.startsWith('d:')).length
      const parts = [nAc && `${nAc} AC${nAc > 1 ? 's' : ''}`, nPc && `${nPc} PC${nPc > 1 ? 's' : ''}`, nD && `${nD} district${nD > 1 ? 's' : ''}`, ws.mandals.length && `${ws.mandals.length} mandal${ws.mandals.length > 1 ? 's' : ''}`, ws.extra.length && `+${ws.extra.length} village${ws.extra.length > 1 ? 's' : ''}`].filter(Boolean)
      title = names.length && !ws.extra.length && onlyPartExclusions && names.length <= 3
        ? names.join(' + ')
        : parts.length ? `Combined · ${parts.join(', ')}` : `Custom workspace · ${wsList.length} village${wsList.length === 1 ? "" : "s"}`
      eyebrow = `Workspace · combined totals · ${wsList.length.toLocaleString('en-IN')} villages`
    } else if (mandalId !== 'all') {
      kind = 'mandal'
      const m = mandalById.get(mandalId)!
      villages = villagesByMandal.get(mandalId) ?? []
      title = m.name
      eyebrow = `Mandal · ${m.district} district`
    } else if (acId !== 'all') {
      kind = 'ac'
      const c = acById.get(acId)!
      villages = data.villages.filter((v) => v.acId === acId)
      title = c.name
      eyebrow = `Assembly constituency ${c.no} · ${c.parliamentConstituency}`
    } else if (district !== 'all') {
      kind = 'district'
      villages = data.villages.filter((v) => v.district === district)
      title = `${district} district`
      eyebrow = 'District · current boundary'
    } else {
      kind = 'region'
      villages = data.villages
      title = 'Telangana State'
      eyebrow = 'State · 33 districts · 119 ACs · 17 PCs'
    }
    return { kind, villages, title, eyebrow }
  }, [wsList, ws, mandalId, acId, district])

  const agg = useMemo(() => aggregate(scope.villages), [scope.villages])
  const ac = scope.kind === 'ac' ? acById.get(acId)! : null
  const mandal = scope.kind === 'mandal' ? mandalById.get(mandalId)! : scope.kind === 'workspace' && agg.mandalIds.length === 1 ? mandalById.get(agg.mandalIds[0]) ?? null : null
  const officialAcs = useMemo(() => (scope.kind === 'workspace' ? wsOfficialAcs(ws) : null), [scope.kind, ws])
  const official = scope.kind === 'ac' || scope.kind === 'region' || !!officialAcs
  const offSum = useMemo(() => {
    if (!officialAcs) return null
    const electors = officialAcs.reduce((s, c) => s + c.election2023.electors, 0)
    const votes = officialAcs.reduce((s, c) => s + c.election2023.votesPolled, 0)
    return { electors, votes, turnout: electors ? (votes / electors) * 100 : null }
  }, [officialAcs])

  const popCaveat = ac ? acPopCaveat(ac) : officialAcs ? acsPopCaveat(officialAcs) : null

  const filterBounds = useMemo(() => {
    if (mandalId !== 'all') return mandalById.get(mandalId)!.bbox
    if (acId !== 'all') return acBounds(acById.get(acId)!)
    if (district !== 'all') return data.districts.find((d) => d.name === district)!.bbox
    return null
  }, [district, acId, mandalId])

  const exportScope = () => downloadCsv(`telangana-${scope.kind}-${todayStamp()}.csv`, scope.villages, villageColumns)
  const exportAll = () =>
    downloadCsv(`telangana-mandals-${todayStamp()}.csv`, data.mandals, [
      { label: 'Mandal', value: (m) => m.name },
      { label: 'District', value: (m) => m.district },
      { label: '2011 tahsil(s)', value: (m) => m.oldMandals.join('; ') },
      { label: 'AC(s)', value: (m) => m.acIds.map((a) => acById.get(a)?.name ?? a).join('; ') },
      { label: 'Villages', value: (m) => m.villageCount },
      { label: 'Population 2011', value: (m) => m.population },
      { label: 'Male', value: (m) => m.male },
      { label: 'Female', value: (m) => m.female },
      { label: 'SC', value: (m) => m.sc },
      { label: 'ST', value: (m) => m.st },
      { label: 'Urban', value: (m) => m.urban },
      { label: 'Muslim (Census 2011, exact units only)', value: (m) => m.muslim ?? 'unavailable' },
    ])

  const clickTarget = mode === 'mixed' ? (mixedTab === 'mandals' ? 'mandal' : 'village') : mode

  return (
    <div className="min-h-screen">
      <Header onExport={exportAll} issueCount={issues.length} onAudit={() => { setTab('audit'); document.getElementById('data-tabs')?.scrollIntoView({ behavior: 'smooth' }) }} />
      <main className="mx-auto max-w-[1760px] space-y-4 px-4 py-4 sm:px-6">
        <KpiStrip
          k={{
            scopeLabel: scope.title,
            population: agg.population,
            sc: agg.sc,
            scPct: agg.scPct,
            st: agg.st,
            stPct: agg.stPct,
            electors: offSum ? offSum.electors : ac ? ac.election2023.electors : scope.kind === 'region' ? data.region.electors2023 : agg.estElectors2023,
            electorsEstimated: !official,
            votes: offSum ? offSum.votes : ac ? ac.election2023.votesPolled : scope.kind === 'region' ? data.region.votesPolled2023 : agg.estVotes2023,
            turnout: offSum ? offSum.turnout : ac ? ac.election2023.turnoutPct : scope.kind === 'region' ? (data.region.votesPolled2023 / data.region.electors2023) * 100 : null,
            urbanPct: agg.urbanPct,
            urban: agg.urban,
            popCaveat,
          }}
        />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[330px_minmax(0,1fr)_400px]">
          <FilterPanel
            district={district} acId={acId} mandalId={mandalId}
            onDistrict={onDistrict} onAc={onAc} onMandal={setMandalId}
            mode={mode} onMode={setMode} mixedTab={mixedTab} onMixedTab={setMixedTab}
            ws={ws} wsIds={wsIds}
            onToggleMandal={toggleMandal} onTogglePart={togglePart} onToggleVillage={toggleVillage} onSelectMandals={selectMandals} onClear={clearWs}
            onToggleUnit={toggleUnit} onSelectUnits={selectUnits} onRemoveUnits={removeUnits}
            layers={layers} onLayer={(k: LayerKey, v: boolean) => setLayers((l) => ({ ...l, [k]: v }))}
            exportLabel={`Export ${scope.villages.length.toLocaleString('en-IN')} ${scope.kind === 'workspace' ? 'workspace' : scope.kind} villages`}
            onExport={exportScope}
          />
          <div className="min-w-0">
            <MapView
              ws={ws} wsIds={wsIds} clickTarget={clickTarget}
              focusBounds={scope.kind === 'workspace' && locateNonce ? agg.bbox : filterBounds}
              focusKey={`${district}|${acId}|${mandalId}|${locateNonce}`}
              highlightMandal={mandalId} highlightAc={acId}
              layers={layers} basemap={basemap} onBasemap={setBasemap}
              onMandalClick={toggleMandal} onPartClick={togglePart} onVillageClick={toggleVillage} onUnitClick={toggleUnit}
              paint={paint} paintOn={paintOn} paintTool={paintTool} onPaintStart={onPaintStart} onPaintKey={onPaintKey}
              onTogglePaint={togglePaint} onMap={(m) => { mapObj.current = m }}
              onWholeState={() => { setDistrict('all'); setAcId('all'); setMandalId('all'); setLocateNonce(0) }}
              paintLegend={<PaintLegend state={paint} totals={paintTotals} />}
              paintPanel={
                <PaintPanel
                  state={paint} onChange={changePaint} tool={paintTool} onTool={setPaintTool}
                  mode={mode} onMode={setMode} totals={paintTotals}
                  canUndo={histLen > 0} onUndo={undoPaint}
                  onClearAll={() => changePaint((s) => ({ ...s, paints: {} }), true)}
                  onExportPng={() => mapObj.current && exportPaintPng(mapObj.current, paint, paintTotals, `${paintStamp()}-${todayStamp()}.png`)}
                  onExportCsv={exportPaintCsv}
                  onSaveFile={() => downloadJson(`${paintStamp()}-${todayStamp()}.json`, { app: 'Telangana State Dashboard', version: 1, paint })}
                  onLoadFile={loadPaintFile}
                  onClose={() => setPaintOn(false)}
                />
              }
              scopeKicker={scope.eyebrow} scopeName={scope.title} stats={agg} popCaveat={popCaveat}
              mode={mode} onMode={setMode} mixedTab={mixedTab} onMixedTab={setMixedTab}
            />
          </div>
          <Inspector
            kind={scope.kind} eyebrow={scope.eyebrow} title={scope.title} agg={agg} ac={ac} mandal={mandal} officialAcs={officialAcs}
            onLocate={() => setLocateNonce((n) => n + 1)}
            onClear={wsList.length ? clearWs : mandalId !== 'all' || acId !== 'all' || district !== 'all' ? () => { setDistrict('all'); setAcId('all'); setMandalId('all') } : null}
            onReallocate={scope.kind === 'workspace' ? () => setRealloc(true) : null}
          />
        </div>
        <DataTabs tab={tab} onTab={setTab} scopeVillages={scope.villages} scopeLabel={scope.title} wsIds={wsIds} />
        <footer className="flex items-start gap-2 pb-6 text-[11px] leading-4 text-ink-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            Demographics: Census 2011 PCA re-cut to today's village and urban-area polygons (TGRAC), state total 35,003,674. AC membership: the GIS Assembly tag of each polygon (Delimitation Order 2008); city polygons that span several ACs are not split. Elections: ECI 2023 Form-21 and CEO Telangana SSR-2025, official only at whole-AC level; any figure for a part of an AC is an estimate and labelled so.
            Religion and caste: Nirmal electoral-roll enumeration, 8 mandals only. Missing values are shown as unavailable, never estimated. Built {data.meta.generatedAt.slice(0, 10)}.
          </p>
        </footer>
      </main>
      {realloc && wsList.length ? <ReallocationPanel ids={wsList} onClose={() => setRealloc(false)} /> : null}
    </div>
  )
}
