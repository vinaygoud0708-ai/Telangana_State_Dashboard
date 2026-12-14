import type { Shape } from '../villages'
import { loadVillages } from '../villages'
import type { VillageIndex } from './state'

/**
 * Villages of the state village map with the mandal unit of the plan they sit in (by their label point) and their
 * Census 2011 figures, for moving single villages in the Plan editor. Loaded with the village map (one set per dataset).
 */
const memo = new Map<string, Promise<VillageIndex>>()
export function loadVillageIndex(key: string, shapes: () => Shape[]): Promise<VillageIndex> {
  if (!memo.has(key)) {
    const p = (async () => {
      const [layer, { villageById }] = await Promise.all([loadVillages(key, shapes), import('../../lib/data')])
      const out: VillageIndex = new Map()
      for (const f of layer.polys.features) {
        const { id, g } = f.properties
        const v = villageById.get(id)
        if (g < 0 || !v) continue
        out.set(id, { id, n: v.name, home: g, p: v.population, sc: v.sc, st: v.st })
      }
      return out
    })()
    memo.set(key, p)
    p.catch(() => memo.delete(key))
  }
  return memo.get(key)!
}
