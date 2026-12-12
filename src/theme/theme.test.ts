import { describe, expect, it } from 'vitest'
import { teName } from './i18n'
import { themeVars } from './tokens'
import { devLevel } from '../shell/Status'

describe('look and labels', () => {
  it('gives every colour a dark and a light value', () => {
    const d = themeVars(true), l = themeVars(false)
    expect(Object.keys(d).sort()).toEqual(Object.keys(l).sort())
    expect(d['--s-white']).not.toBe(l['--s-white'])
    // pale tints behind become deep, dark text becomes bright
    const lum = (v: string) => v.split(' ').map(Number).reduce((a, b) => a + b, 0)
    expect(lum(d['--s-rose-50'])).toBeLessThan(lum(l['--s-rose-50']))
    expect(lum(d['--t-rose-700'])).toBeGreaterThan(lum(l['--t-rose-700']))
  })
  it('writes seat and district names in Telugu', () => {
    expect(teName('Adilabad (ST)')).toBe('ఆదిలాబాద్ (ఎస్టీ)')
    expect(teName('Mancherial–Peddapalli')).toBe('మంచిర్యాల–పెద్దపల్లి')
    expect(teName('Nirmal district')).toBe('నిర్మల్ జిల్లా')
    expect(teName('Somewhere Else')).toBe('Somewhere Else')
  })
  it('grades the ±10% rule', () => {
    expect(devLevel(5)).toBe('ok')
    expect(devLevel(-9)).toBe('warn')
    expect(devLevel(12)).toBe('bad')
    expect(devLevel(null)).toBeNull()
  })
})
