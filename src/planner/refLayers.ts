import type { FeatureCollection, MultiLineString } from 'geojson'
import { acById, data } from '../lib/data'
import type { Geo } from './geo'
import { boundaryLines } from './geo'

/**
 * Reference layers from the owner's ER-01 and CUR-01 studies, drawn under a plan:
 *  - the 10 old (pre-2016) districts, which the 2008 Delimitation Order used as units;
 *  - today's 119 seats (2008) with their numbers;
 *  - today's seats that are split across two or more of the 33 new districts (10% or more of the seat's people
 *    in a second district; the study used area, so a few borderline seats can differ);
 *  - the 2025 voter gap: each of today's seats coloured by electors (SSR 2025) against the state average.
 */
export const OLD_DISTRICTS: Array<[string, number, number]> = [
  ['Adilabad', 1, 10], ['Nizamabad', 11, 19], ['Karimnagar', 20, 32], ['Medak', 33, 42], ['Rangareddy', 43, 56],
  ['Hyderabad', 57, 71], ['Mahabubnagar', 72, 85], ['Nalgonda', 86, 97], ['Warangal', 98, 109], ['Khammam', 110, 119],
]
export const oldDistrictOfNo = (no: number) => OLD_DISTRICTS.find(([, a, b]) => no >= a && no <= b)?.[0]
/** Today's AC of a village (shared city polygons: the first AC). */
const seatOf = new Map<string, string>()
for (const v of data.villages) { const a = v.acId ?? v.acIds[0]; if (a) seatOf.set(v.id, a) }
export const seat2008 = (vid: string) => seatOf.get(vid)
export const oldDistrict = (vid: string) => { const a = seatOf.get(vid); const c = a ? acById.get(a) : undefined; return c ? oldDistrictOfNo(c.no) : undefined }

/** Today's seats and the new districts their people are in (share of the seat). */
export const seatSplits = (() => {
  const by = new Map<string, Map<string, number>>()
  for (const v of data.villages) {
    const a = seatOf.get(v.id)
    if (!a) continue
    const m = by.get(a) ?? new Map<string, number>()
    m.set(v.district, (m.get(v.district) ?? 0) + v.population)
    by.set(a, m)
  }
  return data.constituencies.map((c) => {
    const m = by.get(c.id) ?? new Map()
    const tot = [...m.values()].reduce((x, y) => x + y, 0)
    const parts = [...m].map(([d, p]) => [d, tot ? p / tot : 0] as [string, number]).sort((a, b) => b[1] - a[1])
    return { id: c.id, no: c.no, name: c.name, parts, split: parts.filter(([, s]) => s >= 0.1).length > 1 }
  })
})()
export const splitSeatIds = new Set(seatSplits.filter((s) => s.split).map((s) => s.id))

/** Electors (SSR 2025) per seat and the gap from the state average. */
const electors = data.constituencies.map((c) => c.ssr2025?.total ?? 0)
export const voterAvg = electors.reduce((a, b) => a + b, 0) / Math.max(1, electors.filter((x) => x > 0).length)
export const voterGap = new Map(data.constituencies.map((c) => [c.id, c.ssr2025?.total ? (c.ssr2025.total / voterAvg - 1) * 100 : null]))
/** Diverging colours: blue = fewer voters than average, red = more. */
export const VOTER_STEPS: Array<[number, string, string]> = [
  [-30, '#1d4ed8', 'under −30%'], [-15, '#60a5fa', '−30 to −15%'], [-5, '#bfdbfe', '−15 to −5%'], [5, '#f1f5f9', '±5%'],
  [15, '#fecaca', '+5 to +15%'], [30, '#f87171', '+15 to +30%'], [Infinity, '#b91c1c', 'over +30%'],
]
export const voterColor = (g: number | null) => (g === null ? '#e2e8f0' : VOTER_STEPS.find(([t]) => g < t)![1])
export function voterVillageColors(): Map<string, string> {
  const out = new Map<string, string>()
  for (const [vid, a] of seatOf) out.set(vid, voterColor(voterGap.get(a) ?? null))
  return out
}

export interface RefGeo { oldDistricts: MultiLineString; seats: MultiLineString; split: MultiLineString; seatLabels: FeatureCollection }
let cache: { geo: Geo; r: RefGeo } | null = null
export function refGeo(geo: Geo): RefGeo {
  if (cache?.geo === geo) return cache.r
  const r: RefGeo = {
    oldDistricts: boundaryLines(geo, oldDistrict),
    seats: boundaryLines(geo, seat2008),
    split: boundaryLines(geo, (v) => { const a = seatOf.get(v); return a && splitSeatIds.has(a) ? a : undefined }),
    seatLabels: {
      type: 'FeatureCollection',
      features: data.constituencies.filter((c) => c.labelPoint).map((c) => ({
        type: 'Feature', properties: { t: `${c.no} ${c.name}`, split: splitSeatIds.has(c.id), gap: voterGap.get(c.id) ?? null },
        geometry: { type: 'Point', coordinates: c.labelPoint! },
      })),
    },
  }
  cache = { geo, r }
  return r
}
