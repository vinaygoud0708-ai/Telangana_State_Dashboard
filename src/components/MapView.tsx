import { useT } from '../theme/i18n'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import maplibregl from 'maplibre-gl'
import { mapLook } from '../theme/mapLook'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import { BarChart3, Brush, Crosshair, Globe2, Maximize2, Minimize2 } from 'lucide-react'
import type { PaintState, PaintTool } from '../lib/paint'
import type { Aggregate } from '../lib/aggregate'
import type { BasemapMode, LayerVisibility, MixedTab, SelectionMode, Workspace } from '../types'
import type { Feature, FeatureCollection, Point } from 'geojson'
import { acById, acColors, acGeo, acTints, coveredBy, data, districtGeo, loadDistrictVillages, mandalById, mandalParts, mandalsGeo, parseUnit, partById, partsGeo, partsOn, pcAcs, regionBounds, unitKey, unitPopulation, villageById } from '../lib/data'
import { cx, fmt, pct } from '../lib/format'

const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY
type Bounds = [number, number, number, number]

interface Props {
  ws: Workspace
  wsIds: Set<string>
  clickTarget: 'mandal' | 'village' | 'ac' | 'pc' | 'district'
  focusBounds: Bounds | null
  focusKey: string
  highlightMandal: string
  highlightAc: string
  layers: LayerVisibility
  basemap: BasemapMode
  onBasemap: (b: BasemapMode) => void
  onMandalClick: (id: string) => void
  onPartClick: (id: string) => void
  onVillageClick: (id: string) => void
  onUnitClick: (key: string) => void
  paint: PaintState
  paintOn: boolean
  paintTool: PaintTool
  onPaintStart: () => void
  onPaintKey: (key: string) => void
  onTogglePaint: () => void
  paintPanel: ReactNode
  paintLegend: ReactNode
  onMap?: (m: maplibregl.Map) => void
  /** clear district / AC / mandal filters: back to the whole state */
  onWholeState?: () => void
  scopeKicker: string
  scopeName: string
  stats: Aggregate
  popCaveat?: 'none' | 'partial' | null
  mode: SelectionMode
  onMode: (m: SelectionMode) => void
  mixedTab: MixedTab
  onMixedTab: (t: MixedTab) => void
}

const acColorExpr = (prop: string, table: Record<string, string>, fallback = '#94a3b8'): ExpressionSpecification =>
  ['match', ['get', prop], ...Object.entries(table).flat(), fallback] as unknown as ExpressionSpecification

const OSM_LAYERS: Record<'highways' | 'roads' | 'forest' | 'rivers' | 'lakes', string[]> = {
  forest: ['osm-forest', 'osm-reserve'],
  lakes: ['osm-lakes', 'osm-lakes-line'],
  rivers: ['osm-river-area', 'osm-waterway', 'osm-waterway-label'],
  roads: ['osm-roads-casing', 'osm-roads', 'osm-road-label'],
  highways: ['osm-highway-casing', 'osm-highway', 'osm-highway-ref'],
}
const OSM_ORDER = [...OSM_LAYERS.forest, ...OSM_LAYERS.lakes, ...OSM_LAYERS.rivers, ...OSM_LAYERS.roads, ...OSM_LAYERS.highways]
const HIGHWAY = ['motorway', 'trunk', 'primary']
const ROAD = ['secondary', 'tertiary', 'minor']

function baseStyle(): StyleSpecification {
  const L = mapLook()
  const sources: StyleSpecification['sources'] = {
    light: {
      type: 'raster',
      tiles: L.tilesNamed,
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap contributors © CARTO',
    },
    satellite: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    },
    osm: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet',
      attribution: '© OpenMapTiles © OpenStreetMap contributors',
    },
  }
  const inList = (prop: string, list: string[]) => ['in', ['get', prop], ['literal', list]] as unknown as ExpressionSpecification
  const hidden = { visibility: 'none' as const }
  const layers: StyleSpecification['layers'] = [
    { id: 'bg', type: 'background', paint: { 'background-color': L.bg } },
    { id: 'light', type: 'raster', source: 'light' },
    { id: 'satellite', type: 'raster', source: 'satellite', layout: hidden, paint: { 'raster-contrast': 0.08, 'raster-saturation': 0.12, 'raster-resampling': 'linear' } },
    // OpenStreetMap overlays (OpenMapTiles schema)
    { id: 'osm-forest', type: 'fill', source: 'osm', 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], layout: hidden, paint: { 'fill-color': '#2f855a', 'fill-opacity': 0.38 } },
    { id: 'osm-reserve', type: 'line', source: 'osm', 'source-layer': 'park', layout: hidden, paint: { 'line-color': '#166534', 'line-width': 1.6, 'line-dasharray': [4, 2], 'line-opacity': 0.85 } },
    { id: 'osm-lakes', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['!=', ['get', 'class'], 'river'], layout: hidden, paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.6 } },
    { id: 'osm-lakes-line', type: 'line', source: 'osm', 'source-layer': 'water', filter: ['!=', ['get', 'class'], 'river'], layout: hidden, paint: { 'line-color': '#1d4ed8', 'line-width': 0.8 } },
    { id: 'osm-river-area', type: 'fill', source: 'osm', 'source-layer': 'water', filter: ['==', ['get', 'class'], 'river'], layout: hidden, paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.6 } },
    {
      id: 'osm-waterway', type: 'line', source: 'osm', 'source-layer': 'waterway', layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' },
      filter: inList('class', ['river', 'canal', 'stream']),
      paint: {
        'line-color': '#2563eb',
        'line-width': ['interpolate', ['linear'], ['zoom'], 7, ['match', ['get', 'class'], 'river', 1.4, 0.4], 12, ['match', ['get', 'class'], 'river', 4, 'canal', 2.2, 1.1]] as unknown as ExpressionSpecification,
        'line-opacity': ['match', ['get', 'class'], 'stream', 0.7, 0.95] as unknown as ExpressionSpecification,
      },
    },
    { id: 'osm-roads-casing', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 9, filter: inList('class', ROAD), layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#334155', 'line-opacity': 0.55, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.2, 14, 6] } },
    { id: 'osm-roads', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 9, filter: inList('class', ROAD), layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], 'secondary', '#fde68a', '#f8fafc'] as unknown as ExpressionSpecification, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 14, 4] } },
    { id: 'osm-highway-casing', type: 'line', source: 'osm', 'source-layer': 'transportation', filter: inList('class', HIGHWAY), layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#7c2d12', 'line-opacity': 0.8, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1.6, 10, 4, 14, 9] } },
    { id: 'osm-highway', type: 'line', source: 'osm', 'source-layer': 'transportation', filter: inList('class', HIGHWAY), layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], 'primary', '#fbbf24', '#f97316'] as unknown as ExpressionSpecification, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.9, 10, 2.6, 14, 6.5] } },
    {
      id: 'osm-waterway-label', type: 'symbol', source: 'osm', 'source-layer': 'waterway', minzoom: 9, filter: ['==', ['get', 'class'], 'river'],
      layout: { ...hidden, 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']] as unknown as ExpressionSpecification, 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'symbol-spacing': 400 },
      paint: { 'text-color': L.textBlue, 'text-halo-color': L.halo, 'text-halo-width': 1.5 },
    },
    {
      id: 'osm-road-label', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 12.5, filter: inList('class', ROAD),
      layout: { ...hidden, 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']] as unknown as ExpressionSpecification, 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
      paint: { 'text-color': L.text, 'text-halo-color': L.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'osm-highway-ref', type: 'symbol', source: 'osm', 'source-layer': 'transportation_name', minzoom: 7, filter: ['all', inList('class', HIGHWAY), ['has', 'ref']] as unknown as ExpressionSpecification,
      layout: { ...hidden, 'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport', 'symbol-spacing': 350 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': '#9a3412', 'text-halo-width': 2.2 },
    },
  ]
  return { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources, layers }
}

// Official Google Map Tiles API (2D satellite). Needs a key restricted to this site with "Map Tiles API" enabled.
async function addGoogleSatellite(map: maplibregl.Map): Promise<boolean> {
  if (!GOOGLE_KEY) return false
  try {
    const r = await fetch(`https://tile.googleapis.com/v1/createSession?key=${GOOGLE_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mapType: 'satellite', language: 'en-IN', region: 'IN', scale: 'scaleFactor2x', highDpi: true }),
    })
    if (!r.ok) throw new Error(`createSession ${r.status}`)
    const { session } = (await r.json()) as { session: string }
    map.addSource('google', {
      type: 'raster',
      tiles: [`https://tile.googleapis.com/v1/2dtiles/{z}/{x}/{y}?session=${session}&key=${GOOGLE_KEY}`],
      tileSize: 256,
      maxzoom: 21,
      attribution: 'Imagery © Google',
    })
    map.addLayer({ id: 'google', type: 'raster', source: 'google', layout: { visibility: 'none' } }, 'satellite')
    return true
  } catch (e) {
    // Fallback for keys without Map Tiles API: the classic satellite tile endpoint
    console.warn('Google Map Tiles session unavailable, using classic tiles', e)
    map.addSource('google', {
      type: 'raster',
      tiles: [0, 1, 2, 3].map((n) => `https://mt${n}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}&scale=2&key=${GOOGLE_KEY}`),
      tileSize: 256,
      maxzoom: 20,
      attribution: 'Imagery © Google',
    })
    map.addLayer({ id: 'google', type: 'raster', source: 'google', layout: { visibility: 'none' } }, 'satellite')
    return true
  }
}

const pointFc = (feats: Array<{ id: string; name: string; at: [number, number] | null | undefined; extra?: Record<string, string | number> }>): FeatureCollection<Point> => ({
  type: 'FeatureCollection',
  features: feats.filter((f) => f.at).map((f): Feature<Point> => ({ type: 'Feature', properties: { id: f.id, name: f.name, ...f.extra }, geometry: { type: 'Point', coordinates: f.at! } })),
})
const districtLabels = pointFc(data.districts.map((d) => ({ id: d.id, name: d.name, at: d.labelPoint })))
const acLabels = pointFc(data.constituencies.map((c) => ({ id: c.id, name: c.name, at: c.labelPoint, extra: { color: acColors[c.id] } })))
const mandalLabels = pointFc([
  ...data.mandals.filter((m) => !mandalParts.has(m.id)).map((m) => ({ id: m.id, name: m.name, at: m.labelPoint })),
  ...[...mandalParts.values()].flat().map((pt) => ({ id: pt.id, name: `${mandalById.get(pt.mandalId)!.name} ${pt.id.slice(-1)}`, at: pt.labelPoint })),
])
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
const VILLAGE_ZOOM = 8.4

export function MapView(p: Props) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const padRef = useRef<() => maplibregl.PaddingOptions>(() => ({ top: 150, bottom: 30, left: 30, right: 30 }))
  const [ready, setReady] = useState(false)
  const [googleOk, setGoogleOk] = useState(false)
  const [full, setFull] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; html: { kicker: string; title: string; lines: string[]; status?: string } } | null>(null)
  const loaded = useRef<{ districts: Set<string>; features: FeatureCollection['features'] }>({ districts: new Set(), features: [] })
  const [geoVersion, setGeoVersion] = useState(0)
  const [zoomedOut, setZoomedOut] = useState(true)
  const prevState = useRef<{ v: Map<string, string>; m: Set<string> }>({ v: new Map(), m: new Set() })
  const propsRef = useRef(p)
  propsRef.current = p
  const endStrokeRef = useRef<() => void>(() => undefined)
  const paintPrev = useRef<Record<string, Map<string, string>>>({ district: new Map(), acs: new Map(), mandals: new Map(), villages: new Map() })

  const ensureDistricts = (names: string[]) => {
    const todo = names.filter((d) => !loaded.current.districts.has(d))
    if (!todo.length) return
    todo.forEach((d) => loaded.current.districts.add(d))
    Promise.all(todo.map((d) => loadDistrictVillages(d).catch(() => { loaded.current.districts.delete(d); return EMPTY }))).then((fcs) => {
      const map = mapRef.current
      if (!map) return
      for (const fc of fcs) loaded.current.features.push(...fc.features)
      ;(map.getSource('villages') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: loaded.current.features })
      prevState.current.v = new Map()
      paintPrev.current.villages = new Map()
      setGeoVersion((n) => n + 1)
    })
  }
  const ensureRef = useRef(ensureDistricts)
  ensureRef.current = ensureDistricts

  // init
  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!,
      style: baseStyle(),
      bounds: regionBounds,
      fitBoundsOptions: { padding: { top: 150, bottom: 30, left: 30, right: 30 } },
      attributionControl: { compact: true },
      maxZoom: 18,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    })
    p.onMap?.(map)
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      map.addSource('mandals', { type: 'geojson', data: mandalsGeo, promoteId: 'id' })
      map.addSource('villages', { type: 'geojson', data: EMPTY, promoteId: 'id' })
      map.addSource('acs', { type: 'geojson', data: acGeo, promoteId: 'id' })
      map.addSource('district', { type: 'geojson', data: districtGeo, promoteId: 'id' })
      map.addSource('parts', { type: 'geojson', data: partsGeo, promoteId: 'id' })
      map.addLayer({
        id: 'mandal-fill', type: 'fill', source: 'mandals',
        paint: {
          'fill-color': acColorExpr('a', acTints),
          'fill-opacity': ['case', ['boolean', ['feature-state', 'sel'], false], 0.12, ['boolean', ['feature-state', 'hl'], false], 0.5, 0.32],
        },
      })
      map.addLayer({
        id: 'village-fill', type: 'fill', source: 'villages',
        paint: {
          'fill-color': ['match', ['coalesce', ['feature-state', 'st'], 'none'], 'ws', '#d6a93b', 'add', '#e7bf5a', 'ex', '#64748b', 'rgba(0,0,0,0)'] as unknown as ExpressionSpecification,
          'fill-opacity': ['match', ['coalesce', ['feature-state', 'st'], 'none'], 'ws', 0.55, 'add', 0.7, 'ex', 0.35, 0] as unknown as ExpressionSpecification,
        },
      })
      map.addLayer({
        id: 'village-line', type: 'line', source: 'villages', minzoom: 8.2,
        paint: { 'line-color': '#334155', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 8.2, 0.12, 11, 0.45], 'line-width': 0.5 },
      })
      map.addLayer({ id: 'village-hover', type: 'line', source: 'villages', paint: { 'line-color': '#0b1220', 'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 2, 0] } })
      map.addLayer({ id: 'mandal-line', type: 'line', source: 'mandals', paint: { 'line-color': '#1e293b', 'line-width': 2.6, 'line-opacity': 0.55 } })
      map.addLayer({ id: 'part-fill', type: 'fill', source: 'parts', paint: { 'fill-color': '#000000', 'fill-opacity': 0 } })
      map.addLayer({ id: 'part-sel', type: 'line', source: 'parts', paint: { 'line-color': '#b8860b', 'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 3.6, 0] } })
      map.addLayer({ id: 'mandal-sel', type: 'line', source: 'mandals', paint: { 'line-color': '#b8860b', 'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 3.6, 0] } })
      // whole-area selection (ACs / PCs / districts): gold wash when zoomed out, fading once villages show
      const selWash = (o: number) => ['case', ['boolean', ['feature-state', 'sel'], false], o, ['boolean', ['feature-state', 'hover'], false], o * 0.6, 0]
      const washOpacity = ['interpolate', ['linear'], ['zoom'], 7, selWash(0.42), 9, selWash(0.1)] as unknown as ExpressionSpecification
      map.addLayer({ id: 'ac-fill', type: 'fill', source: 'acs', paint: { 'fill-color': '#d6a93b', 'fill-opacity': washOpacity } })
      map.addLayer({ id: 'district-fill', type: 'fill', source: 'district', paint: { 'fill-color': '#d6a93b', 'fill-opacity': washOpacity } })
      map.addLayer({ id: 'ac-line', type: 'line', source: 'acs', paint: { 'line-color': acColorExpr('id', acColors), 'line-width': ['case', ['boolean', ['feature-state', 'hl'], false], 4.5, 2.6], 'line-dasharray': [3, 1.5] } })
      map.addLayer({ id: 'district-line', type: 'line', source: 'district', paint: { 'line-color': '#0b1220', 'line-width': 3.2 } })
      const selLine = ['case', ['boolean', ['feature-state', 'sel'], false], 3.4, ['boolean', ['feature-state', 'hover'], false], 2.4, 0] as unknown as ExpressionSpecification
      map.addLayer({ id: 'ac-sel', type: 'line', source: 'acs', paint: { 'line-color': '#b8860b', 'line-width': selLine } })
      map.addLayer({ id: 'district-sel', type: 'line', source: 'district', paint: { 'line-color': '#b8860b', 'line-width': selLine } })
      // paint mode: colour comes from feature-state 'pc'; finer levels drawn on top
      const hasPaint = ['to-boolean', ['coalesce', ['feature-state', 'pc'], '']] as unknown as ExpressionSpecification
      const paintColor = ['coalesce', ['feature-state', 'pc'], '#000000'] as unknown as ExpressionSpecification
      for (const [lvl, src] of [['district', 'district'], ['ac', 'acs'], ['mandal', 'mandals'], ['village', 'villages']] as const) {
        map.addLayer({ id: `paint-${lvl}`, type: 'fill', source: src, paint: { 'fill-color': paintColor, 'fill-opacity': ['case', hasPaint, 0.6, 0] as unknown as ExpressionSpecification } }, 'mandal-line')
      }
      for (const [lvl, src] of [['district', 'district'], ['ac', 'acs'], ['mandal', 'mandals'], ['village', 'villages']] as const) {
        map.addLayer({ id: `paint-${lvl}-line`, type: 'line', source: src, paint: { 'line-color': paintColor, 'line-width': ['case', hasPaint, 1.6, 0] as unknown as ExpressionSpecification } }, 'mandal-line')
      }
      // overlays sit above the tinted fills but below boundary lines
      for (const id of OSM_ORDER) map.moveLayer(id, 'village-line')
      addGoogleSatellite(map).then((ok) => {
        setGoogleOk(ok)
        if (ok && propsRef.current.basemap === 'google') map.setLayoutProperty('google', 'visibility', 'visible')
      })

      // labels (symbol layers; glyphs from OpenFreeMap)
      map.addSource('district-labels', { type: 'geojson', data: districtLabels, promoteId: 'id' })
      map.addSource('ac-labels', { type: 'geojson', data: acLabels, promoteId: 'id' })
      map.addSource('mandal-labels', { type: 'geojson', data: mandalLabels, promoteId: 'id' })
      const L = mapLook()
      const halo = { 'text-halo-color': L.halo, 'text-halo-width': 1.6 }
      map.addLayer({ id: 'label-district', type: 'symbol', source: 'district-labels', maxzoom: 7.6,
        layout: { 'text-field': ['upcase', ['get', 'name']], 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-letter-spacing': 0.06, 'text-max-width': 8 },
        paint: { 'text-color': L.textStrong, ...halo } })
      map.addLayer({ id: 'label-ac', type: 'symbol', source: 'ac-labels', minzoom: 7.6, maxzoom: 9.4,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-max-width': 9 },
        paint: { 'text-color': ['get', 'color'] as unknown as ExpressionSpecification, ...halo, 'text-halo-color': '#ffffff', 'text-halo-width': 2 } })
      map.addLayer({ id: 'label-mandal', type: 'symbol', source: 'mandal-labels', minzoom: 9.0,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 10.5, 12, 13] as unknown as ExpressionSpecification, 'text-max-width': 8 },
        paint: { 'text-color': ['case', ['boolean', ['feature-state', 'sel'], false], L.dark ? '#f2d27a' : '#8a6415', L.text] as unknown as ExpressionSpecification, ...halo } })

      // village polygons are fetched per district once the map is zoomed in
      const loadVisible = () => {
        const z = map.getZoom()
        setZoomedOut(z < VILLAGE_ZOOM)
        if (z < VILLAGE_ZOOM) return
        const b = map.getBounds()
        const vw = (b.getEast() - b.getWest()) * (b.getNorth() - b.getSouth())
        const overlap = (d: { bbox: [number, number, number, number] | null }) => {
          if (!d.bbox) return 0
          const w = Math.min(d.bbox[2], b.getEast()) - Math.max(d.bbox[0], b.getWest())
          const h = Math.min(d.bbox[3], b.getNorth()) - Math.max(d.bbox[1], b.getSouth())
          return w > 0 && h > 0 ? (w * h) / vw : 0
        }
        const want = data.districts.filter((d) => overlap(d) > 0.12).map((d) => d.name)
        ensureRef.current(want)
      }
      map.on('moveend', loadVisible)
      loadVisible()

      let hovered: string | null = null
      let hoverUnits: Array<{ source: string; id: string }> = []
      const clearUnitHover = () => {
        for (const h of hoverUnits) map.setFeatureState(h, { hover: false })
        hoverUnits = []
      }
      const districtName = new Map(data.districts.map((d) => [d.id, d.name]))
      // ---- paint brush
      const PAINT_LAYER = { district: 'district-fill', pc: 'ac-fill', ac: 'ac-fill', mandal: 'mandal-fill', village: 'village-fill' } as const
      const paintKeyAt = (pt: maplibregl.PointLike): { key: string; name: string } | null => {
        const t = propsRef.current.clickTarget
        const f = map.queryRenderedFeatures(pt, { layers: [PAINT_LAYER[t]] })[0]
        if (!f) return null
        const id = String(f.properties.id)
        if (t === 'district') { const n = districtName.get(id) ?? id; return { key: unitKey('d', n), name: `${n} district` } }
        if (t === 'pc') { const pc = acById.get(id)?.parliamentConstituency; return pc ? { key: unitKey('pc', pc), name: `${pc} PC` } : null }
        if (t === 'ac') return { key: unitKey('ac', id), name: acById.get(id)?.name ?? id }
        if (t === 'mandal') return { key: `m:${id}`, name: `${mandalById.get(id)?.name ?? id} mandal` }
        return { key: `v:${id}`, name: villageById.get(id)?.name ?? id }
      }
      let painting = false
      let stroke = new Set<string>()
      const paintAt = (pt: maplibregl.PointLike) => {
        const hit = paintKeyAt(pt)
        if (!hit || stroke.has(hit.key)) return
        stroke.add(hit.key)
        propsRef.current.onPaintKey(hit.key)
      }
      map.on('mousedown', (e) => {
        const pr = propsRef.current
        if (!pr.paintOn || pr.paintTool === 'pan' || e.originalEvent.button !== 0) return
        painting = true
        stroke = new Set()
        pr.onPaintStart()
        paintAt(e.point)
      })
      map.on('touchstart', (e) => {
        const pr = propsRef.current
        if (!pr.paintOn || pr.paintTool === 'pan' || e.points.length !== 1) return
        painting = true
        stroke = new Set()
        pr.onPaintStart()
        paintAt(e.point)
      })
      map.on('touchmove', (e) => { if (painting) paintAt(e.point) })
      const endStroke = () => { painting = false }
      window.addEventListener('mouseup', endStroke)
      endStrokeRef.current = endStroke
      map.on('touchend', endStroke)
      map.on('mousemove', (e) => {
        const pu = propsRef.current
        // while the map is being dragged or zoomed, skip the hover lookups: keeps moving smooth
        if (!pu.paintOn && map.isMoving()) return
        if (pu.paintOn) {
          clearUnitHover()
          if (hovered) { map.setFeatureState({ source: 'villages', id: hovered }, { hover: false }); hovered = null }
          if (pu.paintTool === 'pan') { setHover(null); map.getCanvas().style.cursor = ''; return }
          if (painting) paintAt(e.point)
          const hit = paintKeyAt(e.point)
          map.getCanvas().style.cursor = hit ? 'crosshair' : ''
          if (!hit) { setHover(null); return }
          const g = pu.paint.groups.find((x) => x.id === pu.paint.active)
          setHover({ x: e.point.x, y: e.point.y, html: { kicker: pu.paintTool === 'eraser' ? 'Eraser' : `Paint · ${g?.name ?? ''}`, title: hit.name, lines: [], status: pu.paintTool === 'eraser' ? 'Click or drag to remove paint' : 'Click or drag to paint' } })
          return
        }
        if (pu.clickTarget === 'ac' || pu.clickTarget === 'pc' || pu.clickTarget === 'district') {
          if (hovered) { map.setFeatureState({ source: 'villages', id: hovered }, { hover: false }); hovered = null }
          clearUnitHover()
          const isD = pu.clickTarget === 'district'
          const f = map.queryRenderedFeatures(e.point, { layers: [isD ? 'district-fill' : 'ac-fill'] })[0]
          if (!f) { setHover(null); map.getCanvas().style.cursor = ''; return }
          map.getCanvas().style.cursor = 'pointer'
          const fid = String(f.properties.id)
          if (isD) {
            const d = data.districts.find((x) => x.id === fid)
            if (!d) return
            hoverUnits = [{ source: 'district', id: fid }]
            const on = pu.ws.units.includes(unitKey('d', d.name))
            setHover({ x: e.point.x, y: e.point.y, html: { kicker: 'District', title: d.name, lines: [`${d.mandalCount} mandals · ${d.villageCount} villages/towns`, `Population ${fmt(d.population)} · SC ${pct(d.scPct)} · ST ${pct(d.stPct)}`], status: on ? 'Selected · click to remove' : 'Click to add whole district' } })
          } else {
            const c = acById.get(fid)
            if (!c) return
            if (pu.clickTarget === 'pc') {
              const acs = pcAcs.get(c.parliamentConstituency) ?? []
              hoverUnits = acs.map((x) => ({ source: 'acs', id: x.id }))
              const key = unitKey('pc', c.parliamentConstituency)
              const on = pu.ws.units.includes(key)
              setHover({ x: e.point.x, y: e.point.y, html: { kicker: 'Parliamentary constituency', title: c.parliamentConstituency, lines: [acs.map((x) => x.name).join(', '), `Electors 2023 ${fmt(acs.reduce((n, x) => n + x.election2023.electors, 0))} · Population 2011 ${fmt(unitPopulation(key))}`], status: on ? 'Selected · click to remove' : 'Click to add all 7 ACs' } })
            } else {
              hoverUnits = [{ source: 'acs', id: fid }]
              const on = pu.ws.units.includes(unitKey('ac', fid))
              setHover({ x: e.point.x, y: e.point.y, html: { kicker: `AC ${c.no} · ${c.parliamentConstituency} PC`, title: c.name, lines: [`Electors 2023 ${fmt(c.election2023.electors)} · won by ${c.election2023.winner.party}`, c.populationReliable ? `Population 2011 ${fmt(c.population)} · SC ${pct(c.scPct)} · ST ${pct(c.stPct)}` : 'Population 2011 not exact (city polygons span ACs)'], status: on ? 'Selected · click to remove' : 'Click to add whole AC' } })
            }
          }
          for (const h of hoverUnits) map.setFeatureState(h, { hover: true })
          return
        }
        clearUnitHover()
        const f = map.queryRenderedFeatures(e.point, { layers: ['village-fill', 'part-fill', 'mandal-fill'] })
        const vf = f.find((x) => x.layer.id === 'village-fill')
        const mf = f.find((x) => x.layer.id === 'mandal-fill')
        const pf = f.find((x) => x.layer.id === 'part-fill')
        const pr = propsRef.current
        if (hovered) map.setFeatureState({ source: 'villages', id: hovered }, { hover: false })
        hovered = null
        if (!vf && !mf) { setHover(null); map.getCanvas().style.cursor = ''; return }
        map.getCanvas().style.cursor = 'pointer'
        if (pr.clickTarget === 'village' && vf) {
          const v = villageById.get(String(vf.properties.id))
          if (!v) return
          hovered = v.id
          map.setFeatureState({ source: 'villages', id: v.id }, { hover: true })
          const viaM = coveredBy(pr.ws, v)
          const status = viaM ? (pr.ws.excluded.includes(v.id) ? 'Excluded from workspace · click to add back' : 'In workspace · click to exclude')
            : pr.ws.extra.includes(v.id) ? 'Added to workspace · click to remove' : 'Click to add to workspace'
          const lines = [
            `${v.areaType} · ${v.mandalName} mandal · ${v.acName}`,
            v.population ? `Population ${fmt(v.population)} · SC ${pct((v.sc / v.population) * 100)} · ST ${pct((v.st / v.population) * 100)}` : 'Un-inhabited (Census 2011)',
          ]
          if (v.casteProfile) {
            const r = v.casteProfile.religion
            const tot = v.casteProfile.records || 1
            lines.push(`Roll: Hindu ${pct((r.hindu / tot) * 100)} · Muslim ${pct((r.muslim / tot) * 100)} · ${fmt(v.casteProfile.records)} electors`)
          }
          setHover({ x: e.point.x, y: e.point.y, html: { kicker: 'Village', title: v.name, lines, status } })
        } else if (pf && pr.clickTarget === 'mandal') {
          const part = partById.get(String(pf.properties.id))!
          const m = mandalById.get(part.mandalId)!
          const idx = mandalParts.get(m.id)!.findIndex((x) => x.id === part.id)
          const on = partsOn(pr.ws, m.id)?.[idx] ?? false
          setHover({ x: e.point.x, y: e.point.y, html: {
            kicker: 'Mandal part · map selection only', title: `${m.name} ${part.label}`,
            lines: [`${m.district} · ${part.villageIds.length} of ${m.villageCount} villages`, `Population ${fmt(part.population)} of ${fmt(m.population)} in the mandal`],
            status: on ? 'Selected · click to remove this part' : 'Click to select this part',
          } })
        } else if (mf) {
          const m = mandalById.get(String(mf.properties.id))
          if (!m) return
          const on = pr.ws.mandals.includes(m.id)
          const lines = [
            `${m.district} · ${m.acIds.map((a) => data.constituencies.find((c) => c.id === a)!.name).join(' + ')}`,
            `Population ${fmt(m.population)} · SC ${pct(m.scPct)} · ST ${pct(m.stPct)}`,
            `Muslim ${m.muslim === null ? 'unavailable at this level' : pct(m.muslimPct)} · Urban ${pct(m.urbanPct)}`,
          ]
          setHover({ x: e.point.x, y: e.point.y, html: { kicker: m.split ? 'Mandal · split across ACs' : 'Mandal', title: m.name, lines, status: pr.clickTarget === 'mandal' ? (on ? 'Selected · click to remove' : 'Click to select whole mandal') : undefined } })
        }
      })
      map.on('mouseout', () => { setHover(null); clearUnitHover() })
      map.on('click', (e) => {
        const pr = propsRef.current
        if (pr.paintOn) return
        if (pr.clickTarget === 'ac' || pr.clickTarget === 'pc' || pr.clickTarget === 'district') {
          const isD = pr.clickTarget === 'district'
          const f = map.queryRenderedFeatures(e.point, { layers: [isD ? 'district-fill' : 'ac-fill'] })[0]
          if (!f) return
          const fid = String(f.properties.id)
          if (isD) pr.onUnitClick(unitKey('d', districtName.get(fid) ?? fid))
          else if (pr.clickTarget === 'pc') pr.onUnitClick(unitKey('pc', acById.get(fid)!.parliamentConstituency))
          else pr.onUnitClick(unitKey('ac', fid))
          return
        }
        if (pr.clickTarget === 'mandal') {
          const pf = map.queryRenderedFeatures(e.point, { layers: ['part-fill'] })
          if (pf.length) { pr.onPartClick(String(pf[0].properties.id)); return }
        }
        const f = map.queryRenderedFeatures(e.point, { layers: pr.clickTarget === 'village' ? ['village-fill'] : ['mandal-fill'] })
        if (!f.length) return
        const id = String(f[0].properties.id)
        if (pr.clickTarget === 'village') pr.onVillageClick(id)
        else pr.onMandalClick(id)
      })
      map.resize()
      map.fitBounds(regionBounds, { padding: padRef.current(), duration: 0 })
      setReady(true)
    })
    return () => { window.removeEventListener('mouseup', endStrokeRef.current); map.remove() }
  }, [])

  // paint: feature-state colours per level
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const color = new Map(p.paint.groups.map((g) => [g.id, g.hidden ? '' : g.color]))
    const dId = new Map(data.districts.map((d) => [d.name, d.id]))
    const next: Record<string, Map<string, string>> = { district: new Map(), acs: new Map(), mandals: new Map(), villages: new Map() }
    for (const [k, g] of Object.entries(p.paint.paints)) {
      const i = k.indexOf(':')
      const t = k.slice(0, i)
      const id = k.slice(i + 1)
      const c = color.get(g) ?? ''
      if (t === 'd') next.district.set(dId.get(id) ?? id, c)
      else if (t === 'ac') next.acs.set(id, c)
      else if (t === 'm') next.mandals.set(id, c)
      else if (t === 'v') next.villages.set(id, c)
    }
    for (const src of Object.keys(next)) {
      const prev = paintPrev.current[src]
      for (const id of prev.keys()) if (!next[src].has(id)) map.setFeatureState({ source: src, id }, { pc: null })
      for (const [id, c] of next[src]) if (prev.get(id) !== c) map.setFeatureState({ source: src, id }, { pc: c || null })
    }
    paintPrev.current = next
    const vds = new Set<string>()
    for (const id of next.villages.keys()) { const v = villageById.get(id); if (v) vds.add(v.district) }
    if (vds.size && vds.size <= 6) ensureRef.current([...vds])
  }, [p.paint.paints, p.paint.groups, ready, geoVersion])

  // paint: presentation style
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const st = p.paint.style
    const hasPaint = ['to-boolean', ['coalesce', ['feature-state', 'pc'], '']]
    for (const lvl of ['district', 'ac', 'mandal', 'village']) {
      map.setPaintProperty(`paint-${lvl}`, 'fill-opacity', ['case', hasPaint, st.opacity, 0] as unknown as ExpressionSpecification)
      map.setPaintProperty(`paint-${lvl}-line`, 'line-width', ['case', hasPaint, st.borders ? st.borderWidth : 0, 0] as unknown as ExpressionSpecification)
    }
  }, [p.paint.style, ready])

  // paint: brush disables map dragging
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    if (p.paintOn && p.paintTool !== 'pan') { map.dragPan.disable(); map.touchZoomRotate.disable() } else { map.dragPan.enable(); map.touchZoomRotate.enable() }
  }, [p.paintOn, p.paintTool, ready])

  // feature states for selection
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const next = new Map<string, string>()
    const sel = new Set(p.ws.mandals)
    const ex = new Set(p.ws.excluded)
    // villages of a whole part left out are not shown as "excluded"
    const partOff = new Set<string>()
    const partSel = new Set<string>()
    const wholeSel = new Set(sel)
    for (const [mid, parts] of mandalParts) {
      const on = partsOn(p.ws, mid)
      if (!on || on.every(Boolean)) continue
      wholeSel.delete(mid)
      parts.forEach((pt, i) => (on[i] ? partSel.add(pt.id) : pt.villageIds.forEach((v) => partOff.add(v))))
    }
    const hasUnits = p.ws.units.length > 0
    for (const id of p.wsIds) {
      const v = villageById.get(id)!
      next.set(id, sel.has(v.mandalId) || (hasUnits && coveredBy(p.ws, v)) ? 'ws' : 'add')
    }
    for (const id of ex) {
      const v = villageById.get(id)
      if (v && !partOff.has(id) && coveredBy(p.ws, v)) next.set(id, 'ex')
    }
    // whole ACs / PCs / districts
    const acSel = new Set<string>()
    const dSel = new Set<string>()
    for (const u of p.ws.units) {
      const [k, id] = parseUnit(u)
      if (k === 'ac') acSel.add(id)
      else if (k === 'pc') for (const c of pcAcs.get(id) ?? []) acSel.add(c.id)
      else { const d = data.districts.find((x) => x.name === id); if (d) dSel.add(d.id) }
    }
    for (const c of data.constituencies) map.setFeatureState({ source: 'acs', id: c.id }, { sel: acSel.has(c.id) })
    for (const d of data.districts) map.setFeatureState({ source: 'district', id: d.id }, { sel: dSel.has(d.id) })
    const prev = prevState.current.v
    for (const id of prev.keys()) if (!next.has(id)) map.setFeatureState({ source: 'villages', id }, { st: 'none' })
    for (const [id, s] of next) if (prev.get(id) !== s) map.setFeatureState({ source: 'villages', id }, { st: s })
    prevState.current.v = next
    for (const id of prevState.current.m) if (!wholeSel.has(id)) map.setFeatureState({ source: 'mandals', id }, { sel: false })
    for (const id of wholeSel) map.setFeatureState({ source: 'mandals', id }, { sel: true })
    prevState.current.m = wholeSel
    for (const pt of partById.values()) map.setFeatureState({ source: 'parts', id: pt.id }, { sel: partSel.has(pt.id) || wholeSel.has(pt.mandalId) })
    for (const f of mandalLabels.features) {
      const id = String(f.properties?.id)
      map.setFeatureState({ source: 'mandal-labels', id }, { sel: wholeSel.has(id) || partSel.has(id) || wholeSel.has(partById.get(id)?.mandalId ?? '') })
    }
    // make sure the polygons of selected villages are on the map
    const ds = new Set<string>()
    for (const id of p.wsIds) ds.add(villageById.get(id)!.district)
    if (ds.size && ds.size <= 6) ensureRef.current([...ds])
  }, [p.ws, p.wsIds, ready, geoVersion])

  // highlight from filters
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    for (const m of data.mandals) map.setFeatureState({ source: 'mandals', id: m.id }, { hl: m.id === p.highlightMandal })
    for (const c of data.constituencies) map.setFeatureState({ source: 'acs', id: c.id }, { hl: c.id === p.highlightAc })
  }, [p.highlightMandal, p.highlightAc, ready])

  // layer visibility
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const vis = (on: boolean) => (on ? 'visible' : 'none')
    map.setLayoutProperty('mandal-fill', 'visibility', vis(p.layers.mandals))
    map.setLayoutProperty('mandal-line', 'visibility', vis(p.layers.mandals))
    map.setLayoutProperty('village-line', 'visibility', vis(p.layers.villages))
    map.setLayoutProperty('ac-line', 'visibility', vis(p.layers.acBorders && !p.paint.style.hideAcLines))
    map.setLayoutProperty('district-line', 'visibility', vis(p.layers.districtBoundary))
    for (const [k, ids] of Object.entries(OSM_LAYERS)) for (const id of ids) map.setLayoutProperty(id, 'visibility', vis(p.layers[k as keyof typeof OSM_LAYERS]))
    for (const id of ['label-district', 'label-ac', 'label-mandal']) map.setLayoutProperty(id, 'visibility', vis(p.layers.labels))
  }, [p.layers, p.paint.style.hideAcLines, ready])

  // basemap
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    map.setLayoutProperty('light', 'visibility', p.basemap === 'light' ? 'visible' : 'none')
    map.setLayoutProperty('satellite', 'visibility', p.basemap === 'satellite' ? 'visible' : 'none')
    if (map.getLayer('google')) map.setLayoutProperty('google', 'visibility', p.basemap === 'google' ? 'visible' : 'none')
    // keep imagery clear: lighter tints and white boundary lines over satellite
    const sat = p.basemap !== 'light'
    const lit = sat || mapLook().dark
    // plain background while painting: tints go transparent but stay clickable
    const plain = p.paint.style.plainBase && (p.paintOn || Object.keys(p.paint.paints).length > 0)
    map.setPaintProperty('mandal-fill', 'fill-opacity', plain ? 0 : ['case', ['boolean', ['feature-state', 'sel'], false], sat ? 0.04 : 0.12, ['boolean', ['feature-state', 'hl'], false], sat ? 0.3 : lit ? 0.75 : 0.5, sat ? 0.1 : lit ? 0.55 : 0.32])
    map.setPaintProperty('mandal-line', 'line-color', lit ? '#ffffff' : '#1e293b')
    map.setPaintProperty('mandal-line', 'line-opacity', sat ? 0.8 : lit ? 0.5 : 0.55)
    map.setPaintProperty('village-line', 'line-color', lit ? '#f8fafc' : '#334155')
    map.setPaintProperty('district-line', 'line-color', sat ? '#fde047' : lit ? '#ffffff' : '#0b1220')
  }, [p.basemap, ready, googleOk, p.paint.style.plainBase, p.paintOn, p.paint.paints])

  // focus on filter change
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    map.fitBounds(p.focusBounds ?? regionBounds, { padding: padRef.current(), duration: 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.focusKey, ready])

  const fitSelection = () => {
    const map = mapRef.current
    if (!map) return
    let b: Bounds | null = null
    for (const id of p.wsIds) {
      const v = villageById.get(id)
      if (!v?.bbox) continue
      b = b ? [Math.min(b[0], v.bbox[0]), Math.min(b[1], v.bbox[1]), Math.max(b[2], v.bbox[2]), Math.max(b[3], v.bbox[3])] : [...v.bbox]
    }
    map.fitBounds(b ?? p.focusBounds ?? regionBounds, { padding: fitPad(), duration: 700 })
  }

  const wholeState = () => {
    p.onWholeState?.()
    mapRef.current?.fitBounds(regionBounds, { padding: fitPad(), duration: 700 })
  }
  const shell = useRef<HTMLDivElement>(null)
  const [showStats, setShowStats] = useState(true)
  /** keep the state clear of the scope card (top left) and, in presentation, the figures card (right) */
  const fitPad = () => {
    const w = box.current?.clientWidth ?? 1200
    const h = box.current?.clientHeight ?? 800
    const top = Math.min(150, h * 0.22)
    return full && showStats ? { top: 130, bottom: 40, left: 40, right: Math.min(400, w * 0.42) + 30 } : full ? { top: 130, bottom: 40, left: 40, right: 40 } : { top, bottom: 30, left: 30, right: 30 }
  }
  padRef.current = fitPad
  const toggleFull = () => {
    const el = shell.current
    if (!full) {
      setFull(true)
      el?.requestFullscreen?.().catch(() => undefined)
    } else {
      setFull(false)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
    }
  }
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    // fit once now and again when full screen has finished changing the size
    let t = setTimeout(() => { map.resize(); if (full) fitSelection() }, 120)
    const onResize = () => { clearTimeout(t); t = setTimeout(() => { if (full) fitSelection() }, 150) }
    map.on('resize', onResize)
    const stop = setTimeout(() => map.off('resize', onResize), 1500)
    document.body.style.overflow = full ? 'hidden' : ''
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement) setFull(false) }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); clearTimeout(stop); map.off('resize', onResize); window.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, showStats])

  const btn = 'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition'
  return (
    <div ref={shell} className={cx('overflow-hidden border border-ink-100 bg-white shadow-card', full ? 'fixed inset-0 z-[60] h-screen w-screen rounded-none' : 'relative h-[560px] rounded-2xl xl:sticky xl:top-4 xl:h-[calc(100vh-2rem)] xl:max-h-[920px]')}>
      <div ref={box} className="absolute inset-0" />
      <div className={cx('pointer-events-none absolute left-3 flex max-w-[70%] flex-col gap-2', full ? 'top-3' : 'top-14')}>
        <div className="pointer-events-auto rounded-xl bg-white/95 px-3 py-2 shadow-lift ring-1 ring-ink-100 backdrop-blur">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-400">{p.scopeKicker}</p>
          <p className="font-display text-[14px] font-extrabold text-ink-950">{p.scopeName}</p>
          <p className="text-[11px] text-ink-500">{p.paintOn ? (p.paintTool === 'pan' ? 'Paint mode · moving the map' : `Paint mode · ${p.paintTool === 'eraser' ? 'erasing' : 'painting'} ${({ mandal: 'mandals', village: 'villages', ac: 'ACs', pc: 'PCs', district: 'districts' } as const)[p.clickTarget]}${p.clickTarget === 'village' && zoomedOut ? ' (zoom in to see villages)' : ''}`) : p.clickTarget === 'village' && zoomedOut ? 'Zoom in to see and click villages' : p.clickTarget === 'village' ? 'Click villages to add, exclude or remove' : `Click ${({ mandal: 'mandals', ac: 'assembly constituencies', pc: 'the map to pick parliamentary constituencies', district: 'districts' } as const)[p.clickTarget]} to select or remove`}</p>
        </div>
        <div className="pointer-events-auto flex gap-1 rounded-xl bg-white/95 p-1 shadow-lift ring-1 ring-ink-100">
          {(['light', 'satellite', ...(googleOk ? ['google'] : [])] as BasemapMode[]).map((b) => (
            <button key={b} onClick={() => p.onBasemap(b)} className={cx(btn, p.basemap === b ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-ink-100')}>
              {b === 'light' ? 'Map' : b === 'satellite' ? 'Satellite' : 'Google Satellite'}
            </button>
          ))}
        </div>
      </div>
      <div className={cx('absolute bottom-10 flex flex-col gap-2', full && showStats ? 'left-3 items-start' : 'right-3 items-end', p.paintOn || (full && p.paint.style.legend === 'bl' && Object.keys(p.paint.paints).length) ? 'hidden' : '')}>
        <div className="rounded-xl bg-white/55 p-2 shadow-lift ring-1 ring-white/60 backdrop-blur-md">
          <p className="mb-1.5 px-1 text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-700">Selection granularity</p>
          <div className="flex gap-1">
            {([['mandal', 'Mandal', 'Pick whole mandals only'], ['village', 'Village', 'Pick individual villages only'], ['mixed', 'Mixed', 'Whole mandals plus extra villages']] as const).map(([v, l, t]) => (
              <button key={v} title={t} onClick={() => p.onMode(v)} className={cx('rounded-lg px-3 py-1.5 text-[12px] font-bold transition', p.mode === v ? 'bg-ink-900 text-white shadow' : 'bg-white/60 text-ink-800 hover:bg-white/90')}>{l}</button>
            ))}
          </div>
          <div className="mt-1 flex gap-1">
            {([['ac', 'AC', 'Click whole assembly constituencies'], ['pc', 'PC', 'Click to pick whole parliamentary constituencies'], ['district', 'District', 'Click whole districts']] as const).map(([v, l, t]) => (
              <button key={v} title={t} onClick={() => p.onMode(v)} className={cx('rounded-lg px-3 py-1.5 text-[12px] font-bold transition', p.mode === v ? 'bg-ink-900 text-white shadow' : 'bg-white/60 text-ink-800 hover:bg-white/90')}>{l}</button>
            ))}
          </div>
          {p.mode === 'mixed' ? (
            <div className="mt-1 flex gap-1">
              {([['mandals', `Whole mandals (${p.ws.mandals.length})`], ['villages', `Add villages (${p.ws.extra.length})`]] as const).map(([v, l]) => (
                <button key={v} onClick={() => p.onMixedTab(v)} className={cx('rounded-md px-2 py-1 text-[11px] font-semibold transition', p.mixedTab === v ? 'bg-gold-500 text-ink-950' : 'bg-white/50 text-ink-800 hover:bg-white/90')}>{l}</button>
              ))}
            </div>
          ) : null}
          <div className="mt-2 flex gap-3 border-t border-ink-900/10 px-1 pt-1.5 text-[10.5px] font-medium text-ink-800">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-gold-500/70" />Workspace</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-500/50" />Excluded</span>
          </div>
        </div>
      </div>
      <div className="absolute right-12 top-3 flex gap-1.5">
        <button onClick={p.onTogglePaint} data-testid="paint-toggle" className={cx(btn, 'shadow-lift ring-1', p.paintOn ? 'bg-gold-500 text-ink-950 ring-gold-500' : 'bg-white/95 text-ink-700 ring-ink-100 hover:bg-white')}>
          <Brush className="h-3.5 w-3.5" /> {t(p.paintOn ? 'Painting' : 'Paint')}
        </button>
        {p.onWholeState ? (
          <button onClick={wholeState} className={cx(btn, 'bg-white/95 text-ink-700 shadow-lift ring-1 ring-ink-100 hover:bg-white')} title="Clear the filters and show the whole state" data-testid="map-whole">
            <Globe2 className="h-3.5 w-3.5" /> {t('Whole Telangana')}
          </button>
        ) : null}
        <button onClick={fitSelection} className={cx(btn, 'bg-white/95 text-ink-700 shadow-lift ring-1 ring-ink-100 hover:bg-white')}>
          <Crosshair className="h-3.5 w-3.5" /> {t('Fit to selection')}
        </button>
        {full ? (
          <button onClick={() => setShowStats((v) => !v)} className={cx(btn, 'bg-white/95 text-ink-700 shadow-lift ring-1 ring-ink-100 hover:bg-white')}>
            <BarChart3 className="h-3.5 w-3.5" /> {t(showStats ? 'Hide figures' : 'Show figures')}
          </button>
        ) : null}
        <button onClick={toggleFull} className={cx(btn, 'bg-ink-900 text-white shadow-lift hover:bg-ink-800')}>
          {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />} {t(full ? 'Exit presentation' : 'Presentation mode')}
        </button>
      </div>
      {p.paintLegend}
      {p.paintOn ? <div className="pointer-events-none absolute bottom-10 right-3 top-14 z-[11] flex">{p.paintPanel}</div> : null}
      {full && showStats && !p.paintOn ? <StatsOverlay a={p.stats} kicker={p.scopeKicker} name={p.scopeName} caveat={p.popCaveat ?? null} /> : null}
      {hover ? (
        <div className="pointer-events-none absolute z-10 w-[260px] rounded-xl bg-ink-950/95 px-3 py-2.5 text-white shadow-lift" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 270), top: Math.max(hover.y - 10, 8) }}>
          <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-gold-300">{hover.html.kicker}</p>
          <p className="font-display text-[14px] font-bold">{hover.html.title}</p>
          {hover.html.lines.map((l) => (
            <p key={l} className="mt-0.5 text-[11px] leading-4 text-ink-200">{l}</p>
          ))}
          {hover.html.status ? <p className="mt-1.5 border-t border-glass/10 pt-1.5 text-[11px] font-semibold text-gold-300">{hover.html.status}</p> : null}
        </div>
      ) : null}
    </div>
  )
}

function StatsOverlay({ a, kicker, name, caveat }: { a: Aggregate; kicker: string; name: string; caveat: 'none' | 'partial' | null }) {
  const none = caveat === 'none'
  const rows: Array<{ label: string; value: string; pct?: string; note?: string; color: string }> = none ? [] : [
    { label: 'Scheduled Castes', value: fmt(a.sc), pct: pct(a.scPct), color: '#60a5fa' },
    { label: 'Scheduled Tribes', value: fmt(a.st), pct: pct(a.stPct), color: '#34d399' },
    { label: 'Urban population', value: fmt(a.urban), pct: pct(a.urbanPct), color: '#c4b5fd' },
  ]
  const rollMuslim = a.caste && a.caste.records > 0 ? (a.caste.religion.muslim / a.caste.records) * 100 : null
  if (!none) rows.push(
    a.muslim !== null
      ? { label: 'Muslims', value: fmt(a.muslim), pct: pct(a.muslimPct ?? 0), color: '#4ade80' }
      : { label: 'Muslims', value: 'Not available', note: rollMuslim !== null ? `Census gives Muslims only by whole tahsil. Voter roll: ${pct(rollMuslim)} of electors` : 'Census gives Muslims only by whole tahsil', color: '#4ade80' },
  )
  return (
    <div className="pointer-events-none absolute bottom-8 right-3 top-16 z-10 flex w-[min(380px,42vw)] flex-col justify-center">
      <div className="pointer-events-auto rounded-2xl bg-ink-950/60 p-5 text-white shadow-2xl ring-1 ring-glass/15 backdrop-blur-md">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-300">{kicker}</p>
        <p className="mt-0.5 font-display text-[22px] font-extrabold leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">{name}</p>
        <p className="mt-1 text-[12px] text-white/70">{fmt(a.ids.length)} villages · {a.mandalIds.length} mandal{a.mandalIds.length === 1 ? '' : 's'} · Census 2011</p>
        <div className="mt-4 border-t border-glass/15 pt-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/70">Total population</p>
          <p className={cx('font-display font-extrabold leading-none tabular-nums [text-shadow:0_2px_6px_rgba(0,0,0,.55)]', none ? 'text-[28px]' : 'text-[40px]')}>{none ? 'Not available' : fmt(a.population)}</p>
          {caveat ? (
            <p className="mt-2 text-[12px] font-semibold leading-4 text-amber-300">
              {none
                ? 'Every 2011 city polygon here is shared with neighbouring ACs, so no separate 2011 population, SC or ST figure exists for this AC. 2023 electors are official.'
                : 'Not exact: some 2011 city polygons are shared with ACs outside this selection and are left out.'}
            </p>
          ) : null}
        </div>
        <div className="mt-4 space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="border-t border-glass/10 pt-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-center gap-2 text-[14px] font-semibold text-white/90"><span className="h-3 w-3 rounded-sm" style={{ backgroundColor: r.color }} />{r.label}</span>
                {r.pct ? <span className="font-display text-[22px] font-extrabold tabular-nums" style={{ color: r.color }}>{r.pct}</span> : null}
              </div>
              <p className={cx('font-display font-bold tabular-nums [text-shadow:0_1px_4px_rgba(0,0,0,.5)]', r.pct ? 'text-[24px]' : 'text-[18px] text-white/80')}>{r.value}</p>
              {r.note ? <p className="text-[11.5px] leading-4 text-white/65">{r.note}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
