// Imported mapping models -> public/models/ (files the "Mapping models" page loads).
//
//   node scripts/models.mjs <path to imported-models>
//
// The source is the `imported-models/` folder on the `mapping-models` branch (hand-over from the separate
// analysis chat). Only its `_web-exports/` (plan GeoJSON + plans_catalog.json) and the seat-drawing tool's
// `adilabad-dashboard/data.json` are read. Numbers are copied as they are; nothing is recomputed here except
// label points, PC totals for the 14-seat Adilabad plans (sum of their seats) and the documented Naspur fix.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { topology } from 'topojson-server'

const here = path.dirname(fileURLToPath(import.meta.url))
const src = process.argv[2]
if (!src || !fs.existsSync(path.join(src, '_web-exports', 'plans_catalog.json'))) {
  console.error('usage: node scripts/models.mjs <imported-models folder>')
  process.exit(1)
}
const web = path.join(src, '_web-exports')
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const out = path.join(here, '..', 'public', 'models')
fs.mkdirSync(path.join(out, 'plans'), { recursive: true })
const cat = read(path.join(web, 'plans_catalog.json'))
// Telugu helper words inside unit names -> English (the page and its PDF are in English; place names unchanged)
const TE = [['నిర్మల్ రూరల్–సారంగాపూర్', 'Nirmal Rural–Sarangapur'], ['తూర్పు ముక్క', 'east piece'], ['గ్రామాలు', 'villages'], ['గ్రామం', 'village'],
  ['వార్డులు', 'wards'], ['బయట', 'outside'], ['భాగం', 'part'], ['తప్ప', 'except'], ['మిగతా', 'rest'], ['తూర్పు', 'east']]
const en = (x) => { let t = String(x); for (const [a, b] of TE) t = t.split(a).join(b); return t }
const r1 = (n) => (n === null || n === undefined || !Number.isFinite(Number(n)) ? null : Math.round(Number(n) * 100) / 100)

// ------------------------------------------------------------ geometry helpers
function ringArea(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return a / 2 }
function polys(g) { return g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [] }
function inRing(p, r) {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const inPoly = (p, poly) => inRing(p, poly[0]) && !poly.slice(1).some((h) => inRing(p, h))
/** A point inside the largest polygon: its centroid if inside, else the middle of the widest gap on a scanline. */
function labelPoint(g) {
  const ps = polys(g)
  if (!ps.length) return null
  const big = ps.reduce((a, b) => (Math.abs(ringArea(b[0])) > Math.abs(ringArea(a[0])) ? b : a))
  const r = big[0]
  let cx = 0, cy = 0, a = 0
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]
    cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f; a += f
  }
  const c = a ? [cx / (3 * a), cy / (3 * a)] : r[0]
  if (inPoly(c, big)) return c.map((v) => Math.round(v * 1e5) / 1e5)
  let ys = r.map((p) => p[1]); const y0 = Math.min(...ys), y1 = Math.max(...ys)
  let best = null, bw = -1
  for (let k = 1; k < 20; k++) {
    const y = y0 + ((y1 - y0) * k) / 20
    const xs = []
    for (const ring of big) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j]
      if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi))
    }
    xs.sort((m, n) => m - n)
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] > bw) { bw = xs[i + 1] - xs[i]; best = [(xs[i] + xs[i + 1]) / 2, y] }
  }
  return (best ?? r[0]).map((v) => Math.round(v * 1e5) / 1e5)
}
function writeTopo(file, objects) {
  const t = topology(objects, 1e5)
  fs.writeFileSync(path.join(out, file), JSON.stringify(t))
  return fs.statSync(path.join(out, file)).size
}

// ------------------------------------------------------------ base layers
const districts = read(path.join(web, 'telangana_districts_33.geojson'))
const mandals = read(path.join(web, 'telangana_mandals_621.geojson'))
for (const f of districts.features) f.properties = { d: f.properties.district }
const mandalLabels = []
for (const f of mandals.features) {
  f.properties = { d: f.properties.district, n: f.properties.mandal }
  const lp = labelPoint(f.geometry)
  if (lp) mandalLabels.push([f.properties.n, lp[0], lp[1]])
}
const units = read(path.join(web, 'telangana_units_780.geojson'))
const unitName = new Map(units.features.map((f) => [f.properties.uid, f.properties.name]))
console.log('base', writeTopo('base.topo.json', { districts, mandals }), 'bytes')
fs.writeFileSync(path.join(out, 'mandal-labels.json'), JSON.stringify(mandalLabels))

// ------------------------------------------------------------ plans
const plans = []
const geomOf = (file, idKey) => {
  const fc = read(path.join(web, file))
  const lp = {}
  for (const f of fc.features) {
    const id = Number(f.properties[idKey])
    lp[id] = labelPoint(f.geometry)
    f.properties = { no: id }
    f.id = id
  }
  return { fc, lp }
}
function pcTotals(seats, nos) {
  const ss = seats.filter((s) => nos.includes(s.no))
  const pop = ss.reduce((a, s) => a + s.pop, 0)
  const w = (k) => (pop ? ss.reduce((a, s) => a + (s[k] ?? 0) * s.pop, 0) / pop : null)
  return { pop, sc: r1(w('sc')), st: r1(w('st')) }
}

const GROUP = { state: 'Whole Telangana', erst: 'Old Adilabad district as one unit (14 seats)', adbm: 'Erstwhile Adilabad, 10 likely models (15 seats)', nirmal: 'Nirmal district' }
const TITLES = {
  'TSFD179-01': 'Full statewide delimitation, 179 seats inside the 33 districts',
  'TS179-01': 'Statewide 179 seats on the 10 old districts',
  'ADBNST-01': 'Adilabad Lok Sabha made general (TSFD179-01 seats regrouped)',
  'ADBNST-02': 'Adilabad Lok Sabha general, east regrouped (TSFD179-01 seats)',
  'D33-04': 'Nirmal priority plan: 4 seats with Kubeer and Mamda village splits',
}
const STATUS = {
  'TSFD179-01': 'Final statewide base', 'ADBNST-01': 'Final', 'ADBNST-02': 'Final', 'ADB179-08': 'Recommended',
  'D33-04': 'Final priority plan', 'TS179-01': 'Reference',
}
// The old-Adilabad 14-seat plans (ADB179-01..08, ADBN-01..03) were taken off the Mapping models pages on 14 Dec 2026.
const ADBM = Array.from({ length: 10 }, (_, i) => `ADBM-${String(i + 1).padStart(2, '0')}`)
const ORDER = ['TSFD179-01', 'ADBNST-01', 'ADBNST-02', 'TS179-01', ...ADBM, 'D33-04']
const DROPPED = (code) => /^ADB179-|^ADBN-\d/.test(code)

const STATE_AVG = 35003674 / 179
for (const code of ORDER) {
  const c = cat[code]
  if (!c) { console.warn('missing in catalog', code); continue }
  let seats = [], pcs = [], geo, group, avg, devBasis, notes = []
  if (code === 'TSFD179-01' || code.startsWith('ADBNST')) {
    group = 'state'
    const base = cat['TSFD179-01']
    const map = code === 'TSFD179-01' ? null : c.ac_to_pc
    seats = base.acs.map((a) => ({
      no: a.no, name: a.name, district: a.d, pc: map ? map[String(a.no)] : a.pcno, res: a.res, pop: a.pop,
      dev: r1(a.ddev), devState: r1(a.sdev), sc: r1(a.sc), st: r1(a.st), mu: null, rest: r1(100 - a.sc - a.st),
      units: (a.unit_uids ?? []).map((u) => unitName.get(u) ?? String(u)),
    }))
    pcs = c.pcs.map((p) => ({ no: p.no, name: p.name, res: p.res, pop: p.pop ?? null, sc: r1(p.sc), st: r1(p.st), acs: p.acs }))
    geo = 'TSFD179-01'
    devBasis = 'district average (state average shown too)'
    notes.push('OBC/OC column here = 100 − SC − ST (no Muslim estimate in this statewide model).')
    if (code !== 'TSFD179-01') notes.push('Same 179 Assembly seats as TSFD179-01; only the Lok Sabha grouping changes.')
  } else if (code === 'TS179-01') {
    group = 'state'
    seats = c.acs.map((a) => ({
      no: a.no, name: a.name, district: a.ed, pc: a.pc, res: a.res, pop: a.pop, dev: r1(a.dev), devState: r1(a.devs),
      sc: r1(a.sc), st: r1(a.st), mu: null, rest: r1(a.obc), units: a.units ?? [],
    }))
    pcs = c.pcs.map((p) => ({ no: p.no, name: p.name, res: p.res, pop: p.pop, sc: r1(p.sc), st: r1(p.st), acs: p.acs }))
    geo = 'TS179-01'
    devBasis = 'average of the old district (state average shown too)'
    notes.push('Old (pre-2016) districts are the units here, so seats may cross today\'s 33 district lines.')
  } else if (code.startsWith('ADBM-')) {
    // ADBM-01..10 (added 14 Dec): 15 seats inside the 33 districts, ranked by likelihood (share of 455 weight scenarios won)
    group = 'adbm'
    const RES = { General: 'GEN', 'General (ST borderline)': 'GEN', 'ST (borderline)': 'ST', SC: 'SC', ST: 'ST' }
    const SURE = { 'నిశ్చయం': 'sure', 'ఎక్కువ అవకాశం': 'likely', 'సరిహద్దు': 'borderline', 'సరిహద్దు (ST వైపు)': 'borderline, ST side',
      'సరిహద్దు (జనరల్ వైపు)': 'borderline, General side', 'జనరల్': 'General', 'జనరల్ (SC అవకాశం తక్కువ)': 'small SC chance' }
    const pn = c.pc_note, west = pn.nirmal_mancherial_pc.acs
    seats = c.seats.map((s) => ({
      no: s.seat, name: s.name, code: s.code, district: s.district,
      pc: s.district === 'Adilabad' || s.district === 'Asifabad' ? 1 : west.includes(s.name) ? 2 : null,
      res: RES[s.reservation] ?? s.reservation, pop: s.pop, dev: r1(s.dev_district_pct), devState: r1((s.pop / STATE_AVG - 1) * 100),
      sc: r1(s.sc_pct), st: r1(s.st_pct), mu: null, rest: r1(100 - s.sc_pct - s.st_pct),
      units: String(s.units).split('|').map((x) => x.trim()).filter(Boolean),
    }))
    const of = (n) => seats.filter((s) => s.pc === n).map((s) => s.no)
    pcs = [
      { no: 1, name: 'Adilabad', res: null, pop: pn.adilabad_asifabad_pc.pop, sc: r1(pn.adilabad_asifabad_pc.sc_pct), st: r1(pn.adilabad_asifabad_pc.st_pct), acs: of(1) },
      { no: 2, name: 'Nirmal–Mancherial', res: null, pop: pn.nirmal_mancherial_pc.pop, sc: r1(pn.nirmal_mancherial_pc.sc_pct), st: r1(pn.nirmal_mancherial_pc.st_pct), acs: of(2) },
    ]
    for (const p of pcs) if (p.pop !== pcTotals(seats, p.acs).pop) console.warn(code, 'PC', p.no, 'population differs from its seats')
    geo = code
    devBasis = 'district average (state average shown too)'
    const doubt = c.seats.filter((s) => !['sure', 'General'].includes(SURE[s.certainty_te] ?? 'sure')).map((s) => `${s.name}: ${s.reservation.replace(/ \(.*\)/, '')}, ${SURE[s.certainty_te] ?? s.certainty_te}`)
    notes.push(`Likelihood ${c.likelihood_pct}%: best layout in ${c.scenarios_won} of ${c.scenarios_total} weightings of population deviation, compactness, road links and 2008 AC kept. District layouts: ${Object.entries(c.district_layouts).map(([d, l]) => `${d} ${l}`).join(', ')}.`)
    notes.push('Seats stay inside the 33 districts (Adilabad 4, Asifabad 3, Mancherial 4, Nirmal 4), whole mandals, ±10% of the district average.')
    if (doubt.length) notes.push(`Reservation not certain: ${doubt.join('; ')}.`)
    notes.push(`Parliament: PC 1 = the 7 Adilabad and Asifabad seats; PC 2 = ${west.length} Nirmal and Mancherial seats; ${pn.nirmal_mancherial_pc.mancherial_ac_out} goes to a neighbouring PC (no PC number here).`)
    notes.push('OBC/OC column here = 100 − SC − ST (no Muslim estimate in these models).')
  } else {
    const isD = code === 'D33-04'
    group = isD ? 'nirmal' : 'erst'
    seats = c.seats.map((s) => ({
      no: s.seat, name: s.name, code: s.code, district: s.districts ?? 'Nirmal', pc: s.pc ?? null,
      res: s.reservation ? ({ General: 'GEN' }[s.reservation] ?? s.reservation) : null,
      pop: s.pop, dev: r1(isD ? s.dev_district_pct : s.dev_pct), devState: isD ? r1((s.pop / STATE_AVG - 1) * 100) : null,
      sc: r1(s.sc_pct), st: r1(s.st_pct), mu: r1(s.muslim_est_pct), rest: r1(s.obc_oc_rest_pct),
      units: String(s.units).split('|').map((x) => x.trim()).filter(Boolean),
    }))
    if (!isD) {
      const nos = [...new Set(seats.map((s) => s.pc))].sort((a, b) => a - b)
      pcs = nos.map((n) => ({ no: n, name: `Lok Sabha ${n}`, res: null, ...pcTotals(seats, seats.filter((s) => s.pc === n).map((s) => s.no)), acs: seats.filter((s) => s.pc === n).map((s) => s.no) }))
      notes.push('Reservation (SC/ST) of each seat was not part of the exported data for this plan; see its PDF in the model folder.')
      notes.push('Lok Sabha split: seats 1–7 and 8–14, as in the source.')
    } else {
      notes.push(`Village splits: Kubeer to Bhainsa (${c.village_splits.kubeer_to_bhainsa.join(', ')}); Mamda to Khanapur (${c.village_splits.mamda_to_khanapur.join(', ')}). Split lines are approximate.`)
    }
    geo = code
    devBasis = isD ? 'district average 1,77,354' : 'state average 1,95,551'
  }
  plans.push({
    code, group, groupLabel: GROUP[group],
    title: TITLES[code] ?? (group === 'adbm' ? `Erstwhile Adilabad, 15 seats inside the 33 districts, model ${+code.slice(5)} of 10` : `Old Adilabad district, 14 seats (${code})`),
    status: STATUS[code] ?? (group === 'adbm' ? `${c.likelihood_pct}% likely` : 'Reference'),
    basis: c.basis, level: c.level, devBasis, geo, notes, seats, pcs,
  })
}
// geometry files (one per distinct geo)
const geoFiles = { 'TSFD179-01': 'TSFD179-01_acs.geojson', 'TS179-01': 'TS179-01_acs.geojson', 'D33-04': 'D33-04_nirmal_acs.geojson' }
const labels = {}
for (const g of new Set(plans.map((p) => p.geo))) {
  const file = geoFiles[g] ?? `${g}_acs.geojson`
  const idKey = g.startsWith('TS') ? 'no' : 'seat'
  const { fc, lp } = geomOf(path.join('plans', file), idKey)
  labels[g] = lp
  console.log(g, writeTopo(`plans/${g}.topo.json`, { acs: fc }), 'bytes')
}
for (const p of plans) for (const s of p.seats) { s.lp = labels[p.geo][s.no] ?? null; s.name = en(s.name); s.units = s.units.map(en) }
const left = JSON.stringify(plans).match(/[\u0c00-\u0c7f]+/g)
if (left) console.warn('Telugu words left untranslated:', [...new Set(left)].join(' '))
fs.writeFileSync(path.join(out, 'catalog.json'), JSON.stringify({ generatedFrom: 'imported-models/_web-exports (14 Dec 2026)', plans }))
console.log('catalog', plans.length, 'plans', fs.statSync(path.join(out, 'catalog.json')).size, 'bytes')

// ------------------------------------------------------------ seat-drawing tool data
const D = read(path.join(src, 'adilabad-dashboard', 'data.json'))
const N = D.units.map((u) => u.n)
const i = N.indexOf('Naspur'), j = N.indexOf('Mancherial')
if (i >= 0 && j >= 0 && D.units[i].p < 10000) {
  // CONTEXT 3.5: the V1 census has Naspur 3,024 / Mancherial 1,60,528; the older file's split is used instead.
  const a = D.units[i], b = D.units[j]
  const tp = a.p + b.p, ts = a.sc + b.sc, tt = a.st + b.st, tm = a.mu + b.mu
  Object.assign(a, { p: 73617, sc: 16104, st: 2272, mu: Math.round((tm * 73617) / tp) })
  Object.assign(b, { p: tp - 73617, sc: ts - 16104, st: tt - 2272, mu: tm - a.mu })
  console.log('Naspur/Mancherial split fixed')
}
fs.writeFileSync(path.join(out, 'adilabad-draw.json'), JSON.stringify(D))
console.log('adilabad-draw', D.units.length, 'units', D.adj.length, 'links')

// ------------------------------------------------------------ Lok Sabha seat editor data (pc-editor, added 12 Dec)
const pcFile = path.join(src, 'pc-editor', 'data.json')
if (fs.existsSync(pcFile)) {
  const TE_PC = {
    '07 + సోన్ 7 గ్రామాలు': '07 + Soan 7 villages', '07 + సోన్ మొత్తం': '07 + whole Soan',
    'ADB13-01 పడమర + తూర్పు కొత్తది': 'ADB13-01 west + new east', 'AMR (దిలావర్‌పూర్–సారంగాపూర్)': 'AMR (Dilawarpur–Sarangapur)',
    'AMR సీటు (సోన్ 4 గ్రామాలు) + 05 తూర్పు': 'AMR seat (Soan 4 villages) + 05 east',
    'AMR సీటు (సోన్ 4 గ్రామాలు) + 06 ఆదిలాబాద్ + EAST7 (సిఫారసు)': 'AMR seat (Soan 4 villages) + 06 Adilabad + EAST7 (recommended)',
    'AMR: NR పడమర + ముధోల్ + బాసర': 'AMR: Nirmal Rural west + Mudhole + Basar', 'AMR: NR మొత్తం + ముధోల్ + బాసర': 'AMR: whole Nirmal Rural + Mudhole + Basar',
    'AMR: దిలావర్‌పూర్ + బాసర': 'AMR: Dilawarpur + Basar', 'AMR: నిర్మల్ రూరల్–సారంగాపూర్': 'AMR: Nirmal Rural–Sarangapur',
    'PC 1 (పడమర: ఆదిలాబాద్–నిర్మల్)': 'PC 1 (west: Adilabad–Nirmal)', 'PC 2 (తూర్పు: ఆసిఫాబాద్–మంచిర్యాల)': 'PC 2 (east: Asifabad–Mancherial)',
    'అవకాశం': 'possible', 'ఆదిలాబాద్ పార్లమెంటు జనరల్ కూర్పు 01': 'Adilabad Lok Sabha made general (01)',
    'ఆదిలాబాద్ పార్లమెంటు జనరల్ కూర్పు 02': 'Adilabad Lok Sabha made general (02)', 'కొత్త పడమర + EAST7': 'New west + EAST7',
    'ఖానాపూర్': 'Khanapur', 'ఖానాపూర్ ST': 'Khanapur ST', 'నిర్మల్ జిల్లా 4 సీట్లు': 'Nirmal district, 4 seats', 'నిర్మల్ టౌన్': 'Nirmal Town',
    'నిర్మల్ ప్రాధాన్య కూర్పు (జిల్లా సగటు)': 'Nirmal priority plan (district average)', 'భైంసా–ముధోల్': 'Bhainsa–Mudhole',
    'రాష్ట్ర పూర్తి కూర్పు 179 (33 జిల్లాలు)': 'Full state plan, 179 seats (33 districts)', 'సహజ సరిహద్దులు 1': 'Natural boundaries 1',
    'సహజ సరిహద్దులు 2 (SC పక్కపక్కన లేవు)': 'Natural boundaries 2 (SC seats not touching)',
  }
  const tr = (v) => (typeof v === 'string' ? TE_PC[v] ?? en(v) : Array.isArray(v) ? v.map(tr) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tr(x)])) : v)
  const P = tr(read(pcFile))
  P.plans = P.plans.filter((p) => !DROPPED(p.code))
  for (const k of Object.keys(P.datasets)) if (!P.plans.some((p) => p.ds === k)) delete P.datasets[k]
  const txt = JSON.stringify(P)
  const left = txt.match(/[ఀ-౿]+/g)
  if (left) console.warn('pc-editor: Telugu left untranslated:', [...new Set(left)].join(' '))
  fs.writeFileSync(path.join(out, 'pc-editor.json'), txt)
  console.log('pc-editor', P.plans.length, 'plans', fs.statSync(path.join(out, 'pc-editor.json')).size, 'bytes')
}
// One seat across the 10 ADBM models (15 Dec, mapping-models aa7f9f1): the standalone page's adbm.json, trimmed to what
// the "One seat across the 10 models" section reads. Paths are in that page's own SVG frame (W x H), not lon/lat.
{
  const a = read(path.join(src, 'adilabad-dashboard', 'adbm.json'))
  const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]))
  const one = {
    W: a.W, H: a.H, ts: a.ts, dists: a.dists, dcol: a.dcol, nb: a.nb, states: a.states,
    units: a.units.map((u) => pick(u, ['n', 'd', 'path', 'c'])),
    models: a.models.map((m) => ({ code: m.code, share: m.share, seats: m.seats.map((x) => pick(x, ['d', 'no', 'name', 'mandals', 'p', 'scp', 'stp', 'dev', 'area', 'pp', 'res', 'path'])) })),
  }
  fs.writeFileSync(path.join(out, 'adbm-one-seat.json'), JSON.stringify(one))
}

await import('./models_adbm_edit.mjs')
await import('./models_sync.mjs')
