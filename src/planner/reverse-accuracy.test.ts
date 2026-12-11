import { expect, it } from 'vitest'
import { data, villagesByMandal } from '../lib/data'
import { matchLines, textLines } from './reverse'
const mut = (s: string, r: () => number) => {
  const opts = [(x: string) => x.replace(/palle$/i, 'pally'), (x: string) => x.replace(/pur$/i, 'poor'), (x: string) => x.replace(/th/i, 't'), (x: string) => x.replace(/([aeiou])/i, '$1$1'), (x: string) => x.replace(/ee/i, 'i'), (x: string) => x.replace(/oo/i, 'u'), (x: string) => x.toUpperCase(), (x: string) => x.replace(/w/i, 'v')]
  return opts[Math.floor(r() * opts.length)](s)
}
it('matches misspelled village lists inside their mandal', () => {
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const ms = data.mandals.filter(() => r() < 0.08)
  let total = 0, ok = 0, wrong = 0, open = 0 // open = left for the person to check
  const lines: string[] = []
  const truth: string[] = []
  for (const m of ms) {
    const vs = (villagesByMandal.get(m.id) ?? []).filter((v) => !v.urban && r() < 0.5).slice(0, 10)
    if (!vs.length) continue
    lines.push(`${m.name} Mandal (Part): ${vs.map((v) => mut(v.name, r)).join(', ')}`)
    truth.push(...vs.map((v) => v.id))
  }
  const rows = matchLines(textLines(lines.join('\n'))).filter((x) => x.status !== 'skipped')
  rows.forEach((row, i) => { total++; if (row.status === 'matched') { if (row.pick!.ids.includes(truth[i])) ok++; else { wrong++; console.warn('WRONG', row.text, '->', row.pick!.name, row.pick!.sub) } } else open++ })
  expect(wrong).toBe(0)
  expect(ok / total).toBeGreaterThan(0.97)
}, 30_000)
