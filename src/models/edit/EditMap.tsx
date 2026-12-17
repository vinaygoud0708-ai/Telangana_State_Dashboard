import { labelIn } from '../../theme/i18n'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import maplibregl from 'maplibre-gl'
import { mapLook } from '../../theme/mapLook'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection, MultiLineString, MultiPolygon } from 'geojson'
import { Box, Layers } from 'lucide-react'
import { cx } from '../../lib/format'
import { inkOn } from '../../planner/colors'
import type { Level, Look, Steps } from '../lod'
import { LEVEL_NAME, levelOf, shows, stepsFor } from '../lod'
import { declutter, pinFor, roomOf } from '../ModelMap'
import type { Shape } from '../villages'
import { loadVillages } from '../villages'
/** map name chips: screen readers read the chip's own text (not the default "Map marker") */
const named = (el: HTMLElement) => { el.setAttribute('aria-label', el.textContent ?? ''); return el }

/**
 * Map of the Plan editor. Same levels as the Ready plans map: whole state = Parliament seats (PCs) with their colours,
 * border colours and names; zoom in or pick a PC = its Assembly seats (ACs) and AC names; zoom in more = mandal lines
 * and names; more again = village lines and names. In Edit mode a click adds the mandal to the AC being edited (or takes
 * it out if it is already there) and Shift + drag paints; the whole stroke is one undo step.
 */
export interface SeatLabel { k: number; text: string; at: [number, number]; color: string; pop: number; active: boolean }
export interface PcLabel { no: number; full: string; at: [number, number]; fill: string; line: string; area: number }
export type FocusKind = 'plan' | 'pc' | 'ac'
interface Props {
  /** unit shapes (property i = unit index, feature id = i): set once per plan, never on an edit */
  units: FeatureCollection<MultiPolygon>
  /** per unit: c (colour), pcc (PC colour), own (AC index), in (1 = in view when one PC/AC is shown alone).
   * Kept as feature state, so an edit only recolours the units it touched (no new shapes for the map to cut). */
  unitState: UnitState
  acLines: MultiLineString
  /** PC outlines, each with its border colour (lc) */
  pcLines: FeatureCollection<MultiLineString>
  /** outline of the selected Assembly seat */
  activeLines: MultiLineString
  /** outline of the selected Parliament seat */
  pcSelLines: MultiLineString
  mandalLines: MultiLineString
  districtLines: MultiLineString
  names: FeatureCollection
  labels: SeatLabel[]
  pcLabels: PcLabel[]
  bbox: [number, number, number, number]
  /** fit to this box when `key` changes; kind sets the zoom levels */
  focus: { box: [number, number, number, number]; key: string; kind: FocusKind } | null
  activeSeat: number | null
  /** a click on the map changes the plan (Move mode) */
  editing: boolean
  /** what a click picks while editing: a whole AC, a mandal, or a village */
  pick: 'ac' | 'mandal' | 'village'
  /** Move mode, "Drag to paint": one finger (or the mouse) paints as it drags instead of moving the map */
  dragPaint?: boolean
  /** Move mode: fill the map with AC colours (moving mandals / villages) or PC colours (moving whole ACs) */
  paintBy?: 'ac' | 'pc' | null
  /** villages moved on their own: id -> fill colour ('' = not in any seat) */
  movedVillages: Record<string, string>
  selectedUnit: number | null
  /** seat raised highest in 3D */
  raised: number | null
  pcPicked: boolean
  /** plan without PCs: the ACs are the top level */
  flat?: boolean
  isolating: boolean
  /** units of the PC / AC shown alone (villages are filtered to them) */
  focusUnits: number[] | null
  villageKey: string
  villageShapes: () => Shape[]
  /** villages to draw, by the mandal unit they sit in (default: all) */
  villageKeep?: (g: number) => boolean
  look: Look
  onLook: (l: Look) => void
  onLevel?: (l: Level) => void
  padRight?: number
  /** room kept on the left (figures card) when the map fits a seat */
  padLeft?: number
  /** room kept at the bottom (colour bar) when the map fits a seat */
  padBottom?: number
  describe: (i: number, village: string | null) => ReactNode
  onStrokeStart: () => void
  /** a mandal unit (and the village there, when villages are picked) under a click or a Shift + drag stroke */
  onUnit: (i: number, village: string | null) => void
  onStrokeEnd: () => void
  /** click without a seat being edited (or with Alt): select */
  onPick: (i: number | null) => void
  /** editing mandals (villages into another mandal): mandal borders drawn bold */
  mandalFocus?: boolean
  /** right-click: edit the seat there */
  onTake?: (i: number) => void
  onMap?: (m: maplibregl.Map) => void
}
export interface UnitState { c: string[]; pcc: string[]; own: ArrayLike<number>; inF: ArrayLike<boolean> }
const fs = (k: string, d: string | number) => ['coalesce', ['feature-state', k], d] as unknown as ExpressionSpecification
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
const NONE: MultiLineString = { type: 'MultiLineString', coordinates: [] }
function style(): StyleSpecification {
  const L = mapLook()
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { light: { type: 'raster', tiles: L.tiles, tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap contributors © CARTO' } },
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': L.bg } }, { id: 'light', type: 'raster', source: 'light', paint: { 'raster-opacity': 0.9 } }],
  }
}
const line = (g: MultiLineString) => ({ type: 'Feature' as const, properties: {}, geometry: g })

export function EditMap(p: Props) {
  const L = mapLook()
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; i: number; v: string | null } | null>(null)
  const [level, setLevel] = useState<Level>('state')
  const [fitZoom, setFitZoom] = useState(7)
  const steps = useRef<Steps>(stepsFor('plan', 7))
  const acMarkers = useRef<HTMLElement[]>([])
  const pcMarkers = useRef<HTMLElement[]>([])
  const villagesAsked = useRef('')
  const live = useRef(p)
  live.current = p
  const look = p.look

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: live.current.bbox, fitBoundsOptions: { padding: 24 },
      // a sharp map without drawing 4x the pixels on very high-density screens
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
      attributionControl: { compact: true }, maxZoom: 15.5, maxPitch: 70, boxZoom: false, doubleClickZoom: false, fadeDuration: 0,
    })
    mapRef.current = map
    live.current.onMap?.(map)
    if (import.meta.env.DEV) (window as unknown as { __editMap?: maplibregl.Map }).__editMap = map
    map.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      const ln = (id: string, source: string, paint: maplibregl.LineLayerSpecification['paint'], extra: Partial<maplibregl.LineLayerSpecification> = {}) =>
        map.addLayer({ id, type: 'line', source, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint, ...extra } as maplibregl.LineLayerSpecification)
      map.addSource('units', { type: 'geojson', data: EMPTY })
      for (const s of ['mandal-lines', 'district-lines', 'ac-lines', 'active-lines', 'pc-sel-lines']) map.addSource(s, { type: 'geojson', data: line(NONE) })
      map.addSource('pc-lines', { type: 'geojson', data: EMPTY })
      map.addSource('names', { type: 'geojson', data: EMPTY })
      // village outlines: simplified a little more and cut at zoom 12 (drawn larger from there), so panning stays smooth
      map.addSource('villages', { type: 'geojson', data: EMPTY, tolerance: 0.6, maxzoom: 12, buffer: 32 })
      map.addSource('village-names', { type: 'geojson', data: EMPTY, maxzoom: 12 })
      map.addLayer({ id: 'unit-fill', type: 'fill', source: 'units', paint: { 'fill-color': ['to-color', fs('c', '#94a3b8')], 'fill-opacity': 0.75 } })
      ln('unit-free', 'units', { 'line-color': '#e11d48', 'line-width': 1.4, 'line-dasharray': [2, 1.5], 'line-opacity': ['case', ['<', fs('own', 0), 0], 1, 0] })
      // villages moved on their own: filled with their new AC's colour, with a bold edge; invisible fill to pick villages
      map.addLayer({ id: 'village-moved', type: 'fill', source: 'villages', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.92 } })
      map.addLayer({ id: 'village-hit', type: 'fill', source: 'villages', paint: { 'fill-color': '#000000', 'fill-opacity': 0 } })
      ln('village-line', 'villages', { 'line-color': L.lineSoft, 'line-opacity': 0.7, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 13, 1.1] })
      // a moved village takes its new seat's colour with no border of its own (only shown while picking villages)
      ln('village-moved-line', 'villages', { 'line-color': '#f8fafc', 'line-opacity': 0, 'line-width': 1 }, { filter: ['in', ['get', 'id'], ['literal', []]] })
      ln('village-hover', 'villages', { 'line-color': '#f59e0b', 'line-width': 3 }, { filter: ['==', ['get', 'id'], ''] })
      // mandal lines: faint and dotted, so they never read as a seat border (a mandal added to a seat shows no border of its own)
      ln('mandal-line', 'mandal-lines', { 'line-color': L.dark ? '#e2e8f0' : '#334155', 'line-opacity': 0.35, 'line-dasharray': [1, 2], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.5, 10, 0.9, 13, 1.4] })
      ln('district-line', 'district-lines', { 'line-color': L.dark ? '#c3cee2' : '#475569', 'line-dasharray': [3, 2], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 10, 1.8] })
      // what the next click takes: the mandal (or, in Edit PCs, the whole AC) under the pointer, lit up
      map.addLayer({ id: 'unit-hover', type: 'fill', source: 'units', filter: ['in', ['get', 'i'], ['literal', []]], paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.3 } })
      ln('unit-hover-line', 'units', { 'line-color': '#ffffff', 'line-width': 2 }, { filter: ['in', ['get', 'i'], ['literal', []]] })
      // AC and PC borders each with a casing, so both read clearly on any fill colour; PC borders are drawn on top
      ln('ac-case', 'ac-lines', { 'line-color': '#ffffff', 'line-opacity': 0.5, 'line-width': 3 })
      ln('ac-line', 'ac-lines', { 'line-color': '#0b1220', 'line-width': 1.4 })
      ln('pc-case', 'pc-lines', { 'line-color': '#ffffff', 'line-opacity': 0.95, 'line-width': 6 })
      ln('pc-line', 'pc-lines', { 'line-color': ['get', 'lc'], 'line-width': 3 })
      ln('pc-on', 'pc-sel-lines', { 'line-color': L.dark ? '#f8fafc' : '#0b1220', 'line-width': 4.5, 'line-opacity': 0.95 })
      ln('seat-on', 'active-lines', { 'line-color': '#f59e0b', 'line-width': 4, 'line-opacity': 0.95 })
      ln('unit-sel', 'units', { 'line-color': '#000000', 'line-width': 3.2 }, { filter: ['==', ['get', 'i'], -1] })
      map.addLayer({ id: 'village-names', type: 'symbol', source: 'village-names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 9, 13, 12.5], 'text-padding': 2, 'text-max-width': 7,
      }, paint: { 'text-color': L.textMuted, 'text-halo-color': L.halo, 'text-halo-width': 1.3 } })
      map.addLayer({ id: 'names', type: 'symbol', source: 'names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.4, 10, 11, 14], 'text-padding': 3, 'text-max-width': 8,
        'symbol-sort-key': ['-', 0, ['get', 'p']],
      }, paint: { 'text-color': L.textBlue, 'text-halo-color': L.halo, 'text-halo-width': 1.6 } })
      map.addLayer({ id: 'unit-3d', type: 'fill-extrusion', source: 'units', layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': ['to-color', fs('c', '#94a3b8')], 'fill-extrusion-height': 0, 'fill-extrusion-opacity': 0.92, 'fill-extrusion-vertical-gradient': true } })
      setReady(true)
    })

    // clicks and Shift + drag strokes
    let painting = false
    let seen = new Set<string>()
    const unitAt = (pt: maplibregl.Point) => {
      const layers = map.getLayoutProperty('unit-3d', 'visibility') === 'visible' ? ['unit-3d', 'unit-fill'] : ['unit-fill']
      const f = map.queryRenderedFeatures(pt, { layers })[0]
      return f ? Number(f.properties?.i) : null
    }
    const villageAt = (pt: maplibregl.Point) => {
      if (!live.current.editing || live.current.pick !== 'village') return null
      const f = map.queryRenderedFeatures(pt, { layers: ['village-hit'] })[0]
      return f ? String(f.properties?.id) : null
    }
    const hit = (i: number | null, v: string | null) => {
      if (i === null) return
      if (live.current.pick === 'village' && !v) return
      const key = v ?? String(i)
      if (seen.has(key)) return
      seen.add(key); live.current.onUnit(i, v)
    }
    map.on('click', (e) => {
      const i = unitAt(e.point)
      if (!live.current.editing || e.originalEvent.altKey) { live.current.onPick(i); return }
      if (e.originalEvent.shiftKey || i === null || live.current.dragPaint) return
      seen = new Set()
      live.current.onStrokeStart(); hit(i, villageAt(e.point)); live.current.onStrokeEnd()
    })
    map.on('mousedown', (e) => {
      if (!live.current.editing || e.originalEvent.altKey || !(e.originalEvent.shiftKey || live.current.dragPaint)) return
      e.preventDefault()
      map.dragPan.disable()
      painting = true
      seen = new Set()
      live.current.onStrokeStart()
      hit(unitAt(e.point), villageAt(e.point))
    })
    const end = () => { if (!painting) return; painting = false; if (!live.current.dragPaint) map.dragPan.enable(); live.current.onStrokeEnd() }
    map.on('mouseup', end)
    window.addEventListener('mouseup', end)
    // touch: with "Drag to paint" one finger paints (a tap paints one); a second finger stops painting so the map zooms
    map.on('touchstart', (e) => {
      if (!live.current.editing || !live.current.dragPaint) return
      if (e.originalEvent.touches.length !== 1) { end(); return }
      painting = true
      seen = new Set()
      live.current.onStrokeStart()
      hit(unitAt(e.point), villageAt(e.point))
    })
    map.on('touchmove', (e) => {
      if (!painting) return
      if (e.originalEvent.touches.length !== 1) { end(); return }
      hit(unitAt(e.point), villageAt(e.point))
    })
    map.on('touchend', end)
    map.on('touchcancel', end)
    let hoverV = ''
    // pointer: looked up at most once a frame, and not at all while the map is being dragged
    let moveRaf = 0, lastPt: maplibregl.Point | null = null, lastHover = ''
    map.on('mousemove', (e) => {
      if (painting) { hit(unitAt(e.point), villageAt(e.point)); return }
      if (moving) return
      lastPt = e.point
      if (moveRaf) return
      moveRaf = requestAnimationFrame(() => {
        moveRaf = 0
        const pt = lastPt!
        const i = unitAt(pt), v = villageAt(pt)
        const key = `${i}|${v}|${Math.round(pt.x / 4)}|${Math.round(pt.y / 4)}`
        if (key !== lastHover) { lastHover = key; setHover(i !== null ? { x: pt.x, y: pt.y, i, v } : null) }
        if ((v ?? '') !== hoverV) { hoverV = v ?? ''; map.setFilter('village-hover', ['==', ['get', 'id'], hoverV]) }
        map.getCanvas().style.cursor = i !== null ? (live.current.editing ? 'crosshair' : 'pointer') : ''
      })
    })
    // while the person drags or wheels the map, seat names step aside (200 name chips moved every frame made panning stutter)
    let moving = false
    map.on('movestart', (e) => { if (!(e as { originalEvent?: Event }).originalEvent) return; moving = true; setHover(null); box.current?.classList.add('edit-moving') })
    map.on('moveend', () => { if (!moving) return; moving = false; box.current?.classList.remove('edit-moving') })
    map.on('mouseout', () => setHover(null))
    map.on('contextmenu', (e) => {
      e.preventDefault()
      const i = unitAt(e.point)
      if (i !== null) live.current.onTake?.(i)
    })
    map.on('zoom', () => setLevel(levelOf(map.getZoom(), steps.current)))
    return () => { window.removeEventListener('mouseup', end); map.remove() }
  }, [])
  // light up what a click would take: the mandal, or in Edit PCs the whole AC (none while picking villages)
  const hi = hover && p.editing && p.pick !== 'village' ? (p.pick === 'ac' ? p.unitState.own[hover.i] : hover.i) : null
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    let ids: number[] = []
    if (hi !== null && hi >= 0) {
      if (p.pick === 'ac') { const own = p.unitState.own; for (let i = 0; i < own.length; i++) if (own[i] === hi) ids.push(i) } else ids = [hi]
    }
    const f: ExpressionSpecification = ['in', ['get', 'i'], ['literal', ids]]
    map.setFilter('unit-hover', f)
    map.setFilter('unit-hover-line', p.pick === 'ac' ? ['in', ['get', 'i'], ['literal', []]] : f)
  }, [ready, hi, p.pick, p.unitState.own])
  useEffect(() => { p.onLevel?.(level) }, [level]) // eslint-disable-line react-hooks/exhaustive-deps
  // "Drag to paint": one finger / the mouse paints, so it does not move the map
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    if (p.editing && p.dragPaint) map.dragPan.disable(); else map.dragPan.enable()
    map.getCanvas().style.touchAction = p.editing && p.dragPaint ? 'none' : ''
  }, [ready, p.editing, p.dragPaint])

  // unit shapes: once per plan. Colours and seats: feature state, only for the units whose values changed
  const sent = useRef<{ c: string[]; pcc: string[]; own: number[]; inF: boolean[] } | null>(null)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource('units') as maplibregl.GeoJSONSource).setData(p.units)
    sent.current = null
  }, [ready, p.units])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const S = p.unitState, was = sent.current
    for (const f of p.units.features) {
      const i = f.properties!.i as number
      if (was && was.c[i] === S.c[i] && was.pcc[i] === S.pcc[i] && was.own[i] === S.own[i] && was.inF[i] === S.inF[i]) continue
      map.setFeatureState({ source: 'units', id: i }, { c: S.c[i], pcc: S.pcc[i], own: S.own[i], in: S.inF[i] ? 1 : 0 })
    }
    sent.current = { c: S.c, pcc: S.pcc, own: Array.from(S.own), inF: Array.from(S.inF) }
  }, [ready, p.units, p.unitState])
  // seat lines: at most once a frame (a drag stroke changes the plan many times a second)
  const lineData = useRef(p)
  lineData.current = p
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const raf = requestAnimationFrame(() => {
      const q = lineData.current
      ;(map.getSource('ac-lines') as maplibregl.GeoJSONSource).setData(line(q.acLines))
      ;(map.getSource('pc-lines') as maplibregl.GeoJSONSource).setData(q.pcLines)
      ;(map.getSource('active-lines') as maplibregl.GeoJSONSource).setData(line(q.activeLines))
      ;(map.getSource('pc-sel-lines') as maplibregl.GeoJSONSource).setData(line(q.pcSelLines))
    })
    return () => cancelAnimationFrame(raf)
  }, [ready, p.acLines, p.pcLines, p.activeLines, p.pcSelLines])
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
  // villages moved on their own
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const ids = Object.keys(p.movedVillages)
    const f: ExpressionSpecification = ['in', ['get', 'id'], ['literal', ids]]
    map.setFilter('village-moved', f)
    map.setFilter('village-moved-line', f)
    const empty = mapLook().empty
    map.setPaintProperty('village-moved', 'fill-color', ids.length ? ['match', ['get', 'id'], ...ids.flatMap((id) => [id, p.movedVillages[id] || empty]), empty] as unknown as ExpressionSpecification : empty)
  }, [ready, p.movedVillages])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !p.focus) return
    const f = p.focus
    const t = setTimeout(() => {
      map.resize()
      // side panels over the map only take room on a wide map (on a phone they would squeeze the map into a strip)
      // and never more than a share of the map, so a small screen still shows the plan large
      const W = box.current?.clientWidth ?? 0, H = box.current?.clientHeight ?? 0, wide = W >= 760
      const side = (v?: number) => (wide ? Math.min(v ?? 0, W * 0.22) : 0)
      const padding = { top: 50, bottom: 40 + (wide ? Math.min(p.padBottom ?? 0, H * 0.18) : 0), left: 30 + side(p.padLeft), right: 30 + side(p.padRight) }
      const z = Math.min(map.cameraForBounds(f.box, { padding })?.zoom ?? map.getZoom(), 11.5)
      steps.current = stepsFor(f.kind === 'plan' && p.flat ? 'pc' : f.kind, z)
      setFitZoom(z)
      map.fitBounds(f.box, { padding, duration: 600, maxZoom: 11.5, pitch: map.getPitch(), bearing: map.getBearing() })
      setLevel(levelOf(z, steps.current))
    }, 120)
    return () => clearTimeout(t)
  }, [ready, p.focus?.key, p.padRight, p.padLeft, p.padBottom]) // eslint-disable-line react-hooks/exhaustive-deps
  // the map box changes size (presentation, side panels): keep the same view, only resize
  useEffect(() => {
    const map = mapRef.current, el = box.current
    if (!ready || !map || !el || typeof ResizeObserver === 'undefined') return
    let raf = 0, w = el.clientWidth, h = el.clientHeight
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === w && el.clientHeight === h) return
      w = el.clientWidth; h = el.clientHeight
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => map.resize())
    })
    ro.observe(el)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [ready])
  // first view: the whole plan
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || p.focus) return
    const z = map.cameraForBounds(p.bbox, { padding: 24 })?.zoom ?? map.getZoom()
    steps.current = stepsFor(p.flat ? 'pc' : 'plan', z)
    setFitZoom(z)
    setLevel(levelOf(map.getZoom(), steps.current))
  }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps

  // what shows: by level and the switches
  const vis = shows(look, level, p.pcPicked || !!p.flat)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const on = (id: string, v: boolean) => map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')
    const inside: ExpressionSpecification = ['==', fs('in', 1), 1]
    const hide = p.isolating && look.others === 'hide', fade = p.isolating && look.others === 'fade'
    const base: ExpressionSpecification = ['to-color', fs(p.paintBy ? (p.paintBy === 'pc' ? 'pcc' : 'c') : vis.acFill ? 'c' : 'pcc', '#94a3b8')]
    map.setPaintProperty('unit-fill', 'fill-color', hide ? ['case', inside, base, mapLook().mask] : base)
    map.setPaintProperty('unit-fill', 'fill-opacity', hide ? ['case', inside, look.fill, 0.94] : fade ? ['case', inside, look.fill, 0.22] : look.fill)
    on('light', look.basemap)
    on('ac-line', vis.acLines)
    map.setPaintProperty('ac-line', 'line-color', look.acBorder)
    map.setPaintProperty('ac-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.75 * look.acWidth, 10, 1.3 * look.acWidth, 13, 2 * look.acWidth])
    map.setPaintProperty('ac-case', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.75 * look.acWidth + 1.6, 10, 1.3 * look.acWidth + 2, 13, 2 * look.acWidth + 2.4])
    on('ac-case', vis.acLines)
    map.setPaintProperty('pc-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 1.1 * look.pcWidth, 10, 1.5 * look.pcWidth, 13, 2 * look.pcWidth])
    map.setPaintProperty('pc-case', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 1.1 * look.pcWidth + 3.5, 10, 1.5 * look.pcWidth + 4, 13, 2 * look.pcWidth + 4.5])
    // Edit ACs: mandal lines at every zoom (they are what a click takes)
    on('mandal-line', p.editing && p.pick === 'ac' ? false : vis.mandalLines || p.editing)
    // editing mandals: their borders bold and solid; otherwise faint and dotted so they never read as a seat border
    map.setPaintProperty('mandal-line', 'line-opacity', p.mandalFocus ? 0.95 : 0.35)
    map.setPaintProperty('mandal-line', 'line-dasharray', p.mandalFocus ? [1, 0] : [1, 2])
    map.setPaintProperty('mandal-line', 'line-width', p.mandalFocus ? ['interpolate', ['linear'], ['zoom'], 7, 1, 10, 2, 13, 3] : ['interpolate', ['linear'], ['zoom'], 7, 0.5, 10, 0.9, 13, 1.4])
    on('names', vis.mandalNames)
    const pickV = p.editing && p.pick === 'village'
    on('village-line', vis.villageLines || pickV)
    on('village-names', vis.villageNames || (pickV && level !== 'state' && level !== 'ac'))
    on('village-hit', pickV)
    on('district-line', vis.districts)
    const vf: ExpressionSpecification | null = p.focusUnits ? ['in', ['get', 'g'], ['literal', p.focusUnits]] : null
    map.setFilter('village-line', p.isolating ? vf : null)
    map.setFilter('village-names', p.isolating ? vf : null)
    const raise = look.d3 && look.raise > 0
    on('unit-3d', raise)
    if (raise) {
      const h = look.raise * 1000 * 2 ** (11.7 - fitZoom)
      const hgt: ExpressionSpecification = ['case', ['==', fs('own', -1), p.raised ?? -2], h * 2, h]
      map.setPaintProperty('unit-3d', 'fill-extrusion-color', base)
      map.setPaintProperty('unit-3d', 'fill-extrusion-height', p.isolating && look.others !== 'show' ? ['case', inside, hgt, 0] : hgt)
      map.setPaintProperty('unit-fill', 'fill-opacity', 0)
    }
  }, [ready, look, vis.acLines, vis.acFill, vis.mandalLines, vis.mandalNames, vis.villageLines, vis.villageNames, vis.districts, p.isolating, p.focusUnits, p.raised, fitZoom, p.editing, p.pick, p.paintBy, p.mandalFocus, level])

  // 3D camera
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    if (look.d3 && map.getPitch() < 20) map.easeTo({ pitch: 55, bearing: -18, duration: 700 })
    if (!look.d3 && map.getPitch() > 0) map.easeTo({ pitch: 0, bearing: 0, duration: 600 })
  }, [ready, look.d3])

  // villages: loaded the first time they are needed (one set per dataset)
  useEffect(() => {
    const map = mapRef.current
    const need = vis.villageLines || vis.villageNames || level === 'mandal' || (p.editing && p.pick === 'village') || Object.keys(p.movedVillages).length > 0
    if (!ready || !map || villagesAsked.current === p.villageKey || !need) return
    villagesAsked.current = p.villageKey
    loadVillages(p.villageKey, p.villageShapes).then((v) => {
      // only the villages of the plan's own mandals (a plan of part of the state does not carry the whole state's)
      const keep = live.current.villageKeep
      const polys = keep ? { ...v.polys, features: v.polys.features.filter((f) => keep(f.properties.g)) } : v.polys
      const names = keep ? { ...v.names, features: v.names.features.filter((f) => keep(f.properties.g)) } : v.names
      ;(map.getSource('villages') as maplibregl.GeoJSONSource).setData(polys)
      ;(map.getSource('village-names') as maplibregl.GeoJSONSource).setData(names)
    }, () => { villagesAsked.current = '' })
  }, [ready, vis.villageLines, vis.villageNames, level, p.villageKey, p.editing, p.pick, p.movedVillages]) // eslint-disable-line react-hooks/exhaustive-deps

  // AC chips (largest first) and PC chips: kept between edits; only the text, colour and place of each are updated
  const acChips = useRef(new Map<number, { el: HTMLElement; m: maplibregl.Marker; at: [number, number] }>())
  const pcChips = useRef(new Map<number, { el: HTMLElement; m: maplibregl.Marker; pin: maplibregl.Marker; at: [number, number] }>())
  useEffect(() => () => {
    for (const c of acChips.current.values()) c.m.remove()
    for (const c of pcChips.current.values()) { c.m.remove(); c.pin.remove() }
  }, [])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const same = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1]
    const seenAc = new Set<number>()
    acMarkers.current = []
    for (const s of [...p.labels].sort((a, b) => Number(b.active) - Number(a.active) || b.pop - a.pop)) {
      seenAc.add(s.k)
      let c = acChips.current.get(s.k)
      if (!c) {
        const el = document.createElement('div')
        el.className = 'planner-ac-label'
        el.style.visibility = 'hidden'
        c = { el, m: new maplibregl.Marker({ element: el }).setLngLat(s.at).addTo(map), at: s.at }
        acChips.current.set(s.k, c)
      } else if (!same(c.at, s.at)) { c.m.setLngLat(s.at); c.at = s.at }
      const el = c.el, text = labelIn(s.text)
      if (el.textContent !== text) { el.textContent = text; named(el) }
      if (el.dataset.bg !== s.color) { el.dataset.bg = s.color; el.style.background = s.color; el.style.color = inkOn(s.color) }
      const sh = s.active ? '0 0 0 2.5px #d6a93b, 0 2px 6px rgba(7,12,22,.3)' : ''
      if (el.style.boxShadow !== sh) el.style.boxShadow = sh
      acMarkers.current.push(el)
    }
    for (const [k, c] of acChips.current) if (!seenAc.has(k)) { c.m.remove(); acChips.current.delete(k) }
    const seenPc = new Set<number>()
    pcMarkers.current = []
    for (const s of [...p.pcLabels].sort((a, b) => b.area - a.area)) {
      seenPc.add(s.no)
      let c = pcChips.current.get(s.no)
      if (!c) {
        const el = document.createElement('div')
        el.className = 'models-pc-label'
        el.style.visibility = 'hidden'
        c = { el, m: new maplibregl.Marker({ element: el }).setLngLat(s.at).addTo(map), pin: pinFor(map, el, s.at), at: s.at }
        pcChips.current.set(s.no, c)
      } else if (!same(c.at, s.at)) { c.m.setLngLat(s.at); c.pin.setLngLat(s.at); c.at = s.at }
      const el = c.el
      if (el.dataset.full !== s.full) {
        el.innerHTML = s.full
        el.dataset.full = s.full
        el.dataset.short = `<b>PC ${s.no}</b>`
        el.dataset.tiny = `<b>${s.no}</b>`
        named(el)
      }
      if (el.dataset.bg !== s.fill + s.line) { el.dataset.bg = s.fill + s.line; el.style.background = s.fill; el.style.borderColor = s.line; el.style.color = inkOn(s.fill) }
      pcMarkers.current.push(el)
    }
    for (const [k, c] of pcChips.current) if (!seenPc.has(k)) { c.m.remove(); c.pin.remove(); pcChips.current.delete(k) }
  }, [ready, p.labels, p.pcLabels])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const el of acMarkers.current) el.dataset.off = vis.acNames ? '0' : '1'
    for (const el of pcMarkers.current) el.dataset.off = vis.pcNames ? '0' : '1'
    // phones: names a little smaller, so more of them fit
    const k = (box.current?.clientWidth ?? 800) < 600 ? 0.82 : 1
    box.current?.style.setProperty('--pl-scale', String(look.acNameSize * k))
    box.current?.style.setProperty('--pc-scale', String(look.pcNameSize * k))
    let raf = 0, wait = 0
    const tidy = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4)
        declutter(acMarkers.current, declutter(pcMarkers.current, [], box.current ? roomOf(box.current) : undefined))
      })
    }
    // after an edit, names are tidied once the clicks or the stroke pause (not on every step of a drag)
    wait = window.setTimeout(tidy, 120)
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf); clearTimeout(wait) }
  }, [ready, p.labels, p.pcLabels, vis.acNames, vis.pcNames, look.acNameSize, look.pcNameSize])

  const lv: Level = level === 'state' && (p.pcPicked || p.flat) ? 'ac' : level
  const next = lv === 'state' ? 'Tap a PC or zoom in for its Assembly seats' : lv === 'ac' ? 'Zoom in for mandals' : lv === 'mandal' ? 'Zoom in for villages' : ''
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="edit-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {ready ? (
        <div className="pointer-events-none absolute bottom-8 left-3 z-10 flex flex-wrap items-center gap-1.5" data-map-overlay>
          <span className="flex items-center gap-1.5 rounded-lg bg-ink-950/85 px-2.5 py-1 text-[11.5px] font-bold text-white shadow-lift" data-testid="map-level"><Layers className="h-3.5 w-3.5" />Showing: {look.byZoom ? LEVEL_NAME[lv] : 'All lines'}</span>
          {look.byZoom && next ? <span className="hidden rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-ink-700 shadow-lift sm:inline">{next}</span> : null}
        </div>
      ) : null}
      {ready ? (
        <button onClick={() => p.onLook({ ...look, d3: !look.d3 })} className={cx('absolute right-[10px] top-[108px] z-10 flex h-[29px] w-[29px] items-center justify-center rounded-md text-[11px] font-extrabold shadow-lift ring-1 ring-black/10', look.d3 ? 'bg-gold-500 text-ink-950' : 'bg-white text-ink-800')} title={look.d3 ? 'Back to a flat map' : '3D view: tilt the map and raise the seats (drag with the right mouse button or two fingers to turn and tilt)'} data-testid="map-3d" data-map-overlay>
          {look.d3 ? '2D' : <Box className="h-3.5 w-3.5" />}
        </button>
      ) : null}
      {hover ? (
        <div className="pointer-events-none absolute z-10 max-w-[300px] rounded-xl bg-white/95 px-3 py-2 text-[11.5px] shadow-lift ring-1 ring-ink-100" style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth ?? 600) - 310), top: hover.y + 14 }}>
          {p.describe(hover.i, hover.v)}
        </div>
      ) : null}
    </div>
  )
}
