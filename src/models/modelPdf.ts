import { addCover } from '../shell/pdfCover'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { MultiLineString, MultiPolygon, Polygon, Position } from 'geojson'
import type { Base, ModelPlan, PcShapes, PlanGeo } from './data'
import { outline, planOrder, resLabel, seatColors } from './data'

/**
 * Print-ready PDF of an imported plan: vector map (AC fills, black AC lines, red PC lines, blue mandal lines,
 * seat numbers) and the seat and Lok Sabha tables exactly as the model delivered them.
 */
export interface ModelPdfOptions { pc: number | null; units: boolean; mandalNames: boolean }
const BANNER = 'Analysis model - not official boundaries'
const nf = new Intl.NumberFormat('en-IN')
const n0 = (n: number | null) => (n === null ? '-' : nf.format(Math.round(n)))
const p1 = (n: number | null) => (n === null ? '-' : `${n.toFixed(1)}%`)
const sg = (n: number | null) => (n === null ? '-' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`)
const rgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
/** Helvetica has no Indian scripts and no en dash: keep the PDF readable. */
const t = (s: string) => s.replace(/ ?· ?/g, ' | ').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/±/g, '+/-').replace(/[^\x20-\x7e]/g, '')
type BBox = [number, number, number, number]
interface Frame { x: number; y: number; w: number; h: number }

function projector(b: BBox, f: Frame) {
  const k = Math.cos((((b[1] + b[3]) / 2) * Math.PI) / 180)
  const s = Math.min(f.w / ((b[2] - b[0]) * k), f.h / (b[3] - b[1]))
  const ox = f.x + (f.w - (b[2] - b[0]) * k * s) / 2, oy = f.y + (f.h - (b[3] - b[1]) * s) / 2
  return (p: Position): [number, number] => [ox + (p[0] - b[0]) * k * s, oy + (b[3] - p[1]) * s]
}
type Proj = ReturnType<typeof projector>
function path(doc: jsPDF, pts: Position[], P: Proj, closed: boolean) {
  let last: [number, number] | null = null
  pts.forEach((pt, i) => {
    const q = P(pt)
    if (i === 0) { doc.moveTo(q[0], q[1]); last = q; return }
    if (i < pts.length - 1 && last && Math.abs(q[0] - last[0]) + Math.abs(q[1] - last[1]) < 0.2) return
    doc.lineTo(q[0], q[1]); last = q
  })
  if (closed) doc.close()
}
const polysOf = (g: Polygon | MultiPolygon) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
function lines(doc: jsPDF, ml: MultiLineString, P: Proj, color: string, w: number, b: BBox) {
  doc.setDrawColor(...rgb(color)); doc.setLineWidth(w); doc.setLineJoin('round'); doc.setLineCap('round')
  for (const l of ml.coordinates) if (l.some((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])) path(doc, l, P, false)
  doc.stroke()
}
function mix(hex: string, t: number) {
  const [r, g, b] = rgb(hex)
  const m = (c: number) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')
  return `#${m(r)}${m(g)}${m(b)}`
}
function bboxOf(geo: PlanGeo, nos: Set<number>, f: Frame): BBox {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const ft of geo.acs.features) {
    if (!nos.has(ft.properties.no)) continue
    for (const poly of polysOf(ft.geometry)) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  }
  const k = Math.cos((((y0 + y1) / 2) * Math.PI) / 180)
  let w = (x1 - x0) * 1.06, h = (y1 - y0) * 1.06
  const want = f.w / f.h
  if ((w * k) / h < want) w = (h * want) / k; else h = (w * k) / want
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
}

export function buildModelPdf(plan: ModelPlan, geo: PlanGeo, pcShapes: PcShapes, base: Base, o: ModelPdfOptions): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  doc.setProperties({ title: `${plan.code} - ${BANNER}`, subject: 'Telangana delimitation analysis model', creator: 'Telangana State Dashboard - Mapping models' })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const colors = seatColors(plan, 0.35, planOrder(plan, pcShapes))
  const pc = o.pc !== null ? plan.pcs.find((p) => p.no === o.pc) ?? null : null
  const focus = new Set(pc ? pc.acs : plan.seats.map((s) => s.no))
  const seats = plan.seats.filter((s) => focus.has(s.no))

  // ---- page 1: title, banner, map, key numbers
  doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.setTextColor(11, 18, 32)
  doc.text(t(`${plan.code} · ${plan.title}`).slice(0, 95), 12, 15)
  doc.setFillColor(254, 226, 226); doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.3)
  doc.roundedRect(12, 19, 100, 7, 1.2, 1.2, 'FD')
  doc.setFontSize(9.5); doc.setTextColor(153, 27, 27)
  doc.text(BANNER.toUpperCase(), 62, 22.6, { align: 'center', baseline: 'middle' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105)
  doc.text(t(`${plan.status} · ${plan.basis} · Census 2011 · printed ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`).slice(0, 170), 12, 31)
  if (pc) doc.text(t(`Showing Lok Sabha seat ${pc.no}. ${pc.name} (${pc.acs.length} Assembly seats)`), 12, 35.5)

  const F: Frame = { x: 10, y: 39, w: 192, h: H - 52 }
  const bb = bboxOf(geo, focus, F)
  const P = projector(bb, F)
  doc.saveGraphicsState()
  doc.rect(F.x, F.y, F.w, F.h, null)
  doc.clip()
  doc.discardPath()
  for (const f of geo.acs.features) {
    const c = colors.get(f.properties.no) ?? '#e2e8f0'
    doc.setFillColor(...rgb(focus.has(f.properties.no) ? c : mix(c, 0.7)))
    for (const poly of polysOf(f.geometry)) for (const r of poly) path(doc, r, P, true)
    doc.fillEvenOdd()
  }
  lines(doc, base.mandalLines, P, '#2563eb', 0.12, bb)
  lines(doc, geo.acLines, P, '#0b1220', 0.3, bb)
  if (plan.pcs.length) lines(doc, outline(pcShapes), P, '#dc2626', 0.85, bb)
  doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.2); doc.rect(F.x, F.y, F.w, F.h, 'S')

  if (o.mandalNames && focus.size <= 30) {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(5.2); doc.setTextColor(30, 58, 138)
    for (const [n, x, y] of base.mandalLabels) {
      if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) continue
      const [px, py] = P([x, y])
      if (px > F.x + 3 && px < F.x + F.w - 3 && py > F.y + 3 && py < F.y + F.h - 3) doc.text(t(n), px, py + 2.6, { align: 'center' })
    }
  }
  const named = focus.size <= 30
  for (const s of seats) {
    if (!s.lp) continue
    const [x, y] = P(s.lp)
    if (named) {
      const label = t(`${s.no}. ${s.name}`).slice(0, 34)
      doc.setFont('helvetica', 'bold'); doc.setFontSize(6.6)
      const w = doc.getTextWidth(label) + 2.4
      doc.setFillColor(255, 255, 255); doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.15)
      doc.roundedRect(x - w / 2, y - 2, w, 3.8, 0.8, 0.8, 'FD')
      doc.setTextColor(11, 18, 32); doc.text(label, x, y + 0.6, { align: 'center', baseline: 'middle' })
    } else {
      doc.setFillColor(255, 255, 255); doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.12); doc.circle(x, y, 1.6, 'FD')
      doc.setFont('helvetica', 'bold'); doc.setFontSize(4.6); doc.setTextColor(11, 18, 32)
      doc.text(String(s.no), x, y + 0.1, { align: 'center', baseline: 'middle' })
    }
  }

  doc.restoreGraphicsState()
  doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.2); doc.rect(F.x, F.y, F.w, F.h, 'S')

  // right panel
  const px = 208, pw = W - px - 12
  let y = 44
  const pop = seats.reduce((a, s) => a + s.pop, 0)
  const cnt = (r: string) => seats.filter((s) => s.res === r).length
  const kv: Array<[string, string]> = [
    ['Assembly seats shown', String(seats.length)],
    ['Lok Sabha seats', pc ? `1 of ${plan.pcs.length}` : plan.pcs.length ? String(plan.pcs.length) : '-'],
    ['Population (Census 2011)', n0(pop)],
    ['Average per seat', n0(pop / Math.max(seats.length, 1))],
    ['SC / ST / General seats', seats.some((s) => s.res) ? `${cnt('SC')} / ${cnt('ST')} / ${cnt('GEN')}` : 'not in exported data'],
    ['Deviation measured against', plan.devBasis],
  ]
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(11, 18, 32)
  doc.text('Key numbers', px, y); y += 5
  doc.setFontSize(8)
  for (const [k, v] of kv) {
    doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105); doc.text(k, px, y)
    doc.setFont('helvetica', 'bold'); doc.setTextColor(11, 18, 32)
    const lines = doc.splitTextToSize(t(v), pw - 40) as string[]
    doc.text(lines, px + pw, y, { align: 'right' }); y += 4.6 * Math.max(1, lines.length)
  }
  y += 3
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('Map key', px, y); y += 5
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6); doc.setTextColor(51, 65, 85)
  const key: Array<[string, () => void]> = [
    ...(plan.pcs.length ? [['Red line: Lok Sabha (PC) boundary', () => { doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.85); doc.line(px, y - 1, px + 8, y - 1) }] as [string, () => void]] : []),
    ['Black line: Assembly (AC) boundary', () => { doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.3); doc.line(px, y - 1, px + 8, y - 1) }],
    ['Blue line: mandal boundary', () => { doc.setDrawColor(37, 99, 235); doc.setLineWidth(0.2); doc.line(px, y - 1, px + 8, y - 1) }],
    [named ? 'Tag: seat number and name' : 'Circle: seat number (see table)', () => { doc.setFillColor(255, 255, 255); doc.setDrawColor(11, 18, 32); doc.setLineWidth(0.12); doc.circle(px + 4, y - 1, 1.5, 'FD') }],
  ]
  for (const [label, draw] of key) { draw(); doc.text(label, px + 11, y); y += 5 }
  y += 2
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(11, 18, 32); doc.text('Notes', px, y); y += 4.5
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.2); doc.setTextColor(71, 85, 105)
  for (const n of ['Numbers are the model\'s own, from the Census 2011 village file summed to mandal units.', ...plan.notes]) {
    const ls = doc.splitTextToSize(t(n), pw) as string[]
    if (y + ls.length * 3.3 > H - 14) break
    doc.text(ls, px, y); y += ls.length * 3.3 + 1.5
  }

  // ---- seat table
  doc.addPage()
  const head = ['No', 'Seat', 'District', 'PC', 'Reserved', 'Population', 'Dev.', 'SC', 'ST', 'Muslim (est.)', 'OBC/OC (rest)', ...(o.units ? ['Mandals / units'] : [])]
  autoTable(doc, {
    head: [head],
    body: seats.map((s) => [String(s.no), t(s.name), t(s.district), s.pc === null ? '-' : String(s.pc), resLabel(s.res), n0(s.pop), sg(s.dev), p1(s.sc), p1(s.st), p1(s.mu), p1(s.rest), ...(o.units ? [t(s.units.join(', '))] : [])]),
    margin: { left: 10, right: 10, top: 18, bottom: 14 },
    styles: { font: 'helvetica', fontSize: o.units ? 6.8 : 7.6, cellPadding: 1.1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: o.units ? 38 : 60 }, 2: { cellWidth: 24 }, 3: { cellWidth: 8 }, 4: { cellWidth: 15 }, 5: { halign: 'right', cellWidth: 18 }, 6: { halign: 'right', cellWidth: 12 }, 7: { halign: 'right', cellWidth: 11 }, 8: { halign: 'right', cellWidth: 11 }, 9: { halign: 'right', cellWidth: 14 }, 10: { halign: 'right', cellWidth: 15 } },
    didParseCell: (d) => { if (d.section === 'body' && d.column.index === 1) { const s = seats[d.row.index]; d.cell.styles.fillColor = rgb(colors.get(s.no) ?? '#ffffff') } },
    didDrawPage: () => pageHead(doc, plan, `Assembly seats (deviation vs ${plan.devBasis})`),
  })
  if (plan.pcs.length) {
    const pcs = pc ? [pc] : plan.pcs
    autoTable(doc, {
      head: [['PC', 'Lok Sabha seat', 'Reserved', 'Population', 'SC', 'ST', 'Assembly seats']],
      body: pcs.map((p) => [String(p.no), t(p.name), resLabel(p.res), n0(p.pop), p1(p.sc), p1(p.st), p.acs.join(', ')]),
      margin: { left: 10, right: 10, top: 18, bottom: 14 },
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
      styles: { font: 'helvetica', fontSize: 7.6, cellPadding: 1.1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
      headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 10 }, 1: { cellWidth: 70 }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
      didDrawPage: () => pageHead(doc, plan, 'Lok Sabha seats'),
    })
  }
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(100, 116, 139)
    doc.text(t(`${plan.code} · ${BANNER} · Census 2011 (model data from the imported analysis)`), 10, H - 6)
    doc.text(`Page ${i} of ${n}`, W - 10, H - 6, { align: 'right' })
  }
  {
    const pop = seats.reduce((a, s) => a + s.pop, 0)
    const w = (k: 'sc' | 'st') => { let a = 0, b = 0; for (const s of seats) if (s[k] !== null) { a += s[k]! * s.pop; b += s.pop } return b ? `${(a / b).toFixed(1)}%` : '-' }
    const ok = seats.filter((s) => s.dev === null || Math.abs(s.dev) <= 10).length
    const resN = (r: string) => seats.filter((s) => s.res === r).length
    addCover(doc, {
      kind: 'Analysis model', title: `${plan.code} - ${plan.title}`, scope: pc ? `PC ${pc.no}. ${pc.name}` : 'Whole plan', subtitle: plan.basis,
      figures: [['Population', pop.toLocaleString('en-IN')], ['SC share', w('sc')], ['ST share', w('st')], ['Seats within +/-10%', `${ok} / ${seats.length}`]],
      checks: [
        { label: `Within +/-10% (vs ${plan.devBasis})`, value: `${ok} of ${seats.length}`, level: ok === seats.length ? 'ok' : 'bad' },
        ...(seats.some((s) => s.res) ? [{ label: 'SC / ST / General seats', value: `${resN('SC')} / ${resN('ST')} / ${resN('GEN')}`, level: 'ok' as const }] : []),
      ],
      note: `${BANNER}. Numbers are the model's own (Census 2011 summed to mandal units).`,
    })
  }
  return doc
}
function pageHead(doc: jsPDF, plan: ModelPlan, title: string) {
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(11, 18, 32)
  doc.text(t(`${plan.code} · ${title}`).slice(0, 120), 10, 12)
}
export function downloadModelPdf(plan: ModelPlan, geo: PlanGeo, pcShapes: PcShapes, base: Base, o: ModelPdfOptions) {
  buildModelPdf(plan, geo, pcShapes, base, o).save(`${plan.code}${o.pc !== null ? `-pc${o.pc}` : ''}-map.pdf`)
}
