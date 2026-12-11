import { data, villagesByMandal } from '../lib/data'
import { hasTelugu, teluguToLatin } from './translit'

/**
 * Reverse mapping: a list of place names (from Excel, PDF, a photo, or pasted text) -> villages on the map.
 * Each line or cell is matched against districts, today's mandals, 2011 mandals (tahsils), towns, villages and
 * today's ACs, using a spelling-tolerant key, the Census code when one is given, and the district / mandal named
 * on earlier lines as context. Nothing is guessed silently: weak or ambiguous matches are left for the person.
 */
export type Kind = 'district' | 'mandal' | 'oldmandal' | 'town' | 'village' | 'ac'
export const KIND_LABEL: Record<Kind, string> = { district: 'District', mandal: 'Mandal', oldmandal: '2011 mandal', town: 'Town', village: 'Village', ac: "Today's AC" }

export interface Target { kind: Kind; id: string; name: string; sub: string; key: string; ids: string[]; district: string; mandalId?: string }
export interface Candidate { t: Target; score: number }
export type Status = 'matched' | 'ambiguous' | 'notfound' | 'skipped'
export interface Line { cells: string[] }
export interface Row {
  n: number
  text: string
  /** the original line, for showing where a name came from */
  source: string
  status: Status
  pick: Target | null
  options: Candidate[]
  note: string
}
export type Mode = 'auto' | 'village' | 'mandal'

// ---------- names to keys
const NOISE = /\b(jilla|zilla|gramam|graamam|mandalam|mandals?|tahsils?|tehsils?|taluka?s?|villages?|gram\s*panchayats?|g\.?\s?p\.?|hamlets?|habitations?|revenue|district|dist|municipality|municipal\s+corporation|corporation|nagar\s+panchayat|census\s+town|assembly|constituency|part)\b/g
export function clean(s: string): string {
  let t = hasTelugu(s) ? teluguToLatin(s) : s
  t = t.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  t = t.replace(/\((m|u|r|ct|og|nm|mc|mcorp|cb|cmc|nt|v|p|sc|st|gen)\)/g, ' ')
  t = t.replace(/\((part|rural|urban|khurd|kalan)\)/g, (_, w) => (w === 'part' ? ' ' : ` ${w} `))
  t = t.replace(NOISE, ' ')
  t = t.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim()
  return t
}
export function key(s: string): string {
  let t = clean(s).replace(/\s+/g, '')
  t = t.replace(/x/g, 'ks').replace(/q/g, 'k').replace(/z/g, 'j').replace(/w/g, 'v').replace(/y/g, 'i')
  t = t.replace(/([kgcjtdpb])h/g, '$1').replace(/sh/g, 's').replace(/ph/g, 'p')
  t = t.replace(/oa/g, 'o').replace(/ea/g, 'e')
  t = t.replace(/ee|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/aa/g, 'a').replace(/e/g, 'i').replace(/o/g, 'u')
  t = t.replace(/(.)\1+/g, '$1')
  // common endings: palle / pally / palli / pelly, gudem / gudam, peta / pet / peth
  t = t.replace(/p[ai]l[ia]?$/, 'pali').replace(/gud[ai]m$/, 'gudim').replace(/pita?$/, 'pit').replace(/abad$/, 'abad')
  return t
}
export function similarity(a: string, b: string): number {
  if (a === b) return 1
  const m = a.length, n = b.length
  if (!m || !n) return 0
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return 1 - prev[n] / Math.max(m, n)
}

// ---------- what can be matched
let index: { all: Target[]; byKey: Map<string, Target[]>; byCode: Map<string, Target>; byKind: Record<Kind, Target[]> } | null = null
export function targets() {
  if (index) return index
  const all: Target[] = []
  const add = (t: Omit<Target, 'key'>, name = t.name) => { const k = key(name); if (k.length >= 2) all.push({ ...t, key: k }) }
  const byDistrict = new Map<string, string[]>()
  for (const v of data.villages) { const l = byDistrict.get(v.district) ?? []; l.push(v.id); byDistrict.set(v.district, l) }
  for (const d of data.districts) add({ kind: 'district', id: d.id, name: d.name, sub: 'District', ids: byDistrict.get(d.name) ?? [], district: d.name })
  const mandalSets = new Set<string>()
  for (const m of data.mandals) {
    const ids = (villagesByMandal.get(m.id) ?? []).map((v) => v.id)
    mandalSets.add(ids.slice().sort().join(','))
    add({ kind: 'mandal', id: m.id, name: m.name, sub: `Mandal, ${m.district}`, ids, district: m.district, mandalId: m.id })
    if (m.gisName && key(m.gisName) !== key(m.name)) add({ kind: 'mandal', id: m.id, name: m.name, sub: `Mandal, ${m.district}`, ids, district: m.district, mandalId: m.id }, m.gisName)
  }
  const old = new Map<string, { name: string; district: string; ids: string[] }>()
  const towns = new Map<string, { name: string; district: string; ids: string[] }>()
  for (const v of data.villages) {
    if (v.oldMandal) { const k = `${v.district}|${v.oldMandal}`; const o = old.get(k) ?? { name: v.oldMandal, district: v.district, ids: [] }; o.ids.push(v.id); old.set(k, o) }
    if (v.ulb) { const k = `${v.district}|${v.ulb}`; const o = towns.get(k) ?? { name: v.ulb, district: v.district, ids: [] }; o.ids.push(v.id); towns.set(k, o) }
  }
  for (const [k, o] of old) if (!mandalSets.has(o.ids.slice().sort().join(','))) add({ kind: 'oldmandal', id: `old:${k}`, name: o.name, sub: `2011 mandal (tahsil), ${o.district}`, ids: o.ids, district: o.district })
  for (const [k, o] of towns) if (o.ids.length > 1) add({ kind: 'town', id: `town:${k}`, name: o.name, sub: `Town (${o.ids.length} areas), ${o.district}`, ids: o.ids, district: o.district })
  for (const v of data.villages) add({ kind: 'village', id: v.id, name: v.name, sub: `Village${v.urban ? ' / urban' : ''}, ${v.mandalName} mandal, ${v.district}${v.censusCode ? ` · ${v.censusCode}` : ''}`, ids: [v.id], district: v.district, mandalId: v.mandalId })
  for (const c of data.constituencies) {
    const ids = data.villages.filter((v) => v.acId === c.id || v.acIds?.includes(c.id)).map((v) => v.id)
    add({ kind: 'ac', id: `ac:${c.id}`, name: c.name, sub: `Today's AC${c.parliamentConstituency ? `, ${c.parliamentConstituency} PC` : ''}`, ids, district: '' })
  }
  const byKey = new Map<string, Target[]>()
  for (const t of all) { const l = byKey.get(t.key) ?? []; l.push(t); byKey.set(t.key, l) }
  const byCode = new Map<string, Target>()
  for (const t of all) if (t.kind === 'village') { const v = data.villages.find((x) => x.id === t.id); if (v?.censusCode) byCode.set(v.censusCode, t) }
  const byKind = { district: [], mandal: [], oldmandal: [], town: [], village: [], ac: [] } as Record<Kind, Target[]>
  for (const t of all) byKind[t.kind].push(t)
  index = { all, byKey, byCode, byKind }
  return index
}

const ACCEPT = 0.86
interface Ctx { district: string | null; mandalId: string | null; inPart: boolean }
function search(text: string, kinds: Kind[], ctx: Ctx, limit = 6): Candidate[] {
  const ix = targets()
  const k = key(text)
  if (k.length < 2) return []
  // look near the context first (same district); go statewide only when nothing good is found there
  if (ctx.district && !kinds.every((kd) => kd === 'district' || kd === 'ac')) {
    const near = scan(kinds.flatMap((kd) => ix.byKind[kd].filter((t) => t.district === ctx.district)), k, ctx)
    if (near[0] && near[0].score >= ACCEPT + 0.04) return near.slice(0, limit)
  }
  return scan(kinds.flatMap((kd) => ix.byKind[kd]), k, ctx).slice(0, limit)
}
function scan(pool: Target[], k: string, ctx: Ctx): Candidate[] {
  const out: Candidate[] = []
  for (const t of pool) {
    if (Math.abs(t.key.length - k.length) > Math.max(3, k.length * 0.4)) continue
    let s = t.key === k ? 1 : similarity(t.key, k)
    if (s < 0.6) continue
    if (ctx.mandalId && t.mandalId === ctx.mandalId) s += 0.08
    else if (ctx.district && t.district === ctx.district) s += 0.04
    else if (ctx.district && t.district && t.kind !== 'district') s -= 0.06
    out.push({ t, score: Math.min(1.08, s) })
  }
  out.sort((a, b) => b.score - a.score || a.t.name.localeCompare(b.t.name))
  return out
}
/** Free-text search for the "pick by hand" box. */
export function lookup(text: string, limit = 8): Candidate[] {
  return search(text, ['mandal', 'oldmandal', 'town', 'village', 'district', 'ac'], { district: null, mandalId: null, inPart: false }, limit)
}

const SKIP = /^(s\.?\s?no|sl\.?\s?no|serial|total|grand total|name of|population|sc|st|male|female|remarks|page \d+|table|no\.?)$/i
const isHeaderish = (s: string) => /\b(constituency|assembly|parliament|lok sabha|delimitation|order|schedule|state of|govt|government)\b/i.test(s)

/** Split a line of prose into names: commas, semicolons, "and", bullets. */
function segments(line: string): string[] {
  return line
    .split(/[,;|\t•·]+|\s+and\s+|\s+&\s+|\s+-\s+|:\s+/i)
    .map((s) => s.replace(/^\s*(\(?[0-9ivxlc]{1,4}[.)]\s*)+/i, '').replace(/^\s*[-–*]\s*/, '').trim())
    .filter((s) => s.length > 0)
}


/** Turn lines (Excel rows, PDF / photo text lines) into matched rows. */
export function matchLines(lines: Line[], mode: Mode = 'auto'): Row[] {
  const ix = targets()
  const rows: Row[] = []
  const ctx: Ctx = { district: null, mandalId: null, inPart: false }
  // Excel-like tables: find a header row that names the columns
  let cols: { district?: number; mandal?: number; village?: number } | null = null
  const decide = (text: string, source: string, kinds: Kind[], hint: string) => {
    const n = rows.length + 1
    const code = text.match(/\b\d{6}\b/)?.[0]
    if (code && ix.byCode.has(code)) { rows.push({ n, text, source, status: 'matched', pick: ix.byCode.get(code)!, options: [], note: 'Census code' }); return ix.byCode.get(code)! }
    const name = text.replace(/\d+/g, ' ').trim()
    if (clean(name).length < 2 || SKIP.test(name.trim())) return null
    const c = search(name, kinds, ctx)
    const best = c[0]
    if (!best || best.score < 0.7) { rows.push({ n, text: name, source, status: 'notfound', pick: null, options: lookup(name, 5), note: hint }); return null }
    // same key in several places (e.g. a village name used in many mandals) with no context to choose
    const ties = c.filter((x) => x.score >= best.score - 0.02 && x.t.id !== best.t.id && x.t.kind === best.t.kind)
    if (best.score >= ACCEPT && !ties.length) { rows.push({ n, text: name, source, status: 'matched', pick: best.t, options: c.slice(1, 5), note: best.score >= 0.999 ? hint : `${hint ? `${hint}; ` : ''}close spelling` }); return best.t }
    rows.push({ n, text: name, source, status: 'ambiguous', pick: best.score >= ACCEPT ? best.t : null, options: c.slice(0, 6), note: ties.length ? `${ties.length + 1} places have this name` : 'not sure' })
    return best.score >= ACCEPT ? best.t : null
  }
  for (const line of lines) {
    const cells = line.cells.map((c) => String(c ?? '').trim()).filter((c, i, a) => c || i < a.length)
    const source = cells.filter(Boolean).join(' | ')
    if (!source) continue
    // header row?
    if (cells.length > 1) {
      const roles: { district?: number; mandal?: number; village?: number } = {}
      cells.forEach((c, i) => {
        const l = c.toLowerCase()
        if (/village|habitation|gram|revenue village|town|locality/.test(l)) roles.village ??= i
        else if (/mandal|tahsil|tehsil|taluk/.test(l)) roles.mandal ??= i
        else if (/district|dist\b/.test(l)) roles.district ??= i
      })
      if ((roles.village !== undefined || roles.mandal !== undefined) && cells.every((c) => !/\d{3,}/.test(c))) { cols = roles; continue }
    }
    if (cols) {
      const get = (i?: number) => (i === undefined ? '' : cells[i] ?? '')
      const d = get(cols.district), m = get(cols.mandal), v = get(cols.village)
      if (d) { const hit = search(d, ['district'], ctx, 1)[0]; if (hit && hit.score >= ACCEPT) ctx.district = hit.t.district }
      if (m && v) {
        const hit = search(m, ['mandal'], ctx, 1)[0]
        ctx.mandalId = hit && hit.score >= ACCEPT ? hit.t.mandalId ?? null : null
        if (hit && hit.score >= ACCEPT) ctx.district = hit.t.district
        decide(v, source, ['village', 'town'], ctx.mandalId ? '' : 'mandal not recognised')
      } else if (v) decide(v, source, ['village', 'town'], '')
      else if (m) decide(m, source, ['mandal', 'oldmandal'], '')
      continue
    }
    // free text: a line may hold several names
    const text = cells.join(' , ')
    const heading = /\b(list|lists|details|statement|annexure|names of|villages of|villages in|habitations of)\b/i.test(text)
    for (const raw of segments(text)) {
      const seg = hasTelugu(raw) ? teluguToLatin(raw) : raw
      if (heading) {
        // a title such as "Villages list - Soan Mandal": the mandal named is context for the rows below, not a pick
        const m = search(seg, ['mandal'], ctx, 1)[0]
        const d = search(seg, ['district'], ctx, 1)[0]
        if (m && m.score >= ACCEPT && /mandal/i.test(seg)) { ctx.district = m.t.district; ctx.mandalId = m.t.mandalId ?? null; ctx.inPart = true }
        else if (d && d.score >= ACCEPT && /dist/i.test(seg)) { ctx.district = d.t.district; ctx.mandalId = null }
        rows.push({ n: rows.length + 1, text: seg, source, status: 'skipped', pick: null, options: [], note: ctx.mandalId && m && m.score >= ACCEPT ? `heading: villages of ${m.t.name} follow` : 'heading' })
        continue
      }
      if (isHeaderish(seg) && !/\bmandal/i.test(seg)) { rows.push({ n: rows.length + 1, text: seg, source, status: 'skipped', pick: null, options: [], note: 'heading' }); continue }
      if (seg.split(/\s+/).length > 6) { rows.push({ n: rows.length + 1, text: seg, source, status: 'skipped', pick: null, options: [], note: 'sentence, not a name' }); continue }
      const low = seg.toLowerCase()
      if (/\b(dist(rict)?|jilla|zilla)\b/.test(low)) {
        const t = decide(seg, source, ['district'], 'district')
        if (t) { ctx.district = t.district; ctx.mandalId = null; ctx.inPart = false; rows.pop(); rows.push({ n: rows.length + 1, text: seg, source, status: 'skipped', pick: null, options: [], note: `context: ${t.name} district` }) }
        continue
      }
      const part = /\(\s*part\s*\)|\bpart\b/.test(low)
      if (/(mandal|tahsil|tehsil|taluk)/.test(low) || mode === 'mandal') {
        const t = decide(seg, source, ['mandal', 'oldmandal'], part ? 'part' : '')
        if (t) {
          ctx.district = t.district
          ctx.mandalId = t.mandalId ?? null
          ctx.inPart = part
          if (part) { const r = rows[rows.length - 1]; r.status = 'skipped'; r.note = `context: villages of ${t.name} follow`; r.pick = null }
        }
        continue
      }
      if (/\((m|mc|mcorp|cmc|nt|ct|np)\)|municipal|corporation|nagar panchayat|census town/.test(low)) { decide(seg, source, ['town', 'village', 'mandal'], 'town'); continue }
      if (mode === 'village' || ctx.inPart || /\b(village|gp|gram|gramam)\b/.test(low)) { decide(seg, source, ['village', 'town'], ''); continue }
      // auto: a whole mandal if the name is clearly one, otherwise a village
      const m = search(seg, ['mandal', 'oldmandal'], ctx, 1)[0]
      const v = search(seg, ['village', 'town'], ctx, 1)[0]
      if (m && m.score >= 0.97 && (!v || m.score >= v.score - 0.02)) decide(seg, source, ['mandal', 'oldmandal'], 'whole mandal')
      else decide(seg, source, ['village', 'town', 'mandal', 'oldmandal', 'ac'], '')
    }
  }
  return rows
}

/** Every village the chosen rows cover (each village once). */
export function rowVillages(rows: Row[]): string[] {
  const s = new Set<string>()
  for (const r of rows) if (r.pick && (r.status === 'matched' || r.status === 'ambiguous')) for (const id of r.pick.ids) s.add(id)
  return [...s]
}

/** Lines from plain text (pasted, CSV, PDF text, OCR). Tabs and runs of 3+ spaces separate cells. */
export function textLines(text: string): Line[] {
  return text.split(/\r?\n/).map((l) => ({ cells: l.split(/\t| {3,}/) })).filter((l) => l.cells.some((c) => c.trim()))
}
