import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { svgToPng } from '../draw/drawPdf'
import type { AcEval, PAc, PPlan } from './logic'

/** PDF of one Lok Sabha seat in the editor: the map as on screen, the Assembly seat checks and the list of moves. */
const t = (s: string) => s.replace(/ ?· ?/g, ' | ').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/±/g, '+/-').replace(/→/g, '->').replace(/✓/g, 'ok').replace(/✗/g, 'X').replace(/[^\x20-\x7e]/g, '')
const rgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }
const f0 = (n: number) => Math.round(n).toLocaleString('en-IN')
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const f2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)
const sg = (n: number) => (n >= 0 ? '+' : '') + f1(n)
const rn = (r: string) => (r === 'GEN' ? 'General' : r)

export interface PdfRow { ac: PAc; s: AcEval; b: AcEval; color: string }

export async function downloadPcPdf(svg: SVGSVGElement, plan: PPlan, pc: number, pcName: string, pcRes: string, rows: PdfRow[], changes: string[], muslim: boolean, avgTxt: string, tol: number) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(11, 18, 32)
  doc.text(t(/^PC \d/.test(pcName) ? `Lok Sabha ${pcName}` : `Lok Sabha seat ${pc}. ${pcName}`).slice(0, 80), 12, 15)
  doc.setFillColor(254, 226, 226); doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.3)
  doc.roundedRect(12, 19, 100, 7, 1.2, 1.2, 'FD')
  doc.setFontSize(9.5); doc.setTextColor(153, 27, 27)
  doc.text('ANALYSIS MODEL - NOT OFFICIAL BOUNDARIES', 62, 22.6, { align: 'center', baseline: 'middle' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105)
  doc.text(t(`Plan ${plan.code} - ${plan.title}`).slice(0, 150), 12, 31)
  doc.text(t(`Lok Sabha reservation in this plan: ${rn(pcRes)} · ${changes.length ? `${changes.length} mandal move(s) made in the editor` : 'as delivered, no moves'} · Census 2011`), 12, 35.5)

  const img = await svgToPng(svg, 2200)
  const maxW = 128, maxH = H - 50
  let mw = maxW, mh = mw * img.ratio
  if (mh > maxH) { mh = maxH; mw = mh / img.ratio }
  doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.2); doc.rect(10, 40, mw, mh)
  doc.addImage(img.url, 'PNG', 10, 40, mw, mh)
  // key under / beside the map
  let ky = Math.min(40 + mh + 5, H - 14)
  doc.setFontSize(7)
  let kx = 10
  const key = (fill: string | null, dash: boolean, label: string) => {
    if (fill) { doc.setFillColor(...rgb(fill)); doc.rect(kx, ky - 2.4, 3.2, 3.2, 'F') }
    doc.setDrawColor(...rgb(dash ? '#c2410c' : '#2563eb')); doc.setLineWidth(dash ? 0.5 : 0.25)
    if (dash) doc.setLineDashPattern([0.8, 0.6], 0)
    doc.rect(kx, ky - 2.4, 3.2, 3.2, 'S'); doc.setLineDashPattern([], 0)
    doc.setTextColor(71, 85, 105); doc.text(t(label), kx + 4.5, ky)
    kx += doc.getTextWidth(t(label)) + 10
  }
  key(null, false, 'Mandal (blue line)'); key(null, true, 'Moved mandal'); key('#ffffff', false, 'Neighbouring seat (context)')

  const tx = 10 + maxW + 8
  autoTable(doc, {
    startY: 40,
    head: [['Seat', 'Population', 'Dev. %', 'SC %', 'ST %', ...(muslim ? ['Muslim %*'] : []), 'Rest %', 'Reservation', 'One piece']],
    body: rows.map(({ ac, s, b }) => {
      const rest = 100 - s.scp - s.stp - (muslim ? s.mup : 0)
      const res = `${rn(s.res)}${s.maybe ? ` (${s.maybe} possible)` : ''}${s.res !== b.res || s.maybe !== b.maybe ? `\nbefore: ${rn(b.res)}${b.maybe ? ` / ${b.maybe} possible` : ''}` : ''}${s.scTouch ? '\nSC seats touch' : ''}`
      const one = `${s.one ? 'Yes' : 'No'}${s.multiD ? '\ncrosses a district' : ''}${s.basar ? '\nBasar not with Mudhole' : ''}`
      return [t(`${ac.no}. ${ac.name}`), `${f0(s.p)}${s.p !== b.p ? `\n${sg((s.p - b.p) / 1000)} thousand` : ''}`, `${sg(s.dev)} ${s.ok ? 'ok' : 'X'}`, `${f2(s.scp)}\nrank ${s.scRank}`, `${f2(s.stp)}\nrank ${s.stRank}`, ...(muslim ? [f1(s.mup)] : []), f1(rest), res, one]
    }),
    margin: { left: tx, right: 8, top: 14, bottom: 14 },
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1, valign: 'top' },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 30, fontStyle: 'bold' } },
    didParseCell: (d) => {
      if (d.section !== 'body') return
      const r = rows[d.row.index]
      if (d.column.index === 0) d.cell.styles.fillColor = rgb(r.color)
      if (d.column.index === 2) d.cell.styles.textColor = r.s.ok ? [4, 120, 87] : [190, 18, 60]
    },
  })
  let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 80) + 5
  const pp = rows.reduce((s, r) => s + r.s.p, 0), psc = rows.reduce((s, r) => s + r.s.sc, 0), pst = rows.reduce((s, r) => s + r.s.st, 0)
  const para = (head: string, body: string) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.setTextColor(11, 18, 32); doc.text(head, tx, y); y += 4
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4); doc.setTextColor(51, 65, 85)
    const ls = doc.splitTextToSize(t(body), W - tx - 8) as string[]
    if (y + ls.length * 3.3 > H - 12) { doc.addPage(); y = 16 }
    doc.text(ls, tx, y); y += ls.length * 3.3 + 3
  }
  para('This Lok Sabha seat in total', `Population ${f0(pp)} · SC ${f2((psc / Math.max(pp, 1)) * 100)}% · ST ${f2((pst / Math.max(pp, 1)) * 100)}%. Dev. % is against ${avgTxt}; ok = within +/-${Math.round(tol * 100)}%.`)
  para('Mandals moved in the editor', changes.length ? changes.join(' · ') : 'None: this is the plan as delivered.')
  para('Mandals in each seat', rows.map(({ ac, s }) => `${ac.no}. ${ac.name}: ${s.u.length} mandal unit(s)`).join(' · '))

  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(100, 116, 139)
    doc.text(t('Lok Sabha seat editor · Census 2011 · Muslim % is an estimate · analysis model, not official boundaries'), 8, H - 5)
    doc.text(`Page ${i} of ${n}`, W - 8, H - 5, { align: 'right' })
  }
  doc.save(`lok-sabha-${plan.code}-pc${pc}.pdf`)
}
