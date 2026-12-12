import { districtCensus, districtScSeats } from './reservation'
import type { Rollup, AcRow } from './rollup'

/**
 * District seat check, as in the owner's "179 vs 182" study: each of the 33 districts gets seats by Census 2011
 * population (Huntington-Hill, "fair to small districts": every district starts with 1 seat, then each next seat
 * goes to the highest population / sqrt(s x (s + 1))). With seats drawn inside districts, every AC should be within
 * ±10% of its own district's average (district population ÷ its seats).
 */
export const BAND = 10
/** District order of the owner's studies (old district census order: Adilabad first, Khammam last). */
export const DISTRICT_ORDER = ['Adilabad', 'Kumurambheem Asifabad', 'Mancherial', 'Nirmal', 'Nizamabad', 'Kamareddy', 'Karimnagar', 'Jagtial', 'Peddapalli', 'Rajanna Sircilla', 'Medak', 'Sangareddy', 'Siddipet', 'Hyderabad', 'Rangareddy', 'Medchal Malkajgiri', 'Vikarabad', 'Mahabubnagar', 'Nagarkurnool', 'Wanaparthy', 'Jogulamba Gadwal', 'Narayanpet', 'Nalgonda', 'Suryapet', 'Yadadri Bhuvanagiri', 'Hanumakonda', 'Warangal', 'Jangaon', 'Jayashankar Bhupalpally', 'Mulugu', 'Mahabubabad', 'Khammam', 'Bhadradri Kothagudem']
const ord = (d: string) => { const i = DISTRICT_ORDER.indexOf(d); return i < 0 ? 99 : i }

export function districtSeats(total: number): Map<string, number> {
  const names = [...districtCensus.keys()]
  const s = new Map(names.map((k) => [k, 1]))
  let t = names.length
  while (t < total) {
    let best = names[0], bv = -1
    for (const k of names) {
      const n = s.get(k)!, v = districtCensus.get(k)!.pop / Math.sqrt(n * (n + 1))
      if (v > bv) { bv = v; best = k }
    }
    s.set(best, s.get(best)! + 1)
    t++
  }
  return s
}

export interface DistrictRow {
  district: string
  pop: number
  scPct: number
  seatsDue: number
  scDue: number
  avg: number
  lo: number
  hi: number
  /** ACs counted in this district (most of their people are here) */
  acs: AcRow[]
  outside: AcRow[]
  crossing: AcRow[]
  /** people of this district inside the plan's ACs */
  covered: number
}
export interface DistrictCheck { rows: DistrictRow[]; target: number; crossing: AcRow[]; outside: AcRow[]; devOf: Map<string, number> }

/** An AC crosses a district line when more than 0.5% of its people are in another district (tiny slivers are ignored). */
export const crosses = (r: AcRow) => r.t.population > 0 && r.districtShare < 0.995

export function districtCheck(roll: Rollup, target: number): DistrictCheck {
  const seats = districtSeats(target), sc = districtScSeats(target)
  const devOf = new Map<string, number>()
  const covered = new Map<string, number>()
  for (const a of roll.acs) for (const [d, p] of a.districts) covered.set(d, (covered.get(d) ?? 0) + p)
  const rows: DistrictRow[] = [...districtCensus].map(([d, c]) => {
    const due = seats.get(d) ?? 0, avg = due ? c.pop / due : 0
    const acs = roll.acs.filter((a) => a.district === d && a.t.population > 0)
    for (const a of acs) devOf.set(a.ac.id, avg ? (a.t.population / avg - 1) * 100 : 0)
    return {
      district: d, pop: c.pop, scPct: c.pop ? (c.sc / c.pop) * 100 : 0, seatsDue: due, scDue: sc.get(d) ?? 0,
      avg, lo: avg * (1 - BAND / 100), hi: avg * (1 + BAND / 100), acs,
      outside: acs.filter((a) => Math.abs(devOf.get(a.ac.id)!) > BAND),
      crossing: acs.filter(crosses),
      covered: covered.get(d) ?? 0,
    }
  }).sort((a, b) => ord(a.district) - ord(b.district))
  return { rows, target, crossing: roll.acs.filter(crosses), outside: rows.flatMap((r) => r.outside), devOf }
}
