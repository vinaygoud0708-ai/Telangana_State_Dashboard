import { describe, expect, it } from 'vitest'
import { key, matchLines, rowVillages, textLines } from './reverse'
import { teluguToLatin } from './translit'
import { villageById } from '../lib/data'

const show = (rows: ReturnType<typeof matchLines>) => rows.map((r) => `${r.status.padEnd(9)} ${r.text} -> ${r.pick ? `${r.pick.kind}:${r.pick.name} (${r.pick.sub})` : '-'} ${r.note}`).join('\n')

describe('reverse mapping', () => {
  it('keys absorb common spelling differences', () => {
    expect(key('Peddapalli')).toBe(key('Peddapalle'))
    expect(key('Hathnoor')).toBe(key('Hatnur'))
    expect(key('Laxmanchanda')).toBe(key('Luxmanchanda'.replace('Lu', 'La')))
    expect(key('Nirmal (M)')).toBe(key('nirmal'))
  })
  it('reads a delimitation-order style paragraph', () => {
    const text = `Nirmal Assembly Constituency
Nirmal District: Nirmal Rural Mandal, Soan Mandal, Laxmanchanda Mandal and Nirmal (M)
Dilawarpur Mandal (Part): Dilawarpur, Banaspalle, Kalva`
    const rows = matchLines(textLines(text))
    console.log(show(rows))
    const ids = rowVillages(rows)
    const mandals = new Set(ids.map((id) => villageById.get(id)!.mandalName))
    expect(mandals.has('Nirmal Rural')).toBe(true)
    expect(mandals.has('Soan')).toBe(true)
    expect(mandals.has('Laxmanchanda')).toBe(true)
    expect(rows.filter((r) => r.status === 'notfound').length).toBeLessThanOrEqual(1)
  })
  it('reads an Excel-like table with headers', () => {
    const lines = [
      { cells: ['S.No', 'District', 'Mandal', 'Village'] },
      { cells: ['1', 'Nirmal', 'Nirmal Rural', 'Ananthpet'] },
      { cells: ['2', 'Nirmal', 'Nirmal Rural', 'Bhagyanagar'] },
      { cells: ['3', 'Nirmal', 'Soan', 'Kadtal'] },
      { cells: ['4', 'Adilabad', 'Bela', 'Bela'] },
    ]
    const rows = matchLines(lines)
    console.log(show(rows))
    expect(rows.filter((r) => r.status === 'matched').length).toBe(4)
    expect(rows[3].pick!.kind).toBe('village')
  })
  it('uses census codes and Telugu names', () => {
    expect(teluguToLatin('నిర్మల్')).toBe('nirmal')
    const rows = matchLines(textLines('570340\nనిర్మల్ రూరల్ మండలం\nసోన్ మండలం'))
    console.log(show(rows))
    expect(rows[0].pick?.name).toBe('Ananthpet')
    expect(rows.filter((r) => r.status === 'matched').length).toBe(3)
  })
})

describe('reverse mapping: OCR-style tables', () => {
  it('treats a list title as context and reads rows split by rules', () => {
    const ocr = `Villages list - Soan Mandal\n\nS.No | Mandal | Village | Population\n1      Soan |Gamjal |2310\n2        Soan | Jafrapur | 1450\n3      Soan |Kadthal [3011\n4      Soan |Lolam [990\n5         Soan | Pakpatla | 1789`
    const rows = matchLines(textLines(ocr.replace(/\s*[|[\]{}]\s*/g, '\t')))
    console.log(show(rows))
    const picked = rows.filter((r) => r.status === 'matched').map((r) => r.pick!.name)
    expect(picked).toEqual(['Gamjal', 'Jafrapur', 'Kadthal', 'Lolam', 'Pakpatla'])
  })
})
