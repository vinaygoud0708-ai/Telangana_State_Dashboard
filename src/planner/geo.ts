import { feature, merge, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import type { Feature, FeatureCollection, MultiLineString, MultiPolygon, Polygon } from 'geojson'
import { villageById } from '../lib/data'

/**
 * Shared-edge village geometry (public/planner/villages.topo.json, built by scripts/coverage.py + scripts/topo.mjs).
 * Neighbouring villages share identical edges, so a proposed AC or PC boundary is the set of shared edges whose
 * two sides are assigned differently: exact, and quick to redraw after every click.
 */
export interface Geo {
  topo: Topology
  obj: GeometryCollection
  villages: FeatureCollection<Polygon | MultiPolygon, { id: string }>
  mandalLines: MultiLineString
  districtLines: MultiLineString
  outline: MultiLineString
}

let loading: Promise<Geo> | null = null
export function loadGeo(): Promise<Geo> {
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}planner/villages.topo.json`)
      .then((r) => { if (!r.ok) throw new Error(`village geometry: ${r.status}`); return r.json() as Promise<Topology> })
      .then((topo) => {
        const obj = topo.objects.v as GeometryCollection
        const villages = feature(topo, obj) as unknown as FeatureCollection<Polygon | MultiPolygon, { id: string }>
        for (const f of villages.features) f.properties = { id: String(f.id) }
        const vid = (g: { id?: string | number }) => villageById.get(String(g.id))
        return {
          topo, obj, villages,
          mandalLines: mesh(topo, obj, (a, b) => a !== b && vid(a)?.mandalId !== vid(b)?.mandalId),
          districtLines: mesh(topo, obj, (a, b) => a !== b && vid(a)?.district !== vid(b)?.district),
          outline: mesh(topo, obj, (a, b) => a === b),
        }
      })
    loading.catch(() => { loading = null })
  }
  return loading
}

/** Boundary lines between differently assigned neighbours (unassigned counts as its own group). */
export function boundaryLines(geo: Geo, groupOf: (villageId: string) => string | undefined): MultiLineString {
  return mesh(geo.topo, geo.obj, (a, b) => a !== b && (groupOf(String(a.id)) ?? '') !== (groupOf(String(b.id)) ?? ''))
}
/** Dissolved shape of a set of villages (for the PDF map). */
export function dissolve(geo: Geo, ids: Set<string>): MultiPolygon {
  return merge(geo.topo, geo.obj.geometries.filter((g) => ids.has(String(g.id))) as never)
}
/** A label point inside the area: the member village whose label point is nearest the population-weighted centre. */
export function labelPoint(ids: string[]): [number, number] | null {
  let sx = 0, sy = 0, w = 0
  const pts: Array<[number, number]> = []
  for (const id of ids) {
    const v = villageById.get(id)
    if (!v?.labelPoint) continue
    const k = Math.max(1, v.population)
    sx += v.labelPoint[0] * k; sy += v.labelPoint[1] * k; w += k
    pts.push(v.labelPoint)
  }
  if (!pts.length) return null
  const cx = sx / w, cy = sy / w
  let best = pts[0], d = Infinity
  for (const p of pts) { const e = (p[0] - cx) ** 2 + (p[1] - cy) ** 2; if (e < d) { d = e; best = p } }
  return best
}
export type { Feature }
