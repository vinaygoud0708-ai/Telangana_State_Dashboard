import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { MultiLineString, MultiPolygon, Position } from 'geojson'
import { merge } from 'topojson-client'
import { data } from '../lib/data'
import type { Geo } from './geo'
import { boundaryLines, dissolve, labelPoint } from './geo'
import type { Plan } from './model'
import { acIndex } from './model'
import type { Coverage, Rollup, Totals } from './rollup'
import { coverageLabel, muslimShown } from './rollup'
import { fileName } from './store'
import { inkOn } from './colors'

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

interface Frame { x: number; y: number; w: number; h: number }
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
function drawMap(doc: jsPDF, plan: Plan, roll: Rollup, geo: Geo, f: Frame, bbox: BBox, inset = false) {
  const P = projector(bbox, f)
  const idx = acIndex(plan)
  if (inset) {
    doc.saveGraphicsState()
    doc.rect(f.x, f.y, f.w, f.h, null)
    doc.clip()
    doc.discardPath()
  }
  fillPoly(doc, merge(geo.topo, geo.obj.geometries as never), P, '#eceff3')
  for (const r of roll.acs) if (r.ids.length) fillPoly(doc, dissolve(geo, new Set(r.ids)), P, r.ac.color)
  strokeLines(doc, geo.districtLines, P, '#94a3b8', 0.15)
  strokeLines(doc, boundaryLines(geo, (v) => plan.assign[v]), P, '#ffffff', 0.55)
  strokeLines(doc, boundaryLines(geo, (v) => plan.assign[v]), P, '#1f2937', 0.18)
  strokeLines(doc, boundaryLines(geo, (v) => { const a = plan.assign[v]; return a ? idx.get(a)?.pc.id : undefined }), P, '#0b1220', 0.9)
  strokeLines(doc, geo.outline, P, '#0b1220', 0.6)
  // AC numbers
  const small = roll.acs.length > 80 && !inset
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(small ? 4.6 : 6.5)
  for (const r of roll.acs) {
    if (!r.ids.length) continue
    const pt = labelPoint(r.ids)
    if (!pt || (inset && !inBox(pt, bbox))) continue
    const [x, y] = P(pt)
    if (inset || roll.acs.length <= 40) {
      // few ACs (or the enlarged inset): print the names
      doc.setFontSize(inset ? 6.2 : 6.5)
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
  for (const pc of roll.pcs) {
    const ids = pc.acs.flatMap((a) => a.ids)
    const pt = ids.length ? labelPoint(ids) : null
    if (!pt || (inset && !inBox(pt, bbox))) continue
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
  if (inset) {
    doc.restoreGraphicsState()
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

export function buildPlanPdf(plan: Plan, roll: Rollup, geo: Geo): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${plan.name} - ${BANNER}`, subject: 'Telangana delimitation scenario', creator: 'Telangana Delimitation Scenario Planner' })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const est = plan.showEstimates

  // ---- page 1: title, banner, map, key totals
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(11, 18, 32)
  doc.text(plan.name, 12, 16)
  doc.setFillColor(254, 226, 226); doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.3)
  doc.roundedRect(12, 20, 112, 7, 1.2, 1.2, 'FD')
  doc.setFontSize(9.5); doc.setTextColor(153, 27, 27)
  doc.text(BANNER.toUpperCase(), 68, 23.6, { align: 'center', baseline: 'middle' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105)
  doc.text(`Created ${day(plan.createdAt)} · last edited ${day(plan.updatedAt)} · printed ${day(new Date().toISOString())}`, 12, 32)
  doc.text(`Telangana · ${roll.pcs.length} proposed PCs, ${roll.acs.length} proposed ACs (targets: ${plan.targets.pcs} PCs, ${plan.targets.acs} ACs)`, 12, 36.5)
  const P = drawMap(doc, plan, roll, geo, { x: 10, y: 40, w: 192, h: H - 54 }, data.region.bbox as BBox)
  const [cx0, cy0] = P([CITY[0], CITY[3]]), [cx1, cy1] = P([CITY[2], CITY[1]])
  doc.setDrawColor(185, 28, 28); doc.setLineWidth(0.35); doc.rect(cx0, cy0, cx1 - cx0, cy1 - cy0, 'S')

  // key figures panel
  const px = 208, pw = W - px - 12
  let y = 44
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(11, 18, 32)
  doc.text('Whole plan (Census 2011)', px, y); y += 6
  const t = roll.plan
  const ms = muslimShown(t.muslim, est)
  const kv: Array<[string, string]> = [
    ['Population', n0(t.population)],
    ['Scheduled Castes', `${n0(t.sc)} (${p1(t.scPct)})`],
    ['Scheduled Tribes', `${n0(t.st)} (${p1(t.stPct)})`],
    ['Muslim', `${ms.value === null ? '-' : n0(ms.value)} (${p1(ms.pct(t.population))}) ${coverageLabel[statusOf(t, est)]}`],
    ['Villages and urban areas', n0(t.villages)],
    ['Not yet assigned', `${n0(roll.unassigned.population)} people, ${n0(roll.unassigned.villages)} areas`],
    ['Quota per PC', n0(roll.pcQuota)],
    ['Quota per AC', n0(roll.acQuota)],
  ]
  doc.setFontSize(8)
  for (const [k, v] of kv) {
    doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105); doc.text(k, px, y)
    doc.setFont('helvetica', 'bold'); doc.setTextColor(11, 18, 32)
    const lines = doc.splitTextToSize(v, pw - 36)
    doc.text(lines, px + pw, y, { align: 'right' })
    y += lines.length * 3.6 + 1.2
  }
  y += 2
  doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text('Map key', px, y); y += 4.5
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(51, 65, 85)
  const key: Array<[string, () => void]> = [
    ['Thick dark line: proposed PC boundary', () => { doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.9); doc.line(px, y - 1, px + 8, y - 1) }],
    ['Thin line: proposed AC boundary', () => { doc.setDrawColor(31, 41, 55); doc.setLineWidth(0.25); doc.line(px, y - 1, px + 8, y - 1) }],
    ['Grey: not assigned to any AC', () => { doc.setFillColor(236, 239, 243); doc.rect(px, y - 2.5, 8, 3, 'F') }],
    [roll.acs.length <= 40 ? 'Coloured tag: proposed AC name' : 'Numbered circle: AC number (see legend)', () => { doc.setFillColor(255, 255, 255); doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.12); doc.circle(px + 4, y - 1, 1.5, 'FD') }],
  ]
  for (const [label, draw] of key) { draw(); doc.text(label, px + 10, y); y += 4.2 }
  y += 1
  doc.setFontSize(7); doc.setTextColor(100, 116, 139)
  const src = doc.splitTextToSize('Source: Census 2011 Primary Census Abstract on today\'s village and urban-area polygons (TGRAC); Muslim population from Census 2011 by tahsil. Boundaries are a user-made scenario for discussion only.', pw)
  doc.text(src, px, y)
  y += src.length * 3 + 4
  const ih = Math.min(pw * 0.9, H - 16 - y - 4)
  if (ih > 30) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(185, 28, 28)
    doc.text('Hyderabad area, enlarged (red box on the map)', px, y)
    drawMap(doc, plan, roll, geo, { x: px, y: y + 2, w: pw, h: ih }, CITY, true)
  }

  // ---- legend pages (portrait)
  doc.addPage('a4', 'portrait')
  header(doc, plan, 'Legend: proposed PCs and their ACs')
  const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight()
  const cols = 3, cw = (PW - 24) / cols
  let col = 0, ly = 22
  const lh = 4.1
  for (const pc of roll.pcs) {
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

  // ---- PC overview, then every AC
  doc.addPage('a4', 'landscape')
  header(doc, plan, 'Summary by parliamentary constituency (Census 2011)')
  const pcBody = roll.pcs.map((pc) => row(`PC ${pc.no}. ${pc.pc.name} (${pc.acs.length} ACs)`, pc.t, est))
  pcBody.push(row(`Whole plan: ${roll.acs.length} ACs in ${roll.pcs.length} PCs`, roll.plan, est))
  autoTable(doc, {
    startY: 18,
    head: [['Parliamentary constituency', 'Population', 'SC', 'SC %', 'ST', 'ST %', 'Muslim', 'Muslim %', 'Muslim data', 'vs PC quota']],
    body: pcBody,
    margin: { left: 12, right: 12, bottom: 14, top: 18 },
    styles: { font: 'helvetica', fontSize: 8.4, cellPadding: { top: 1.5, bottom: 1.5, left: 1.8, right: 1.8 }, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'right' },
    columnStyles: { 0: { halign: 'left', cellWidth: 82 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'left' }, 9: { halign: 'right' } },
    didParseCell: (h) => {
      if (h.section === 'head' && (h.column.index === 0 || h.column.index === 8)) h.cell.styles.halign = 'left'
      if (h.section !== 'body') return
      if (h.row.index === pcBody.length - 1) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [254, 243, 199] }
      else if (h.column.index === 0) h.cell.styles.cellPadding = { top: 1.5, bottom: 1.5, left: 6.5, right: 1.8 }
    },
    didDrawCell: (h) => {
      if (h.section !== 'body' || h.column.index !== 0 || h.row.index >= roll.pcs.length) return
      doc.setFillColor(...rgb(roll.pcs[h.row.index].pc.color))
      doc.rect(h.cell.x + 2, h.cell.y + (h.cell.height - 2.8) / 2, 2.8, 2.8, 'F')
    },
    didDrawPage: () => header(doc, plan, 'Summary by parliamentary constituency (Census 2011)'),
  })

  doc.addPage('a4', 'landscape')
  header(doc, plan, 'Every proposed AC, grouped by PC (Census 2011)')
  const body: string[][] = []
  const meta: Array<{ kind: 'pc' | 'ac' | 'plan' | 'rest'; color?: string }> = []
  for (const pc of roll.pcs) {
    body.push(row(`PC ${pc.no}. ${pc.pc.name} (${pc.acs.length} ACs)`, pc.t, est)); meta.push({ kind: 'pc', color: pc.pc.color })
    for (const a of pc.acs) { body.push(row(`${a.no}. ${a.ac.name}`, a.t, est)); meta.push({ kind: 'ac', color: a.ac.color }) }
  }
  body.push(row(`Whole plan: ${roll.acs.length} ACs in ${roll.pcs.length} PCs`, roll.plan, est)); meta.push({ kind: 'plan' })
  if (roll.unassigned.villages) { body.push(row(`Not yet assigned (${n0(roll.unassigned.villages)} areas)`, roll.unassigned, est)); meta.push({ kind: 'rest' }) }
  autoTable(doc, {
    startY: 18,
    head: [['Constituency', 'Population', 'SC', 'SC %', 'ST', 'ST %', 'Muslim', 'Muslim %', 'Muslim data', 'vs quota']],
    body,
    margin: { left: 12, right: 12, bottom: 14, top: 18 },
    styles: { font: 'helvetica', fontSize: 7.6, cellPadding: { top: 1, bottom: 1, left: 1.6, right: 1.6 }, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'right' },
    columnStyles: { 0: { halign: 'left', cellWidth: 82 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'left' }, 9: { halign: 'right' } },
    didParseCell: (h) => {
      if (h.section === 'head' && (h.column.index === 0 || h.column.index === 8)) h.cell.styles.halign = 'left'
      if (h.section !== 'body') return
      const m = meta[h.row.index]
      if (m.kind === 'pc') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [241, 245, 249] }
      if (m.kind === 'plan') { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [254, 243, 199] }
      if (m.kind === 'rest') { h.cell.styles.textColor = [100, 116, 139]; h.cell.styles.fontStyle = 'italic' }
      if (h.column.index === 0 && m.color) h.cell.styles.cellPadding = { top: 1, bottom: 1, left: m.kind === 'ac' ? 9 : 6, right: 1.6 }
    },
    didDrawCell: (h) => {
      if (h.section !== 'body' || h.column.index !== 0) return
      const m = meta[h.row.index]
      if (!m.color) return
      doc.setFillColor(...rgb(m.color))
      const s = 2.6
      doc.rect(h.cell.x + (m.kind === 'ac' ? 5 : 2), h.cell.y + (h.cell.height - s) / 2, s, s, 'F')
    },
    didDrawPage: () => header(doc, plan, 'Every proposed AC, grouped by PC (Census 2011)'),
  })

  // ---- data notes
  doc.addPage('a4', 'portrait')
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
  para('Population, SC and ST are exact for every AC and PC, because every polygon carries its own Census counts.')
  para('Muslim population is published only per 2011 tahsil. Labels used in the tables:', true)
  para('Exact: every 2011 tahsil touched is wholly inside the area, so the tahsil totals add up exactly.')
  para('Partial: at least one tahsil is split by the proposed boundary. The count covers only the whole tahsils, and the percentage is of the people those tahsils cover; people in split tahsils are not counted.')
  para(`Estimated: a split tahsil's Muslim share applied to the area's population in that tahsil. ${est ? 'Estimates are switched on in this plan and are marked "~".' : 'Estimates are switched off in this plan, so none appear.'}`)
  para('Unavailable: no 2011 figure exists for the tahsils touched (Burgampahad and Bhadrachalam, affected by the Polavaram transfer) or the area is empty.')
  para('vs quota: difference from the average seat size, the Census 2011 state population divided by the target number of seats.')
  para('Known limits: Hyderabad district is only 16 large polygons (several are bigger than one AC quota), so city ACs cannot be drawn finely. Map boundaries follow simplified polygon outlines and are for illustration.')
  const flagged = roll.acs.filter((a) => a.t.villages && statusOf(a.t, est) !== 'exact')
  if (flagged.length) {
    ny += 2
    para(`ACs whose Muslim figure is not exact (${flagged.length})`, true, 10)
    autoTable(doc, {
      startY: ny,
      head: [['AC', 'Muslim data', 'Why']],
      body: flagged.map((a) => [`${a.no}. ${a.ac.name}`, coverageLabel[statusOf(a.t, est)], a.t.muslim.reason]),
      margin: { left: 12, right: 12, bottom: 14, top: 18 },
      styles: { font: 'helvetica', fontSize: 7.4, cellPadding: 1.2, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
      headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255] },
      columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 22 } },
      didDrawPage: () => header(doc, plan, 'Data notes'),
    })
  }
  footers(doc, plan)
  return doc
}

export async function exportPlanPdf(plan: Plan, roll: Rollup, geo: Geo) {
  const doc = buildPlanPdf(plan, roll, geo)
  doc.save(`${fileName(plan)}.pdf`)
}
