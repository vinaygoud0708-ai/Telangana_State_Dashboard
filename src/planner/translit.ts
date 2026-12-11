/**
 * Telugu script to plain Latin letters, close to how place names are spelt in the Census lists
 * (e.g. నిర్మల్ -> nirmal, లక్ష్మణచాంద -> lakshmanachanda). Only used to match names; the fuzzy matcher absorbs
 * the remaining spelling differences.
 */
const V: Record<string, string> = {
  'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo', 'ఋ': 'ru', 'ౠ': 'ru', 'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au',
}
const SIGN: Record<string, string> = {
  'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru', 'ౄ': 'ru', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au',
}
const C: Record<string, string> = {
  'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'n', 'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'n',
  'ట': 't', 'ఠ': 'th', 'డ': 'd', 'ఢ': 'dh', 'ణ': 'n', 'త': 't', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
  'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm', 'య': 'y', 'ర': 'r', 'ఱ': 'r', 'ల': 'l', 'ళ': 'l', 'ఴ': 'l',
  'వ': 'v', 'శ': 'sh', 'ష': 'sh', 'స': 's', 'హ': 'h', 'క్ష': 'ksh',
}
const VIRAMA = '్'
const ANUSVARA = 'ం', VISARGA = 'ః', CHANDRA = 'ఁ'
const DIGITS = '౦౧౨౩౪౫౬౭౮౯'

export const hasTelugu = (s: string) => /[ఀ-౿]/.test(s)

export function teluguToLatin(s: string): string {
  let out = ''
  const ch = [...s]
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i]
    if (V[c]) { out += V[c]; continue }
    if (C[c]) {
      out += C[c]
      const nx = ch[i + 1]
      if (nx === VIRAMA) { i++; continue }
      if (nx && SIGN[nx]) { out += SIGN[nx]; i++; continue }
      out += 'a' // inherent vowel
      continue
    }
    if (c === ANUSVARA) { const nx = ch[i + 1]; out += !nx || !/[\u0C00-\u0C7F]/.test(nx) || /[పఫబభమ]/.test(nx) ? 'm' : 'n'; continue }
    if (c === VISARGA || c === CHANDRA || c === VIRAMA || SIGN[c]) { if (SIGN[c]) out += SIGN[c]; continue }
    const d = DIGITS.indexOf(c)
    if (d >= 0) { out += String(d); continue }
    out += c
  }
  return out
}
