import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { Loader2 } from 'lucide-react'
import { useKept } from '../lib/keep'
import { useName } from '../theme/i18n'
import { cx, fmt } from '../lib/format'

/**
 * "One seat across the 10 models": pick one Assembly seat (or "the seat that contains mandal X") and see its 10 ADBM
 * versions side by side, in the same frame and scale. Ported from the standalone Telugu page's tab "ఒక సీటు: పది
 * కూర్పుల్లో" (mapping-models aa7f9f1). Data: public/models/adbm-one-seat.json, built by scripts/models.mjs.
 */
type Seat = { d: string; no: number; name: string; mandals: string[]; p: number; scp: number; stp: number; dev: number; area: number; pp: number; res: string; path: string }
type Model = { code: string; share: number; seats: Seat[] }
export type OneSeatData = {
  W: number; H: number; ts: string; dists: Record<string, string>; dcol: Record<string, string>
  nb: { n: string; path: string; c: [number, number] }[]; states: { c: [number, number] }[]
  units: { n: string; d: string; path: string; c: [number, number] }[]; models: Model[]
}

let cache: Promise<OneSeatData> | null = null
const load = () => (cache ??= fetch(`${import.meta.env.BASE_URL}models/adbm-one-seat.json`).then((r) => { if (!r.ok) throw new Error(`adbm-one-seat.json: ${r.status}`); return r.json() as Promise<OneSeatData> }))

const DISTS = ['Adilabad', 'Asifabad', 'Mancherial', 'Nirmal']
const DS: Record<string, string> = { Adilabad: 'ADI', Asifabad: 'ASI', Mancherial: 'MAN', Nirmal: 'NIR' }
/** a mandal that is always inside the seat of that name, used when a model names the seat differently */
const ANCH: Record<string, string> = { Adilabad: 'Adilabad Urban', 'Adilabad Rural': 'Adilabad Rural', Mavala: 'Mavala', Boath: 'Boath', Utnoor: 'Utnur', Asifabad: 'Asifabad', Kagaznagar: 'Kagaznagar', Sirpur: 'Sirpur T', Bellampalli: 'Bellampalle', Chennur: 'Chennur', Luxettipet: 'Luxettipet', Mancherial: 'Mancherial', Bhainsa: 'Bhainsa', Khanapur: 'Khanapur', Mudhole: 'Mudhole', Nirmal: 'Nirmal', Sarangapur: 'Sarangapur' }
/** Adilabad Rural / Mavala and Bhainsa / Sarangapur are one seat whose name changes with the model */
const MERGE: Record<string, string> = { 'Adilabad Rural': 'Adilabad', Mavala: 'Adilabad', Bhainsa: 'Nirmal', Sarangapur: 'Nirmal' }
const REST: Record<string, [string, string[]]> = { Adilabad: ['Adilabad Rural / Mavala seat', ['Adilabad Rural', 'Mavala']], Nirmal: ['Bhainsa / Sarangapur seat', ['Bhainsa', 'Sarangapur']] }
const NM = (n: string) => ({ Nirmal: 'Nirmal Town', Kaddampeddur: 'Kaddam' } as Record<string, string>)[n] ?? n
const RL = (r: string) => ({ SC: 'SC', ST: 'ST', 'ST?': 'ST likely', GEN: 'General', 'GEN?': 'General' } as Record<string, string>)[r] ?? r
const RC: Record<string, string> = { SC: '#c62828', ST: '#1565c0', 'ST?': '#1565c0' }
const FILL: Record<string, string> = { SC: '#fecaca', ST: '#bfdbfe', 'ST?': '#bfdbfe' }
const LET = 'ABCDEFGHIJ'
const code = (s: Seat) => `${DS[s.d]}-${s.no}`
const f1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1)
const f2 = (n: number) => (Math.round(n * 100) / 100).toFixed(2)

type Box = [number, number, number, number]
const boxes = new Map<string, Box>()
function bb(p: string): Box {
  let b = boxes.get(p)
  if (b) return b
  const n = p.match(/-?\d+(\.\d+)?/g)!.map(Number)
  b = [1e9, 1e9, -1e9, -1e9]
  for (let i = 0; i < n.length; i += 2) { b[0] = Math.min(b[0], n[i]); b[1] = Math.min(b[1], n[i + 1]); b[2] = Math.max(b[2], n[i]); b[3] = Math.max(b[3], n[i + 1]) }
  boxes.set(p, b)
  return b
}

type Version = { m: Model; s: Seat; note: string }
function versions(A: OneSeatData, sel: string): Version[] {
  const i = sel.indexOf(':'), kind = sel.slice(0, i), key = sel.slice(i + 1)
  return A.models.map((m) => {
    let s: Seat | undefined, note = ''
    if (kind === 'seat') {
      s = m.seats.find((x) => x.name === key)
      if (!s) { s = m.seats.find((x) => x.mandals.includes(ANCH[key])); if (s) note = `Named "${s.name}" in this model (the seat with ${NM(ANCH[key])} mandal)` }
    } else if (kind === 'rest') s = m.seats.find((x) => REST[key][1].includes(x.name))
    else s = m.seats.find((x) => x.mandals.includes(key))
    return { m, s: s!, note }
  }).filter((v) => v.s)
}

export default function OneSeat() {
  const [A, setA] = useState<OneSeatData | null>(null)
  const [err, setErr] = useState('')
  const [sel, setSel] = useKept('models.oneSeat', 'seat:Boath')
  const name = useName()
  useEffect(() => { load().then(setA, (e) => setErr(String(e))) }, [])

  const seatOpts = useMemo(() => {
    if (!A) return []
    const seen = new Set<string>(), out: { d: string; key: string; lab: string }[] = []
    for (const d of DISTS) for (const m of A.models) for (const s of m.seats) if (s.d === d) {
      const key = MERGE[s.name] ? `rest:${d}` : `seat:${s.name}`
      if (!seen.has(key)) { seen.add(key); out.push({ d, key, lab: MERGE[s.name] ? REST[d][0] : name(s.name) }) }
    }
    return out
  }, [A, name])

  const V = useMemo(() => (A ? versions(A, sel) : []), [A, sel])
  const view = useMemo(() => {
    if (!A || !V.length) return null
    const keys = V.map((x) => [...x.s.mandals].sort().join('|'))
    const kinds: { k: string; idx: number[]; share: number }[] = []
    keys.forEach((k, i) => { let g = kinds.find((x) => x.k === k); if (!g) kinds.push((g = { k, idx: [], share: 0 })); g.idx.push(i); g.share += V[i].m.share })
    // one frame for all 10 panels: the union of every version, padded
    let b: Box = [1e9, 1e9, -1e9, -1e9]
    V.forEach((x) => { const q = bb(x.s.path); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] })
    const pd = Math.max(b[2] - b[0], b[3] - b[1]) * 0.12
    b = [b[0] - pd, b[1] - pd, b[2] + pd, b[3] + pd]
    let w = b[2] - b[0]
    const h = b[3] - b[1]
    if (w < h * 1.15) { const e = (h * 1.15 - w) / 2; b[0] -= e; b[2] += e; w = h * 1.15 }
    const cnt = new Map<string, number>()
    V.forEach((x) => x.s.mandals.forEach((n) => cnt.set(n, (cnt.get(n) ?? 0) + 1)))
    const ms = [...cnt].sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0]))
    return { kinds, b, w, h, ms }
  }, [A, V])

  // label sizes are in screen pixels, so measure one panel
  const grid = useRef<HTMLDivElement>(null)
  const [px, setPx] = useState(300)
  useLayoutEffect(() => {
    const el = grid.current
    if (!el) return
    const f = () => { const s = el.querySelector('svg'); if (s?.clientWidth) setPx(s.clientWidth) }
    f()
    const ro = new ResizeObserver(f)
    ro.observe(el)
    return () => ro.disconnect()
  }, [view])

  if (err) return <div className="rounded-2xl bg-white p-4 text-[12px] text-rose-700 ring-1 ring-ink-100">One-seat comparison could not load: {err}</div>
  if (!A || !view) return <div className="grid h-40 place-items-center rounded-2xl bg-white ring-1 ring-ink-100"><Loader2 className="h-5 w-5 animate-spin text-ink-500" /></div>

  const title = sel.startsWith('seat:') ? `${name(sel.slice(5))} seat` : sel.startsWith('rest:') ? REST[sel.slice(5)][0] : `Seat containing ${NM(sel.slice(7))} mandal`
  const k = view.w / px
  const baseSet = new Set(V[view.kinds[0].idx[0]].s.mandals)

  return (
    <div className="space-y-3" data-testid="one-seat">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-100">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500">Erstwhile Adilabad · ADBM-01 to ADBM-10</p>
        <h2 className="font-display text-[18px] font-extrabold leading-tight">One Assembly seat across the 10 models</h2>
        <p className="mt-1 max-w-[900px] text-[12px] text-ink-600">Pick a seat. Its 10 versions are drawn in the same frame and at the same scale, so shape and size can be compared directly. Adilabad Rural / Mavala and Bhainsa / Sarangapur are one seat whose name changes with the model, so each is one choice. Pick "Seat containing a mandal" to see which seat that mandal falls in under each model.</p>
        <label className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] font-semibold">Seat
          <select value={sel} onChange={(e) => setSel(e.target.value)} className="max-w-full rounded-lg bg-ink-50 px-2 py-1.5 text-[13px] font-semibold text-ink-900 ring-1 ring-ink-200" data-testid="one-seat-pick">
            <optgroup label="By seat name">{seatOpts.map((x) => <option key={x.key} value={x.key}>{x.lab} ({name(x.d)})</option>)}</optgroup>
            <optgroup label="Seat containing a mandal">{A.units.map((u) => u.n).sort().map((n) => <option key={n} value={`mandal:${n}`}>{NM(n)}</option>)}</optgroup>
          </select>
        </label>
        <h3 className="mt-3 font-display text-[15px] font-extrabold">{title}: formed in <b className="text-gold-700">{view.kinds.length}</b> different way{view.kinds.length === 1 ? '' : 's'} across the 10 models</h3>
        <p className="mb-2 mt-0.5 text-[11.5px] text-ink-500">How many of the 10 models put each mandal in this seat:</p>
        <div className="grid max-w-[720px] gap-1">
          {view.ms.map(([n, c]) => (
            <div key={n} className="grid grid-cols-[150px_minmax(0,1fr)_42px] items-center gap-2 text-[12px]">
              <span className="truncate">{NM(n)}</span>
              <span className="h-3 overflow-hidden rounded-full bg-ink-100"><i className="block h-full rounded-full" style={{ width: `${c * 10}%`, background: c === 10 ? '#15803d' : '#ea6a0c' }} /></span>
              <em className="text-right not-italic tabular-nums text-ink-600">{c}/10</em>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-ink-500"><b style={{ color: '#15803d' }}>Green</b> = in this seat in all 10 models (stable). <b style={{ color: '#ea6a0c' }}>Orange</b> = only in some models (moves).</p>
      </div>

      <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
        <div ref={grid} className="grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]" data-testid="one-seat-grid">
          {V.map((x, i) => {
            const g = view.kinds.findIndex((q) => q.idx.includes(i)), s = x.s
            return (
              <figure key={x.m.code} className="m-0 rounded-xl p-2 ring-1 ring-ink-200">
                <figcaption className="mb-1 text-[12.5px] leading-snug">
                  <b>{x.m.code}</b> <span className="text-ink-500">({f1(x.m.share)}%)</span> · type {LET[g]}<br />
                  <b style={{ color: RC[s.res] }}>{RL(s.res)}</b> · {code(s)} {name(s.name)}
                </figcaption>
                <Panel A={A} v={x} b={view.b} w={view.w} h={view.h} k={k} name={name} />
                <p className="mt-1 text-[11.5px] leading-snug">Population <b>{fmt(s.p)}</b> ({s.dev > 0 ? '+' : ''}{f1(s.dev)}%) · SC {f2(s.scp)}% · ST {f2(s.stp)}%<br />Area {fmt(s.area)} km² · shape {f2(s.pp)}
                  {x.note ? <><br /><span className="text-ink-500">{x.note}</span></> : null}</p>
              </figure>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-600">
          {[['#fed7aa', 'Picked seat (general)'], ['#fecaca', 'If SC'], ['#bfdbfe', 'If ST'], ['#ececec', 'Neighbouring districts']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><i className="inline-block h-3 w-4 rounded-sm ring-1 ring-ink-300" style={{ background: c }} />{l}</span>)}
          {[['3px solid #111', 'This seat\'s boundary'], ['2px dashed #777', 'Other seats in the district'], ['2px solid #1d4ed8', 'Mandal boundary'], ...DISTS.map((d) => [`4px solid ${A.dcol[d]}`, `${name(d)} district`])].map(([bd, l]) => <span key={l} className="flex items-center gap-1.5"><i className="inline-block w-5" style={{ borderTop: bd }} />{l}</span>)}
        </div>
        <p className="mt-2 text-[11.5px] text-ink-500"><b>Shape</b> = how round the seat is (1 = a circle; above 0.3 is good, below 0.2 is long or twisted). Worked out as 4 × π × area ÷ perimeter². The % next to population is the difference from the district average. Census 2011, the models' own figures.</p>
      </div>

      <div className="rounded-2xl bg-white p-3 ring-1 ring-ink-100">
        <h3 className="font-display text-[15px] font-extrabold">Types compared</h3>
        <p className="mb-2 text-[11.5px] text-ink-500">Models that give the seat the same mandals are grouped as one type. Mandals that are new compared with type A are in <b className="text-rose-700">bold red</b>.</p>
        <div className="overflow-auto">
          <table className="w-full min-w-[760px] text-[12px]" data-testid="one-seat-types">
            <thead className="bg-ink-950 text-white"><tr>{['Type', 'Models', 'Likelihood (combined)', 'Population', 'Reserved', 'SC / ST', 'Mandals'].map((t) => <th key={t} className="px-2 py-1.5 text-left font-bold">{t}</th>)}</tr></thead>
            <tbody>{view.kinds.map((q, j) => {
              const s = V[q.idx[0]].s
              return (
                <tr key={q.k} className="border-b border-ink-100 align-top">
                  <td className="px-2 py-1 font-bold">Type {LET[j]}</td>
                  <td className="px-2 py-1">{q.idx.map((i) => V[i].m.code).join(', ')}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{f1(q.share)}%</td>
                  <td className="px-2 py-1 text-right tabular-nums">{fmt(s.p)}</td>
                  <td className="px-2 py-1 font-bold" style={{ color: RC[s.res] }}>{RL(s.res)}</td>
                  <td className="px-2 py-1 text-right tabular-nums">{f2(s.scp)}% / {f2(s.stp)}%</td>
                  <td className="px-2 py-1 text-[11.5px]">{s.mandals.map((n, i) => <span key={n}>{i ? ', ' : ''}<span className={cx(j && !baseSet.has(n) ? 'font-bold text-rose-700' : '')}>{NM(n)}</span></span>)}</td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function compass(x: number, y: number, R: number) {
  const parts: ReactElement[] = [<circle key="c" r={R * 1.45} fill="#fff" fillOpacity={0.85} stroke="#999" strokeWidth={R * 0.07} />]
  ;['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((lab, i) => {
    const a = Math.PI / 2 - (i * Math.PI) / 4, L = (i % 2 ? 0.62 : 1) * R, dx = Math.cos(a), dy = -Math.sin(a), px = -dy * R * 0.12, py = dx * R * 0.12, col = lab === 'N' ? '#c00' : '#333'
    const t = i % 2 ? R * 0.86 : R * 1.22
    parts.push(<path key={`a${i}`} d={`M0,0L${L * dx},${L * dy}L${px},${py}Z`} fill={col} />,
      <path key={`b${i}`} d={`M0,0L${L * dx},${L * dy}L${-px},${-py}Z`} fill={lab === 'N' ? '#f88' : '#fff'} stroke={col} strokeWidth={R * 0.05} />,
      <text key={`t${i}`} x={t * dx} y={t * dy} textAnchor="middle" dominantBaseline="central" fontSize={i % 2 ? R * 0.24 : R * 0.34} fontWeight={700} fill={col} fontFamily="sans-serif">{lab}</text>)
  })
  parts.push(<circle key="d" r={R * 0.08} fill="#333" />)
  return <g transform={`translate(${x},${y})`} pointerEvents="none">{parts}</g>
}

const NS = { vectorEffect: 'non-scaling-stroke' as const }
function Panel({ A, v, b, w, h, k, name }: { A: OneSeatData; v: Version; b: Box; w: number; h: number; k: number; name: (n: string) => string }) {
  const { m, s } = v
  const inS = new Set(s.mandals)
  const inv = (p: string) => { const q = bb(p); return q[2] > b[0] && q[0] < b[0] + w && q[3] > b[1] && q[1] < b[1] + h }
  const vis = (c: [number, number]) => c[0] > b[0] + w * 0.04 && c[0] < b[0] + w * 0.96 && c[1] > b[1] + h * 0.05 && c[1] < b[1] + h * 0.95
  const units = A.units.filter((u) => inv(u.path))
  const lab = { textAnchor: 'middle' as const, dominantBaseline: 'central' as const, paintOrder: 'stroke' as const, stroke: '#fff', strokeWidth: 3 * k, fontFamily: 'sans-serif', pointerEvents: 'none' as const }
  return (
    <svg viewBox={`${b[0]} ${b[1]} ${w} ${h}`} role="img" aria-label={`${m.code}: ${s.name}`} className="block h-auto w-full rounded-lg ring-1 ring-ink-200" style={{ background: '#fff' }}>
      <rect x={b[0]} y={b[1]} width={w} height={h} fill="#fff" />
      {A.nb.filter((n) => inv(n.path)).map((n) => <path key={`nb${n.n}`} d={n.path} fill="#ececec" stroke="#aaa" strokeWidth={1} {...NS} />)}
      {units.map((u) => <path key={`f${u.n}`} d={u.path} fill={inS.has(u.n) ? FILL[s.res] ?? '#fed7aa' : u.d === s.d ? '#fff' : '#f3f3f3'} />)}
      {m.seats.filter((t) => t !== s && t.d === s.d && inv(t.path)).map((t) => <path key={`s${t.no}`} d={t.path} fill="none" stroke="#777" strokeWidth={1.6} strokeDasharray="5 3" {...NS} />)}
      {units.map((u) => <path key={`l${u.n}`} d={u.path} fill="none" stroke="#1d4ed8" strokeWidth={inS.has(u.n) ? 1.3 : 0.8} strokeOpacity={inS.has(u.n) ? 1 : 0.6} {...NS} />)}
      {Object.entries(A.dists).map(([d, p]) => <path key={`d${d}`} d={p} fill="none" stroke={A.dcol[d]} strokeWidth={3} strokeOpacity={0.85} {...NS} />)}
      <path d={A.ts} fill="none" stroke="#666" strokeWidth={2} strokeDasharray="6 4" {...NS} />
      <path d={s.path} fill="none" stroke="#111" strokeWidth={3} {...NS} />
      {A.nb.filter((n) => vis(n.c)).map((n) => <text key={`nt${n.n}`} x={n.c[0]} y={n.c[1]} fontSize={9 * k} fill="#888" fontStyle="italic" {...lab}>{name(n.n)} (district)</text>)}
      {A.states.filter((st) => vis(st.c)).map((st, i) => <text key={`st${i}`} x={st.c[0]} y={st.c[1]} fontSize={10 * k} fill="#999" fontWeight={700} letterSpacing={2 * k} {...lab}>MAHARASHTRA</text>)}
      {units.filter((u) => vis(u.c) && (inS.has(u.n) || u.d === s.d)).map((u) => {
        const me = inS.has(u.n)
        return <text key={`t${u.n}`} x={u.c[0]} y={u.c[1]} fontSize={(me ? 10 : 8.5) * k} fill={me ? '#111' : '#555'} fontWeight={me ? 700 : 400} {...lab}>{NM(u.n)}</text>
      })}
      {compass(b[0] + w - 26 * k, b[1] + 26 * k, 15 * k)}
    </svg>
  )
}
