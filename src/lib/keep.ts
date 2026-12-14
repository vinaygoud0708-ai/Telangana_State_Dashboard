import { useEffect, useState } from 'react'

/**
 * useState that survives the page being rebuilt in the same visit. Switching Dark/Light or English/Telugu rebuilds the
 * page (the maps read colours and label language when they are made), which used to clear every selection. The values
 * live in memory only, so a reload still starts fresh.
 */
const kept = new Map<string, unknown>()
export function useKept<T>(key: string, init: T | (() => T), valid: (v: T) => boolean = () => true) {
  const [v, setV] = useState<T>(() => {
    if (kept.has(key)) { const x = kept.get(key) as T; if (valid(x)) return x }
    return typeof init === 'function' ? (init as () => T)() : init
  })
  useEffect(() => { kept.set(key, v) }, [key, v])
  return [v, setV] as const
}
