import { labelIn } from '../theme/i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { baseLayers, baseSource, mapLook, showBase } from '../theme/mapLook'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'
import { Box, Layers } from 'lucide-react'
import { cx, fmt } from '../lib/format'
import { inkOn } from '../planner/colors'
import type { Base, ModelPlan, PcShapes, PlanGeo } from './data'
import { lighten, ownSeatColors, pcIndexOf, resLabel, seatColors } from './data'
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
  /** ACs shown alone (one AC, or the ACs of one district); others hidden like a picked PC */
  only?: number[] | null
  /** a tap on a seat inside the picked PC or district: show that seat alone */
  onPickAc?: (no: number) => void
  look: Look
  onLook: (l: Look) => void
  /** palette order of the PCs (touching PCs differ) */
  order: number[] | null
  /** extra right padding when fitting (side panel in full screen) */
  padRight?: number
  /** extra room kept free on each side for things drawn over the map (presentation title, cards, list) */
  pad?: { top?: number; bottom?: number; left?: number; right?: number }
  /** one step back: from an AC to its PC, from a PC to the whole map */
  onBack?: () => void
  onMap?: (m: maplibregl.Map) => void
  /** hide the key of PCs shown by number (something else sits in the bottom-right corner) */
  hideKey?: boolean
}
const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }
function style(): StyleSpecification {
  const L = mapLook()
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: { base: baseSource() },
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': L.bg } }, ...baseLayers(L, 'base')],
  }
}
/** a box on screen (a DOMRect fits) */
type Rect = { left: number; top: number; right: number; bottom: number }
/** where a moved number badge may go: inside the map and off the buttons and panels that sit on it */
export interface Room { bounds: Rect; avoid: Rect[] }
export function roomOf(box: HTMLElement): Room {
  const b = box.getBoundingClientRect()
  const stage = box.parentElement?.parentElement ?? box
  const avoid = [...box.querySelectorAll('.maplibregl-ctrl'), ...stage.querySelectorAll('[data-map-overlay]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
  return { bounds: { left: b.left + 6, top: b.top + 6, right: b.right - 6, bottom: b.bottom - 6 }, avoid }
}
const overlaps = (r: Rect, o: Rect) => r.left < o.right + 2 && r.right > o.left - 2 && r.top < o.bottom + 1 && r.bottom > o.top - 1
/** small moves first (no line), then rings further out (with a line back to the place) */
const NUDGE: Array<[number, number]> = [[0, -20], [0, 20], [-26, 0], [26, 0], [-22, -16], [22, -16], [-22, 16], [22, 16], [0, -34], [0, 34]]
const RINGS = [44, 56, 70, 86, 104, 124, 146]
/** does the line from (x0, y0) to (x1, y1) touch the box? */
function segHits(x0: number, y0: number, x1: number, y1: number, o: Rect) {
  let t0 = 0, t1 = 1
  const p = [x0 - x1, x1 - x0, y0 - y1, y1 - y0], q = [x0 - o.left, o.right - x0, y0 - o.top, o.bottom - y0]
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue }
    const t = q[i] / p[i]
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t } else { if (t < t0) return false; if (t < t1) t1 = t }
  }
  return true
}
/** a thin line from a moved badge back to its place on the map, with a dot at the place */
function lead(el: HTMLElement, r: Rect, dx: number, dy: number) {
  const d = Math.hypot(dx, dy)
  const ux = -dx / d, uy = -dy / d
  const w = r.right - r.left, h = r.bottom - r.top
  const e = Math.min(ux ? w / 2 / Math.abs(ux) : Infinity, uy ? h / 2 / Math.abs(uy) : Infinity) + 1.5
  if (d - e < 6) return
  const i = document.createElement('i')
  i.className = 'models-lead'
  i.style.width = `${d - e}px`
  i.style.transform = `rotate(${Math.atan2(uy, ux)}rad) translateX(${e}px)`
  i.style.background = el.style.borderColor || '#0b1220'
  const pin = (el as Badge).pin
  if (pin) { i.style.left = `${dx}px`; i.style.top = `${dy}px`; pin.replaceChildren(i) } else { el.style.overflow = 'visible'; el.appendChild(i) }
}
/** a label that can show as a number badge; its pin sits at the same place under all names and holds its line */
type Badge = HTMLElement & { pin?: HTMLElement }
/** add the pin for a PC name (see Badge); remove the returned marker with the name's marker */
export function pinFor(map: maplibregl.Map, el: HTMLElement, at: [number, number]) {
  const pin = document.createElement('div')
  pin.className = 'models-lead-pin'
  ;(el as Badge).pin = pin
  return new maplibregl.Marker({ element: pin }).setLngLat(at).addTo(map)
}
/**
 * show labels that do not overlap; a label with a short form (data-short) falls back to it before it is hidden.
 * Labels with a number form (data-tiny: all PC names) always show: as a badge, moved to the nearest free spot
 * when their place is taken (away from the crowd), with a line back to the place when moved far.
 */
/**
 * An Assembly (AC) name chip: dark (or white, light look) with a stripe of the seat's colour, so the name reads on any
 * fill. Never cut off with "…": when there is no room for the whole name, declutter shows the AC number alone.
 */
export function setAcChip(el: HTMLElement, text: string, color: string) {
  if (!el.classList.contains('ac-chip')) el.classList.add('planner-ac-label', 'ac-chip')
  if (el.dataset.text !== text) {
    el.dataset.text = text
    el.textContent = text
    el.dataset.full = el.innerHTML
    const no = text.match(/^(\d+)/)?.[1]
    if (no) el.dataset.short = no; else delete el.dataset.short
    el.setAttribute('aria-label', text)
  }
  if (el.dataset.bg !== color) { el.dataset.bg = color; el.style.setProperty('--c', color) }
}
/** `short`: may fall back to the short text (e.g. an AC's number) when the whole name has no room */
export function declutter(els: HTMLElement[], shown: Rect[] = [], room?: Room, short = true) {
  const hit = (r: Rect) => shown.some((o) => overlaps(r, o))
  for (const el of els) {
    el.style.visibility = 'hidden'
    if (el.dataset.full && el.innerHTML !== el.dataset.full) el.innerHTML = el.dataset.full
    el.style.zIndex = ''; el.style.marginLeft = ''; el.style.marginTop = ''; el.style.overflow = ''
    ;(el as Badge).pin?.replaceChildren()
  }
  const later: HTMLElement[] = []
  // read every box first, then write: reading after each write would lay the page out once per label
  const boxes = els.map((el) => (el.dataset.off === '1' ? null : el.getBoundingClientRect()))
  els.forEach((el, n) => {
    const r = boxes[n]
    if (!r || !r.width) return
    if (!hit(r)) { el.style.visibility = 'visible'; shown.push(r) } else if (short && el.dataset.short) later.push(el)
  })
  const last: HTMLElement[] = []
  for (const el of later) {
    el.innerHTML = el.dataset.short!
    const r = el.getBoundingClientRect()
    if (!hit(r)) { el.style.visibility = 'visible'; shown.push(r) } else if (el.dataset.tiny) last.push(el)
  }
  const badges = last.map((el) => {
    el.innerHTML = el.dataset.tiny!
    el.style.zIndex = '2'
    el.style.visibility = 'visible'
    const r = el.getBoundingClientRect()
    return { el, r, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }
  })
  if (!badges.length) return shown
  // the middle of the crowd: badges move away from it, so they fan out around it
  const mx = badges.reduce((a, b) => a + b.x, 0) / badges.length
  const my = badges.reduce((a, b) => a + b.y, 0) / badges.length
  const fits = (q: Rect) => !hit(q) && (!room || (q.left >= room.bounds.left && q.top >= room.bounds.top && q.right <= room.bounds.right && q.bottom <= room.bounds.bottom && !room.avoid.some((o) => overlaps(q, o))))
  // lines already drawn: a badge should not sit on one, and a new line should not run across a name
  const lines: Array<[number, number, number, number]> = []
  const crossings = (x: number, y: number, dx: number, dy: number, q: Rect) => {
    let k = 2 * lines.filter(([a, b, c, d]) => segHits(a, b, c, d, q)).length
    if (Math.hypot(dx, dy) > 30) {
      const s = Math.min(14, Math.hypot(dx, dy) / 3) / Math.hypot(dx, dy)
      k += shown.filter((o) => segHits(x + dx * s, y + dy * s, x + dx, y + dy, { left: o.left + 1, top: o.top + 1, right: o.right - 1, bottom: o.bottom - 1 })).length
    }
    return k
  }
  for (const { el, r, x, y } of badges) {
    if (!hit(r)) { shown.push(r); continue }
    const out = Math.atan2(y - my, x - mx)
    const ring: Array<{ dx: number; dy: number; c: number }> = []
    for (const rad of RINGS) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 2 * Math.PI - Math.PI
      let da = Math.abs(a - out) % (2 * Math.PI)
      if (da > Math.PI) da = 2 * Math.PI - da
      ring.push({ dx: Math.round(rad * Math.cos(a)), dy: Math.round(rad * Math.sin(a)), c: rad + 28 * da })
    }
    ring.sort((a, b) => a.c - b.c)
    const tries = [...NUDGE.map(([dx, dy]) => ({ dx, dy })), ...ring]
    // the nearest free spot whose line crosses no name (or, failing that, the fewest)
    let to: { dx: number; dy: number; q: Rect } | null = null
    let least = Infinity
    for (const { dx, dy } of tries) {
      const q = { left: r.left + dx, top: r.top + dy, right: r.right + dx, bottom: r.bottom + dy }
      if (!fits(q)) continue
      const k = crossings(x, y, dx, dy, q)
      if (k < least) { to = { dx, dy, q }; least = k }
      if (!k) break
    }
    if (!to) { shown.push(r); continue }
    el.style.marginLeft = `${to.dx}px`; el.style.marginTop = `${to.dy}px`
    shown.push(to.q)
    if (Math.hypot(to.dx, to.dy) > 30) { lead(el, r, to.dx, to.dy); lines.push([x, y, x + to.dx, y + to.dy]) }
  }
  return shown
}
const boxOf = (polys: Position[][][], b: [number, number, number, number]) => {
  for (const p of polys) for (const [x, y] of p[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  return b
}
const polysOf = (g: Polygon | MultiPolygon) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
/** a world-size polygon with the picked PC cut out: everything outside it is hidden or faded */
function maskForAcs(geo: PlanGeo, nos: number[]): Feature<Polygon> | null {
  // a mask with one hole per merged outline: holes that touch each other draw wrongly, so neighbours are merged first
  const set = new Set(nos)
  const holes = geo.outline
    ? geo.outline(nos).coordinates.map((p) => p[0])
    : geo.acs.features.filter((f) => set.has(f.properties.no)).flatMap((f) => polysOf(f.geometry).map((p) => p[0]))
  if (!holes.length) return null
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[40, -10], [120, -10], [120, 50], [40, 50], [40, -10]], ...holes] } }
}
function maskFor(fc: PcShapes, no: number | null): Feature<Polygon> | null {
  if (no === null) return null
  const f = fc.features.find((x) => x.properties.no === no)
  if (!f) return null
  const holes = polysOf(f.geometry).map((p) => p[0])
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[40, -10], [120, -10], [120, 50], [40, 50], [40, -10]], ...holes] } }
}

export function ModelMap(p: Props) {
  const L = mapLook()
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [ready, setReady] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; no: number } | null>(null)
  const [shortPcs, setShortPcs] = useState<number[]>([])
  const [level, setLevel] = useState<Level>('state')
  const [fitZoom, setFitZoom] = useState(7)
  const steps = useRef<Steps>(stepsFor('plan', 7))
  const acMarkers = useRef<Array<{ m: maplibregl.Marker; no: number; el: HTMLElement }>>([])
  const pcMarkers = useRef<Array<{ m: maplibregl.Marker; pin: maplibregl.Marker; el: HTMLElement; area: number }>>([])
  const villagesAsked = useRef(false)
  const live = useRef(p)
  live.current = p
  const look = p.look
  const pcIdx = useMemo(() => pcIndexOf(p.plan), [p.plan])
  const onlyKey = p.only ? p.only.join(',') : ''
  const only = useMemo(() => (p.only && p.only.length ? p.only : null), [onlyKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const pickedAcs = useMemo(() => only ?? p.plan.pcs.find((x) => x.no === p.pcPick)?.acs ?? null, [p.plan, p.pcPick, only])

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: style(), bounds: live.current.geo.bbox, fitBoundsOptions: { padding: 24 },
      attributionControl: { compact: true }, maxZoom: 15.5, maxPitch: 70, fadeDuration: 0,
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
      line('village-line', 'villages', { 'line-color': L.lineSoft, 'line-opacity': 0.7, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 13, 1.1] })
      line('mandal-line', 'mandal-lines', { 'line-color': L.lineMandal, 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.6, 10, 1.4, 13, 2.4] })
      line('district-line', 'district-lines', { 'line-color': L.dark ? '#c3cee2' : '#475569', 'line-dasharray': [3, 2], 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 10, 2.2] })
      map.addLayer({ id: 'village-names', type: 'symbol', source: 'village-names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 9, 13, 12.5], 'text-padding': 2, 'text-max-width': 7,
      }, paint: { 'text-color': L.textMuted, 'text-halo-color': L.halo, 'text-halo-width': 1.3 } })
      map.addLayer({ id: 'mandal-names', type: 'symbol', source: 'mandal-names', layout: {
        'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7.5, 10, 11, 14], 'text-padding': 3, 'text-max-width': 8,
      }, paint: { 'text-color': L.textBlue, 'text-halo-color': L.halo, 'text-halo-width': 1.6 } })
      map.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': L.mask, 'fill-opacity': 0.94 } })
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
      // a tap outside the picked PC (or on empty ground) goes back to the whole map
      if (no === null) { if ((P.pcPick !== null || P.only?.length) && P.selected === null && P.onBack) P.onBack(); else P.onSelect(null); return }
      if (P.only?.length && !P.only.includes(no) && P.look.others !== 'show') { P.onBack?.(); return }
      const pcNo = P.plan.seats.find((s) => s.no === no)?.pc ?? null
      // whole-state view: a tap picks the PC; inside the picked PC: a tap selects the AC
      if (P.plan.pcs.length && P.pcPick === null && !P.only?.length && P.look.byZoom && levelOf(map.getZoom(), steps.current) === 'state') { P.onPickPc(pcNo); return }
      if (P.pcPick !== null && pcNo !== P.pcPick && P.look.others !== 'show') { P.onBack?.(); return }
      // inside a picked PC or district, a tap on a seat shows that seat alone (as a tap on a PC does on the whole map)
      if (P.onPickAc && !(P.only?.length === 1 && P.only[0] === no)) P.onPickAc(no)
      else P.onSelect(no)
    })
    // hover: at most once a frame, and not while the map moves (keeps panning and zooming smooth)
    let hoverRaf = 0, lastPt: maplibregl.Point | null = null
    map.on('mousemove', (e) => {
      lastPt = e.point
      if (hoverRaf) return
      hoverRaf = requestAnimationFrame(() => {
        hoverRaf = 0
        if (!lastPt || map.isMoving()) return
        const no = noAt(lastPt)
        const pt = lastPt
        setHover((h) => (no === null ? null : h && h.no === no && Math.abs(h.x - pt.x) < 3 && Math.abs(h.y - pt.y) < 3 ? h : { x: pt.x, y: pt.y, no }))
        map.getCanvas().style.cursor = no !== null ? 'pointer' : ''
      })
    })
    map.on('movestart', () => setHover(null))
    map.on('mouseout', () => { lastPt = null; setHover(null) })
    const onZoom = () => setLevel(levelOf(map.getZoom(), steps.current))
    map.on('zoom', onZoom)
    return () => map.remove()
  }, [])

  // plan data
  const colors = useMemo(() => (look.acColors === 'own' ? ownSeatColors(p.plan, p.geo, SHADE_MIX[look.shade]) : seatColors(p.plan, SHADE_MIX[look.shade], p.order)), [p.plan, p.geo, look.shade, look.acColors, p.order])
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource('acs') as maplibregl.GeoJSONSource).setData({
      ...p.geo.acs,
      features: p.geo.acs.features.map((f) => {
        const i = pcIdx.get(f.properties.no) ?? -1
        // whole-state fill: the PC colour, lightened by Customize → Colours (Light / Medium / Dark)
        const pc = i >= 0 ? lighten(pcFill(i, p.order), SHADE_MIX[look.shade]) : colors.get(f.properties.no) ?? '#e2e8f0'
        return { ...f, properties: { no: f.properties.no, i, pcn: i >= 0 ? p.plan.pcs[i].no : -1, c: look.acColors === 'pc' ? pc : colors.get(f.properties.no) ?? '#e2e8f0', pc } }
      }),
    })
    ;(map.getSource('pcs') as maplibregl.GeoJSONSource).setData({
      type: 'FeatureCollection',
      features: p.pcs.features.map((f) => { const i = p.plan.pcs.findIndex((x) => x.no === f.properties.no); return { ...f, properties: { no: f.properties.no, lc: pcBorderColor(look, i, p.order) } } }),
    })
  }, [ready, p.plan, p.geo, p.pcs, colors, pcIdx, look.acColors, look.pcBorder, look.shade, p.order]) // eslint-disable-line react-hooks/exhaustive-deps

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
    const fit = () => {
      map.resize()
      // phones: the pickers wrap over the top of the map, so leave more room there
      const narrow = (box.current?.clientWidth ?? 800) < 640
      const x = live.current.pad ?? {}
      const W = box.current?.clientWidth ?? 800, H = box.current?.clientHeight ?? 600
      const padding = {
        top: Math.min(x.top ?? (narrow ? 150 : 70), H * 0.4), bottom: Math.min(x.bottom ?? (narrow ? 60 : 40), H * 0.3),
        left: x.left ?? 20, right: Math.min(20 + (x.right ?? p.padRight ?? 0), W * 0.5),
      }
      const cam = map.cameraForBounds(b, { padding })
      const z = cam?.zoom ?? map.getZoom()
      steps.current = stepsFor(p.acZoom !== null || only?.length === 1 ? 'ac' : pickedAcs || !p.plan.pcs.length ? 'pc' : 'plan', z)
      setFitZoom(z)
      map.fitBounds(b, { padding, duration: 700, pitch: map.getPitch(), bearing: map.getBearing() })
      setLevel(levelOf(z, steps.current))
    }
    let t = setTimeout(fit, 120)
    // refit whenever the map box changes size (entering or leaving full screen takes a moment)
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(fit, 180) })
    if (box.current) ro.observe(box.current)
    return () => { clearTimeout(t); ro.disconnect() }
  }, [ready, p.geo, pickedAcs, p.acZoom, p.padRight, p.plan.pcs.length, p.pad?.top, p.pad?.bottom, p.pad?.right, p.pad?.left]) // eslint-disable-line react-hooks/exhaustive-deps

  // what shows: by level and the switches
  const flat = !p.plan.pcs.length
  const vis = shows(look, level, p.pcPick !== null || flat || !!only)
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const on = (id: string, v: boolean) => map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')
    const isolate = (p.pcPick !== null || !!only) && look.others !== 'show'
    const inPc: ExpressionSpecification = only ? ['in', ['get', 'no'], ['literal', only]] : ['==', ['get', 'pcn'], p.pcPick ?? -2]
    // fills: PC colour on the whole-state view, AC colours once the ACs show
    map.setPaintProperty('ac-fill', 'fill-color', vis.acFill ? ['get', 'c'] : ['get', 'pc'])
    map.setPaintProperty('ac-fill', 'fill-opacity', look.fill)
    showBase(map, look.basemap)
    on('ac-line', vis.acLines)
    map.setFilter('ac-line', isolate ? inPc : null)
    map.setPaintProperty('ac-line', 'line-color', look.acBorder)
    map.setPaintProperty('ac-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.6 * look.acWidth, 10, 1.3 * look.acWidth, 13, 2 * look.acWidth])
    map.setFilter('pc-line', isolate ? ['==', ['get', 'no'], only ? -2 : p.pcPick ?? -2] : null)
    map.setPaintProperty('pc-line', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 0.8 * look.pcWidth, 10, 1.4 * look.pcWidth, 13, 2 * look.pcWidth])
    on('mandal-line', vis.mandalLines)
    on('mandal-names', vis.mandalNames)
    on('village-line', vis.villageLines)
    on('village-names', vis.villageNames)
    on('district-line', vis.districts)
    ;(map.getSource('mask') as maplibregl.GeoJSONSource).setData(isolate ? ((only ? maskForAcs(p.geo, only) : maskFor(p.pcs, p.pcPick)) ?? EMPTY) : EMPTY)
    map.setPaintProperty('mask', 'fill-opacity', look.others === 'fade' ? 0.6 : 0.94)
    // 3D: raised seats; height follows the zoom of what is in view
    const raise = look.d3 && look.raise > 0
    on('ac-3d', raise)
    if (raise) {
      const h = look.raise * 1000 * 2 ** (11.7 - fitZoom)
      map.setFilter('ac-3d', isolate ? inPc : null)
      map.setPaintProperty('ac-3d', 'fill-extrusion-color', vis.acFill ? ['get', 'c'] : ['get', 'pc'])
      map.setPaintProperty('ac-3d', 'fill-extrusion-height', ['case', ['==', ['get', 'no'], p.selected ?? -1], h * 2, (p.pcPick !== null || only) && !isolate ? ['case', inPc, h * 1.6, h * 0.6] : h])
      map.setPaintProperty('ac-fill', 'fill-opacity', 0)
    }
  }, [ready, look, vis.acLines, vis.acFill, vis.mandalLines, vis.mandalNames, vis.villageLines, vis.villageNames, vis.districts, p.pcPick, p.pcs, p.geo, only, p.selected, fitZoom])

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
    for (const m of pcMarkers.current) { m.m.remove(); m.pin.remove() }
    acMarkers.current = []
    pcMarkers.current = []
    for (const s of [...p.plan.seats].sort((a, b) => b.pop - a.pop)) {
      if (!s.lp) continue
      const el = document.createElement('div')
      const r = s.res && s.res !== 'GEN' ? ` (${s.res})` : ''
      const c = look.acColors === 'pc' ? lighten(pcFill(pcIdx.get(s.no) ?? 0, p.order), SHADE_MIX[look.shade]) : colors.get(s.no) ?? '#e2e8f0'
      setAcChip(el, look.acNameStyle === 'num' ? `${s.no}${r}` : look.acNameStyle === 'name' ? `${labelIn(s.name)}${r}` : `${s.no}. ${labelIn(s.name)}${r}`, c)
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
      el.innerHTML = `<b>PC ${pc.no}</b> ${labelIn(pc.name).replace(/[<>&]/g, '')}${pc.res && pc.res !== 'GEN' ? ` (${pc.res})` : ''}`
      el.style.borderColor = pcBorderColor(look, i, p.order)
      el.style.background = pcFill(i, p.order)
      el.style.color = inkOn(pcFill(i, p.order))
      el.dataset.full = el.innerHTML
      el.dataset.short = `<b>PC ${pc.no}</b>`
      el.dataset.tiny = `<b>${pc.no}</b>`
      el.dataset.no = String(pc.no)
      el.setAttribute('aria-label', el.textContent ?? '')
      const shape = p.pcs.features.find((f) => f.properties.no === pc.no)
      const area = shape ? areaOf(polysOf(shape.geometry) as number[][][][]) : 0
      pcMarkers.current.push({ m: new maplibregl.Marker({ element: el }).setLngLat(at).addTo(map), pin: pinFor(map, el, at as [number, number]), el, area })
    })
    // names of the biggest PCs first, so as many full names as possible fit
    pcMarkers.current.sort((a, b) => b.area - a.area)
  }, [ready, p.plan, p.pcs, colors, pcIdx, look.acNameStyle, look.acColors, look.pcBorder, look.shade, p.order]) // eslint-disable-line react-hooks/exhaustive-deps

  // which names show, and tidy them after every move
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    const want = pickedAcs && look.others !== 'show' ? new Set(pickedAcs) : null
    for (const a of acMarkers.current) a.el.dataset.off = vis.acNames && (!want || want.has(a.no)) ? '0' : '1'
    for (const m of pcMarkers.current) m.el.dataset.off = vis.pcNames && !(only && look.others !== 'show') ? '0' : '1'
    // phones: names a little smaller, so more of them fit
    const k = (box.current?.clientWidth ?? 800) < 600 ? 0.82 : 1
    box.current?.style.setProperty('--pl-scale', String(look.acNameSize * k))
    box.current?.style.setProperty('--pc-scale', String(look.pcNameSize * k))
    let raf = 0
    const tidy = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        box.current?.classList.toggle('planner-z-low', map.getZoom() < 7.4)
        const taken = declutter(pcMarkers.current.map((m) => m.el), [], box.current ? roomOf(box.current) : undefined)
        // whole-state view: AC names that fit, no bare AC numbers (they look like the PC number badges)
        declutter(acMarkers.current.map((m) => m.el), taken, undefined, map.getZoom() >= 7.4)
        // PCs whose badge had to drop its name: listed in a small key so every PC is named somewhere
        const cut = pcMarkers.current.filter((m) => m.el.dataset.off !== '1' && m.el.style.visibility !== 'hidden' && m.el.dataset.full && m.el.innerHTML !== m.el.dataset.full).map((m) => Number(m.el.dataset.no))
        setShortPcs((x) => (x.join() === cut.sort((a, b) => a - b).join() ? x : cut))
      })
    }
    tidy()
    map.on('moveend', tidy)
    return () => { map.off('moveend', tidy); cancelAnimationFrame(raf) }
  }, [ready, p.plan, vis.acNames, vis.pcNames, pickedAcs, only, look.others, look.acNameSize, look.pcNameSize, look.acNameStyle, look.acColors, look.pcBorder, colors])

  const noPcSeats = p.plan.seats.filter((s) => s.pc === null)
  const noPc = noPcSeats.map((s) => s.name)
  const hs = hover ? p.plan.seats.find((s) => s.no === hover.no) : null
  const hpc = hs ? p.plan.pcs.find((x) => x.acs.includes(hs.no)) : null
  const showPc = !!(hpc && !vis.acFill)
  const lv: Level = level === 'state' && (p.pcPick !== null || flat || !!only) ? 'ac' : level
  const next = lv === 'state' ? 'Tap a PC or zoom in for its Assembly seats' : lv === 'ac' ? 'Zoom in for mandals' : lv === 'mandal' ? 'Zoom in for villages' : ''
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-ink-100 ring-1 ring-ink-100">
      <div ref={box} className="absolute inset-0" data-testid="model-map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center text-[13px] text-ink-500">Loading map…</div> : null}
      {ready ? (
        <div className="pointer-events-none absolute bottom-8 left-3 z-10 flex flex-wrap items-center gap-1.5" data-map-overlay>
          <span className="flex items-center gap-1.5 rounded-lg bg-ink-950/85 px-2.5 py-1 text-[11.5px] font-bold text-white shadow-lift" data-testid="map-level"><Layers className="h-3.5 w-3.5" />Showing: {look.byZoom ? LEVEL_NAME[lv] : 'All lines'}</span>
          {look.byZoom && next ? <span className="hidden rounded-lg bg-white/90 px-2 py-1 text-[11px] font-semibold text-ink-700 shadow-lift sm:inline">{next}</span> : null}
          {noPc.length && p.plan.pcs.length ? (
            <span className="flex items-center gap-1.5 rounded-lg bg-ink-950/85 px-2.5 py-1 text-[11.5px] font-semibold text-white shadow-lift" data-testid="no-pc-key">
              <span className="h-3 w-3 rounded-sm ring-1 ring-white/40" style={{ backgroundColor: (noPcSeats[0] && colors.get(noPcSeats[0].no)) || '#cbd5e1' }} />Not in any PC ({noPc.join(', ')})
            </span>
          ) : null}
        </div>
      ) : null}
      {ready && shortPcs.length > 0 && vis.pcNames && !p.hideKey ? (
        <div style={{ right: 12 + (p.pad?.right ?? 0) }} className={cx('pointer-events-none absolute bottom-8 z-10 rounded-xl', shortPcs.length > 8 ? 'max-w-[470px] [&>div]:columns-2 [&>div]:gap-4' : 'max-w-[260px]', 'bg-ink-950/80 px-3 py-2 text-[11px] leading-[15px] text-white shadow-lift ring-1 ring-white/10 backdrop-blur')} data-testid="pc-number-key" data-map-overlay>
          <p className="mb-0.5 text-[9.5px] font-bold uppercase tracking-[0.14em] text-gold-300">PCs shown by number</p>
          <div>{shortPcs.map((n) => { const pc = p.plan.pcs.find((x) => x.no === n); return pc ? <p key={n} className="truncate"><b className="tabular-nums">{n}</b> {labelIn(pc.name)}{pc.res && pc.res !== 'GEN' ? ` (${pc.res})` : ''}</p> : null })}</div>
        </div>
      ) : null}
      {ready ? (
        <button onClick={() => p.onLook({ ...look, d3: !look.d3 })} className={cx('absolute right-[10px] top-[108px] z-10 flex h-[29px] w-[29px] items-center justify-center rounded-md text-[11px] font-extrabold shadow-lift ring-1 ring-black/10', look.d3 ? 'bg-gold-500 text-ink-950' : 'bg-white text-ink-800')} title={look.d3 ? 'Back to a flat map' : '3D view: tilt the map and raise the seats (drag with the right mouse button or two fingers to turn and tilt)'} data-testid="map-3d" data-map-overlay>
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
              <p className="text-ink-500">{hs.district}{hpc ? ` · PC ${hpc.no} ${hpc.name}` : p.plan.pcs.length ? ' · not in any PC' : ''} · {resLabel(hs.res)}</p>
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
