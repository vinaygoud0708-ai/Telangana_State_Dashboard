import type { FeatureCollection } from 'geojson'
import rawData from '../data/data.json'
import rawIssues from '../data/issues.json'
import rawMandalsGeo from '../data/mandals.geojson?raw'
import rawAcGeo from '../data/constituencies.geojson?raw'
import rawDistrictGeo from '../data/districts.geojson?raw'
import rawParts from '../data/mandal-parts.json'
import type { Constituency, DataIssue, Dataset, Mandal, Village, Workspace } from '../types'

export const data = rawData as unknown as Dataset
export const issues = rawIssues as unknown as DataIssue[]

export const districtSlug = (d: string) => d.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const villageGeoCache = new Map<string, Promise<FeatureCollection>>()
/** Village polygons are split per district and fetched on demand (public/villages/<district>.geojson). */
export function loadDistrictVillages(d: string): Promise<FeatureCollection> {
  const slug = districtSlug(d)
  let p = villageGeoCache.get(slug)
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL}villages/${slug}.geojson`).then((r) => {
      if (!r.ok) throw new Error(`villages ${slug}: ${r.status}`)
      return r.json() as Promise<FeatureCollection>
    })
    p.catch(() => villageGeoCache.delete(slug))
    villageGeoCache.set(slug, p)
  }
  return p
}
export const mandalsGeo = JSON.parse(rawMandalsGeo) as FeatureCollection
export const acGeo = JSON.parse(rawAcGeo) as FeatureCollection
export const districtGeo = JSON.parse(rawDistrictGeo) as FeatureCollection

export const villageById = new Map<string, Village>(data.villages.map((v) => [v.id, v]))
export const mandalById = new Map<string, Mandal>(data.mandals.map((m) => [m.id, m]))
export const acById = new Map<string, Constituency>(data.constituencies.map((c) => [c.id, c]))
export const villagesByMandal = new Map<string, Village[]>()
for (const v of data.villages) {
  const list = villagesByMandal.get(v.mandalId) ?? []
  list.push(v)
  villagesByMandal.set(v.mandalId, list)
}
for (const list of villagesByMandal.values()) list.sort((a, b) => a.name.localeCompare(b.name))

/** Map-only pieces of mandals that are split in two on the ground (e.g. Nirmal Rural around Nirmal town). Mandal list and totals are unchanged. */
export interface MandalPart {
  id: string
  mandalId: string
  label: string
  villageIds: string[]
  population: number
  labelPoint: [number, number]
  bbox: [number, number, number, number]
}
const partsRaw = rawParts as unknown as Record<string, Array<MandalPart & { geometry: GeoJSON.Polygon }>>
export const mandalParts = new Map<string, MandalPart[]>(Object.entries(partsRaw).map(([k, v]) => [k, v.map(({ geometry: _g, ...rest }) => rest)]))
export const partById = new Map<string, MandalPart>([...mandalParts.values()].flat().map((p) => [p.id, p]))
export const partsGeo: FeatureCollection = {
  type: 'FeatureCollection',
  features: Object.values(partsRaw).flat().map((p) => ({ type: 'Feature', properties: { id: p.id, m: p.mandalId }, geometry: p.geometry })),
}
/** Which parts of a split mandal are in the workspace (selected mandal minus fully excluded parts). */
export function partsOn(ws: Workspace, mandalId: string): boolean[] | null {
  const parts = mandalParts.get(mandalId)
  if (!parts || !ws.mandals.includes(mandalId)) return null
  const ex = new Set(ws.excluded)
  return parts.map((p) => !p.villageIds.every((id) => ex.has(id)))
}
/** Display name of a selected mandal, naming the part when only one part is in. */
export function wsMandalName(ws: Workspace, mandalId: string): string {
  const m = mandalById.get(mandalId)!
  const on = partsOn(ws, mandalId)
  if (on && on.filter(Boolean).length === 1) return `${m.name} ${mandalParts.get(mandalId)![on.indexOf(true)].label}`
  return m.name
}

// 12 well-separated hues; neighbouring AC numbers get different colours
const PALETTE = ['#2563eb', '#c2410c', '#a21caf', '#0f766e', '#b45309', '#be123c', '#4f46e5', '#0891b2', '#4d7c0f', '#7c3aed', '#db2777', '#0d9488']
const TINTS = ['#93c5fd', '#fdba74', '#f0abfc', '#5eead4', '#fcd34d', '#fda4af', '#a5b4fc', '#a5f3fc', '#bef264', '#c4b5fd', '#f9a8d4', '#99f6e4']
export const acColors: Record<string, string> = {}
export const acTints: Record<string, string> = {}
for (const c of data.constituencies) {
  const i = (c.no * 5) % PALETTE.length
  acColors[c.id] = PALETTE[i]
  acTints[c.id] = TINTS[i]
}
acColors.shared = '#64748b'
acTints.shared = '#cbd5e1'
export const acName = (id: string | null | undefined) => (id ? acById.get(id)?.name ?? id : 'Shared city area (several ACs)')
export const partyColors: Record<string, string> = {
  BRS: '#d81b60',
  INC: '#0284c7',
  BJP: '#f97316',
  AIMIM: '#15803d',
  Others: '#64748b',
}
export const bcGroupLabels: Record<string, string> = {
  A: 'BC-A',
  B: 'BC-B',
  C: 'BC-C',
  D: 'BC-D',
  E: 'BC-E',
  unclassified: 'Not grouped',
}
export const regionBounds = data.region.bbox as [number, number, number, number]
