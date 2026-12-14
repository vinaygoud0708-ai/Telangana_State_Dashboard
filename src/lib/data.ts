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

// ------------------------------------------------------------------ whole-area workspace units
export type UnitKind = 'ac' | 'pc' | 'd'
export const unitKey = (k: UnitKind, id: string) => `${k}:${id}`
export const parseUnit = (key: string): [UnitKind, string] => {
  const i = key.indexOf(':')
  return [key.slice(0, i) as UnitKind, key.slice(i + 1)]
}
/** ACs of each parliamentary constituency (Delimitation Order 2008), in AC number order. */
export const pcAcs = new Map<string, Constituency[]>()
for (const c of [...data.constituencies].sort((a, b) => a.no - b.no)) {
  const list = pcAcs.get(c.parliamentConstituency) ?? []
  list.push(c)
  pcAcs.set(c.parliamentConstituency, list)
}
const villagesByUnit = new Map<string, Village[]>()
for (const v of data.villages) {
  const keys = [unitKey('d', v.district)]
  if (v.acId) keys.push(unitKey('ac', v.acId))
  if (pcAcs.has(v.pcName)) keys.push(unitKey('pc', v.pcName))
  for (const k of keys) {
    const list = villagesByUnit.get(k) ?? []
    list.push(v)
    villagesByUnit.set(k, list)
  }
}
export const unitVillages = (key: string): Village[] => villagesByUnit.get(key) ?? []
/** Does a whole-area unit contain this village? (AC: polygons tagged to that AC only; PC: polygons wholly inside the PC.) */
export function unitHas(key: string, v: Village): boolean {
  const [k, id] = parseUnit(key)
  return k === 'ac' ? v.acId === id : k === 'pc' ? v.pcName === id : v.district === id
}
/** City polygons that span several ACs (acId null). They join a selection once every AC they touch is selected. */
export const sharedVillages = data.villages.filter((v) => v.acId === null && v.acIds.length > 0)
export function wsAcSet(ws: Workspace): Set<string> {
  const out = new Set<string>()
  for (const u of ws.units) {
    const [k, id] = parseUnit(u)
    if (k === 'ac') out.add(id)
    else if (k === 'pc') for (const c of pcAcs.get(id) ?? []) out.add(c.id)
  }
  return out
}
export const sharedCovered = (v: Village, acSet: Set<string>) => v.acId === null && v.acIds.length > 0 && v.acIds.every((a) => acSet.has(a))
export const coveredBy = (ws: Workspace, v: Village) =>
  ws.mandals.includes(v.mandalId) || ws.units.some((u) => unitHas(u, v)) || (v.acId === null && ws.units.length > 0 && sharedCovered(v, wsAcSet(ws)))
export function unitLabel(key: string): string {
  const [k, id] = parseUnit(key)
  if (k === 'ac') {
    const c = acById.get(id)
    return c ? `${c.no}. ${c.name}` : id
  }
  return k === 'pc' ? `${id} PC` : `${id} district`
}
export function unitPopulation(key: string): number {
  return unitVillages(key).reduce((s, v) => s + v.population, 0)
}
/** When the workspace is only whole ACs / PCs (nothing added or removed), the ACs it covers, so official ECI figures can be summed. */
export function wsOfficialAcs(ws: Workspace): Constituency[] | null {
  if (!ws.units.length || ws.mandals.length || ws.excluded.length || ws.extra.length) return null
  const out = new Map<string, Constituency>()
  for (const u of ws.units) {
    const [k, id] = parseUnit(u)
    if (k === 'd') return null
    if (k === 'ac') out.set(id, acById.get(id)!)
    else for (const c of pcAcs.get(id) ?? []) out.set(c.id, c)
  }
  return [...out.values()].sort((a, b) => a.no - b.no)
}

/**
 * Is the 2011 population of a whole-AC/PC selection exact? City polygons that span several ACs are not split, so a
 * selection that takes only some of the ACs a shared polygon touches leaves that polygon out ('partial'). A few city
 * ACs also have their polygons tagged to a neighbour in the GIS layer (no shared population, but not reliable).
 */
export function acsPopCaveat(acs: Constituency[]): 'partial' | null {
  if (!acs.length || acs.length === data.constituencies.length) return null
  const set = new Set(acs.map((c) => c.id))
  if (sharedVillages.some((v) => v.acIds.some((a) => set.has(a)) && !v.acIds.every((a) => set.has(a)))) return 'partial'
  if (acs.some((c) => !c.populationReliable && !c.sharedPopulation)) return 'partial'
  return null
}
/** Population caveat for one AC: 'none' when all of its people live in polygons shared with other ACs. */
export const acPopCaveat = (c: Constituency): 'none' | 'partial' | null => (c.populationReliable ? null : c.population ? 'partial' : 'none')

/** Bounds of an AC: its own polygons, or its outline when every polygon is shared with other ACs. */
export function acBounds(c: Constituency): [number, number, number, number] | null {
  if (c.bbox) return c.bbox
  const f = acGeo.features.find((x) => (x.properties as { id?: string } | null)?.id === c.id || x.id === c.id)
  if (!f || !f.geometry) return null
  let b: [number, number, number, number] | null = null
  const walk = (x: unknown): void => {
    if (Array.isArray(x) && typeof x[0] === 'number') {
      const [lng, lat] = x as number[]
      b = b ? [Math.min(b[0], lng), Math.min(b[1], lat), Math.max(b[2], lng), Math.max(b[3], lat)] : [lng, lat, lng, lat]
    } else if (Array.isArray(x)) x.forEach(walk)
  }
  walk((f.geometry as { coordinates?: unknown }).coordinates)
  return b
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
