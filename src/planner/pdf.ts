import { addCover } from '../shell/pdfCover'
import { devLevel } from '../shell/Status'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { MultiLineString, MultiPolygon, Position } from 'geojson'
import { merge, mesh } from 'topojson-client'
import { data, mandalById, villageById, villagesByMandal } from '../lib/data'
import type { Geo } from './geo'
import { boundaryLines, dissolve, labelPoint } from './geo'
import type { Plan } from './model'
import { acIndex } from './model'
import type { Coverage, PcRow, Rollup, Totals } from './rollup'
import type { ResInfo } from './reservation'
import { BAND, crosses, districtCheck } from './districts'
import { marginText, resWord } from './reservation'
const rz = (r: ResInfo | undefined) => (r ? `${resWord(r.res)}${r.margin !== null ? ` ${marginText(r)}` : ''}${r.edge ? ' (edge)' : ''}` : '')
import { coverageLabel, muslimShown, totals } from './rollup'
import { fileName } from './store'
import { inkOn } from './colors'
import { villagesBox } from './bounds'
import type { Frame } from './bounds'

/**
 * Print-ready PDF of a plan. The map is drawn as vector shapes from the plan's own boundaries (no basemap tiles),
 * so it prints sharply and reads in greyscale: AC numbers and PC names are printed on the map.
 */
const BANNER = 'User-created proposal - not official boundaries'
const nf = new Intl.NumberFormat('en-IN')
const n0 = (n: number | null) => (n === null ? '-' : nf.format(Math.round(n)))
const p1 = (n: number | null) => (n === null || !Number.isFinite(n) ? '-' : `${n.toFixed(1)}%`)
const sg = (n: number | null) => (n === null ? '' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`)
const rgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

function projector(bbox: [number, number, number, number], f: Frame) {
  const [x0, y0, x1, y1] = bbox
  const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180)
  const sx = f.w / ((x1 - x0) * k), sy = f.h / (y1 - y0)
  const s = Math.min(sx, sy)
  const ox = f.x + (f.w - (x1 - x0) * k * s) / 2, oy = f.y + (f.h - (y1 - y0) * s) / 2
  return (p: Position): [number, number] => [ox + (p[0] - x0) * k * s, oy + (y1 - p[1]) * s]
}
type Proj = ReturnType<typeof projector>
function ring(doc: jsPDF, pts: Position[], P: Proj, closed: boolean) {
  let last: [number, number] | null = null
  pts.forEach((pt, i) => {
    const q = P(pt)
    if (i === 0) { doc.moveTo(q[0], q[1]); last = q; return }
    if (i < pts.length - 1 && last && Math.abs(q[0] - last[0]) + Math.abs(q[1] - last[1]) < 0.18) return
    doc.lineTo(q[0], q[1]); last = q
  })
  if (closed) doc.close()
}
function fillPoly(doc: jsPDF, mp: MultiPolygon, P: Proj, color: string) {
  if (!mp.coordinates.length) return
  doc.setFillColor(...rgb(color))
  for (const poly of mp.coordinates) for (const r of poly) ring(doc, r, P, true)
  doc.fillEvenOdd()
}
function strokeLines(doc: jsPDF, ml: MultiLineString, P: Proj, color: string, width: number) {
  if (!ml.coordinates.length) return
  doc.setDrawColor(...rgb(color))
  doc.setLineWidth(width)
  doc.setLineJoin('round'); doc.setLineCap('round')
  for (const l of ml.coordinates) ring(doc, l, P, false)
  doc.stroke()
}

type BBox = [number, number, number, number]
const inBox = (p: [number, number], b: BBox) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3]
/** Keep only the lines with a vertex inside the box (keeps zoomed PDFs small). */
function linesIn(ml: MultiLineString, b: BBox): MultiLineString {
  return { type: 'MultiLineString', coordinates: ml.coordinates.filter((l) => l.some((p) => inBox(p as [number, number], b))) }
}
function mix(hex: string, t: number): string {
  const [r, g, b] = rgb(hex)
  const m = (c: number) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')
  return `#${m(r)}${m(g)}${m(b)}`
}
/** Text with a white halo so names stay readable over coloured fills. */
function haloText(doc: jsPDF, label: string, x: number, y: number, halo = 0.7) {
  doc.setDrawColor(255, 255, 255); doc.setLineWidth(halo); doc.setLineJoin('round')
  doc.text(label, x, y, { align: 'center', baseline: 'middle', renderingMode: 'stroke' })
  doc.text(label, x, y, { align: 'center', baseline: 'middle' })
}
interface MapOpts {
  inset?: boolean
  /** villages being shown: other ACs are drawn pale, labels only for these */
  focus?: Set<string> | null
  /** PCs to label */
  pcs?: PcRow[]
  mandals?: boolean
}
function drawMap(doc: jsPDF, plan: Plan, roll: Rollup, geo: Geo, f: Frame, bbox: BBox, o: MapOpts = {}) {
  const P = projector(bbox, f)
  const idx = acIndex(plan)
  const focus = o.focus ?? null
  const zoomed = !!focus || !!o.inset
  const pcs = o.pcs ?? roll.pcs
  const acsShown = pcs.flatMap((p) => p.acs)
  doc.saveGraphicsState()
  doc.rect(f.x, f.y, f.w, f.h, null)
  doc.clip()
  doc.discardPath()
  // when zoomed, only shapes that reach into the frame are drawn (keeps the file small)
  const near = (id: string) => { const b = villageById.get(id)?.bbox; return !zoomed || !b || (b[2] >= bbox[0] && b[0] <= bbox[2] && b[3] >= bbox[1] && b[1] <= bbox[3]) }
  fillPoly(doc, merge(geo.topo, (zoomed ? geo.obj.geometries.filter((g) => near(String(g.id))) : geo.obj.geometries) as never), P, '#eceff3')
  for (const r of roll.acs) {
    const ids = zoomed ? r.ids.filter(near) : r.ids
    if (!ids.length) continue
    const on = !focus || r.ids.some((id) => focus.has(id))
    fillPoly(doc, dissolve(geo, new Set(ids)), P, on ? r.ac.color : mix(r.ac.color, 0.72))
  }
  const lines = (ml: MultiLineString) => (zoomed ? linesIn(ml, bbox) : ml)
  if (focus && focus.size <= 3000) {
    strokeLines(doc, mesh(geo.topo, geo.obj, (a, b) => a !== b && (focus.has(String(a.id)) || focus.has(String(b.id)))), P, '#ffffff', 0.12)
  }
  if (o.mandals) {
    strokeLines(doc, lines(geo.mandalLines), P, '#ffffff', 0.9)
    strokeLines(doc, lines(geo.mandalLines), P, '#334155', 0.38)
  } else strokeLines(doc, lines(geo.districtLines), P, '#94a3b8', 0.15)
  const acLines = lines(boundaryLines(geo, (v) => plan.assign[v]))
  strokeLines(doc, acLines, P, '#ffffff', 0.55)
  strokeLines(doc, acLines, P, '#1f2937', 0.18)
  strokeLines(doc, lines(boundaryLines(geo, (v) => { const a = plan.assign[v]; return a ? idx.get(a)?.pc.id : undefined })), P, '#0b1220', 0.9)
  strokeLines(doc, lines(geo.outline), P, '#0b1220', 0.6)

  // mandal names: the part of each mandal inside the shown area
  if (o.mandals) {
    const parts = new Map<string, string[]>()
    if (focus) for (const id of focus) { const v = villageById.get(id); if (v) { const l = parts.get(v.mandalId) ?? []; l.push(id); parts.set(v.mandalId, l) } }
    doc.setFont('helvetica', 'normal')
    // neighbouring mandals in grey, for orientation
    doc.setFontSize(4.6); doc.setTextColor(120, 131, 148)
    for (const m of data.mandals) {
      if (parts.has(m.id)) continue
      const pt = m.labelPoint
      if (!pt || !inBox(pt, bbox)) continue
      const [x, y] = P(pt)
      if (x < f.x + 4 || x > f.x + f.w - 4 || y < f.y + 2 || y > f.y + f.h - 2) continue
      haloText(doc, m.name, x, y, 0.5)
    }
    doc.setFont('helvetica', 'bolditalic'); doc.setFontSize(5.6); doc.setTextColor(30, 41, 59)
    for (const [mid, ids] of parts) {
      const pt = labelPoint(ids)
      if (!pt) continue
      const m = mandalById.get(mid)
      const all = villagesByMandal.get(mid)?.length ?? ids.length
      const [x, y] = P(pt)
      haloText(doc, `${m?.name ?? mid}${ids.length < all ? ' (part)' : ''}`, x, y + 2.6)
    }
  }

  // AC labels
  const names = zoomed || acsShown.length <= 40
  const small = acsShown.length > 80 && !zoomed
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(small ? 4.6 : 6.5)
  for (const r of acsShown) {
    if (!r.ids.length) continue
    const pt = labelPoint(r.ids)
    if (!pt || (zoomed && !inBox(pt, bbox))) continue
    const [x, y] = P(pt)
    if (names) {
      doc.setFontSize(o.inset ? 6.2 : 6.5)
      const label = r.ac.name || `AC ${r.no}`
      const w = doc.getTextWidth(label) + 2.2
      doc.setFillColor(...rgb(r.ac.color)); doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.3)
      doc.roundedRect(x - w / 2, y - 1.8, w, 3.6, 1.6, 1.6, 'FD')
      doc.setTextColor(...rgb(inkOn(r.ac.color)))
      doc.text(label, x, y, { align: 'center', baseline: 'middle' })
      continue
    }
    const rad = small ? 1.55 : 2.2
    doc.setFillColor(255, 255, 255); doc.setDrawColor(...rgb('#0b1220')); doc.setLineWidth(0.12)
    doc.circle(x, y, rad, 'FD')
    doc.setTextColor(11, 18, 32)
    doc.text(String(r.no), x, y, { align: 'center', baseline: 'middle' })
  }
  // PC names
  doc.setFontSize(small ? 5.6 : 7)
  for (const pc of pcs) {
    const ids = pc.acs.flatMap((a) => a.ids)
    const pt = ids.length ? labelPoint(ids) : null
    if (!pt || (zoomed && !inBox(pt, bbox))) continue
    const [x, y0] = P(pt)
    const y = y0 - (small ? 3.4 : 4.4)
    const label = `PC ${pc.no}. ${pc.pc.name}`
    const w = doc.getTextWidth(label) + 2
    doc.setFillColor(11, 18, 32)
    doc.roundedRect(x - w / 2, y - 1.9, w, 3.8, 0.8, 0.8, 'F')
    doc.setTextColor(255, 255, 255)
    doc.text(label, x, y, { align: 'center', baseline: 'middle' })
  }
  doc.setTextColor(11, 18, 32)
  doc.restoreGraphicsState()
  if (o.inset || focus) {
    doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.4)
    doc.rect(f.x, f.y, f.w, f.h, 'S')
  }
  return P
}
/** Hyderabad and its suburbs are drawn again, enlarged, because city polygons are small at state scale. */
const CITY: BBox = [78.34, 17.28, 78.62, 17.52]

function header(doc: jsPDF, plan: Plan, title: string) {
  const W = doc.internal.pageSize.getWidth()
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(11, 18, 32)
  doc.text(title, 12, 13)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(71, 85, 105)
  doc.text(plan.name, W - 12, 13, { align: 'right' })
}
function footers(doc: jsPDF, plan: Plan) {
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
    doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.2); doc.line(12, H - 10, W - 12, H - 10)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(185, 28, 28)
    doc.text(BANNER.toUpperCase(), 12, H - 6)
    doc.setFont('helvetica', 'normal'); doc.setTextColor(100, 116, 139)
    doc.text(`${plan.name} · Census 2011 · page ${i} of ${pages}`, W - 12, H - 6, { align: 'right' })
  }
}

function statusOf(t: Totals, est: boolean): Coverage { return t.population ? muslimShown(t.muslim, est).status : 'unavailable' }
function row(label: string, t: Totals, est: boolean): string[] {
  const m = muslimShown(t.muslim, est)
  return [label, n0(t.population), n0(t.sc), p1(t.scPct), n0(t.st), p1(t.stPct), m.value === null ? '-' : `${m.status === 'estimated' ? '~' : ''}${n0(m.value)}`, p1(m.pct(t.population)), coverageLabel[statusOf(t, est)], sg(t.deviationPct)]
}

export interface PdfOptions {
  /** PCs to include (null = every PC with villages) */
  pcIds: string[] | null
  /** 'focus' zooms the map to the chosen PCs; 'state' shows all of Telangana */
  map: 'focus' | 'state'
  /** one page per PC with its own zoomed map */
  pcPages: boolean
  /** table of mandals (whole or part) inside each AC */
  mandals: boolean
  /** table of every village and urban area in each AC */
  villages: boolean
}
export const DEFAULT_PDF: PdfOptions = { pcIds: null, map: 'focus', pcPages: true, mandals: true, villages: false }

const TABLE_STYLES = { font: 'helvetica' as const, textColor: [15, 23, 42] as [number, number, number], lineColor: [226, 232, 240] as [number, number, number], lineWidth: 0.1 }
const HEAD = { fillColor: [11, 18, 32] as [number, number, number], textColor: [255, 255, 255] as [number, number, number], fontStyle: 'bold' as const, halign: 'right' as const }

/** Villages of an AC grouped by today's mandal, ordered by district then mandal name. */
export function acMandals(ids: string[]): Array<{ mandalId: string; name: string; district: string; ids: string[]; whole: boolean; total: number }> {
  const by = new Map<string, string[]>()
  for (const id of ids) { const v = villageById.get(id); if (!v) continue; const l = by.get(v.mandalId) ?? []; l.push(id); by.set(v.mandalId, l) }
  return [...by].map(([mid, l]) => {
    const m = mandalById.get(mid)
    const total = villagesByMandal.get(mid)?.length ?? l.length
    return { mandalId: mid, name: m?.name ?? mid, district: m?.district ?? villageById.get(l[0])?.district ?? '', ids: l, whole: l.length >= total, total }
  }).sort((a, b) => a.district.localeCompare(b.district) || a.name.localeCompare(b.name))
}

function keyPanel(doc: jsPDF, x: number, y: number, w: number, title: string, t: Totals, est: boolean, extra: Array<[string, string]>) {
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(11, 18, 32)
  doc.text(title, x, y); y += 6
  const ms = muslimShown(t.muslim, est)
  const kv: Array<[string, string]> = [
    ['Population', n0(t.population)],
    ['Scheduled Castes', `${n0(t.sc)} (${p1(t.scPct)})`],
    ['Scheduled Tribes', `${n0(t.st)} (${p1(t.stPct)})`],
    ['Muslim', `${ms.value === null ? '-' : n0(ms.value)} (${p1(ms.pct(t.population))}) ${coverageLabel[statusOf(t, est)]}`],
    ['Villages and urban areas', n0(t.villages)],
    ...extra,
  ]
  doc.setFontSize(8)
  for (const [k, v] of kv) {
    doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105); doc.text(k, x, y)
    doc.setFont('helvetica', 'bold'); doc.setTextColor(11, 18, 32)
    const lines = doc.splitTextToSize(v, w - 36)
    doc.text(lines, x + w, y, { align: 'right' })
    y += lines.length * 3.6 + 1.2
  }
  return y
}

export function buildPlanPdf(plan: Plan, roll: Rollup, geo: Geo, opts: PdfOptions = DEFAULT_PDF): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${plan.name} - ${BANNER}`, subject: 'Telangana delimitation scenario', creator: 'Telangana Delimitation Scenario Planner' })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const est = plan.showEstimates

  const want = opts.pcIds ? new Set(opts.pcIds) : null
  const pcs = roll.pcs.filter((p) => (!want || want.has(p.pc.id)) && p.t.villages > 0)
  const acs = pcs.flatMap((p) => p.acs)
  const everything = pcs.length === roll.pcs.filter((p) => p.t.villages > 0).length
  const selIds = new Set(acs.flatMap((a) => a.ids))
  const selVillages = [...selIds].map((id) => villageById.get(id)!).filter(Boolean)
  const sel = everything ? roll.plan : totals(selVillages, null)
  const focus = opts.map === 'focus' && selIds.size > 0
  const scopeText = everything ? 'Whole plan' : pcs.length === 1 ? `PC ${pcs[0].no}. ${pcs[0].pc.name}` : `${pcs.length} selected PCs`

  // ---- page 1: title, banner, map, key totals
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(11, 18, 32)
  doc.text(plan.name, 12, 16)
  doc.setFillColor(254, 226, 226); doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.3)
  doc.roundedRect(12, 20, 112, 7, 1.2, 1.2, 'FD')
  doc.setFontSize(9.5); doc.setTextColor(153, 27, 27)
  doc.text(BANNER.toUpperCase(), 68, 23.6, { align: 'center', baseline: 'middle' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105)
  doc.text(`Created ${day(plan.createdAt)} · last edited ${day(plan.updatedAt)} · printed ${day(new Date().toISOString())}`, 12, 32)
  doc.text(everything
    ? `Telangana · ${roll.pcs.length} proposed PCs, ${roll.acs.length} proposed ACs (targets: ${plan.targets.pcs} PCs, ${plan.targets.acs} ACs)`
    : `Showing ${pcs.map((p) => `PC ${p.no}. ${p.pc.name}`).join(', ').slice(0, 150)} · ${acs.length} ACs (plan has ${roll.pcs.length} PCs, ${roll.acs.length} ACs)`, 12, 36.5)
  const mapF: Frame = { x: 10, y: 40, w: 192, h: H - 54 }
  const bbox = focus ? villagesBox(selIds, mapF)! : (data.region.bbox as BBox)
  const P = drawMap(doc, plan, roll, geo, mapF, bbox, { focus: focus ? selIds : null, pcs, mandals: focus })
  const showCity = !focus || (inBox([78.48, 17.4], bbox) && bbox[2] - bbox[0] > 1.2)
  if (showCity) {
    const [cx0, cy0] = P([CITY[0], CITY[3]]), [cx1, cy1] = P([CITY[2], CITY[1]])
    doc.setDrawColor(185, 28, 28); doc.setLineWidth(0.35); doc.rect(cx0, cy0, cx1 - cx0, cy1 - cy0, 'S')
  }

  const px = 208, pw = W - px - 12
  const extra: Array<[string, string]> = everything
    ? [['Not yet assigned', `${n0(roll.unassigned.population)} people, ${n0(roll.unassigned.villages)} areas`], ['Quota per PC', n0(roll.pcQuota)], ['Quota per AC', n0(roll.acQuota)]]
    : [['Mandals touched', n0(new Set(selVillages.map((v) => v.mandalId)).size)], ['Quota per PC', n0(roll.pcQuota)], ['Quota per AC', n0(roll.acQuota)]]
  let y = keyPanel(doc, px, 44, pw, `${scopeText} (Census 2011)`, sel, est, extra)
  y += 2
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text('Map key', px, y); y += 4.5
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(51, 65, 85)
  const named = focus || acs.length <= 40
  const key: Array<[string, () => void]> = [
    ['Thick dark line: proposed PC boundary', () => { doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.9); doc.line(px, y - 1, px + 8, y - 1) }],
    ['Thin line: proposed AC boundary', () => { doc.setDrawColor(31, 41, 55); doc.setLineWidth(0.25); doc.line(px, y - 1, px + 8, y - 1) }],
    ...(focus ? [['Grey line with italic name: mandal', () => { doc.setDrawColor(51, 65, 85); doc.setLineWidth(0.38); doc.line(px, y - 1, px + 8, y - 1) }] as [string, () => void]] : []),
    ['Grey: not assigned to any AC', () => { doc.setFillColor(236, 239, 243); doc.rect(px, y - 2.5, 8, 3, 'F') }],
    ...(focus && !everything ? [['Pale colour: ACs not in this PDF', () => { doc.setFillColor(...rgb(mix('#1d4ed8', 0.72))); doc.rect(px, y - 2.5, 8, 3, 'F') }] as [string, () => void]] : []),
    [named ? 'Coloured tag: proposed AC name' : 'Numbered circle: AC number (see legend)', () => { doc.setFillColor(255, 255, 255); doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.12); doc.circle(px + 4, y - 1, 1.5, 'FD') }],
  ]
  for (const [label, draw] of key) { draw(); doc.text(label, px + 10, y); y += 4.2 }
  y += 1
  doc.setFontSize(7); doc.setTextColor(100, 116, 139)
  const src = doc.splitTextToSize('Source: Census 2011 Primary Census Abstract on today\'s village and urban-area polygons (TGRAC); Muslim population from Census 2011 by tahsil. Boundaries are a user-made scenario for discussion only.', pw)
  doc.text(src, px, y)
  y += src.length * 3 + 4
  const ih = Math.min(pw * 0.9, H - 16 - y - 4)
  if (showCity && ih > 30 && [...selIds].some((id) => { const p = villageById.get(id)?.labelPoint; return !!p && inBox(p, CITY) })) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(185, 28, 28)
    doc.text('Hyderabad area, enlarged (red box on the map)', px, y)
    drawMap(doc, plan, roll, geo, { x: px, y: y + 2, w: pw, h: ih }, CITY, { inset: true, pcs, mandals: focus })
  }

  // ---- one page per PC: its own zoomed map with mandals, and its ACs
  if (opts.pcPages && pcs.length > 1) {
    for (const pc of pcs) {
      doc.addPage('a4', 'landscape')
      header(doc, plan, `PC ${pc.no}. ${pc.pc.name}`)
      const ids = new Set(pc.acs.flatMap((a) => a.ids))
      const f: Frame = { x: 10, y: 18, w: 190, h: H - 32 }
      drawMap(doc, plan, roll, geo, f, villagesBox(ids, f)!, { focus: ids, pcs: [pc], mandals: true })
      let yy = keyPanel(doc, 206, 22, W - 218, `PC ${pc.no} (Census 2011)`, pc.t, est, [['vs PC quota', sg(pc.t.deviationPct)], ['Mandals touched', n0(new Set([...ids].map((id) => villageById.get(id)?.mandalId)).size)]])
      yy += 2
      autoTable(doc, {
        startY: yy,
        margin: { left: 206, right: 12, bottom: 14, top: 18 },
        head: [['AC', 'Population', 'SC %', 'ST %', 'vs quota', 'Reserved']],
        body: pc.acs.map((a) => [`${a.no}. ${a.ac.name}`, n0(a.t.population), p1(a.t.scPct), p1(a.t.stPct), sg(a.t.deviationPct), rz(roll.acRes.seats.get(a.ac.id))]),
        styles: { ...TABLE_STYLES, fontSize: 7, cellPadding: 1 },
        headStyles: HEAD,
        columnStyles: { 0: { halign: 'left', cellWidth: 30 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
        didParseCell: (h) => { if (h.section === 'head' && h.column.index === 0) h.cell.styles.halign = 'left'; if (h.section === 'body' && h.column.index === 0) h.cell.styles.cellPadding = { top: 1, bottom: 1, left: 5, right: 1 } },
        didDrawCell: (h) => {
          if (h.section !== 'body' || h.column.index !== 0) return
          doc.setFillColor(...rgb(pc.acs[h.row.index].ac.color))
          doc.rect(h.cell.x + 1.2, h.cell.y + (h.cell.height - 2.6) / 2, 2.6, 2.6, 'F')
        },
      })
    }
  }

  // ---- legend pages (portrait), only when the map uses numbers
  if (!named) {
    doc.addPage('a4', 'portrait')
    header(doc, plan, 'Legend: proposed PCs and their ACs')
    const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight()
    const cols = 3, cw = (PW - 24) / cols
    let col = 0, ly = 22
    const lh = 4.1
    for (const pc of pcs) {
      const need = (pc.acs.length + 1) * lh + 3
      if (ly + need > PH - 14) { col++; ly = 22; if (col >= cols) { doc.addPage('a4', 'portrait'); header(doc, plan, 'Legend (continued)'); col = 0 } }
      const x = 12 + col * cw
      doc.setFillColor(...rgb(pc.pc.color)); doc.rect(x, ly - 2.8, 3.4, 3.4, 'F')
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(11, 18, 32)
      doc.text(doc.splitTextToSize(`PC ${pc.no}. ${pc.pc.name}`, cw - 8)[0], x + 5, ly)
      ly += lh + 0.6
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6)
      for (const a of pc.acs) {
        doc.setFillColor(...rgb(a.ac.color)); doc.rect(x + 3, ly - 2.5, 3, 3, 'F')
        doc.setTextColor(30, 41, 59)
        doc.text(doc.splitTextToSize(`${a.no}. ${a.ac.name}`, cw - 11)[0], x + 7.5, ly)
        ly += lh
      }
      ly += 2.4
    }
  }

  // ---- PC overview, then every AC
  const totalLabel = everything ? `Whole plan: ${roll.acs.length} ACs in ${roll.pcs.length} PCs` : `Selected: ${acs.length} ACs in ${pcs.length} PCs`
  if (pcs.length > 1) {
    doc.addPage('a4', 'landscape')
    header(doc, plan, 'Summary by parliamentary constituency (Census 2011)')
    const pcBody = pcs.map((pc) => [...row(`PC ${pc.no}. ${pc.pc.name} (${pc.acs.length} ACs)`, pc.t, est), rz(roll.pcRes.seats.get(pc.pc.id))])
    pcBody.push([...row(totalLabel, sel, est), ''])
    autoTable(doc, {
      startY: 18,
      head: [['Parliamentary constituency', 'Population', 'SC', 'SC %', 'ST', 'ST %', 'Muslim', 'Muslim %', 'Muslim data', 'vs PC quota', 'Reserved']],
      body: pcBody,
      margin: { left: 12, right: 12, bottom: 14, top: 18 },
      styles: { ...TABLE_STYLES, fontSize: 8.4, cellPadding: { top: 1.5, bottom: 1.5, left: 1.8, right: 1.8 } },
      headStyles: HEAD,
      columnStyles: { 0: { halign: 'left', cellWidth: 82 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'left' }, 9: { halign: 'right' }, 10: { halign: 'left' } },
      didParseCell: (h) => {
        if (h.section === 'head' && (h.column.index === 0 || h.column.index === 8 || h.column.index === 10)) h.cell.styles.halign = 'left'
        if (h.section !== 'body') return
        if (h.row.index === pcBody.length - 1) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [254, 243, 199] }
        else if (h.column.index === 0) h.cell.styles.cellPadding = { top: 1.5, bottom: 1.5, left: 6.5, right: 1.8 }
      },
      didDrawCell: (h) => {
        if (h.section !== 'body' || h.column.index !== 0 || h.row.index >= pcs.length) return
        doc.setFillColor(...rgb(pcs[h.row.index].pc.color))
        doc.rect(h.cell.x + 2, h.cell.y + (h.cell.height - 2.8) / 2, 2.8, 2.8, 'F')
      },
      didDrawPage: () => header(doc, plan, 'Summary by parliamentary constituency (Census 2011)'),
    })
  }

  doc.addPage('a4', 'landscape')
  header(doc, plan, 'Every proposed AC, grouped by PC (Census 2011)')
  const body: string[][] = []
  const meta: Array<{ kind: 'pc' | 'ac' | 'plan' | 'rest'; color?: string }> = []
  for (const pc of pcs) {
    body.push([...row(`PC ${pc.no}. ${pc.pc.name} (${pc.acs.length} ACs)`, pc.t, est), rz(roll.pcRes.seats.get(pc.pc.id))]); meta.push({ kind: 'pc', color: pc.pc.color })
    for (const a of pc.acs) { body.push([...row(`${a.no}. ${a.ac.name}`, a.t, est), rz(roll.acRes.seats.get(a.ac.id))]); meta.push({ kind: 'ac', color: a.ac.color }) }
  }
  if (pcs.length > 1) { body.push([...row(totalLabel, sel, est), '']); meta.push({ kind: 'plan' }) }
  if (everything && roll.unassigned.villages) { body.push([...row(`Not yet assigned (${n0(roll.unassigned.villages)} areas)`, roll.unassigned, est), '']); meta.push({ kind: 'rest' }) }
  const groupTable = (title: string, head: string[], rows: string[][], kinds: Array<{ kind: string; color?: string }>, colW: number, font: number) => autoTable(doc, {
    startY: 18,
    head: [head],
    body: rows,
    margin: { left: 12, right: 12, bottom: 14, top: 18 },
    styles: { ...TABLE_STYLES, fontSize: font, cellPadding: { top: 1, bottom: 1, left: 1.6, right: 1.6 } },
    headStyles: HEAD,
    columnStyles: Object.fromEntries(head.map((hd, i) => [i, i === 0 ? { halign: 'left', cellWidth: colW } : { halign: /data|Mandal part|Type|District|Reserved/.test(hd) ? 'left' : 'right' }])),
    didParseCell: (h) => {
      if (h.section === 'head' && (h.column.index === 0 || /data|Mandal part|Type|District|Reserved/.test(head[h.column.index]))) h.cell.styles.halign = 'left'
      if (h.section !== 'body') return
      const m = kinds[h.row.index]
      if (m.kind === 'pc') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [241, 245, 249] }
      if (m.kind === 'ac') { h.cell.styles.fontStyle = 'bold' }
      if (m.kind === 'mandal') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [248, 250, 252] }
      if (m.kind === 'plan') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [254, 243, 199] }
      if (m.kind === 'rest') { h.cell.styles.textColor = [100, 116, 139]; h.cell.styles.fontStyle = 'italic' }
      if (h.column.index === 0) h.cell.styles.cellPadding = { top: 1, bottom: 1, left: m.kind === 'pc' || m.kind === 'plan' ? 6 : m.kind === 'ac' ? 9 : m.kind === 'mandal' ? 10 : 13, right: 1.6 }
      if (m.kind === 'ac' && body === rows) h.cell.styles.fontStyle = 'normal'
    },
    didDrawCell: (h) => {
      if (h.section !== 'body' || h.column.index !== 0) return
      const m = kinds[h.row.index]
      if (!m.color) return
      doc.setFillColor(...rgb(m.color))
      const s = 2.6
      doc.rect(h.cell.x + (m.kind === 'ac' ? 5 : 2), h.cell.y + (h.cell.height - s) / 2, s, s, 'F')
    },
    didDrawPage: () => header(doc, plan, title),
  })
  groupTable('Every proposed AC, grouped by PC (Census 2011)', ['Constituency', 'Population', 'SC', 'SC %', 'ST', 'ST %', 'Muslim', 'Muslim %', 'Muslim data', 'vs quota', 'Reserved'], body, meta, 72, 7.4)

  // ---- district seat check (whole plan only)
  if (everything) {
    const chk = districtCheck(roll, plan.targets.acs)
    const stateAvg = chk.rows.reduce((x, r) => x + r.pop, 0) / chk.target
    doc.addPage('a4', 'landscape')
    const title = `District seat check: ${chk.target} ACs (${chk.crossing.length} ACs cross a district line, ${chk.outside.length} outside ±${BAND}% of their district average)`
    header(doc, plan, title)
    autoTable(doc, {
      startY: 18,
      head: [['District', 'Population', 'Seats due', 'ACs in plan', 'Average seat', 'vs state avg', `Outside ±${BAND}%`, 'Crossing', 'SC seats due', 'ACs outside the band or crossing a line']],
      body: chk.rows.map((r) => [r.district, n0(r.pop), String(r.seatsDue), r.acs.length ? `${r.acs.length}${r.acs.length !== r.seatsDue ? ` (${r.acs.length > r.seatsDue ? '+' : ''}${r.acs.length - r.seatsDue})` : ''}` : '-', n0(r.avg), sg((r.avg / stateAvg - 1) * 100), String(r.outside.length), String(r.crossing.length), String(r.scDue),
        r.acs.filter((x) => r.outside.includes(x) || crosses(x)).map((x) => `${x.no}. ${x.ac.name} ${sg(chk.devOf.get(x.ac.id) ?? 0)}${crosses(x) ? ' (crosses)' : ''}`).join('; ')]),
      margin: { left: 12, right: 12, bottom: 14, top: 18 },
      styles: { ...TABLE_STYLES, fontSize: 7.4, cellPadding: 1 },
      headStyles: HEAD,
      columnStyles: { 0: { halign: 'left', cellWidth: 36 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'left', cellWidth: 90 } },
      didParseCell: (h) => { if (h.section === 'head' && (h.column.index === 0 || h.column.index === 9)) h.cell.styles.halign = 'left' },
      didDrawPage: () => header(doc, plan, title),
    })
  }

  // ---- mandals inside each AC
  if (opts.mandals && acs.length) {
    const title = 'Mandals in each proposed AC (Census 2011)'
    doc.addPage('a4', 'landscape')
    header(doc, plan, title)
    const rows: string[][] = []
    const kinds: Array<{ kind: string; color?: string }> = []
    for (const a of acs) {
      const r = row(`${a.no}. ${a.ac.name}`, a.t, est)
      rows.push([r[0], '', ...r.slice(1, 9)]); kinds.push({ kind: 'ac', color: a.ac.color })
      for (const m of acMandals(a.ids)) {
        const t = totals(m.ids.map((id) => villageById.get(id)!), null)
        const mr = row(`${m.name} (${m.district})`, t, est)
        rows.push([mr[0], m.whole ? `Whole (${m.total} areas)` : `Part: ${m.ids.length} of ${m.total} areas`, ...mr.slice(1, 9)]); kinds.push({ kind: 'mandal-row' })
      }
    }
    groupTable(title, ['AC / mandal (district)', 'Mandal part', 'Population', 'SC', 'SC %', 'ST', 'ST %', 'Muslim', 'Muslim %', 'Muslim data'], rows, kinds, 70, 7.4)
  }

  // ---- every village inside each AC
  if (opts.villages && acs.length) {
    const title = 'Villages and urban areas in each proposed AC (Census 2011)'
    doc.addPage('a4', 'landscape')
    header(doc, plan, title)
    const rows: string[][] = []
    const kinds: Array<{ kind: string; color?: string }> = []
    for (const a of acs) {
      rows.push([`${a.no}. ${a.ac.name} (${n0(a.t.villages)} areas)`, '', '', n0(a.t.population), n0(a.t.sc), p1(a.t.scPct), n0(a.t.st), p1(a.t.stPct)]); kinds.push({ kind: 'ac', color: a.ac.color })
      for (const m of acMandals(a.ids)) {
        const vs = m.ids.map((id) => villageById.get(id)!).sort((p, q) => p.name.localeCompare(q.name))
        const t = totals(vs, null)
        rows.push([`${m.name} mandal${m.whole ? '' : ' (part)'}`, m.district, '', n0(t.population), n0(t.sc), p1(t.scPct), n0(t.st), p1(t.stPct)]); kinds.push({ kind: 'mandal' })
        for (const v of vs) {
          const pct = (x: number) => (v.population ? p1((x / v.population) * 100) : '-')
          rows.push([`${v.name}${v.censusCode ? `  ${v.censusCode}` : ''}`, '', v.areaType, n0(v.population), n0(v.sc), pct(v.sc), n0(v.st), pct(v.st)]); kinds.push({ kind: 'village' })
        }
      }
    }
    groupTable(title, ['AC / mandal / village (Census code)', 'District', 'Type', 'Population', 'SC', 'SC %', 'ST', 'ST %'], rows, kinds, 90, 7)
  }

  // ---- data notes
  doc.addPage('a4', 'portrait')
  const PW = doc.internal.pageSize.getWidth()
  header(doc, plan, 'Data notes')
  let ny = 22
  const para = (txt: string, bold = false, size = 8.6) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.setTextColor(15, 23, 42)
    const lines = doc.splitTextToSize(txt, PW - 24)
    doc.text(lines, 12, ny)
    ny += lines.length * size * 0.42 + 2.4
  }
  para('What the figures are', true, 10)
  para('All counts are Census 2011 (Primary Census Abstract) re-cut to today\'s 10,923 village and urban-area polygons, which add up to the state total of 35,003,674. Nothing is projected to 2026. Each proposed AC is a set of whole polygons, and each polygon is in at most one AC, so nothing is counted twice. PC totals are the union of their ACs; the plan total is every assigned polygon.')
  para('Population, SC and ST are exact for every AC, PC, mandal part and village, because every polygon carries its own Census counts.')
  para('Muslim population is published only per 2011 tahsil, so there is no village-level Muslim figure. Labels used in the tables:', true)
  para('Exact: every 2011 tahsil touched is wholly inside the area, so the tahsil totals add up exactly.')
  para('Partial: at least one tahsil is split by the proposed boundary. The count covers only the whole tahsils, and the percentage is of the people those tahsils cover; people in split tahsils are not counted.')
  para(`Estimated: a split tahsil's Muslim share applied to the area's population in that tahsil. ${est ? 'Estimates are switched on in this plan and are marked "~".' : 'Estimates are switched off in this plan, so none appear.'}`)
  para('Unavailable: no 2011 figure exists for the tahsils touched (Burgampahad and Bhadrachalam, affected by the Polavaram transfer) or the area is empty.')
  para('Mandals are today\'s mandals. "Part" means only some of the mandal\'s villages and urban areas are in that AC. Mandal Muslim figures follow the same tahsil rules, so a mandal that is a whole 2011 tahsil is exact.')
  para('vs quota: difference from the average seat size, the Census 2011 state population divided by the target number of seats.')
  para(`Reserved: SC / ST / General by rule, not an official decision. ${roll.acRes.rule} ${roll.pcRes.rule} An AC counts in the district that holds most of its people. "pts" is how many percentage points the seat is from changing: a reserved seat's lead over the first seat that misses out, or a General seat's gap to the last reserved seat. "(edge)" means under 1 point.`)
  para('Known limits: Hyderabad district is only 16 large polygons (several are bigger than one AC quota), so city ACs cannot be drawn finely. Map boundaries follow simplified polygon outlines and are for illustration.')
  const flagged = acs.filter((a) => a.t.villages && statusOf(a.t, est) !== 'exact')
  if (flagged.length) {
    ny += 2
    para(`ACs whose Muslim figure is not exact (${flagged.length})`, true, 10)
    autoTable(doc, {
      startY: ny,
      head: [['AC', 'Muslim data', 'Why']],
      body: flagged.map((a) => [`${a.no}. ${a.ac.name}`, coverageLabel[statusOf(a.t, est)], a.t.muslim.reason]),
      margin: { left: 12, right: 12, bottom: 14, top: 18 },
      styles: { ...TABLE_STYLES, fontSize: 7.4, cellPadding: 1.2 },
      headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255] },
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 22 } },
      didDrawPage: () => header(doc, plan, 'Data notes'),
    })
  }
  footers(doc, plan)
  {
    const chk = districtCheck(roll, plan.targets.acs)
    const live = acs.filter((a) => a.t.population)
    const out = live.filter((a) => devLevel(chk.devOf.get(a.ac.id) ?? a.t.deviationPct) === 'bad').length
    const cross = live.filter((a) => crosses(a)).length
    const edge = live.filter((a) => roll.acRes.seats.get(a.ac.id)?.edge).length
    addCover(doc, {
      kind: 'Scenario plan', title: plan.name, scope: scopeText,
      subtitle: `${pcs.length} Parliament seats and ${acs.length} Assembly seats, target ${plan.targets.acs} ACs / ${plan.targets.pcs} PCs`,
      figures: [['Population', n0(sel.population)], ['SC share', p1(sel.scPct)], ['ST share', p1(sel.stPct)], ['Seats within +/-10%', `${live.length - out} / ${live.length}`]],
      checks: [
        { label: 'Within +/-10% of district average', value: `${live.length - out} of ${live.length}`, level: out ? 'bad' : 'ok' },
        { label: 'Inside one district', value: `${live.length - cross} of ${live.length}`, level: cross ? 'bad' : 'ok' },
        { label: 'Reservation settled', value: `${live.length - edge} of ${live.length}`, level: edge ? 'warn' : 'ok' },
      ],
      note: `${BANNER}. Figures are Census 2011 summed from village and urban-area polygons.`,
    })
  }
  return doc
}

export async function exportPlanPdf(plan: Plan, roll: Rollup, geo: Geo, opts: PdfOptions = DEFAULT_PDF) {
  const doc = buildPlanPdf(plan, roll, geo, opts)
  doc.save(`${fileName(plan)}.pdf`)
}
