import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'
import { Box, Layers } from 'lucide-react'
import { cx, fmt } from '../lib/format'
import { inkOn } from '../planner/colors'
import type { Base, ModelPlan, PcShapes, PlanGeo } from './data'
import { pcIndexOf, resLabel, seatColors } from './data'
import type { Level, Look, Steps } from './lod'
import { areaOf, LEVEL_NAME, levelOf, pcBorderColor, pcFill, SHADE_MIX, shows, stepsFor } from './lod'
import { loadVillages } from './villages'

/**
 * Map of one imported plan. Whole state: the PCs, each in its own colour with its own border colour and name.
 * Zoom in or pick a PC: that PC alone (others hidden or faded), its ACs and AC names. Zoom in more: mandal lines and
 * names; more again: village lines and names. 3D view tilts the map and raises the seats.
 */
interface Props {
  base: Base
  plan: ModelPlan
  geo: PlanGeo
  pcs: PcShapes
  /** selected AC (outlined) */
  selected: number | null
  onSelect: (no: number | null) => void
  /** picked PC: shown alone */
  pcPick: number | null
  onPickPc: (no: number | null) => void
  /** AC to zoom to */
  acZoom: number | null
  look: Look
  onLook: (l: Look) => void
  /** palette order of the PCs (touching PCs differ) */
  order: number[] | null
  /** extra right padding when fitting (side panel in full screen) */
  padRight?: number
  onMap?: (m: maplibregl.Map) => void
}
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
function style(): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { light: { type: 'raster', tiles: ['a', 'b', 'c'].map((s) => `https://${s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}@2x.png`), tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors © CARTO' } },
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef2f6' } }, { id: 'light', type: 'raster', source: 'light', paint: { 'raster-opacity': 0.9 } }],
  }
}
const NUDGE: Array<[number, number]> = [[0, 0], [0, -20], [0, 20], [-26, 0], [26, 0], [-22, -16], [22, -16], [-22, 16], [22, 16], [0, -34], [0, 34]]
/** show labels that do not overlap; a label with a short form (data-short) falls back to it before it is hidden */
export function declutter(els: HTMLElement[], shown: DOMRect[] = []) {
  const hit = (r: DOMRect) => shown.some((o) => r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 1 && r.bottom > o.top - 1)
  for (const el of els) {
    el.style.visibility = 'hidden'
    if (el.dataset.full && el.innerHTML !== el.dataset.full) el.innerHTML = el.dataset.full
    el.style.zIndex = ''; el.style.marginLeft = ''; el.style.marginTop = ''
  }
  const later: HTMLElement[] = []
  for (const el of els) {
    if (el.dataset.off === '1') continue
    const r = el.getBoundingClientRect()
    if (!r.width) continue
    if (!hit(r)) { el.style.visibility = 'visible'; shown.push(r) } else if (el.dataset.short) later.push(el)
  }
  const last: HTMLElement[] = []
  for (const el of later) {
    el.innerHTML = el.dataset.short!
    const r = el.getBoundingClientRect()
    if (!hit(r)) { el.style.visibility = 'visible'; shown.push(r) } else if (el.dataset.tiny) last.push(el)
  }
  // labels that must always show (all PC names): a small number badge, moved a little to a free spot if it can be
  for (const el of last) {
    el.innerHTML = el.dataset.tiny!
    el.style.zIndex = '2'
    let placed = false
    for (const [dx, dy] of NUDGE) {
      el.style.marginLeft = `${dx}px`; el.style.marginTop = `${dy}px`
      const r = el.getBoundingClientRect()
      if (!hit(r)) { shown.push(r); placed = true; break }
    }
    if (!placed) { el.style.marginLeft = ''; el.style.marginTop = ''; shown.push(el.getBoundingClientRect()) }
    el.style.visibility = 'visible'
  }
  return shown
}
const boxOf = (polys: Position[][][], b: [number, number, number, number]) => {
  for (const p of polys) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  return b
}
const polysOf = (g: Polygon | MultiPolygon) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
/** a world-size polygon with the picked PC cut out: everything outside it is hidden or faded */
function maskFor(fc: PcShapes, no: number | null): Feature<Polygon> | null {
  if (no === null) return null
  const f = fc.features.find((x) => x.properties.no === no)
  if (!f) return null
  const holes = polysOf(f.geometry).map((p) => p[0])
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[40, -10], [120, -10], [120, 50], [40, 50], [40, -10]], ...holes] } }
}

export function ModelMap(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; no: number } | null>(null)
  const [level, setLevel] = useState<Level>('state')
  const [fitZoom, setFitZoom] = useState(7)
  const steps = useRef<Steps>(stepsFor('plan', 7))
  const acMarkers = useRef<Array<{ m: maplibregl.Marker; no: number; el: HTMLElement }>>([])
  const pcMarkers = useRef<Array<{ m: maplibregl.Marker; el: HTMLElement; area: number }>>([])
  const villagesAsked = useRef(false)
  const live = useRef(p)
  live.current = p
  const look = p.look
  const pcIdx = useMemo(() => pcIndexOf(p.plan), [p.plan])
  const pickedAcs = useMemo(() => p.plan.pcs.find((x) => x.no === p.pcPick)?.acs ?? null, [p.plan, p.pcPick])

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: live.current.geo.bbox, fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true }, maxZoom: 15.5, maxPitch: 70, canvasContextAttributes: { preserveDrawingBuffer: true },
    })
    mapRef.current = map
    live.current.onMap?.(map)
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      const b = live.current.base
      const line = (id: string, source: string, paint: maplibregl.LineLayerSpecification['paint'], extra: Partial<maplibregl.LineLayerSpecification> = {}) =>
        map.addLayer({ id, type: 'line', source, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint, ...extra } as maplibregl.LineLayerSpecification)
      map.addSource('acs', { type: 'geojson', data: EMPTY, promoteId: 'no' })
      map.addSource('pcs', { type: 'geojson', data: EMPTY })
      map.addSource('mandal-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: b.mandalLines } })
      map.addSource('district-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: b.districtLines } })
      map.addSource('mandal-names', { type: 'geojson', data: { type: 'FeatureCollection', features: b.mandalLabels.map(([n, x, y]) => ({ type: 'Feature', properties: { n }, geometry: { type: 'Point', coordinates: [x, y] } })) } })
      map.addSource('villages', { type: 'geojson', data: EMPTY })
      map.addSource('village-names', { type: 'geojson', data: EMPTY })
      map.addSource('mask', { type: 'geojson', data: EMPTY })
      map.addLayer({ id: 'ac-fill', type: 'fill', source: 'acs', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.75 } })
      line('village-line', 'villages', { 'line-color': '#64748b', 'line-opacity': 0.7, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 13, 1.1] })
      line('mandal-line', 'mandal-lines', { 'line-color': '#2563eb', 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 10, 1.4, 13, 2.4] })
      line('district-line', 'district-lines', { 'line-color': '#475569', 'line-dasharray': [3, 2], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 10, 2.2] })
      map.addLayer({ id: 'village-names', type: 'symbol', source: 'village-names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 9, 13, 12.5], 'text-padding': 2, 'text-max-width': 7,
      }, paint: { 'text-color': '#334155', 'text-halo-color': '#ffffff', 'text-halo-width': 1.3 } })
      map.addLayer({ id: 'mandal-names', type: 'symbol', source: 'mandal-names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.5, 10, 11, 14], 'text-padding': 3, 'text-max-width': 8,
      }, paint: { 'text-color': '#1e3a8a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } })
      map.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#f8fafc', 'fill-opacity': 0.94 } })
      line('ac-line', 'acs', { 'line-color': '#0b1220', 'line-width': 1.4 })
      line('pc-line', 'pcs', { 'line-color': ['get', 'lc'], 'line-width': 3 })
      line('ac-sel', 'acs', { 'line-color': '#d6a93b', 'line-width': 5 }, { filter: ['==', ['get', 'no'], -1] })
      map.addLayer({ id: 'ac-3d', type: 'fill-extrusion', source: 'acs', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': 0, 'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true } })
      setReady(true)
    })
    const noAt = (pt: maplibregl.Point) => {
      const layers = map.getLayoutProperty('ac-3d', 'visibility') === 'visible' ? ['ac-3d', 'ac-fill'] : ['ac-fill']
      const f = map.queryRenderedFeatures(pt, { layers })[0]
      return f ? Number(f.id ?? f.properties?.no) : null
    }
    map.on('click', (e) => {
      const no = noAt(e.point), P = live.current
      if (no === null) { P.onSelect(null); return }
      const pcNo = P.plan.seats.find((s) => s.no === no)?.pc ?? null
      // whole-state view: a tap picks the PC; inside the picked PC: a tap selects the AC
      if (P.plan.pcs.length && P.pcPick === null && P.look.byZoom && levelOf(map.getZoom(), steps.current) === 'state') { P.onPickPc(pcNo); return }
      if (P.pcPick !== null && pcNo !== P.pcPick && P.look.others === 'hide') return
      P.onSelect(no)
    })
    map.on('mousemove', (e) => {
      const no = noAt(e.point)
      setHover(no !== null ? { x: e.point.x, y: e.point.y, no } : null)
      map.getCanvas().style.cursor = no !== null ? 'pointer' : ''
    })
    map.on('mouseout', () => setHover(null))
    const onZoom = () => setLevel(levelOf(map.getZoom(), steps.current))
    map.on('zoom', onZoom)
    return () => map.remove()
  }, [])

  // plan data
  const colors = useMemo(() => seatColors(p.plan, SHADE_MIX[look.shade], p.order), [p.plan, look.shade, p.order])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource('acs') as maplibregl.GeoJSONSource).setData({
      ...p.geo.acs,
      features: p.geo.acs.features.map((f) => {
        const i = pcIdx.get(f.properties.no) ?? -1
        const pc = i >= 0 ? pcFill(i, p.order) : colors.get(f.properties.no) ?? '#e2e8f0'
        return { ...f, properties: { no: f.properties.no, i, pcn: i >= 0 ? p.plan.pcs[i].no : -1, c: look.acColors === 'pc' ? pc : colors.get(f.properties.no) ?? '#e2e8f0', pc } }
      }),
    })
    ;(map.getSource('pcs') as maplibregl.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: p.pcs.features.map((f) => { const i = p.plan.pcs.findIndex((x) => x.no === f.properties.no); return { ...f, properties: { no: f.properties.no, lc: pcBorderColor(look, i, p.order) } } }),
    })
  }, [ready, p.plan, p.geo, p.pcs, colors, pcIdx, look.acColors, look.pcBorder, p.order]) // eslint-disable-line react-hooks/exhaustive-deps

  // zoom: whole plan, the picked PC, or one AC; the level steps follow what is in view
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const want = p.acZoom !== null ? [p.acZoom] : pickedAcs
    let b = p.geo.bbox
    if (want?.length) {
      const set = new Set(want)
      const bb: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]
      for (const f of p.geo.acs.features) if (set.has(f.properties.no)) boxOf(polysOf(f.geometry), bb)
      if (Number.isFinite(bb[0])) b = bb
    }
    const t = setTimeout(() => {
      map.resize()
      // phones: the pickers wrap over the top of the map, so leave more room there
      const narrow = (box.current?.clientWidth ?? 800) < 640
      const padding = { top: narrow ? 150 : 70, bottom: narrow ? 60 : 40, left: 20, right: 20 + (p.padRight ?? 0) }
      const cam = map.cameraForBounds(b, { padding })
      const z = cam?.zoom ?? map.getZoom()
      steps.current = stepsFor(p.acZoom !== null ? 'ac' : pickedAcs || !p.plan.pcs.length ? 'pc' : 'plan', z)
      setFitZoom(z)
      map.fitBounds(b, { padding, duration: 700, pitch: map.getPitch(), bearing: map.getBearing() })
      setLevel(levelOf(z, steps.current))
    }, 300)
    return () => clearTimeout(t)
  }, [ready, p.geo, pickedAcs, p.acZoom, p.padRight, p.plan.pcs.length])

  // what shows: by level and the switches
  const flat = !p.plan.pcs.length
  const vis = shows(look, level, p.pcPick !== null || flat)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const on = (id: string, v: boolean) => map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')
    const isolate = p.pcPick !== null && look.others !== 'show'
    const inPc: ExpressionSpecification = ['==', ['get', 'pcn'], p.pcPick ?? -2]
    // fills: PC colour on the whole-state view, AC colours once the ACs show
    map.setPaintProperty('ac-fill', 'fill-color', vis.acLines ? ['get', 'c'] : ['get', 'pc'])
    map.setPaintProperty('ac-fill', 'fill-opacity', look.fill)
    on('light', look.basemap)
    on('ac-line', vis.acLines)
    map.setFilter('ac-line', isolate ? inPc : null)
    map.setPaintProperty('ac-line', 'line-color', look.acBorder)
    map.setPaintProperty('ac-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.6 * look.acWidth, 10, 1.3 * look.acWidth, 13, 2 * look.acWidth])
    map.setFilter('pc-line', isolate ? ['==', ['get', 'no'], p.pcPick ?? -2] : null)
    map.setPaintProperty('pc-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.8 * look.pcWidth, 10, 1.4 * look.pcWidth, 13, 2 * look.pcWidth])
    on('mandal-line', vis.mandalLines)
    on('mandal-names', vis.mandalNames)
    on('village-line', vis.villageLines)
    on('village-names', vis.villageNames)
    on('district-line', vis.districts)
    ;(map.getSource('mask') as maplibregl.GeoJSONSource).setData(isolate ? (maskFor(p.pcs, p.pcPick) ?? EMPTY) : EMPTY)
    map.setPaintProperty('mask', 'fill-opacity', look.others === 'fade' ? 0.6 : 0.94)
    // 3D: raised seats; height follows the zoom of what is in view
    const raise = look.d3 && look.raise > 0
    on('ac-3d', raise)
    if (raise) {
      const h = look.raise * 1000 * 2 ** (11.7 - fitZoom)
      map.setFilter('ac-3d', isolate ? inPc : null)
      map.setPaintProperty('ac-3d', 'fill-extrusion-color', vis.acLines ? ['get', 'c'] : ['get', 'pc'])
      map.setPaintProperty('ac-3d', 'fill-extrusion-height', ['case', ['==', ['get', 'no'], p.selected ?? -1], h * 2, p.pcPick !== null && !isolate ? ['case', inPc, h * 1.6, h * 0.6] : h])
      map.setPaintProperty('ac-fill', 'fill-opacity', 0)
    }
  }, [ready, look, vis.acLines, vis.mandalLines, vis.mandalNames, vis.villageLines, vis.villageNames, vis.districts, p.pcPick, p.pcs, p.selected, fitZoom])

  // 3D camera
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    if (look.d3 && map.getPitch() < 20) map.easeTo({ pitch: 55, bearing: -18, duration: 700 })
    if (!look.d3 && map.getPitch() > 0) map.easeTo({ pitch: 0, bearing: 0, duration: 600 })
  }, [ready, look.d3])

  // villages: loaded the first time they are needed
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || villagesAsked.current || !(vis.villageLines || vis.villageNames || level === 'mandal')) return
    villagesAsked.current = true
    loadVillages('state-map', () => []).then((v) => {
      ;(map.getSource('villages') as maplibregl.GeoJSONSource).setData(v.polys)
      ;(map.getSource('village-names') as maplibregl.GeoJSONSource).setData(v.names)
    }, () => { villagesAsked.current = false })
  }, [ready, vis.villageLines, vis.villageNames, level])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.setFilter('ac-sel', ['==', ['get', 'no'], p.selected ?? -1])
  }, [ready, p.selected])

  // AC names (HTML chips) and PC names
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const m of acMarkers.current) m.m.remove()
    for (const m of pcMarkers.current) m.m.remove()
    acMarkers.current = []
    pcMarkers.current = []
    for (const s of [...p.plan.seats].sort((a, b) => b.pop - a.pop)) {
      if (!s.lp) continue
      const el = document.createElement('div')
      el.className = 'planner-ac-label'
      const r = s.res && s.res !== 'GEN' ? ` (${s.res})` : ''
      el.textContent = look.acNameStyle === 'num' ? `${s.no}${r}` : look.acNameStyle === 'name' ? `${s.name}${r}` : `${s.no}. ${s.name}${r}`
      const c = look.acColors === 'pc' ? pcFill(pcIdx.get(s.no) ?? 0, p.order) : colors.get(s.no) ?? '#e2e8f0'
      el.style.background = c
      el.style.color = inkOn(c)
      acMarkers.current.push({ m: new maplibregl.Marker({ element: el }).setLngLat(s.lp).addTo(map), no: s.no, el })
    }
    p.plan.pcs.forEach((pc, i) => {
      const seats = p.plan.seats.filter((s) => pc.acs.includes(s.no) && s.lp)
      if (!seats.length) return
      let sx = 0, sy = 0, w = 0
      for (const s of seats) { sx += s.lp![0] * s.pop; sy += s.lp![1] * s.pop; w += s.pop }
      const at = seats.reduce((a, s) => ((s.lp![0] - sx / w) ** 2 + (s.lp![1] - sy / w) ** 2 < (a.lp![0] - sx / w) ** 2 + (a.lp![1] - sy / w) ** 2 ? s : a)).lp!
      const el = document.createElement('div')
      el.className = 'models-pc-label'
      el.innerHTML = `<b>PC ${pc.no}</b> ${pc.name.replace(/[<>&]/g, '')}${pc.res && pc.res !== 'GEN' ? ` (${pc.res})` : ''}`
      el.style.borderColor = pcBorderColor(look, i, p.order)
      el.style.background = pcFill(i, p.order)
      el.style.color = inkOn(pcFill(i, p.order))
      el.dataset.full = el.innerHTML
      el.dataset.short = `<b>PC ${pc.no}</b>`
      el.dataset.tiny = `<b>${pc.no}</b>`
      const shape = p.pcs.features.find((f) => f.properties.no === pc.no)
      const area = shape ? areaOf(polysOf(shape.geometry) as number[][][][]) : 0
      pcMarkers.current.push({ m: new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map), el, area })
    })
    // names of the biggest PCs first, so as many full names as possible fit
    pcMarkers.current.sort((a, b) => b.area - a.area)
  }, [ready, p.plan, p.pcs, colors, pcIdx, look.acNameStyle, look.acColors, look.pcBorder, p.order]) // eslint-disable-line react-hooks/exhaustive-deps

  // which names show, and tidy them after every move
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const want = pickedAcs && look.others !== 'show' ? new Set(pickedAcs) : null
    for (const a of acMarkers.current) a.el.dataset.off = vis.acNames && (!want || want.has(a.no)) ? '0' : '1'
    for (const m of pcMarkers.current) m.el.dataset.off = vis.pcNames ? '0' : '1'
    // phones: names a little smaller, so more of them fit
    const k = (box.current?.clientWidth ?? 800) < 600 ? 0.82 : 1
    box.current?.style.setProperty('--pl-scale', String(look.acNameSize * k))
    box.current?.style.setProperty('--pc-scale', String(look.pcNameSize * k))
    let raf = 0
    const tidy = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4)
        const taken = declutter(pcMarkers.current.map((m) => m.el))
        declutter(acMarkers.current.map((m) => m.el), taken)
      })
    }
    tidy()
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf) }
  }, [ready, p.plan, vis.acNames, vis.pcNames, pickedAcs, look.others, look.acNameSize, look.pcNameSize, look.acNameStyle, look.acColors, look.pcBorder, colors])

  const hs = hover ? p.plan.seats.find((s) => s.no === hover.no) : null
  const hpc = hs ? p.plan.pcs.find((x) => x.acs.includes(hs.no)) : null
  const showPc = !!(hpc && !vis.acLines)
  const lv: Level = level === 'state' && (p.pcPick !== null || flat) ? 'ac' : level
  const next = lv === 'state' ? 'Tap a PC or zoom in for its Assembly seats' : lv === 'ac' ? 'Zoom in for mandals' : lv === 'mandal' ? 'Zoom in for villages' : ''
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="model-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {ready ? (
        <div className="pointer-events-none absolute bottom-8 left-3 z-10 flex flex-wrap items-center gap-1.5">
          <span className="flex items-center gap-1.5 rounded-lg bg-ink-950/85 px-2.5 py-1 text-[11.5px] font-bold text-white shadow-lift" data-testid="map-level"><Layers className="h-3.5 w-3.5" />Showing: {look.byZoom ? LEVEL_NAME[lv] : 'All lines'}</span>
          {look.byZoom && next ? <span className="hidden rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-ink-700 shadow-lift sm:inline">{next}</span> : null}
        </div>
      ) : null}
      {ready ? (
        <button onClick={() => p.onLook({ ...look, d3: !look.d3 })} className={cx('absolute right-[10px] top-[108px] z-10 flex h-[29px] w-[29px] items-center justify-center rounded-md text-[11px] font-extrabold shadow-lift ring-1 ring-black/10', look.d3 ? 'bg-gold-500 text-ink-950' : 'bg-white text-ink-800')} title={look.d3 ? 'Back to a flat map' : '3D view: tilt the map and raise the seats (drag with the right mouse button or two fingers to turn and tilt)'} data-testid="map-3d">
          {look.d3 ? '2D' : <span className="flex items-center"><Box className="h-3.5 w-3.5" /></span>}
        </button>
      ) : null}
      {hs && hover ? (
        <div className="pointer-events-none absolute z-10 max-w-[300px] rounded-xl bg-white/95 px-3 py-2 text-[11.5px] shadow-lift ring-1 ring-ink-100" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 310), top: hover.y + 14 }}>
          {showPc && hpc ? (
            <>
              <p className="font-display text-[13px] font-extrabold text-ink-950">PC {hpc.no}. {hpc.name}</p>
              <p className="text-ink-500">{resLabel(hpc.res)} · {hpc.acs.length} ACs{hpc.pop !== null ? ` · population ${fmt(hpc.pop)}` : ''}</p>
              <p className="mt-1 text-[10.5px] font-semibold text-amber-700">Tap to see this PC alone</p>
            </>
          ) : (
            <>
              <p className="font-display text-[13px] font-extrabold text-ink-950">AC {hs.no}. {hs.name}</p>
              <p className="text-ink-500">{hs.district}{hpc ? ` · PC ${hpc.no} ${hpc.name}` : ''} · {resLabel(hs.res)}</p>
              <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(hs.pop)}{hs.dev !== null ? ` (${hs.dev > 0 ? '+' : ''}${hs.dev.toFixed(1)}%)` : ''}</p>
              <p className="tabular-nums text-ink-700">SC {hs.sc?.toFixed(1) ?? '—'}% · ST {hs.st?.toFixed(1) ?? '—'}%{hs.mu !== null ? ` · Muslim (est.) ${hs.mu.toFixed(1)}%` : ''}</p>
              <p className="mt-1 text-[10.5px] text-ink-500">{hs.units.slice(0, 12).join(', ')}{hs.units.length > 12 ? ` +${hs.units.length - 12} more` : ''}</p>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
