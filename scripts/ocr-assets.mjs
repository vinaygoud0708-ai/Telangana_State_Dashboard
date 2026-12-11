// Copies the OCR engine and language data into public/ocr so photos and scanned PDFs are read
// without any outside CDN. Runs before dev and build.
import { copyFileSync, existsSync, mkdirSync } from 'fs'
const out = 'public/ocr'
mkdirSync(out, { recursive: true })
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
  ['node_modules/@tesseract.js-data/tel/4.0.0_best_int/tel.traineddata.gz', 'tel.traineddata.gz'],
]
for (const [from, to] of files) {
  if (!existsSync(from)) throw new Error(`missing ${from}: run npm install`)
  copyFileSync(from, `${out}/${to}`)
}
console.log(`OCR files copied to ${out}`)
