import { addCover } from '../../shell/pdfCover'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Core, Region, Stat } from './core'
import type { PcOption, Res } from './logic'
import { f0, f1, NM, rl, SCOL, sg } from './logic'

/** PDF of a drawn plan: page 1 the map exactly as on screen (rendered from the SVG), then the seat and Lok Sabha tables. */
const t = (s: string) => s.replace(/ ?· ?/g, ' | ').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/±/g, '+/-').replace(/→/g, '->').replace(/[^\x20-\x7e]/g, '')
const rgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255] }

export async function svgToPng(svg: SVGSVGElement, w: number): Promise<{ url: string; ratio: number }> {
  const vb = svg.viewBox.baseVal
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', String(vb.width)); clone.setAttribute('height', String(vb.height))
  clone.removeAttribute('style')
  // the dark look draws light lines on navy; print the light version on paper
  const xml = new XMLSerializer().serializeToString(clone).replace(/#1b2a4a/gi, '#ffffff').replace(/#e6ecf7/gi, '#111111').replace(/#0a1324/gi, '#ffffff')
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
  const img = new Image()
  await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error('map image')); img.src = src })
  const c = document.createElement('canvas')
  c.width = w; c.height = Math.round((w * vb.height) / vb.width)
  const g = c.getContext('2d')!
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height)
  g.drawImage(img, 0, 0, c.width, c.height)
  return { url: c.toDataURL('image/png'), ratio: vb.height / vb.width }
}

export async function downloadDrawPdf(svg: SVGSVGElement, plan: { seats: Stat[]; res: Res[]; regs: Region[]; code: string }, pc: PcOption | null, U: Core['U'], basisLabel: string, tol: number) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.setTextColor(11, 18, 32)
  doc.text(`Plan ${plan.code} - erstwhile Adilabad`, 12, 15)
  doc.setFillColor(254, 226, 226); doc.setDrawColor(220, 38, 38); doc.setLineWidth(0.3)
  doc.roundedRect(12, 19, 100, 7, 1.2, 1.2, 'FD')
  doc.setFontSize(9.5); doc.setTextColor(153, 27, 27)
  doc.text('ANALYSIS MODEL - NOT OFFICIAL BOUNDARIES', 62, 22.6, { align: 'center', baseline: 'middle' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(71, 85, 105)
  doc.text(t(`${basisLabel} · band +/-${Math.round(tol * 100)}% · Census 2011 · BJP lead (2024 votes) in ${plan.seats.filter((s) => s.m24 > 0).length}/${plan.seats.length} seats`), 12, 31)
  const img = await svgToPng(svg, 2400)
  const mw = 190, mh = Math.min(H - 48, mw * img.ratio)
  doc.addImage(img.url, 'PNG', 10, 36, mh / img.ratio, mh)
  // seat list beside the map
  let y = 40
  const px = 206
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(11, 18, 32); doc.text('Seats', px, y); y += 4.5
  doc.setFontSize(7.4)
  plan.seats.forEach((s, k) => {
    doc.setFillColor(...rgb(SCOL[k % SCOL.length])); doc.rect(px, y - 2.6, 3, 3, 'F')
    doc.setFont('helvetica', 'bold'); doc.setTextColor(11, 18, 32)
    doc.text(t(`${k + 1}. ${NM(s.name)}`).slice(0, 30), px + 4.5, y)
    doc.setFont('helvetica', 'normal'); doc.setTextColor(71, 85, 105)
    doc.text(t(`${rl(plan.res[k].r) || 'General'} · ${f0(s.p)}`), W - 10, y, { align: 'right' })
    y += 4.4
  })
  if (pc) {
    y += 3
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(11, 18, 32); doc.text('Lok Sabha split (red line)', px, y); y += 4.5
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.4)
    pc.groups.forEach((g, gi) => { const ls = doc.splitTextToSize(t(`${pc.info[gi].nm}: seats ${g.map((x) => x + 1).join(', ')} · ${pc.res[gi].r || 'General'} · ST ${f1(pc.info[gi].stp)}% SC ${f1(pc.info[gi].scp)}%`), W - px - 10) as string[]; doc.text(ls, px, y); y += ls.length * 3.4 + 1 })
  }
  doc.addPage()
  autoTable(doc, {
    head: [['#', 'Seat', 'Mandals', 'Population', 'vs avg', 'SC %', 'ST %', 'OBC+OC %', 'Muslim %', 'BJP 2023', 'BJP 2024', 'Reservation', 'Why']],
    body: plan.seats.map((s, k) => [String(k + 1), t(NM(s.name)), t(s.u.map((i) => NM(U[i].n)).join(', ')), f0(s.p), `${sg((s.p / plan.regs[k].avg - 1) * 100)}%`, f1(s.scp), f1(s.stp), f1(100 - s.scp - s.stp), f1(s.mup), sg(s.m23), sg(s.m24), rl(plan.res[k].r) || 'General', t(plan.res[k].why)]),
    margin: { left: 8, right: 8, top: 16, bottom: 12 },
    styles: { font: 'helvetica', fontSize: 6.8, cellPadding: 1, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.1 },
    headStyles: { fillColor: [11, 18, 32], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 6 }, 1: { cellWidth: 24 }, 2: { cellWidth: 52 }, 12: { cellWidth: 62 } },
    didDrawPage: () => { doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(11, 18, 32); doc.text(`Plan ${plan.code} · seats`, 8, 11) },
  })
  const n = doc.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(100, 116, 139)
    doc.text('Adilabad seat-drawing tool · Census 2011 · party leads are approximate outside Nirmal · Muslim % is an estimate', 8, H - 5)
    doc.text(`Page ${i} of ${n}`, W - 8, H - 5, { align: 'right' })
  }
  {
    const pop = plan.seats.reduce((a, s) => a + s.p, 0)
    const ok = plan.seats.filter((s, k) => Math.abs((s.p / plan.regs[k].avg - 1) * 100) <= tol).length
    addCover(doc, {
      kind: 'Adilabad seat-drawing tool', title: `Plan ${plan.code} - erstwhile Adilabad`, scope: pc ? 'One PC' : 'Whole plan', subtitle: basisLabel,
      figures: [['Population', pop.toLocaleString('en-IN')], ['Seats', String(plan.seats.length)], ['Within the band', `${ok} / ${plan.seats.length}`], ['Band', `+/-${tol}%`]],
      checks: [{ label: `Within +/-${tol}%`, value: `${ok} of ${plan.seats.length}`, level: ok === plan.seats.length ? 'ok' : 'bad' }],
      note: 'Analysis model - not official boundaries. Census 2011; party leads are approximate outside Nirmal.',
    })
  }
  doc.save(`adilabad-plan-${plan.code}.pdf`)
}
