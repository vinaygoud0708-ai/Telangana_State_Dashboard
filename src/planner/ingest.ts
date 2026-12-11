import type { Line } from './reverse'
import { matchLines, textLines } from './reverse'

/**
 * Read an uploaded list into lines: Excel / CSV via SheetJS, PDF text via pdf.js (scanned pages are read with OCR),
 * photos via Tesseract OCR. Everything runs in the browser; the file never leaves the computer.
 * OCR files (worker, engine, English and Telugu language data) are served from this site (public/ocr).
 */
export type Progress = (msg: string) => void
const OCR = `${import.meta.env.BASE_URL}ocr/`

export async function readUpload(file: File, opts: { telugu: boolean }, progress: Progress): Promise<Line[]> {
  const name = file.name.toLowerCase()
  if (/\.(xlsx|xlsm|xls|ods|csv)$/.test(name) || /spreadsheet|excel|csv/.test(file.type)) return readSheet(file, progress)
  if (/\.pdf$/.test(name) || file.type === 'application/pdf') return readPdf(file, opts, progress)
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|bmp|gif|tiff?)$/.test(name)) return ocrImages([file], opts, progress)
  if (/\.(txt|text)$/.test(name) || file.type.startsWith('text/')) return textLines(await file.text())
  throw new Error('Please upload an Excel, CSV, PDF, JPG or PNG file.')
}

async function readSheet(file: File, progress: Progress): Promise<Line[]> {
  progress('Reading the spreadsheet…')
  const XLSX = await import('xlsx')
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const lines: Line[] = []
  for (const sn of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sn], { header: 1, blankrows: false, defval: '' })
    for (const r of rows) {
      const cells = (r as unknown[]).map((c) => (c === null || c === undefined ? '' : String(c)))
      if (cells.some((c) => c.trim())) lines.push({ cells })
    }
  }
  return lines
}

async function readPdf(file: File, opts: { telugu: boolean }, progress: Progress): Promise<Line[]> {
  progress('Opening the PDF…')
  const pdfjs = await import('pdfjs-dist')
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const lines: Line[] = []
  const scanned: number[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    progress(`Reading PDF page ${p} of ${doc.numPages}…`)
    const page = await doc.getPage(p)
    const tc = await page.getTextContent()
    type It = { str: string; x: number; y: number; w: number; h: number }
    const items: It[] = []
    for (const it of tc.items) {
      if (!('str' in it) || !it.str.trim()) continue
      items.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || 8 })
    }
    if (items.reduce((s, i) => s + i.str.trim().length, 0) < 15) { scanned.push(p); continue }
    // group into lines by baseline, then split cells at wide gaps
    items.sort((a, b) => b.y - a.y || a.x - b.x)
    const rows: It[][] = []
    for (const it of items) {
      const r = rows[rows.length - 1]
      if (r && Math.abs(r[0].y - it.y) < Math.max(2, it.h * 0.45)) r.push(it)
      else rows.push([it])
    }
    for (const r of rows) {
      r.sort((a, b) => a.x - b.x)
      const cells: string[] = []
      let cur = '', end = -Infinity
      for (const it of r) {
        const gap = it.x - end
        if (cur && gap > Math.max(8, it.h * 1.2)) { cells.push(cur.trim()); cur = '' }
        cur += (cur && gap > 0.5 ? ' ' : '') + it.str
        end = it.x + it.w
      }
      if (cur.trim()) cells.push(cur.trim())
      lines.push({ cells })
    }
  }
  if (scanned.length) {
    progress(`${scanned.length} scanned page${scanned.length === 1 ? '' : 's'}: reading the text with OCR…`)
    const canvases: HTMLCanvasElement[] = []
    for (const p of scanned) {
      const page = await doc.getPage(p)
      const vp = page.getViewport({ scale: 2.2 })
      const c = document.createElement('canvas')
      c.width = vp.width; c.height = vp.height
      await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: vp }).promise
      canvases.push(c)
    }
    lines.push(...(await ocrImages(canvases, opts, progress)))
  }
  return lines
}

async function ocrImages(images: Array<File | HTMLCanvasElement>, opts: { telugu: boolean }, progress: Progress): Promise<Line[]> {
  progress('Loading the text reader (first time only, about 7 MB)…')
  const { createWorker } = await import('tesseract.js')
  const langs = opts.telugu ? ['eng', 'tel'] : ['eng']
  const worker = await createWorker(langs, 1, {
    workerPath: `${OCR}worker.min.js`,
    corePath: OCR,
    langPath: OCR,
    gzip: true,
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') progress(`Reading text… ${Math.round(m.progress * 100)}%`) },
  })
  try {
    const lines: Line[] = []
    for (let i = 0; i < images.length; i++) {
      const tag = images.length > 1 ? ` (image ${i + 1} of ${images.length})` : ''
      // Photos differ a lot (tables with rules, plain lists, small screenshots), so a few reading settings are tried
      // and the reading that matches the most names wins. psm 4 = rows of text, 6 = one block, 11 = scattered words.
      const big = await enlarge(images[i])
      const tries: Array<[File | HTMLCanvasElement, string]> = [[images[i], '4'], [images[i], '6'], [images[i], '11']]
      if (big !== images[i]) tries.push([big, '4'])
      let best: Line[] = [], bestScore = -1
      for (let j = 0; j < tries.length; j++) {
        progress(`Reading text${tag}, try ${j + 1} of ${tries.length}…`)
        await worker.setParameters({ tessedit_pageseg_mode: tries[j][1] as never, preserve_interword_spaces: '1' })
        const { data } = await worker.recognize(tries[j][0])
        // table rules come out as | [ ] characters: treat them as cell breaks
        const got = textLines(data.text.replace(/\s*[|[\]{}]\s*/g, '\t'))
        const rows = matchLines(got)
        const named = rows.filter((r) => r.status !== 'skipped').length
        const score = rows.filter((r) => r.status === 'matched').length
        if (score > bestScore) { best = got; bestScore = score }
        if (named && score / named >= 0.85) break
      }
      lines.push(...best)
    }
    return lines
  } finally {
    await worker.terminate()
  }
}

/** Small photos are enlarged (and greyed) before OCR: Tesseract reads text best at about 30 px letter height. */
async function enlarge(img: File | HTMLCanvasElement): Promise<HTMLCanvasElement | File> {
  if (img instanceof HTMLCanvasElement) return img
  const bmp = await createImageBitmap(img).catch(() => null)
  if (!bmp) return img
  if (bmp.width >= 1200) return img
  const k = Math.min(2.5, 1600 / bmp.width)
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  const g = c.getContext('2d')!
  g.imageSmoothingQuality = 'high'
  g.drawImage(bmp, 0, 0, c.width, c.height)
  return c
}
