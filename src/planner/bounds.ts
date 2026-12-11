import { villageById } from '../lib/data'

export interface Frame { x: number; y: number; w: number; h: number }
export type BBox = [number, number, number, number]
/** Bounding box of a set of villages, padded and widened to the frame's shape. */
export function villagesBox(ids: Iterable<string>, f?: Frame, pad = 0.04): BBox | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const id of ids) {
    const b = villageById.get(id)?.bbox
    if (!b) continue
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3])
  }
  if (!Number.isFinite(x0)) return null
  const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180)
  let w = Math.max(x1 - x0, 0.02), h = Math.max(y1 - y0, 0.02)
  const cxm = (x0 + x1) / 2, cym = (y0 + y1) / 2
  w *= 1 + 2 * pad; h *= 1 + 2 * pad
  if (f) { const want = f.w / f.h; if ((w * k) / h < want) w = (h * want) / k; else h = (w * k) / want }
  return [cxm - w / 2, cym - h / 2, cxm + w / 2, cym + h / 2]
}

