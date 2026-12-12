/**
 * Look-and-feel preferences shared by every page: dark or light colours, English or Telugu
 * labels, and the branding printed on PDFs. Saved in this browser; never affects any figure.
 */
import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
export type Lang = 'en' | 'te'
export interface Brand {
  /** who the work is by, shown on PDF covers and the presentation title bar */
  name: string
  /** one short line under the name */
  tagline: string
  /** logo as a data: URL (PNG or JPEG), or '' for the built-in mark */
  logo: string
}
export interface Prefs { theme: Theme; lang: Lang; brand: Brand }

/** Change these two lines to change the default branding everywhere. */
export const DEFAULT_BRAND: Brand = { name: 'Telangana Delimitation Studies', tagline: 'Census 2011 on today’s map', logo: '' }

const KEY = 'tsd-prefs-v1'
function load(): Prefs {
  try {
    if (typeof localStorage === 'undefined') throw new Error('no storage')
    const o = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>
    return {
      theme: o.theme === 'light' ? 'light' : 'dark',
      lang: o.lang === 'te' ? 'te' : 'en',
      brand: { ...DEFAULT_BRAND, ...(o.brand ?? {}) },
    }
  } catch { return { theme: 'dark', lang: 'en', brand: DEFAULT_BRAND } }
}

let prefs: Prefs = load()
const subs = new Set<() => void>()
function apply() {
  if (typeof document === 'undefined') return
  const el = document.documentElement
  el.dataset.theme = prefs.theme
  el.lang = prefs.lang === 'te' ? 'te' : 'en'
}
apply()

export function getPrefs(): Prefs { return prefs }
export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch, brand: { ...prefs.brand, ...(patch.brand ?? {}) } }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* storage full: the choice still applies until reload */ }
  apply()
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
// another tab changed them
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === KEY) { prefs = load(); apply(); subs.forEach((f) => f()) } })

export function usePrefs(): Prefs { return useSyncExternalStore(subscribe, getPrefs, getPrefs) }
export const useDark = () => usePrefs().theme === 'dark'
export const useLang = () => usePrefs().lang
