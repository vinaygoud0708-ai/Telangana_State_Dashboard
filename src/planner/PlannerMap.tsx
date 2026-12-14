import { labelIn } from '../theme/i18n'
import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { mapLook } from '../theme/mapLook'
import type { StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import { data, mandalById, regionBounds, villageById } from '../lib/data'
import { cx, fmt } from '../lib/format'
import type { Geo } from './geo'
import { boundaryLines, labelPoint } from './geo'
import type { PickLevel, Plan } from './model'
import { acIndex, areaLabel, areaVillages } from './model'
import type { Rollup } from './rollup'
import { inkOn } from './colors'
import { refGeo } from './refLayers'
/** map name chips: screen readers read the chip's own text (not the default "Map marker") */
const named = (el: HTMLElement) => { el.setAttribute('aria-label', el.textContent ?? ''); return el }

interface Props {
  geo: Geo
  plan: Plan
  roll: Rollup
  level: PickLevel
  activeAcId: string | null
  basemap: boolean
  /** proposed AC and PC names */
  showLabels: boolean
  showMandals: boolean
  showVillages: boolean
  /** fill strength of assigned areas (0.2..1) */
  fill: number
  /** thicker AC, PC and mandal lines (presentation) */
  bold: boolean
  /** colour per AC id that replaces the plan colours (e.g. colour by reservation) */
  acColor?: Map<string, string> | null
  /** colour per village that replaces every fill (e.g. the 2025 voter gap of today's seats) */
  villageColor?: Map<string, string> | null
  /** reference layers from the owner's studies */
  refs?: { oldDistricts: boolean; seats2008: boolean; split: boolean }
  /** a stroke: start (first area decides add or remove), more areas, end (one undo step) */
  onStrokeStart: () => void
  onArea: (ids: string[]) => void
  onStrokeEnd: () => void
  onMap?: (m: maplibregl.Map) => void
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }

const mandalPoints: FeatureCollection = {
  type: 'FeatureCollection',
  features: data.mandals.filter((m) => m.labelPoint).map((m) => ({ type: 'Feature', properties: { name: m.name, pop: m.population }, geometry: { type: 'Point', coordinates: m.labelPoint! } })),
}
const villagePoints: FeatureCollection = {
  type: 'FeatureCollection',
  features: data.villages.filter((v) => v.labelPoint && v.population > 0).map((v) => ({ type: 'Feature', properties: { name: v.name, pop: v.population }, geometry: { type: 'Point', coordinates: v.labelPoint! } })),
}

/** Hide name labels that would overlap one already shown (earlier in the list wins). */
function declutter(els: HTMLElement[]) {
  const shown: DOMRect[] = []
  for (const el of els) el.style.visibility = 'hidden'
  for (const el of els) {
    const r = el.getBoundingClientRect()
    if (!r.width) continue
    const hit = shown.some((o) => r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 1 && r.bottom > o.top - 1)
    if (!hit) { el.style.visibility = 'visible'; shown.push(r) }
  }
}

function style(): StyleSpecification {
  const L = mapLook()
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      light: { type: 'raster', tiles: L.tiles, tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors © CARTO' },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': L.bg } },
      { id: 'light', type: 'raster', source: 'light', paint: { 'raster-opacity': 0.9 } },
    ],
  }
}

export function PlannerMap(p: Props) {
  const L = mapLook()
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; vid: string } | null>(null)
  const prevColors = useRef(new Map<string, string>())
  const prevHover = useRef<string[]>([])
  const markers = useRef<maplibregl.Marker[]>([])
  const live = useRef(p)
  live.current = p

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: regionBounds, fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true }, maxZoom: 16, boxZoom: false, doubleClickZoom: false,
      fadeDuration: 0,
    })
    mapRef.current = map
    live.current.onMap?.(map)
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      const g = live.current.geo
      map.addSource('villages', { type: 'geojson', data: g.villages, promoteId: 'id' })
      map.addSource('mandal-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: g.mandalLines } })
      map.addSource('district-lines', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: g.districtLines } })
      map.addSource('outline', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: g.outline } })
      map.addSource('ac-lines', { type: 'geojson', data: EMPTY })
      map.addSource('pc-lines', { type: 'geojson', data: EMPTY })
      map.addLayer({ id: 'village-fill', type: 'fill', source: 'villages', paint: {
        'fill-color': ['coalesce', ['feature-state', 'c'], L.empty],
        'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.95, ['to-boolean', ['feature-state', 'c']], 0.72, 0.12],
      } })
      // village outlines: thin but always visible once zoomed in; mandal outlines: thick with a white casing; districts: thickest
      map.addLayer({ id: 'village-line', type: 'line', source: 'villages', minzoom: 7.5, paint: { 'line-color': L.lineSoft, 'line-width': ['interpolate', ['linear'], ['zoom'], 7.5, 0.25, 10, 0.6, 13, 1.1], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7.5, 0.25, 9, 0.5, 12, 0.75] } })
      map.addLayer({ id: 'mandal-casing', type: 'line', source: 'mandal-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': L.dark ? '#0a1324' : '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.6, 8, 3, 10, 4.4, 13, 6], 'line-opacity': 0.85 } })
      map.addLayer({ id: 'mandal-line', type: 'line', source: 'mandal-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': L.dark ? '#d4def2' : '#1e293b', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 8, 1.4, 10, 2.2, 13, 3] } })
      map.addLayer({ id: 'district-line', type: 'line', source: 'district-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': L.lineStrong, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.6, 8, 2.6, 10, 3.8, 13, 5] } })
      map.addLayer({ id: 'ac-line', type: 'line', source: 'ac-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.2, 10, 2.6] } })
      map.addLayer({ id: 'ac-line-core', type: 'line', source: 'ac-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#0b1220', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 10, 1] } })
      map.addLayer({ id: 'pc-line', type: 'line', source: 'pc-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#0b1220', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.6, 10, 5] } })
      map.addLayer({ id: 'outline', type: 'line', source: 'outline', paint: { 'line-color': L.lineStrong, 'line-width': 1.6 } })
      map.addSource('ref-old', { type: 'geojson', data: EMPTY })
      map.addSource('ref-seats', { type: 'geojson', data: EMPTY })
      map.addSource('ref-split', { type: 'geojson', data: EMPTY })
      map.addSource('ref-seat-names', { type: 'geojson', data: EMPTY })
      map.addLayer({ id: 'ref-seats', type: 'line', source: 'ref-seats', layout: { 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': '#0f172a', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.9, 10, 1.8], 'line-dasharray': [3, 2] } })
      map.addLayer({ id: 'ref-split', type: 'line', source: 'ref-split', layout: { 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': '#e11d48', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.2, 10, 4], 'line-opacity': 0.9 } })
      map.addLayer({ id: 'ref-old', type: 'line', source: 'ref-old', layout: { 'line-join': 'round', visibility: 'none' }, paint: { 'line-color': '#7c3aed', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 3, 10, 6], 'line-dasharray': [2, 1], 'line-opacity': 0.9 } })
      map.addLayer({ id: 'ref-seat-names', type: 'symbol', source: 'ref-seat-names', layout: {
        visibility: 'none', 'text-field': ['get', 't'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 9.5, 10, 13], 'text-padding': 2, 'text-max-width': 8,
      }, paint: { 'text-color': ['case', ['get', 'split'], L.dark ? '#fb7185' : '#be123c', L.textStrong], 'text-halo-color': L.halo, 'text-halo-width': 1.8 } })
      map.addSource('mandal-names', { type: 'geojson', data: mandalPoints })
      map.addSource('village-names', { type: 'geojson', data: villagePoints })
      map.addLayer({ id: 'village-names', type: 'symbol', source: 'village-names', minzoom: 10, layout: {
        visibility: live.current.showVillages ? 'visible' : 'none',
        'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 10, 14, 13],
        'symbol-sort-key': ['-', 0, ['get', 'pop']], 'text-padding': 3, 'text-max-width': 8,
      }, paint: { 'text-color': L.text, 'text-halo-color': L.halo, 'text-halo-width': 1.4 } })
      map.addLayer({ id: 'mandal-names', type: 'symbol', source: 'mandal-names', minzoom: 7.5, layout: {
        visibility: live.current.showMandals ? 'visible' : 'none',
        'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.5, 10, 11, 14], 'text-transform': 'uppercase', 'text-letter-spacing': 0.06,
        'symbol-sort-key': ['-', 0, ['get', 'pop']], 'text-padding': 4, 'text-max-width': 9,
      }, paint: { 'text-color': L.textMuted, 'text-halo-color': L.halo, 'text-halo-width': 1.8 } })
      setReady(true)
    })

    // ---- clicks and Shift + drag strokes
    let painting = false
    let seen = new Set<string>()
    const vidAt = (pt: maplibregl.Point) => {
      const f = map.queryRenderedFeatures(pt, { layers: ['village-fill'] })[0]
      return f ? String(f.properties?.id ?? f.id) : null
    }
    const areaKey = (vid: string) => {
      const v = villageById.get(vid)!
      const lv = live.current.level
      return lv === 'village' ? vid : lv === 'mandal' ? `m:${v.mandalId}` : `d:${v.district}`
    }
    const hit = (vid: string | null) => {
      if (!vid) return
      const k = areaKey(vid)
      if (seen.has(k)) return
      seen.add(k)
      live.current.onArea(areaVillages(vid, live.current.level))
    }
    map.on('click', (e) => {
      if (!live.current.activeAcId || e.originalEvent.shiftKey) return
      const vid = vidAt(e.point)
      if (!vid) return
      seen = new Set()
      live.current.onStrokeStart()
      hit(vid)
      live.current.onStrokeEnd()
    })
    map.on('mousedown', (e) => {
      if (!e.originalEvent.shiftKey || !live.current.activeAcId) return
      e.preventDefault()
      map.dragPan.disable()
      painting = true
      seen = new Set()
      live.current.onStrokeStart()
      hit(vidAt(e.point))
    })
    const end = () => {
      if (!painting) return
      painting = false
      map.dragPan.enable()
      live.current.onStrokeEnd()
    }
    map.on('mouseup', end)
    window.addEventListener('mouseup', end)
    map.on('mousemove', (e) => {
      if (painting) hit(vidAt(e.point))
      const vid = vidAt(e.point)
      setHover(vid ? { x: e.point.x, y: e.point.y, vid } : null)
      map.getCanvas().style.cursor = vid && live.current.activeAcId ? 'pointer' : ''
    })
    map.on('mouseout', () => setHover(null))
    return () => { window.removeEventListener('mouseup', end); map.remove() }
  }, [])

  // ---- colours from the assignment table (only villages whose colour changed are touched)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const idx = acIndex(p.plan)
    const next = new Map<string, string>()
    if (p.villageColor) for (const [vid, c] of p.villageColor) next.set(vid, c)
    else for (const [vid, a] of Object.entries(p.plan.assign)) {
      const r = idx.get(a)
      if (r && !r.ac.hidden && !r.pc.hidden) next.set(vid, p.acColor?.get(a) ?? r.ac.color)
    }
    const prev = prevColors.current
    for (const [vid] of prev) if (!next.has(vid)) map.setFeatureState({ source: 'villages', id: vid }, { c: null })
    for (const [vid, c] of next) if (prev.get(vid) !== c) map.setFeatureState({ source: 'villages', id: vid }, { c })
    prevColors.current = next
    const acOf = (v: string) => p.plan.assign[v]
    const pcOf = (v: string) => { const a = p.plan.assign[v]; return a ? idx.get(a)?.pc.id : undefined }
    ;(map.getSource('ac-lines') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: boundaryLines(p.geo, acOf) })
    ;(map.getSource('pc-lines') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: boundaryLines(p.geo, pcOf) })
  }, [ready, p.plan, p.geo, p.acColor, p.villageColor])

  // ---- reference layers (computed the first time one is switched on)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const r = p.refs ?? { oldDistricts: false, seats2008: false, split: false }
    if (r.oldDistricts || r.seats2008 || r.split) {
      const g = refGeo(p.geo)
      const set = (id: string, geometry: GeoJSON.MultiLineString) => (map.getSource(id) as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry })
      set('ref-old', g.oldDistricts); set('ref-seats', g.seats); set('ref-split', g.split)
      ;(map.getSource('ref-seat-names') as maplibregl.GeoJSONSource).setData(g.seatLabels)
    }
    const vis = (id: string, on: boolean) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none')
    vis('ref-old', r.oldDistricts); vis('ref-seats', r.seats2008); vis('ref-seat-names', r.seats2008); vis('ref-split', r.split)
  }, [ready, p.geo, p.refs?.oldDistricts, p.refs?.seats2008, p.refs?.split])

  // ---- labels: the AC and PC names the person typed (HTML markers, decluttered so they never overlap)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const m of markers.current) m.remove()
    markers.current = []
    if (!p.showLabels) return
    const els: HTMLElement[] = []
    const pcEls: HTMLElement[] = []
    for (const pc of p.roll.pcs) {
      if (pc.pc.hidden || !pc.t.villages) continue
      const pt = labelPoint(pc.acs.flatMap((a) => a.ids))
      if (!pt) continue
      const el = document.createElement('div')
      el.className = 'planner-pc-label'
      el.textContent = pc.pc.name ? labelIn(pc.pc.name) : `PC ${pc.no}`
      pcEls.push(el)
      markers.current.push(new maplibregl.Marker({ element: named(el), offset: [0, -24] }).setLngLat(pt).addTo(map))
    }
    const acs = p.roll.acs.filter((r) => !r.ac.hidden && !r.pc.hidden && r.ids.length).sort((a, b) => b.t.population - a.t.population)
    for (const r of acs) {
      const pt = labelPoint(r.ids)
      if (!pt) continue
      const el = document.createElement('div')
      el.className = 'planner-ac-label'
      el.textContent = r.ac.name ? labelIn(r.ac.name) : `AC ${r.no}`
      el.title = `${r.no}. ${r.ac.name} (${r.pc.name})`
      const bg = p.acColor?.get(r.ac.id) ?? r.ac.color
      el.style.background = bg
      el.style.color = inkOn(bg)
      els.push(el)
      markers.current.push(new maplibregl.Marker({ element: named(el) }).setLngLat(pt).addTo(map))
    }
    const all = [...pcEls, ...els]
    let raf = 0
    const tidy = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4)
        declutter(all)
      })
    }
    tidy()
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf) }
  }, [ready, p.roll, p.showLabels, p.acColor])

  // ---- presentation style: fill strength and line weight
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const k = p.bold ? 1.8 : 1
    const zw = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 6, a * k, 10, b * k] as unknown as maplibregl.ExpressionSpecification
    map.setPaintProperty('village-fill', 'fill-opacity', ['case', ['boolean', ['feature-state', 'hover'], false], Math.min(1, p.fill + 0.2), ['to-boolean', ['feature-state', 'c']], p.fill, 0.12])
    map.setPaintProperty('ac-line', 'line-width', zw(1.2, 2.6))
    map.setPaintProperty('ac-line-core', 'line-width', zw(0.5, 1))
    map.setPaintProperty('pc-line', 'line-width', zw(2.6, 5))
    map.setPaintProperty('mandal-line', 'line-width', zw(0.7, 2.2))
    map.setPaintProperty('mandal-casing', 'line-width', zw(1.6, 4.4))
  }, [ready, p.fill, p.bold])

  // ---- mandal and village name layers
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    map.setLayoutProperty('mandal-names', 'visibility', p.showMandals ? 'visible' : 'none')
    map.setLayoutProperty('village-names', 'visibility', p.showVillages ? 'visible' : 'none')
  }, [ready, p.showMandals, p.showVillages])

  // ---- basemap toggle
  useEffect(() => {
    const map = mapRef.current
    if (ready && map) map.setLayoutProperty('light', 'visibility', p.basemap ? 'visible' : 'none')
  }, [ready, p.basemap])

  // ---- hover: highlight the whole area a click would take
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const id of prevHover.current) map.setFeatureState({ source: 'villages', id }, { hover: false })
    const ids = hover && p.activeAcId ? areaVillages(hover.vid, p.level) : hover ? [hover.vid] : []
    for (const id of ids) map.setFeatureState({ source: 'villages', id }, { hover: true })
    prevHover.current = ids
  }, [ready, hover?.vid, p.level, p.activeAcId])

  const hv = hover ? villageById.get(hover.vid) : null
  const idx = acIndex(p.plan)
  const hr = hv ? idx.get(p.plan.assign[hv.id]) : undefined
  const act = p.activeAcId ? idx.get(p.activeAcId) : undefined
  let hint = ''
  if (hv && act) {
    const ids = areaVillages(hv.id, p.level)
    const all = ids.every((id) => p.plan.assign[id] === act.ac.id)
    hint = all ? `Click to remove ${areaLabel(hv.id, p.level)} from ${act.ac.name}` : `Click to add ${areaLabel(hv.id, p.level)} to ${act.ac.name}`
  }
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="planner-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {hv && hover ? (
        <div className="pointer-events-none absolute z-10 max-w-[280px] rounded-xl bg-white/95 px-3 py-2 text-[11.5px] shadow-lift ring-1 ring-ink-100" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 290), top: hover.y + 14 }}>
          <p className="font-display text-[13px] font-extrabold text-ink-950">{hv.name}</p>
          <p className="text-ink-500">{mandalById.get(hv.mandalId)?.name ?? hv.mandalName} mandal · {hv.district}</p>
          <p className="mt-0.5 tabular-nums text-ink-700">Population {fmt(hv.population)} · SC {fmt(hv.sc)} · ST {fmt(hv.st)}</p>
          <p className={cx('mt-1 font-semibold', hr ? 'text-ink-900' : 'text-ink-400')}>
            {hr ? <><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: hr.ac.color }} />{hr.no}. {hr.ac.name} · {hr.pc.name}</> : 'Not assigned yet'}
          </p>
          {hint ? <p className="mt-1 text-[10.5px] text-teal-500">{hint}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
