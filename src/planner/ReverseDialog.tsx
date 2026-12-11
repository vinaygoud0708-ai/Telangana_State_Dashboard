import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Download, FileSearch, HelpCircle, Loader2, MapPin, Search, Upload, X } from 'lucide-react'
import { cx, fmt, pct } from '../lib/format'
import { villageById } from '../lib/data'
import type { Plan } from './model'
import { acList } from './model'
import type { Candidate, Mode, Row, Target } from './reverse'
import { KIND_LABEL, lookup, matchLines, rowVillages, textLines } from './reverse'
import { muslimShown, totals } from './rollup'
import { CoverageBadge } from './TotalsTable'

export type ApplyTarget = { mode: 'new-pc' } | { mode: 'new-ac'; pcId: string } | { mode: 'ac'; acId: string }

const STATUS: Record<Row['status'], { label: string; cls: string }> = {
  matched: { label: 'Matched', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  ambiguous: { label: 'Check', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  notfound: { label: 'Not found', cls: 'bg-rose-50 text-rose-800 ring-rose-200' },
  skipped: { label: 'Skipped', cls: 'bg-ink-50 text-ink-500 ring-ink-200' },
}

/**
 * "Reverse mapping": upload a list (Excel, CSV, PDF or a photo) or paste one; every name is matched to a district,
 * mandal, town or village; the person checks the doubtful ones; the result becomes an AC on the map.
 */
export function ReverseDialog({ plan, onClose, onApply }: { plan: Plan; onClose: () => void; onApply: (ids: string[], name: string, to: ApplyTarget) => void }) {
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [fileName, setFileName] = useState('')
  const [telugu, setTelugu] = useState(false)
  const [mode, setMode] = useState<Mode>('auto')
  const [paste, setPaste] = useState('')
  const [filter, setFilter] = useState<Row['status'] | 'all'>('all')
  const [name, setName] = useState('')
  const acs = acList(plan)
  const [to, setTo] = useState<string>(plan.pcs.length ? `new-ac:${plan.pcs[0].id}` : 'new-pc')
  const lastLines = useRef<ReturnType<typeof textLines>>([])
  const input = useRef<HTMLInputElement>(null)

  const run = (lines: ReturnType<typeof textLines>, label: string, m = mode) => {
    lastLines.current = lines
    const r = matchLines(lines, m)
    setRows(r)
    setFileName(label)
    if (!name) setName(label.replace(/\.[a-z0-9]+$/i, '').slice(0, 40))
    setFilter(r.some((x) => x.status === 'ambiguous' || x.status === 'notfound') ? 'all' : 'all')
    if (!r.length) setErr('No names were found in that file.')
  }
  const onFile = async (f: File) => {
    setErr(''); setBusy('Reading…')
    try {
      const { readUpload } = await import('./ingest')
      const lines = await readUpload(f, { telugu }, setBusy)
      run(lines, f.name)
    } catch (e) {
      setErr(`Could not read ${f.name}: ${e instanceof Error ? e.message : e}`)
    } finally { setBusy('') }
  }
  const pick = (i: number, t: Target | null) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, pick: t, status: t ? 'matched' : r.status === 'matched' || r.status === 'ambiguous' ? 'notfound' : r.status, note: t ? 'chosen by you' : r.note } : r)))

  const counts = useMemo(() => {
    const c = { matched: 0, ambiguous: 0, notfound: 0, skipped: 0 }
    for (const r of rows) c[r.status]++
    return c
  }, [rows])
  const ids = useMemo(() => rowVillages(rows.filter((r) => r.status === 'matched')), [rows])
  const t = useMemo(() => totals(ids.map((id) => villageById.get(id)!).filter(Boolean), null), [ids])
  const ms = muslimShown(t.muslim, plan.showEstimates)
  const elsewhere = ids.filter((id) => plan.assign[id] && !(to.startsWith('ac:') && plan.assign[id] === to.slice(3))).length
  const shown = rows.map((r, i) => [r, i] as const).filter(([r]) => filter === 'all' || r.status === filter)

  const apply = () => {
    const target: ApplyTarget = to === 'new-pc' ? { mode: 'new-pc' } : to.startsWith('new-ac:') ? { mode: 'new-ac', pcId: to.slice(7) } : { mode: 'ac', acId: to.slice(3) }
    onApply(ids, name.trim() || 'Mapped list', target)
  }
  const report = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`
    const lines = [['#', 'Name in file', 'Status', 'Matched to', 'Type', 'Where', 'Areas', 'Population', 'Note'].join(',')]
    for (const r of rows) {
      const pop = r.pick ? r.pick.ids.reduce((s, id) => s + (villageById.get(id)?.population ?? 0), 0) : 0
      lines.push([r.n, esc(r.text), STATUS[r.status].label, esc(r.pick?.name ?? ''), r.pick ? KIND_LABEL[r.pick.kind] : '', esc(r.pick?.sub ?? ''), r.pick?.ids.length ?? '', r.pick ? pop : '', esc(r.note)].join(','))
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([`﻿${lines.join('\n')}`], { type: 'text/csv' }))
    a.download = `${(name || 'mapping').replace(/[^\w-]+/g, '_')}-match-report.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/55 p-3" onClick={onClose}>
      <div className="flex h-[92vh] w-full max-w-[1180px] flex-col overflow-hidden rounded-2xl bg-white text-[12.5px] text-ink-800 shadow-lift" onClick={(e) => e.stopPropagation()} data-testid="reverse-dialog">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
          <div>
            <p className="font-display text-[17px] font-extrabold text-ink-950">Reverse mapping: from a list to the map</p>
            <p className="text-[11.5px] text-ink-500">Upload an Excel, CSV, PDF or a photo (JPG / PNG) of a list of mandals or villages, or paste the list. Files are read in your browser and never uploaded anywhere.</p>
          </div>
          <button onClick={onClose} className="rounded p-1 text-ink-500 hover:bg-ink-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* input */}
          <div className="space-y-3 overflow-y-auto border-b border-ink-100 p-4 lg:border-b-0 lg:border-r">
            <button
              onClick={() => input.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
              disabled={!!busy}
              className="flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed border-ink-200 bg-ink-50 px-3 py-5 text-center hover:border-gold-500 hover:bg-amber-50/40"
              data-testid="reverse-upload"
            >
              {busy ? <Loader2 className="h-6 w-6 animate-spin text-ink-500" /> : <Upload className="h-6 w-6 text-ink-500" />}
              <span className="font-bold text-ink-900">{busy || 'Upload a file'}</span>
              <span className="text-[11px] text-ink-500">Excel (.xlsx, .xls), CSV, PDF, JPG or PNG. You can also drop it here.</span>
            </button>
            <input ref={input} type="file" className="hidden" accept=".xlsx,.xls,.xlsm,.ods,.csv,.txt,.pdf,image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} data-testid="reverse-file" />
            <label className="flex items-start gap-2"><input type="checkbox" checked={telugu} onChange={(e) => setTelugu(e.target.checked)} className="mt-0.5 accent-[#d6a93b]" /><span>The photo or scanned PDF is in Telugu<span className="block text-[11px] text-ink-500">Reads Telugu letters too (a little slower).</span></span></label>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Names in the list are</p>
              <div className="mt-1 flex gap-1 rounded-lg bg-ink-100 p-0.5">
                {([['auto', 'Work it out'], ['village', 'Villages'], ['mandal', 'Mandals']] as const).map(([v, l]) => (
                  <button key={v} onClick={() => { setMode(v); if (lastLines.current.length) setRows(matchLines(lastLines.current, v)) }} className={cx('flex-1 rounded-md py-1 text-[11.5px] font-bold', mode === v ? 'bg-ink-900 text-white shadow' : 'text-ink-600 hover:bg-white')}>{l}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">Or paste the list</p>
              <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={7} placeholder={'One name per line, or separated by commas.\nExample:\nNirmal District: Soan Mandal, Laxmanchanda Mandal\nDilawarpur Mandal (Part): Dilawarpur, Banaspalle'} className="mt-1 w-full rounded-lg border border-ink-200 p-2 text-[12px] focus:border-gold-500 focus:outline-none" data-testid="reverse-paste" />
              <button onClick={() => { setErr(''); run(textLines(paste), 'Pasted list') }} disabled={!paste.trim()} className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-900 py-2 text-[12px] font-bold text-white hover:bg-ink-800 disabled:opacity-40" data-testid="reverse-match"><FileSearch className="h-4 w-4" />Match these names</button>
            </div>
            <div className="rounded-lg bg-ink-50 p-2.5 text-[11px] leading-[1.45] text-ink-600">
              <p className="font-bold text-ink-800">Tips for the best match</p>
              <p>Write "Mandal" after mandal names, and "District" after district names. Villages listed after "X Mandal (Part):" are looked for inside that mandal. A 6-digit Census village code is matched exactly. In Excel, column headings such as District, Mandal and Village are used.</p>
            </div>
          </div>
          {/* results */}
          <div className="flex min-h-0 flex-col">
            {err ? <p className="m-3 mb-0 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-rose-800 ring-1 ring-rose-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{err}</p> : null}
            {rows.length ? (
              <>
                <div className="flex flex-wrap items-center gap-1.5 border-b border-ink-100 px-3 py-2">
                  <span className="mr-1 truncate font-bold text-ink-900" title={fileName}>{fileName}</span>
                  {(['all', 'matched', 'ambiguous', 'notfound', 'skipped'] as const).map((k) => (
                    <button key={k} onClick={() => setFilter(k)} className={cx('rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ring-1', filter === k ? 'bg-ink-900 text-white ring-ink-900' : k === 'all' ? 'bg-white text-ink-700 ring-ink-200' : STATUS[k].cls)} data-testid={`reverse-filter-${k}`}>
                      {k === 'all' ? `All ${rows.length}` : `${STATUS[k].label} ${counts[k]}`}
                    </button>
                  ))}
                  <button onClick={report} className="ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-semibold text-ink-700 ring-1 ring-ink-200 hover:bg-ink-50"><Download className="h-3.5 w-3.5" />Match report (CSV)</button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <table className="w-full text-[12px]">
                    <thead className="sticky top-0 z-10 bg-ink-50 text-left text-[10.5px] uppercase tracking-wider text-ink-500">
                      <tr><th className="px-3 py-1.5">#</th><th className="px-2 py-1.5">In your list</th><th className="px-2 py-1.5">Matched to</th><th className="px-2 py-1.5">Status</th></tr>
                    </thead>
                    <tbody>
                      {shown.map(([r, i]) => <ResultRow key={i} r={r} onPick={(t) => pick(i, t)} />)}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="grid flex-1 place-items-center p-8 text-center text-ink-500">
                <div><MapPin className="mx-auto mb-2 h-8 w-8" /><p>Upload a file or paste a list to see the matches here.</p></div>
              </div>
            )}
            {/* result and apply */}
            <div className="border-t border-ink-100 bg-ink-50/60 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                <span><b className="text-ink-950">{fmt(ids.length)}</b> villages and urban areas</span>
                <span>Population <b className="text-ink-950">{fmt(t.population)}</b></span>
                <span>SC <b className="text-ink-950">{fmt(t.sc)}</b> ({pct(t.scPct)})</span>
                <span>ST <b className="text-ink-950">{fmt(t.st)}</b> ({pct(t.stPct)})</span>
                <span className="flex items-center gap-1">Muslim <b className="text-ink-950">{ms.value === null ? '—' : fmt(ms.value)}</b> ({pct(ms.pct(t.population))}) {ids.length ? <CoverageBadge c={t.population ? ms.status : 'unavailable'} title={t.muslim.reason} /> : null}</span>
                {counts.ambiguous + counts.notfound ? <span className="text-amber-700">{counts.ambiguous + counts.notfound} names still need you (they are left out)</span> : null}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name for the AC" className="w-[200px] rounded-lg border border-ink-200 px-2 py-1.5 text-[12px]" aria-label="AC name" data-testid="reverse-name" />
                <select value={to} onChange={(e) => setTo(e.target.value)} className="max-w-[300px] rounded-lg border border-ink-200 px-2 py-1.5 text-[12px]" aria-label="Where to put it">
                  <option value="new-pc">As a new AC in a new PC</option>
                  {plan.pcs.length ? <optgroup label="As a new AC in PC">{plan.pcs.map((p, i) => <option key={p.id} value={`new-ac:${p.id}`}>New AC in {i + 1}. {p.name}</option>)}</optgroup> : null}
                  {acs.length ? <optgroup label="Add to an existing AC">{acs.map((a) => <option key={a.ac.id} value={`ac:${a.ac.id}`}>{a.no}. {a.ac.name} ({a.pc.name})</option>)}</optgroup> : null}
                </select>
                {elsewhere ? <span className="text-[11px] text-amber-700">{fmt(elsewhere)} of these areas are in another AC now and will move.</span> : null}
                <button onClick={apply} disabled={!ids.length} className="ml-auto flex items-center gap-1.5 rounded-lg bg-gold-500 px-3 py-2 text-[12.5px] font-bold text-ink-950 hover:bg-gold-400 disabled:opacity-40" data-testid="reverse-apply"><MapPin className="h-4 w-4" />Put on the map</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ResultRow({ r, onPick }: { r: Row; onPick: (t: Target | null) => void }) {
  const [q, setQ] = useState('')
  const found: Candidate[] = useMemo(() => (q.trim().length >= 2 ? lookup(q, 8) : []), [q])
  const opts = r.options.filter((o) => o.t.id !== r.pick?.id)
  const Icon = r.status === 'matched' ? CheckCircle2 : r.status === 'skipped' ? null : r.status === 'ambiguous' ? HelpCircle : AlertTriangle
  return (
    <tr className={cx('border-t border-ink-100 align-top', r.status === 'skipped' && 'text-ink-400')}>
      <td className="px-3 py-1.5 tabular-nums text-ink-400">{r.n}</td>
      <td className="px-2 py-1.5">
        <p className="font-semibold">{r.text}</p>
        {r.source && r.source !== r.text ? <p className="max-w-[260px] truncate text-[10.5px] text-ink-400" title={r.source}>{r.source}</p> : null}
      </td>
      <td className="px-2 py-1.5">
        {r.pick ? (
          <p><b className="text-ink-950">{r.pick.name}</b> <span className="rounded bg-ink-100 px-1 text-[10.5px] font-bold text-ink-600">{KIND_LABEL[r.pick.kind]}</span> <span className="text-[11px] text-ink-500">{r.pick.sub} · {fmt(r.pick.ids.length)} area{r.pick.ids.length === 1 ? '' : 's'}</span>
            {r.status !== 'skipped' ? <button onClick={() => onPick(null)} className="ml-1 text-[11px] text-ink-500 underline">remove</button> : null}
          </p>
        ) : r.status === 'skipped' ? <span className="text-[11px]">—</span> : <span className="text-[11px] text-rose-700">Not on the map yet</span>}
        {r.status !== 'skipped' && (r.status !== 'matched' || opts.length) ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {(r.status === 'matched' ? [] : opts).slice(0, 5).map((o) => (
              <button key={o.t.kind + o.t.id} onClick={() => onPick(o.t)} className="rounded-md bg-white px-1.5 py-0.5 text-[11px] ring-1 ring-ink-200 hover:bg-amber-50 hover:ring-gold-500" title={o.t.sub}>
                {o.t.name} <span className="text-ink-400">· {KIND_LABEL[o.t.kind]}, {o.t.sub.split(', ').slice(1).join(', ') || o.t.sub}</span>
              </button>
            ))}
          </div>
        ) : null}
        {r.status === 'notfound' || r.status === 'ambiguous' ? (
          <div className="relative mt-1 max-w-[360px]">
            <Search className="pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 text-ink-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by another spelling…" className="w-full rounded-md border border-ink-200 py-1 pl-6 pr-2 text-[11.5px]" />
            {found.length ? (
              <div className="absolute left-0 right-0 z-20 mt-0.5 max-h-[220px] overflow-y-auto rounded-md bg-white shadow-lift ring-1 ring-ink-200">
                {found.map((o) => (
                  <button key={o.t.kind + o.t.id} onClick={() => { onPick(o.t); setQ('') }} className="block w-full px-2 py-1 text-left text-[11.5px] hover:bg-amber-50">
                    <b>{o.t.name}</b> <span className="text-ink-500">{KIND_LABEL[o.t.kind]} · {o.t.sub}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </td>
      <td className="px-2 py-1.5">
        <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1', STATUS[r.status].cls)}>{Icon ? <Icon className="h-3 w-3" /> : null}{STATUS[r.status].label}</span>
        {r.note ? <p className="mt-0.5 text-[10.5px] text-ink-500">{r.note}</p> : null}
      </td>
    </tr>
  )
}
