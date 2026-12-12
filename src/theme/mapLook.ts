/**
 * Background and label colours for the MapLibre maps, for the current look (dark or light).
 * Read when a map is created; pages give their map a `key` of the theme so a switch rebuilds it.
 */
import { getPrefs } from './prefs'

const carto = (name: string) => ['a', 'b', 'c'].map((s) => `https://${s}.basemaps.cartocdn.com/${name}/{z}/{x}/{y}@2x.png`)

export function mapLook() {
  const dark = getPrefs().theme === 'dark'
  return {
    dark,
    /** page colour under the map tiles */
    bg: dark ? '#0b1528' : '#eef2f6',
    /** background map without place names */
    tiles: carto(dark ? 'dark_nolabels' : 'light_nolabels'),
    /** background map with place names */
    tilesNamed: carto(dark ? 'dark_all' : 'light_all'),
    rasterOpacity: dark ? 0.9 : 0.9,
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
