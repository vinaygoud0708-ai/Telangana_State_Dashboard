import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import type { StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import { fmt } from '../lib/format'
import { inkOn } from '../planner/colors'
import type { Base, ModelPlan, PcShapes, PlanGeo } from './data'
import { outline, resLabel, seatColors } from './data'

/** Map of one imported plan: AC fills, black AC lines, red PC lines, blue mandal lines (the owner's map style). */
interface Props {
  base: Base
  plan: ModelPlan
  geo: PlanGeo
  pcs: PcShapes
  selected: number | null
  onSelect: (no: number | null) => void
  basemap: boolean
  labels: boolean
  mandalNames: boolean
  fill: number
  bold: boolean
  /** seats to zoom to (a Lok Sabha seat); null = whole plan */
  focus: number[] | null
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
function declutter(els: HTMLElement[]) {
  const shown: DOMRect[] = []
  for (const el of els) el.style.visibility = 'hidden'
  for (const el of els) {
    const r = el.getBoundingClientRect()
    if (!r.width) continue
    if (!shown.some((o) => r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 1 && r.bottom > o.top - 1)) { el.style.visibility = 'visible'; shown.push(r) }
  }
}

export function ModelMap(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; no: number } | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])
  const live = useRef(p)
  live.current = p

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: live.current.geo.bbox, fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true }, maxZoom: 14, canvasContextAttributes: { preserveDrawingBuffer: true },
    })
    mapRef.current = map
    live.current.onMap?.(map)
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      const b = live.current.base
      map.addSource('acs', { type: 'geojson', data: EMPTY, promoteId: 'no' })
      map.addSource('mandal-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: b.mandalLines } })
      map.addSource('district-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: b.districtLines } })
      map.addSource('ac-lines', { type: 'geojson', data: EMPTY })
      map.addSource('pc-lines', { type: 'geojson', data: EMPTY })
      map.addSource('mandal-names', { type: 'geojson', data: { type: 'FeatureCollection', features: b.mandalLabels.map(([n, x, y]) => ({ type: 'Feature', properties: { n }, geometry: { type: 'Point', coordinates: [x, y] } })) } })
      map.addLayer({ id: 'ac-fill', type: 'fill', source: 'acs', paint: { 'fill-color': ['coalesce', ['get', 'c'], '#e2e8f0'], 'fill-opacity': 0.75 } })
      map.addLayer({ id: 'mandal-line', type: 'line', source: 'mandal-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#2563eb', 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.4, 9, 1, 12, 1.8] } })
      map.addLayer({ id: 'district-line', type: 'line', source: 'district-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#475569', 'line-dasharray': [3, 2], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 10, 2.2] } })
      map.addLayer({ id: 'ac-line', type: 'line', source: 'ac-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#0b1220', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 10, 1.8] } })
      map.addLayer({ id: 'pc-line', type: 'line', source: 'pc-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#dc2626', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.2, 10, 4.2] } })
      map.addLayer({ id: 'ac-sel', type: 'line', source: 'acs', filter: ['==', ['get', 'no'], -1], paint: { 'line-color': '#d6a93b', 'line-width': 5 } })
      map.addLayer({ id: 'mandal-names', type: 'symbol', source: 'mandal-names', minzoom: 7.6, layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.6, 9.5, 11, 13], 'text-padding': 3, 'text-max-width': 8,
      }, paint: { 'text-color': '#1e3a8a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } })
      setReady(true)
    })
    const noAt = (pt: maplibregl.Point) => {
      const f = map.queryRenderedFeatures(pt, { layers: ['ac-fill'] })[0]
      return f ? Number(f.id ?? f.properties?.no) : null
    }
    map.on('click', (e) => live.current.onSelect(noAt(e.point)))
    map.on('mousemove', (e) => {
      const no = noAt(e.point)
      setHover(no !== null ? { x: e.point.x, y: e.point.y, no } : null)
      map.getCanvas().style.cursor = no !== null ? 'pointer' : ''
    })
    map.on('mouseout', () => setHover(null))
    return () => map.remove()
  }, [])

  // plan data: fills, lines, fit
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const colors = seatColors(p.plan)
    ;(map.getSource('acs') as maplibregl.GeoJSONSource).setData({ ...p.geo.acs, features: p.geo.acs.features.map((f) => ({ ...f, properties: { no: f.properties.no, c: colors.get(f.properties.no) ?? '#e2e8f0' } })) })
    ;(map.getSource('ac-lines') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: p.geo.acLines })
    ;(map.getSource('pc-lines') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: outline(p.pcs) })
  }, [ready, p.plan, p.geo, p.pcs])

  // zoom: whole plan, or the chosen Lok Sabha seat
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    let b = p.geo.bbox
    if (p.focus?.length) {
      const want = new Set(p.focus)
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const f of p.geo.acs.features) {
        if (!want.has(f.properties.no)) continue
        const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
        for (const poly of polys) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      }
      if (Number.isFinite(x0)) b = [x0, y0, x1, y1]
    }
    const t = setTimeout(() => { map.resize(); map.fitBounds(b, { padding: { top: 60, bottom: 30, left: 30, right: 30 + (p.padRight ?? 0) }, duration: 500 }) }, 350)
    return () => clearTimeout(t)
  }, [ready, p.geo, p.focus, p.padRight])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.setFilter('ac-sel', ['==', ['get', 'no'], p.selected ?? -1])
  }, [ready, p.selected])

  // labels: seat number + name (HTML markers, decluttered)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const m of markers.current) m.remove()
    markers.current = []
    if (!p.labels) return
    const colors = seatColors(p.plan)
    const els: HTMLElement[] = []
    const many = p.plan.seats.length > 40
    for (const s of [...p.plan.seats].sort((a, b) => b.pop - a.pop)) {
      if (!s.lp) continue
      const el = document.createElement('div')
      el.className = 'planner-ac-label'
      el.textContent = many ? `${s.no}. ${s.name}` : `${s.no}. ${s.name}${s.res && s.res !== 'GEN' ? ` (${s.res})` : ''}`
      const c = colors.get(s.no) ?? '#e2e8f0'
      el.style.background = c
      el.style.color = inkOn(c)
      els.push(el)
      markers.current.push(new maplibregl.Marker({ element: el }).setLngLat(s.lp).addTo(map))
    }
    let raf = 0
    const tidy = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4); declutter(els) }) }
    tidy()
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf) }
  }, [ready, p.plan, p.labels])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const k = p.bold ? 1.8 : 1
    const zw = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 6, a * k, 10, b * k] as unknown as maplibregl.ExpressionSpecification
    map.setPaintProperty('ac-fill', 'fill-opacity', p.fill)
    map.setPaintProperty('ac-line', 'line-width', zw(0.8, 1.8))
    map.setPaintProperty('pc-line', 'line-width', zw(2.2, 4.2))
    map.setPaintProperty('mandal-line', 'line-width', zw(0.4, 1.2))
    map.setLayoutProperty('light', 'visibility', p.basemap ? 'visible' : 'none')
    map.setLayoutProperty('mandal-names', 'visibility', p.mandalNames ? 'visible' : 'none')
  }, [ready, p.fill, p.bold, p.basemap, p.mandalNames])

  const hs = hover ? p.plan.seats.find((s) => s.no === hover.no) : null
  const hpc = hs ? p.plan.pcs.find((x) => x.acs.includes(hs.no)) : null
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="model-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {hs && hover ? (
        <div className="pointer-events-none absolute z-10 max-w-[300px] rounded-xl bg-white/95 px-3 py-2 text-[11.5px] shadow-lift ring-1 ring-ink-100" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 310), top: hover.y + 14 }}>
          <p className="font-display text-[13px] font-extrabold text-ink-950">{hs.no}. {hs.name}</p>
          <p className="text-ink-500">{hs.district}{hpc ? ` · PC ${hpc.no} ${hpc.name}` : ''} · {resLabel(hs.res)}</p>
          <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(hs.pop)}{hs.dev !== null ? ` (${hs.dev > 0 ? '+' : ''}${hs.dev.toFixed(1)}%)` : ''}</p>
          <p className="tabular-nums text-ink-700">SC {hs.sc?.toFixed(1) ?? '—'}% · ST {hs.st?.toFixed(1) ?? '—'}%{hs.mu !== null ? ` · Muslim (est.) ${hs.mu.toFixed(1)}%` : ''}</p>
          <p className="mt-1 text-[10.5px] text-ink-500">{hs.units.slice(0, 12).join(', ')}{hs.units.length > 12 ? ` +${hs.units.length - 12} more` : ''}</p>
        </div>
      ) : null}
    </div>
  )
}
