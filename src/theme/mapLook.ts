/**
 * Background and label colours for the MapLibre maps, for the current look (dark or light).
 * Read when a map is created; pages give their map a `key` of the theme so a switch rebuilds it.
 */
import type { LayerSpecification, SourceSpecification } from 'maplibre-gl'
import { getPrefs } from './prefs'


export function mapLook() {
  const dark = getPrefs().theme === 'dark'
  return {
    dark,
    /** page colour under the map tiles */
    bg: dark ? '#0b1528' : '#eef2f6',
    /** areas not in any seat */
    empty: dark ? '#1b2a4a' : '#ffffff',
    /** cover over the parts of the state that are hidden */
    mask: dark ? '#0a1324' : '#f8fafc',
    halo: dark ? '#0a1324' : '#ffffff',
    text: dark ? '#e6ecf7' : '#1e293b',
    textMuted: dark ? '#c3cee2' : '#334155',
    textStrong: dark ? '#ffffff' : '#0b1220',
    textBlue: dark ? '#a9c6ff' : '#1e3a8a',
    /** thin lines (villages) */
    lineSoft: dark ? '#8da2c8' : '#64748b',
    /** mandal lines */
    lineMandal: dark ? '#7aa2ff' : '#2563eb',
    /** district and outer lines on an empty background */
    lineStrong: dark ? '#e6ecf7' : '#0b1220',
  }
}
export type MapLook = ReturnType<typeof mapLook>

/**
 * Background map drawn from OpenFreeMap vector tiles (free, no key). CARTO's raster tiles
 * started showing an "API KEY REQUIRED" watermark in Dec 2026, so they are no longer used.
 * Land, water, rivers and main roads only; `named` adds town and city names.
 * Every layer id starts with "base" so a map can show or hide them together with `showBase`.
 */
export const BASE_SOURCE = 'https://tiles.openfreemap.org/planet'
export const BASE_ATTRIBUTION = '© OpenMapTiles © OpenStreetMap contributors'
export function baseLayers(L: MapLook, src: string, named = false): LayerSpecification[] {
  const water = L.dark ? '#14284a' : '#c9dcef'
  const road = L.dark ? '#26385a' : '#d6dde6'
  const wood = L.dark ? '#102037' : '#e3ebe1'
  const out: LayerSpecification[] = [
    { id: 'base-wood', type: 'fill', source: src, 'source-layer': 'landcover', filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': wood, 'fill-opacity': 0.7 } },
    { id: 'base-water', type: 'fill', source: src, 'source-layer': 'water', paint: { 'fill-color': water } },
    { id: 'base-river', type: 'line', source: src, 'source-layer': 'waterway', filter: ['in', ['get', 'class'], ['literal', ['river', 'canal']]], paint: { 'line-color': water, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 12, 3] } },
    { id: 'base-road', type: 'line', source: src, 'source-layer': 'transportation', filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': road, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 12, 2.5] } },
  ]
  if (named) out.push({
    id: 'base-place', type: 'symbol', source: src, 'source-layer': 'place', filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]],
    layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 14] },
    paint: { 'text-color': L.textMuted, 'text-halo-color': L.halo, 'text-halo-width': 1.3 },
  })
  return out
}
/** the background map source (vector tiles, no key) */
export const baseSource = (): SourceSpecification => ({ type: 'vector', url: BASE_SOURCE, attribution: BASE_ATTRIBUTION })
/** show or hide every background map layer */
export function showBase(map: { getStyle: () => { layers?: Array<{ id: string }> } | undefined; setLayoutProperty: (id: string, k: string, v: string) => void }, on: boolean) {
  for (const l of map.getStyle()?.layers ?? []) if (l.id.startsWith('base-')) map.setLayoutProperty(l.id, 'visibility', on ? 'visible' : 'none')
}
