import { addCover } from '../../shell/pdfCover'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Position } from 'geojson'
import type { Ctx, PPlan } from '../pcedit/logic'
import type { UnitGeo } from './geo'
import type { Doc, Result } from './state'
import { pcColor, resWord } from './state'

/**
 * PDF of an edited plan: vector map coloured as on screen (mandal fills, black seat lines, red Lok Sabha lines,
 * blue mandal lines, seat numbers), key figures, then the Lok Sabha and Assembly seat tables and the list of changes.
 */
const BANNER = 'Analysis model - not official boundaries'
const nf = new Intl.NumberFormat('en-IN')
const n0 = (n: number) => nf.format(Math.round(n))
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const sg = (n: number) => `${n >= 0 ? '+' : ''}${f1(n)}%`
const rgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1, 7), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const t = (s: string) => s.replace(/ ?· ?/g, ' | ').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/±/g, '+/-').replace(/→/g, '->').replace(/[^\x20-\x7e]/g, '')
type BBox = [number, number, number, number]
interface Frame { x: number; y: number; w: number; h: number }
function mix(hex: string, k: number) {
  const [r, g, b] = rgb(hex)
  const m = (c: number) => Math.round(c + (255 - c) * k).toString(16).padStart(2, '0')
  return `#${m(r)}${m(g)}${m(b)}`
}
function fitBox(b: BBox, f: Frame): BBox {
  const k = Math.cos((((b[1] + b[3]) / 2) * Math.PI) / 180)
  let w = (b[2] - b[0]) * 1.05, h = (b[3] - b[1]) * 1.05
  const want = f.w / f.h
  if ((w * k) / h < want) w = (h * want) / k; else h = (w * k) / want
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]
}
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
    if (i < pts.length - 1 && last && Math.abs(q[0] - last[0]) + Math.abs(q[1] - last[1]) < 0.15) return
    doc.lineTo(q[0], q[1]); last = q
  })
  if (closed) doc.close()
}
const inBox = (l: Position[], b: BBox) => l.some((p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3])

export interface EditPdfInput {
  plan: PPlan; ctx: Ctx; doc: Doc; R: Result; geo: UnitGeo; palette: string[]
  fill: (i: number) => string
  /** Lok Sabha seat to print alone, or null for the whole plan */
  scope: number | null
  listMandals: boolean
  mandalNames: boolean
  changes: string[]
}

export async function downloadEditPdf(o: EditPdfInput) {
  const { plan, ctx, doc: D, R, geo } = o
  const U = ctx.ds.units, own = D.own
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  pdf.setProperties({ title: `${plan.code} (edited) - ${BANNER}`, subject: 'Telangana delimitation analysis model', creator: 'Telangana State Dashboard - Plan editor' })
  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight()
  const seats = D.acs.map((_, k) => k).filter((k) => o.scope === null || D.acs[k].pc === o.scope)
  const seatSet = new Set(seats)
  const focusUnits = U.map((_, i) => i).filter((i) => R.inPlan[i] && (o.scope === null ? true : seatSet.has(own[i])))
  const seatName = (k: number) => `${plan.acs[k].no}. ${D.acs[k].name}`

  // ---- page 1
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(18); pdf.setTextColor(11, 18, 32)
  const title = o.scope !== null ? `${plan.code} (edited) | Lok Sabha ${o.scope}. ${D.pcs.find((p) => p.no === o.scope)?.name ?? ''}` : `${plan.code} (edited) | ${plan.title}`
  pdf.text(t(title).slice(0, 100), 12, 15)
  pdf.setFillColor(254, 226, 226); pdf.setDrawColor(220, 38, 38); pdf.setLineWidth(0.3)
  pdf.roundedRect(12, 19, 100, 7, 1.2, 1.2, 'FD')
  pdf.setFontSize(9.5); pdf.setTextColor(153, 27, 27)
  pdf.text(BANNER.toUpperCase(), 62, 22.6, { align: 'center', baseline: 'middle' })
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5); pdf.setTextColor(71, 85, 105)
  pdf.text(t(`Plan editor · ${o.changes.length} change(s) from the delivered plan · Census 2011 on the model's mandal units · printed ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`).slice(0, 170), 12, 31)

  const F: Frame = { x: 10, y: 36, w: 192, h: H - 48 }
  let b0: BBox = [180, 90, -180, -90]
  for (const i of focusUnits) { const b = geo.box[i]; b0 = [Math.min(b0[0], b[0]), Math.min(b0[1], b[1]), Math.max(b0[2], b[2]), Math.max(b0[3], b[3])] }
  const bb = fitBox(b0, F)
  const P = projector(bb, F)
  pdf.saveGraphicsState()
  pdf.rect(F.x, F.y, F.w, F.h, null); pdf.clip(); pdf.discardPath()
  U.forEach((_, i) => {
    if (!R.inPlan[i]) return
    const b = geo.box[i]
    if (b[2] < bb[0] || b[0] > bb[2] || b[3] < bb[1] || b[1] > bb[3]) return
    const inFocus = o.scope === null || seatSet.has(own[i])
    pdf.setFillColor(...rgb(inFocus ? o.fill(i) : mix(o.fill(i), 0.75)))
    for (const poly of geo.polys[i]) for (const r of poly) path(pdf, r, P, true)
    pdf.fillEvenOdd()
  })
  const pairs = new Set(geo.pieces.map((p) => `${p.i},${p.j}`))
  const pcOf = (k: number) => (k < 0 ? -1 : D.acs[k].pc)
  const draw = (color: string, w: number, keep: (a: number, b: number) => boolean, dash?: number[]) => {
    pdf.setDrawColor(...rgb(color)); pdf.setLineWidth(w); pdf.setLineJoin('round'); pdf.setLineCap('round')
    if (dash) pdf.setLineDashPattern(dash, 0)
    for (const p of geo.pieces) {
      if (!R.inPlan[p.i] || (p.j >= 0 && !R.inPlan[p.j])) continue
      if (!(p.j < 0 || p.i < p.j || !pairs.has(`${p.j},${p.i}`))) continue
      if (keep(p.i, p.j) && inBox(p.line, bb)) path(pdf, p.line, P, false)
    }
    pdf.stroke()
    if (dash) pdf.setLineDashPattern([], 0)
  }
  draw('#2563eb', 0.1, (_a, b) => b >= 0)
  draw('#64748b', 0.25, (a, b) => b >= 0 && U[a].d !== U[b].d, [1.2, 0.8])
  draw('#0b1220', 0.32, (a, b) => b < 0 || own[a] !== own[b])
  if (D.pcs.length > 1) draw('#dc2626', 0.85, (a, b) => b < 0 || pcOf(own[a]) !== pcOf(own[b]))

  if (o.mandalNames && focusUnits.length <= 160) {
    pdf.setFont('helvetica', 'italic'); pdf.setFontSize(focusUnits.length > 80 ? 4.2 : 5.2); pdf.setTextColor(30, 58, 138)
    for (const i of focusUnits) {
      const [x, y] = P(geo.centre[i])
      if (x > F.x + 3 && x < F.x + F.w - 3 && y > F.y + 3 && y < F.y + F.h - 3) pdf.text(t(U[i].n).slice(0, 22), x, y + 2.4, { align: 'center' })
    }
  }
  const named = seats.length <= 30
  for (const k of seats) {
    const s = R.E[k]
    if (!s.p) continue
    let cx = 0, cy = 0
    for (const i of s.u) { cx += geo.centre[i][0] * U[i].p; cy += geo.centre[i][1] * U[i].p }
    const [x, y] = P([cx / s.p, cy / s.p])
    const res = s.res !== 'GEN' ? ` (${s.res})` : ''
    if (named) {
      const label = t(`${seatName(k)}${res}`).slice(0, 36)
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(6.6)
      const w = pdf.getTextWidth(label) + 2.4
      pdf.setFillColor(255, 255, 255); pdf.setDrawColor(11, 18, 32); pdf.setLineWidth(0.15)
      pdf.roundedRect(x - w / 2, y - 2, w, 3.8, 0.8, 0.8, 'FD')
      pdf.setTextColor(11, 18, 32); pdf.text(label, x, y + 0.6, { align: 'center', baseline: 'middle' })
    } else {
      pdf.setFillColor(255, 255, 255); pdf.setDrawColor(11, 18, 32); pdf.setLineWidth(0.12); pdf.circle(x, y, 1.6, 'FD')
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(4.6); pdf.setTextColor(11, 18, 32)
      pdf.text(String(plan.acs[k].no), x, y + 0.1, { align: 'center', baseline: 'middle' })
    }
  }
  pdf.restoreGraphicsState()
  pdf.setDrawColor(203, 213, 225); pdf.setLineWidth(0.2); pdf.rect(F.x, F.y, F.w, F.h, 'S')

  // right column: key figures and key
  const px = 208, pw = W - px - 12
  let y = 41
  const E = seats.map((k) => R.E[k])
  const pop = E.reduce((a, s) => a + s.p, 0)
  const pcsShown = o.scope === null ? D.pcs.map((p) => p.no) : [o.scope]
  const kv: Array<[string, string]> = [
    ['Assembly seats', String(seats.length)],
    ['Lok Sabha seats', o.scope === null ? String(D.pcs.length) : `1 of ${D.pcs.length}`],
    ['Population', n0(pop)],
    ['Within +/-10%', `${E.filter((s) => s.ok).length} of ${E.length}`],
    ['In one piece', `${E.filter((s) => s.one).length} of ${E.length}`],
    ['ST / SC Assembly seats', `${E.filter((s) => s.res === 'ST').length} / ${E.filter((s) => s.res === 'SC').length}`],
    ['ST / SC Lok Sabha seats', `${pcsShown.filter((n) => R.PR[n]?.res === 'ST').length} / ${pcsShown.filter((n) => R.PR[n]?.res === 'SC').length}`],
    ['Mandals not in a seat', String(o.scope === null ? R.unassigned.length : 0)],
  ]
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(11, 18, 32); pdf.text('Key figures', px, y); y += 5
  pdf.setFontSize(8)
  for (const [k, v] of kv) {
    pdf.setFont('helvetica', 'normal'); pdf.setTextColor(71, 85, 105); pdf.text(k, px, y)
    pdf.setFont('helvetica', 'bold'); pdf.setTextColor(11, 18, 32); pdf.text(v, px + pw, y, { align: 'right' }); y += 4.6
  }
  y += 3
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.text('Map key', px, y); y += 4.5
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.6); pdf.setTextColor(51, 65, 85)
  const keyLine = (c: string, w: number, l: string, dash?: number[]) => { pdf.setDrawColor(...rgb(c)); pdf.setLineWidth(w); if (dash) pdf.setLineDashPattern(dash, 0); pdf.line(px, y - 1, px + 7, y - 1); pdf.setLineDashPattern([], 0); pdf.text(l, px + 9, y); y += 4 }
  keyLine('#dc2626', 0.85, 'Lok Sabha seat line'); keyLine('#0b1220', 0.32, 'Assembly seat line'); keyLine('#64748b', 0.25, 'District line', [1.2, 0.8]); keyLine('#2563eb', 0.15, 'Mandal line')
  y += 2
  if (D.pcs.length > 1 && o.scope === null) {
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(11, 18, 32); pdf.text('Lok Sabha seats', px, y); y += 4.5
    const step = Math.min(3.6, (H - 14 - y) / D.pcs.length)
    pdf.setFontSize(Math.min(6.6, step * 1.9))
    for (const p of D.pcs) {
      const r = R.PR[p.no]
      pdf.setFillColor(...rgb(pcColor(D, p.no))); pdf.rect(px, y - step * 0.65, step * 0.72, step * 0.72, 'F')
      pdf.setFont('helvetica', 'normal'); pdf.setTextColor(11, 18, 32); pdf.text(t(`${p.no}. ${p.name}`).slice(0, 34), px + step + 0.4, y)
      pdf.setTextColor(71, 85, 105); pdf.text(`${r.res === 'GEN' ? 'Gen' : r.res} | ${r.acs.length} ACs`, px + pw, y, { align: 'right' }); y += step
    }
  }

  // ---- tables
  if (D.pcs.length > 1) {
    pdf.addPage()
    autoTable(pdf, {
      head: [['Lok Sabha', 'ACs', 'Population', 'vs avg', 'SC %', 'ST %', 'Reservation', 'One piece', 'Assembly seats']],
      body: pcsShown.map((n) => {
        const r = R.PR[n]
        return [t(`${n}. ${D.pcs.find((p) => p.no === n)?.name ?? ''}`), String(r.acs.length), n0(r.p), sg(r.dev), f1(r.scp), f1(r.stp), `${resWord(r.res)}${r.margin != null && r.note !== 'set by you' ? ` ${r.res === 'GEN' ? '' : '+'}${r.margin.toFixed(1)} pts` : ''}${r.note ? ` (${r.note})` : ''}`, r.one ? 'Yes' : 'No', t(r.acs.map((k) => plan.acs[k].no).join(', '))]
      }),
      margin: { left: 8, right: 8, top: 16, bottom: 12 },
      styles: { font: 'helvetica', fontSize: 7.4, cellPadding: 1.1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
      headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' } },
      didParseCell: (d) => { if (d.section === 'body' && d.column.index === 0) d.cell.styles.fillColor = rgb(mix(pcColor(D, pcsShown[d.row.index]), 0.45)) },
      didDrawPage: () => { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11); pdf.setTextColor(11, 18, 32); pdf.text(t(`${plan.code} (edited) · Lok Sabha seats`), 8, 11) },
    })
  }
  pdf.addPage()
  const mus = ctx.ds.muslim
  autoTable(pdf, {
    head: [['Seat', 'LS', 'Population', 'vs avg', 'SC %', 'ST %', ...(mus ? ['Muslim %'] : []), 'Rest %', 'Reservation', 'One piece', ...(o.listMandals ? ['Mandals'] : ['Districts'])]],
    body: seats.map((k) => {
      const s = R.E[k]
      const rest = 100 - s.scp - s.stp - (mus ? s.mup : 0)
      const res = `${resWord(s.res)}${D.acs[k].res ? ' (set by you)' : `${s.margin !== null ? ` ${s.res === 'GEN' ? '' : '+'}${s.margin.toFixed(1)} pts` : ''}${s.maybe ? ` (${s.maybe} possible)` : ''}`}`
      return [t(seatName(k)), String(D.acs[k].pc), n0(s.p), `${sg(s.dev)}${s.ok ? '' : ' X'}`, f1(s.scp), f1(s.stp), ...(mus ? [f1(s.mup)] : []), f1(rest), res, s.one ? 'Yes' : 'No',
        o.listMandals ? t(s.u.map((i) => U[i].n).join(', ')) : t(Object.keys(s.ds).join(', '))]
    }),
    margin: { left: 8, right: 8, top: 16, bottom: 12 },
    styles: { font: 'helvetica', fontSize: 6.9, cellPadding: 1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1, valign: 'top' },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' }, ...(o.listMandals ? { [mus ? 11 : 10]: { cellWidth: 92 } } : {}) },
    didParseCell: (d) => {
      if (d.section !== 'body') return
      const k = seats[d.row.index]
      if (d.column.index === 0) d.cell.styles.fillColor = rgb(o.palette[k])
      if (d.column.index === 3) d.cell.styles.textColor = R.E[k].ok ? [4, 120, 87] : [190, 18, 60]
    },
    didDrawPage: () => { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11); pdf.setTextColor(11, 18, 32); pdf.text(t(`${plan.code} (edited) · Assembly seats`), 8, 11) },
  })
  if (o.changes.length) {
    let cy = ((pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 20) + 8
    if (cy > H - 30) { pdf.addPage(); cy = 16 }
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10); pdf.setTextColor(11, 18, 32); pdf.text('Changes from the delivered plan', 8, cy); cy += 5
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.4); pdf.setTextColor(51, 65, 85)
    const ls = pdf.splitTextToSize(t(o.changes.join(' · ')), W - 16) as string[]
    for (const l of ls) { if (cy > H - 12) { pdf.addPage(); cy = 16 } pdf.text(l, 8, cy); cy += 3.4 }
  }
  const n = pdf.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7); pdf.setTextColor(100, 116, 139)
    pdf.text(t(`${plan.code} edited in the Plan editor · Census 2011 · Muslim % is an estimate · ${BANNER}`), 8, H - 5)
    pdf.text(`Page ${i} of ${n}`, W - 8, H - 5, { align: 'right' })
  }
  {
    const ss = seats.map((k) => R.E[k])
    const pop = ss.reduce((a, s) => a + s.p, 0)
    const w = (k: 'scp' | 'stp') => (pop ? `${(ss.reduce((a, s) => a + s[k] * s.p, 0) / pop).toFixed(1)}%` : '-')
    const ok = ss.filter((s) => s.ok).length, one = ss.filter((s) => s.one).length
    addCover(pdf, {
      kind: 'Analysis model, edited', title: `${plan.code} (edited)`, scope: o.scope === null ? 'Whole plan' : `PC ${o.scope}`,
      subtitle: `${seats.length} Assembly seats${o.changes.length ? `, ${o.changes.length} change(s) from the delivered plan` : ''}`,
      figures: [['Population', pop.toLocaleString('en-IN')], ['SC share', w('scp')], ['ST share', w('stp')], ['Seats within +/-10%', `${ok} / ${ss.length}`]],
      checks: [
        { label: 'Within +/-10%', value: `${ok} of ${ss.length}`, level: ok === ss.length ? 'ok' : 'bad' },
        { label: 'In one piece', value: `${one} of ${ss.length}`, level: one === ss.length ? 'ok' : 'bad' },
        { label: 'ST / SC seats', value: `${ss.filter((s) => s.res === 'ST').length} / ${ss.filter((s) => s.res === 'SC').length}`, level: 'ok' },
      ],
      note: `${BANNER}. Census 2011 on the model's mandal units; Muslim % is an estimate.`,
    })
  }
  pdf.save(`${plan.code}-edited${o.scope !== null ? `-ls${o.scope}` : ''}.pdf`)
}
