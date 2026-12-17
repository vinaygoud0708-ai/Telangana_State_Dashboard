import type { ReactNode } from 'react'
import { RotateCcw, X } from 'lucide-react'
import { cx } from '../lib/format'
import type { Look } from './lod'
import { DEFAULT_LOOK, LEVEL_NAME, type Level } from './lod'

/** "Customize the map" panel shared by the Ready plans map and the Plan editor map. */
export function LookPanel({ look, onChange, onClose, extra, testid = 'look-panel', editor = false }: {
  look: Look; onChange: (l: Look) => void; onClose: () => void; extra?: ReactNode; testid?: string
  /** Plan editor: its colours are always the dark set and fill at least 0.88, so those controls are left out */
  editor?: boolean
}) {
  const set = (p: Partial<Look>) => onChange({ ...look, ...p })
  const box = (k: keyof Look, l: string) => (
    <label className="flex items-center gap-2"><input type="checkbox" checked={!!look[k]} onChange={(e) => set({ [k]: e.target.checked } as Partial<Look>)} data-testid={`look-${k}`} />{l}</label>
  )
  const size = (k: 'pcNameSize' | 'acNameSize') => (
    <label className="flex items-center gap-2">Text size
      <input type="range" min={0.7} max={1.8} step={0.1} value={look[k]} onChange={(e) => set({ [k]: +e.target.value } as Partial<Look>)} className="min-w-0 flex-1" data-testid={`look-${k}`} />
    </label>
  )
  const width = (k: 'pcWidth' | 'acWidth', max: number) => (
    <label className="flex items-center gap-2">Line thickness
      <input type="range" min={0.5} max={max} step={0.25} value={look[k]} onChange={(e) => set({ [k]: +e.target.value } as Partial<Look>)} className="min-w-0 flex-1" data-testid={`look-${k}`} />
    </label>
  )
  const seg = <T extends string>(value: T, opts: Array<[T, string]>, on: (v: T) => void, id: string) => (
    <div className="flex gap-0.5 rounded-lg bg-ink-100 p-0.5" data-testid={id}>
      {opts.map(([v, l]) => <button key={v} onClick={() => on(v)} className={cx('flex-1 rounded-md px-1 py-1 text-[11px] font-bold', value === v ? 'bg-ink-900 text-white' : 'text-ink-600 hover:bg-white')}>{l}</button>)}
    </div>
  )
  const head = (t: string) => <p className="pt-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-500">{t}</p>
  return (
    <div className="max-h-full w-[290px] space-y-1.5 overflow-y-auto rounded-xl bg-white p-3 text-[12px] shadow-lift ring-1 ring-ink-200" data-testid={testid}>
      <div className="flex items-center justify-between"><b className="text-[13px]">Customize the map</b><button onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button></div>
      {head('Map')}
      {box('byZoom', 'Clean map: show each level as you zoom in')}
      <p className="pl-6 text-[10.5px] text-ink-500">{(['state', 'ac', 'mandal', 'village'] as Level[]).map((l) => LEVEL_NAME[l]).join(' → ')}</p>
      {box('basemap', 'Background map')}
      {box('districts', 'District lines')}
      <label className="block">Fill strength<input type="range" min={editor ? 0.88 : 0.2} max={1} step={0.02} value={editor ? Math.max(look.fill, 0.88) : look.fill} onChange={(e) => set({ fill: +e.target.value })} className="w-full" data-testid="look-fill" /></label>
      {editor ? null : <div>Colours{seg(look.shade, [['light', 'Light'], ['medium', 'Medium'], ['dark', 'Dark']], (v) => set({ shade: v }), 'look-shade')}</div>}
      <div>When a PC is picked, other PCs{seg(look.others, [['hide', 'Hide'], ['fade', 'Fade'], ['show', 'Show']], (v) => set({ others: v }), 'look-others')}</div>
      {box('d3', '3D view (tilt and raised seats)')}
      {look.d3 ? <label className="flex items-center gap-2 pl-6">Height<input type="range" min={0} max={3} step={0.25} value={look.raise} onChange={(e) => set({ raise: +e.target.value })} className="min-w-0 flex-1" data-testid="look-raise" /></label> : null}

      {head('Parliament (PC)')}
      {box('pcNames', 'PC names (whole state view)')}
      {look.pcNames ? size('pcNameSize') : null}
      <div>Border colour{seg(look.pcBorder, [['own', "PC's own"], ['black', 'Black'], ['red', 'Red']], (v) => set({ pcBorder: v }), 'look-pcBorder')}</div>
      {width('pcWidth', 8)}

      {head('Assembly (AC)')}
      {box('acNames', 'AC names')}
      {look.acNames ? (
        <>
          <div>Name shows{seg(look.acNameStyle, [['both', 'No. + name'], ['name', 'Name'], ['num', 'Number']], (v) => set({ acNameStyle: v }), 'look-acNameStyle')}</div>
          {size('acNameSize')}
        </>
      ) : null}
      <div>AC colours{seg(look.acColors, [['own', 'Own colour'], ['shades', 'Shades of PC'], ['pc', 'Same as PC']], (v) => set({ acColors: v }), 'look-acColors')}</div>
      {editor ? null : <p className="text-[10.5px] text-ink-500">The whole-state map is coloured by PC. AC colours fill the map once you pick a PC or zoom in; AC name tags use them everywhere.</p>}
      <label className="flex items-center gap-2">Border colour<input type="color" value={look.acBorder} onChange={(e) => set({ acBorder: e.target.value })} className="h-6 w-9 cursor-pointer rounded border-0 bg-transparent p-0" data-testid="look-acBorder" /></label>
      {width('acWidth', 5)}

      {head('Mandals and villages (zoom in)')}
      {box('mandalLines', 'Mandal lines')}
      {box('mandalNames', 'Mandal names')}
      {box('villageLines', 'Village lines')}
      {box('villageNames', 'Village names')}
      {extra}
      <button onClick={() => onChange({ ...DEFAULT_LOOK })} className="mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold ring-1 ring-ink-200 hover:bg-ink-50" data-testid="look-reset"><RotateCcw className="h-3.5 w-3.5" />Default look</button>
    </div>
  )
}
