import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type maplibregl from 'maplibre-gl'
import { ChevronLeft, ChevronRight, Footprints, X } from 'lucide-react'
import { cx } from '../lib/format'
import { useT } from '../theme/i18n'
import type { Level } from './Status'
import { StatusBadge } from './Status'

export type Box = [number, number, number, number]
export interface TourStep {
  /** short label of the level: "Whole state", "Parliament seat", ... */
  kicker: string
  title: string
  caption: ReactNode
  bounds: Box | null
  /** most zoom for this step (e.g. higher on the mandal step) */
  maxZoom?: number
  figures?: Array<{ label: string; value: string; level?: Level | null }>
  /** run when the step shows (pick a seat, turn names on, ...) */
  onEnter?: () => void
  color?: string
}

/**
 * Guided walkthrough for client meetings: Next / Back move the map from the whole state to a
 * Parliament seat, its Assembly seats and the mandals inside, with a caption on each step.
 * Arrow keys move too; Esc closes.
 */
export function Tour({ steps, map, onClose, padding, picker, className }: {
  steps: TourStep[]; map: maplibregl.Map | null; onClose: () => void
  padding?: maplibregl.PaddingOptions | number; picker?: ReactNode; className?: string
}) {
  const t = useT()
  const [i, setI] = useState(0)
  const n = steps.length
  const step = steps[Math.min(i, n - 1)]
  const stepsRef = useRef(steps)
  stepsRef.current = steps
  // a new list (another PC picked): start again from its first step after the state view
  const sig = steps.map((s) => s.title).join('|')
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } setI((v) => Math.min(v, n - 1)) }, [sig, n])
  useEffect(() => {
    const s = stepsRef.current[Math.min(i, stepsRef.current.length - 1)]
    if (!s) return
    s.onEnter?.()
    if (map && s.bounds) {
      const [w, so, e, no] = s.bounds
      map.fitBounds([[w, so], [e, no]], { padding: padding ?? 60, duration: 1400, maxZoom: s.maxZoom ?? 11, essential: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, sig, map])
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); setI((v) => Math.min(n - 1, v + 1)) }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setI((v) => Math.max(0, v - 1)) }
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [n, onClose])
  if (!step) return null
  return (
    <div className={cx('pointer-events-none absolute inset-x-2 bottom-3 z-30 flex justify-center sm:bottom-6', className)} data-testid="tour">
      <div className="pointer-events-auto w-full max-w-[640px] overflow-hidden rounded-2xl bg-[#071022]/95 text-white shadow-2xl ring-1 ring-glass/15 backdrop-blur-md">
        <div className="h-1 w-full bg-glass/10"><div className="h-full bg-[#f2b632] transition-[width] duration-500" style={{ width: `${((i + 1) / n) * 100}%` }} /></div>
        <div className="p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <Footprints className="h-4 w-4 text-[#f2b632]" />
            <p className="text-[11px] font-bold text-[#f2d27a]">{t('Step {n} of {m}', { n: i + 1, m: n })} · {step.kicker}</p>
            <div className="ml-auto flex items-center gap-1.5">{picker}</div>
            <button onClick={onClose} aria-label={t('Close')} className="rounded-md p-1 text-[#b3bfd6] hover:bg-glass/10 hover:text-white" data-testid="tour-close"><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-1 flex items-center gap-2 font-display text-[22px] font-extrabold leading-tight sm:text-[26px]" data-testid="tour-title">
            {step.color ? <span className="h-4 w-4 shrink-0 rounded" style={{ background: step.color, boxShadow: '0 0 0 2px rgba(255,255,255,.85)' }} /> : null}
            <span className="min-w-0">{step.title}</span>
          </p>
          <div className="mt-1 text-[13px] leading-[1.45] text-[#cdd6e8]">{step.caption}</div>
          {step.figures?.length ? (
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {step.figures.map((f) => (
                <div key={f.label} className="rounded-xl bg-glass/5 px-2.5 py-1.5 ring-1 ring-glass/10">
                  <p className="text-[10.5px] text-[#9babc8]">{f.label}</p>
                  <p className="flex items-center gap-1.5 font-display text-[17px] font-extrabold tabular-nums">{f.value}{f.level ? <StatusBadge level={f.level} /> : null}</p>
                </div>
              ))}
            </div>
          ) : null}
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => setI((v) => Math.max(0, v - 1))} disabled={i === 0} className="flex items-center gap-1 rounded-xl px-3 py-2 text-[13px] font-bold ring-1 ring-glass/20 hover:bg-glass/10 disabled:opacity-30" data-testid="tour-back"><ChevronLeft className="h-4 w-4" />{t('Back')}</button>
            <div className="mx-auto flex max-w-[50%] flex-wrap justify-center gap-1">
              {steps.map((s, k) => <button key={k} onClick={() => setI(k)} aria-label={s.title} className={cx('h-2 rounded-full transition-all', k === i ? 'w-5 bg-[#f2b632]' : 'w-2 bg-glass/25 hover:bg-glass/50')} />)}
            </div>
            {i < n - 1
              ? <button onClick={() => setI((v) => Math.min(n - 1, v + 1))} className="flex items-center gap-1 rounded-xl bg-[#f2b632] px-4 py-2 text-[13px] font-extrabold text-[#1a1204] hover:bg-[#f6c654]" data-testid="tour-next">{t('Next')}<ChevronRight className="h-4 w-4" /></button>
              : <button onClick={onClose} className="rounded-xl bg-[#3d67e6] px-4 py-2 text-[13px] font-extrabold text-white hover:bg-[#4f77ee]">{t('Close')}</button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export const unionBox = (bs: Array<Box | null | undefined>): Box | null => {
  let b: Box | null = null
  for (const x of bs) if (x) b = b ? [Math.min(b[0], x[0]), Math.min(b[1], x[1]), Math.max(b[2], x[2]), Math.max(b[3], x[3])] : [...x] as Box
  return b
}
