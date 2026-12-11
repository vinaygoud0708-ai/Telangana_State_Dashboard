import { useMemo, useState } from 'react'
import { FileText, Loader2, X } from 'lucide-react'
import { cx, fmt } from '../lib/format'
import type { Rollup } from './rollup'
import type { PdfOptions } from './pdf'

/** Choose what goes into the PDF: which PCs, a zoomed or statewide map, and the mandal / village tables. */
export function PdfDialog({ roll, busy, onClose, onDownload }: { roll: Rollup; busy: boolean; onClose: () => void; onDownload: (o: PdfOptions) => void }) {
  const worked = useMemo(() => roll.pcs.filter((p) => p.t.villages > 0), [roll])
  const [pcIds, setPcIds] = useState<Set<string>>(() => new Set(worked.map((p) => p.pc.id)))
  const [map, setMap] = useState<PdfOptions['map']>('focus')
  const [pcPages, setPcPages] = useState(true)
  const [mandals, setMandals] = useState(true)
  const [villages, setVillages] = useState(false)
  const chosen = worked.filter((p) => pcIds.has(p.pc.id))
  const nVillages = chosen.reduce((s, p) => s + p.t.villages, 0)
  const flip = (id: string) => setPcIds((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const chk = (label: string, on: boolean, set: (v: boolean) => void, note?: string, testid?: string) => (
    <label className="flex items-start gap-2 py-1">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="mt-0.5 accent-[#d6a93b]" data-testid={testid} />
      <span>{label}{note ? <span className="block text-[11px] text-ink-500">{note}</span> : null}</span>
    </label>
  )
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-[560px] flex-col rounded-2xl bg-white text-[12.5px] text-ink-800 shadow-lift" onClick={(e) => e.stopPropagation()} data-testid="pdf-dialog">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <p className="font-display text-[16px] font-extrabold text-ink-950">Download PDF</p>
          <button onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">PCs to include</p>
              <div className="flex gap-2 text-[11px] font-semibold">
                <button onClick={() => setPcIds(new Set(worked.map((p) => p.pc.id)))} className="text-ink-700 underline">All</button>
                <button onClick={() => setPcIds(new Set())} className="text-ink-700 underline">None</button>
              </div>
            </div>
            <div className="mt-1 grid max-h-[190px] grid-cols-1 gap-x-3 overflow-y-auto rounded-lg bg-ink-50 p-2 sm:grid-cols-2">
              {worked.map((p) => (
                <label key={p.pc.id} className="flex items-center gap-2 py-0.5">
                  <input type="checkbox" checked={pcIds.has(p.pc.id)} onChange={() => flip(p.pc.id)} className="accent-[#d6a93b]" />
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: p.pc.color }} />
                  <span className="truncate">{p.no}. {p.pc.name} <span className="text-ink-500">({p.acs.length} ACs)</span></span>
                </label>
              ))}
              {!worked.length ? <p className="text-ink-500">No PC has any area yet.</p> : null}
            </div>
            {worked.length < roll.pcs.length ? <p className="mt-1 text-[11px] text-ink-500">PCs with no areas painted yet are left out.</p> : null}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Map</p>
            <div className="mt-1 flex gap-1 rounded-lg bg-ink-100 p-0.5">
              {([['focus', 'Zoom to these PCs, with mandals'], ['state', 'Whole Telangana']] as const).map(([v, l]) => (
                <button key={v} onClick={() => setMap(v)} className={cx('flex-1 rounded-md py-1.5 text-[12px] font-bold', map === v ? 'bg-ink-900 text-white shadow' : 'text-ink-600 hover:bg-white')}>{l}</button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Pages</p>
            {chosen.length > 1 ? chk('A page for each PC', pcPages, setPcPages, 'Its own zoomed map with mandal borders and names, and its ACs.') : null}
            {chk('Mandal table', mandals, setMandals, 'Every mandal (whole or part) inside each AC, with population, SC, ST and Muslim.', 'pdf-mandals')}
            {chk('Village table', villages, setVillages, `Every village and urban area inside each AC: ${fmt(nVillages)} rows, about ${fmt(Math.ceil(nVillages / 32))} pages.`, 'pdf-villages')}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-ink-100 px-4 py-3">
          <p className="text-[11px] text-ink-500">{chosen.length} PCs, {chosen.reduce((s, p) => s + p.acs.length, 0)} ACs</p>
          <button
            disabled={!chosen.length || busy}
            onClick={() => onDownload({ pcIds: chosen.map((p) => p.pc.id), map, pcPages, mandals, villages })}
            className="flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-[12.5px] font-bold text-ink-950 hover:bg-gold-400 disabled:opacity-40"
            data-testid="pdf-go"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}Download PDF
          </button>
        </div>
      </div>
    </div>
  )
}
