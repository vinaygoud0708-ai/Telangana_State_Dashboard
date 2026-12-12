import { useEffect, useRef, useState, type ReactNode } from 'react'
import maplibregl from 'maplibre-gl'
import type { StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection, MultiLineString, MultiPolygon } from 'geojson'
import { inkOn } from '../../planner/colors'

/**
 * Map of the Plan editor (same look as the planner): mandal fills coloured by seat, thin blue mandal lines,
 * black Assembly seat lines, red Lok Sabha lines, dashed district lines; seat labels as chips.
 * With a seat picked, a click adds the mandal to it (or takes it out if it is already there) and Shift + drag paints;
 * the first mandal of a stroke decides add or take out, and the whole stroke is one undo step.
 */
export interface SeatLabel { k: number; text: string; at: [number, number]; color: string; pop: number; active: boolean }
interface Props {
  units: FeatureCollection<MultiPolygon>
  acLines: MultiLineString
  pcLines: MultiLineString
  /** outline of the selected Assembly seat */
  activeLines: MultiLineString
  /** outline of the selected Lok Sabha seat */
  pcSelLines: MultiLineString
  mandalLines: MultiLineString
  districtLines: MultiLineString
  names: FeatureCollection
  labels: SeatLabel[]
  bbox: [number, number, number, number]
  /** fit to this box when `focusKey` changes */
  focus: { box: [number, number, number, number]; key: string } | null
  activeSeat: number | null
  selectedUnit: number | null
  basemap: boolean
  showLabels: boolean
  mandalNames: boolean
  fill: number
  bold: boolean
  padRight?: number
  describe: (i: number) => ReactNode
  onStrokeStart: () => void
  onUnit: (i: number) => void
  onStrokeEnd: () => void
  /** click without a picked seat (or with Alt): look at a mandal */
  onPick: (i: number | null) => void
  onMap?: (m: maplibregl.Map) => void
}
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
const NONE: MultiLineString = { type: 'MultiLineString', coordinates: [] }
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
const line = (g: MultiLineString) => ({ type: 'Feature' as const, properties: {}, geometry: g })

export function EditMap(p: Props) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; i: number } | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])
  const live = useRef(p)
  live.current = p

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: live.current.bbox, fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true }, maxZoom: 15, boxZoom: false, doubleClickZoom: false, canvasContextAttributes: { preserveDrawingBuffer: true },
    })
    mapRef.current = map
    live.current.onMap?.(map)
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      map.addSource('units', { type: 'geojson', data: EMPTY })
      for (const s of ['mandal-lines', 'district-lines', 'ac-lines', 'pc-lines', 'active-lines', 'pc-sel-lines']) map.addSource(s, { type: 'geojson', data: line(NONE) })
      map.addSource('names', { type: 'geojson', data: EMPTY })
      map.addLayer({ id: 'unit-fill', type: 'fill', source: 'units', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.75 } })
      map.addLayer({ id: 'unit-free', type: 'line', source: 'units', filter: ['<', ['get', 'own'], 0], paint: { 'line-color': '#e11d48', 'line-width': 1.4, 'line-dasharray': [2, 1.5] } })
      map.addLayer({ id: 'mandal-line', type: 'line', source: 'mandal-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#2563eb', 'line-opacity': 0.7 } })
      map.addLayer({ id: 'district-line', type: 'line', source: 'district-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#475569', 'line-dasharray': [3, 2] } })
      map.addLayer({ id: 'ac-line', type: 'line', source: 'ac-lines', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#0b1220' } })
      map.addLayer({ id: 'pc-line', type: 'line', source: 'pc-lines', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#dc2626' } })
      map.addLayer({ id: 'pc-on', type: 'line', source: 'pc-sel-lines', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#0b1220', 'line-width': 5, 'line-opacity': 0.9 } })
      map.addLayer({ id: 'seat-on', type: 'line', source: 'active-lines', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#f59e0b', 'line-width': 4, 'line-opacity': 0.95 } })
      map.addLayer({ id: 'unit-sel', type: 'line', source: 'units', filter: ['==', ['get', 'i'], -1], paint: { 'line-color': '#000000', 'line-width': 3.2 } })
      map.addLayer({ id: 'names', type: 'symbol', source: 'names', minzoom: 7.4, layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.4, 9, 11, 13], 'text-padding': 3, 'text-max-width': 8,
        'symbol-sort-key': ['-', 0, ['get', 'p']],
      }, paint: { 'text-color': '#1e3a8a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } })
      setReady(true)
    })

    // clicks and Shift + drag strokes
    let painting = false
    let seen = new Set<number>()
    const unitAt = (pt: maplibregl.Point) => {
      const f = map.queryRenderedFeatures(pt, { layers: ['unit-fill'] })[0]
      return f ? Number(f.properties?.i) : null
    }
    const hit = (i: number | null) => { if (i === null || seen.has(i)) return; seen.add(i); live.current.onUnit(i) }
    map.on('click', (e) => {
      const i = unitAt(e.point)
      if (live.current.activeSeat === null || e.originalEvent.altKey) { live.current.onPick(i); return }
      if (e.originalEvent.shiftKey || i === null) return
      seen = new Set()
      live.current.onStrokeStart(); hit(i); live.current.onStrokeEnd()
    })
    map.on('mousedown', (e) => {
      if (!e.originalEvent.shiftKey || live.current.activeSeat === null) return
      e.preventDefault()
      map.dragPan.disable()
      painting = true
      seen = new Set()
      live.current.onStrokeStart()
      hit(unitAt(e.point))
    })
    const end = () => { if (!painting) return; painting = false; map.dragPan.enable(); live.current.onStrokeEnd() }
    map.on('mouseup', end)
    window.addEventListener('mouseup', end)
    map.on('mousemove', (e) => {
      const i = unitAt(e.point)
      if (painting) hit(i)
      setHover(i !== null ? { x: e.point.x, y: e.point.y, i } : null)
      map.getCanvas().style.cursor = i !== null ? (live.current.activeSeat !== null ? 'crosshair' : 'pointer') : ''
    })
    map.on('mouseout', () => setHover(null))
    return () => { window.removeEventListener('mouseup', end); map.remove() }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource('units') as maplibregl.GeoJSONSource).setData(p.units)
    ;(map.getSource('ac-lines') as maplibregl.GeoJSONSource).setData(line(p.acLines))
    ;(map.getSource('pc-lines') as maplibregl.GeoJSONSource).setData(line(p.pcLines))
    ;(map.getSource('active-lines') as maplibregl.GeoJSONSource).setData(line(p.activeLines))
    ;(map.getSource('pc-sel-lines') as maplibregl.GeoJSONSource).setData(line(p.pcSelLines))
  }, [ready, p.units, p.acLines, p.pcLines, p.activeLines, p.pcSelLines])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource('mandal-lines') as maplibregl.GeoJSONSource).setData(line(p.mandalLines))
    ;(map.getSource('district-lines') as maplibregl.GeoJSONSource).setData(line(p.districtLines))
    ;(map.getSource('names') as maplibregl.GeoJSONSource).setData(p.names)
  }, [ready, p.mandalLines, p.districtLines, p.names])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.setFilter('unit-sel', ['==', ['get', 'i'], p.selectedUnit ?? -1])
  }, [ready, p.selectedUnit])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !p.focus) return
    const t = setTimeout(() => { map.resize(); map.fitBounds(p.focus!.box, { padding: { top: 50, bottom: 30, left: 30, right: 30 + (p.padRight ?? 0) }, duration: 450, maxZoom: 11.5 }) }, 120)
    return () => clearTimeout(t)
  }, [ready, p.focus?.key, p.padRight]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const k = p.bold ? 1.8 : 1
    const zw = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 6, a * k, 10, b * k] as unknown as maplibregl.ExpressionSpecification
    map.setPaintProperty('unit-fill', 'fill-opacity', p.fill)
    map.setPaintProperty('ac-line', 'line-width', zw(0.9, 2.2))
    map.setPaintProperty('pc-line', 'line-width', zw(2.2, 4.4))
    map.setPaintProperty('mandal-line', 'line-width', zw(0.3, 1.1))
    map.setPaintProperty('district-line', 'line-width', zw(0.8, 1.8))
    map.setLayoutProperty('light', 'visibility', p.basemap ? 'visible' : 'none')
    map.setLayoutProperty('names', 'visibility', p.mandalNames ? 'visible' : 'none')
  }, [ready, p.fill, p.bold, p.basemap, p.mandalNames])

  // seat labels (chips), largest first, decluttered
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const m of markers.current) m.remove()
    markers.current = []
    if (!p.showLabels) return
    const els: HTMLElement[] = []
    for (const s of [...p.labels].sort((a, b) => Number(b.active) - Number(a.active) || b.pop - a.pop)) {
      const el = document.createElement('div')
      el.className = 'planner-ac-label'
      el.textContent = s.text
      el.style.background = s.color
      el.style.color = inkOn(s.color)
      if (s.active) el.style.boxShadow = '0 0 0 2.5px #d6a93b, 0 2px 6px rgba(7,12,22,.3)'
      els.push(el)
      markers.current.push(new maplibregl.Marker({ element: el }).setLngLat(s.at).addTo(map))
    }
    let raf = 0
    const tidy = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4); declutter(els) }) }
    tidy()
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf) }
  }, [ready, p.labels, p.showLabels])

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="edit-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {hover ? (
        <div className="pointer-events-none absolute z-10 max-w-[300px] rounded-xl bg-white/95 px-3 py-2 text-[11.5px] shadow-lift ring-1 ring-ink-100" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 310), top: hover.y + 14 }}>
          {p.describe(hover.i)}
        </div>
      ) : null}
    </div>
  )
}
