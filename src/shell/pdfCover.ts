/**
 * Branded cover page for every PDF: dark cover with the brand (logo or built-in mark), the plan
 * title, a one-page summary of key figures and checks, and the "not official" note.
 * The name and logo come from Branding in the top bar (saved in this browser).
 */
import type { jsPDF } from 'jspdf'
import { getPrefs } from '../theme/prefs'
import type { Level } from './Status'

export interface Cover {
  /** e.g. "Scenario plan", "Analysis model" */
  kind: string
  title: string
  subtitle?: string
  /** what the PDF covers: "Whole plan", "PC 3. Nirmal" */
  scope?: string
  figures: Array<[string, string]>
  checks?: Array<{ label: string; value: string; level: Level }>
  note: string
}

/** Helvetica only has Latin-1: keep text printable. */
const t = (s: string) => s.replace(/ ?· ?/g, ' | ').replace(/[–—]/g, '-').replace(/−/g, '-').replace(/±/g, '+/-').replace(/→/g, '->').replace(/[‘’]/g, "'").replace(/[^\x20-\x7e]/g, '')

const PAGE: [number, number, number] = [10, 19, 36]
const RAISED: [number, number, number] = [26, 41, 71]
const GOLD: [number, number, number] = [242, 182, 50]
const LEVEL: Record<Level, [number, number, number]> = { ok: [5, 150, 105], warn: [245, 158, 11], bad: [225, 29, 72] }

/** Insert the cover as page 1 (call when the rest of the PDF is built). */
export function addCover(doc: jsPDF, c: Cover) {
  const { brand } = getPrefs()
  // same size and direction as the rest of the document
  doc.setPage(1)
  const w0 = doc.internal.pageSize.getWidth(), h0 = doc.internal.pageSize.getHeight()
  doc.addPage([Math.max(w0, h0), Math.min(w0, h0)], w0 > h0 ? 'landscape' : 'portrait')
  doc.movePage(doc.getNumberOfPages(), 1)
  doc.setPage(1)
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  doc.setFillColor(...PAGE); doc.rect(0, 0, W, H, 'F')
  // a band of colour down the left edge
  const band: Array<[number, number, number]> = [[61, 103, 230], [16, 185, 129], GOLD, [225, 29, 72], [139, 92, 246]]
  band.forEach((col, i) => { doc.setFillColor(...col); doc.rect(0, (H / band.length) * i, 4, H / band.length, 'F') })

  // brand
  const x = 18
  let logoOk = false
  if (brand.logo) {
    try { doc.addImage(brand.logo, brand.logo.startsWith('data:image/png') ? 'PNG' : 'JPEG', x, 14, 16, 16); logoOk = true } catch { /* fall back to the mark */ }
  }
  if (!logoOk) {
    doc.setFillColor(...GOLD); doc.roundedRect(x, 14, 16, 16, 3, 3, 'F')
    doc.setFillColor(...PAGE)
    doc.rect(x + 3.5, 18.5, 4, 3, 'F'); doc.rect(x + 8.5, 18.5, 4, 5, 'F'); doc.rect(x + 3.5, 22.5, 4, 3, 'F'); doc.rect(x + 8.5, 24.5, 4, 1, 'F')
  }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...GOLD)
  doc.text(t(brand.name), x + 21, 21)
  if (brand.tagline) { doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(179, 191, 214); doc.text(t(brand.tagline), x + 21, 27) }
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  doc.setFontSize(9); doc.setTextColor(179, 191, 214); doc.text(t(today), W - 16, 21, { align: 'right' })

  // title
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(122, 162, 255)
  doc.text(t(c.kind + (c.scope ? ` | ${c.scope}` : '')), x, 58)
  doc.setFontSize(30); doc.setTextColor(255, 255, 255)
  const lines = doc.splitTextToSize(t(c.title), W - 2 * x)
  doc.text(lines.slice(0, 2), x, 72)
  let y = 72 + Math.min(lines.length, 2) * 12
  if (c.subtitle) { doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(205, 214, 232); doc.text(doc.splitTextToSize(t(c.subtitle), W - 2 * x).slice(0, 2), x, y); y += 14 } else y += 4

  // summary: big figures
  const figs = c.figures.slice(0, 4)
  const gap = 5, fw = (W - 2 * x - gap * (figs.length - 1)) / Math.max(1, figs.length)
  y = Math.max(y, 108)
  figs.forEach(([k, v], i) => {
    const fx = x + i * (fw + gap)
    doc.setFillColor(...RAISED); doc.roundedRect(fx, y, fw, 30, 3, 3, 'F')
    doc.setFillColor(...band[i % band.length]); doc.rect(fx, y, fw, 1.4, 'F')
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(179, 191, 214); doc.text(t(k), fx + 5, y + 10)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(255, 255, 255); doc.text(t(v), fx + 5, y + 23)
  })
  y += 40

  // checks as coloured pills
  if (c.checks?.length) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(242, 210, 122); doc.text('Checks', x, y); y += 5
    let cx = x
    for (const ch of c.checks) {
      const label = t(`${ch.label}: ${ch.value}`)
      doc.setFontSize(10)
      const w = doc.getTextWidth(label) + 14
      if (cx + w > W - x) { cx = x; y += 11 }
      doc.setFillColor(...LEVEL[ch.level]); doc.roundedRect(cx, y, w, 8, 4, 4, 'F')
      doc.setFillColor(255, 255, 255); doc.circle(cx + 4.6, y + 4, 1.6, 'F')
      doc.setTextColor(ch.level === 'warn' ? 42 : 255, ch.level === 'warn' ? 26 : 255, ch.level === 'warn' ? 0 : 255)
      doc.text(label, cx + 8.5, y + 5.6)
      cx += w + 4
    }
    y += 14
  }

  // note
  doc.setFillColor(76, 5, 25); doc.roundedRect(x, H - 30, W - 2 * x, 14, 3, 3, 'F')
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(253, 164, 175)
  doc.text(doc.splitTextToSize(t(c.note), W - 2 * x - 10).slice(0, 2), x + 5, H - 21.5)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(134, 151, 184)
  doc.text(t(`Prepared with ${brand.name}`), x, H - 8)
  doc.text('Census 2011 figures', W - 16, H - 8, { align: 'right' })
}
