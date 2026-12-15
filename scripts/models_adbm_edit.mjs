// Adds the ADBM-01..10 models (erstwhile Adilabad, 15 seats inside the 33 districts) to the Plan editor data, so their
// mandals and villages can be moved like the statewide plans. Usage: node scripts/models_adbm_edit.mjs (it also runs at
// the end of models.mjs, before models_sync.mjs).
//  - Each seat's mandals (catalog.json, the study's names) are matched to the state mandal units of pc-editor.json
//    (TGRAC frame) inside the seat's district; spellings differ, so ALIAS lists the few that are not the same.
//  - The TGRAC frame cuts Mancherial town and Naspur differently from the study's Census units, so the editor's figures
//    for the Mancherial district seats differ a little from Ready plans; the plans are marked approx and models_sync
//    leaves their Ready plans figures as the study gave them.
//  - Rule as the study: ±10% of the district average (from the plan's own seats), ST = as many seats as the model
//    reserves, highest ST %; SC = each district's share, highest SC %. Parliament: PC 1 Adilabad, PC 2 Nirmal–Mancherial,
//    the seat with no PC in the model is "Not in any PC" (0).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models')
const cat = JSON.parse(fs.readFileSync(path.join(dir, 'catalog.json'), 'utf8'))
const edFile = path.join(dir, 'pc-editor.json')
const ed = JSON.parse(fs.readFileSync(edFile, 'utf8'))
const DIST = { Adilabad: 'Adilabad', Asifabad: 'Kumuram Bheem Asifabad', Mancherial: 'Mancherial', Nirmal: 'Nirmal' }
const ALIAS = {
  Jainad: 'Jainath', Gudihathnur: 'Gudihatnoor', Bazarhathnoor: 'Bazarhatnoor', Bheempoor: 'Bheempur', Utnur: 'Utnoor',
  Kouthala: 'Koutala', 'Sirpur T': 'Sirpur (T)', Dahegaon: 'Dahegoan', Penchikalpet: 'Penchicalpet',
  Bellampalle: 'Bellampally', Kannepalli: 'Kannepally', Vemanpalle: 'Vemanpally', Dandepalle: 'Dandepally', Kotapalle: 'Kotapally',
  Kaddampeddur: 'Kaddam Peddur', Mamda: 'Mamada', Lokeshwaram: 'Lokeswaram', Nirmal: 'Nirmal U',
}
const ds = ed.datasets.state
if (!ds) throw new Error('pc-editor.json has no state dataset')
const U = ds.units
const unitOf = (district, name) => {
  const d = DIST[district], n = ALIAS[name] ?? name
  const i = U.findIndex((u) => u.d === d && u.n === n)
  if (i < 0) throw new Error(`ADBM: no unit "${name}" in ${d}`)
  return i
}
ed.plans = ed.plans.filter((p) => !p.code.startsWith('ADBM-'))
let added = 0
for (const plan of cat.plans.filter((p) => p.code.startsWith('ADBM-'))) {
  const used = new Set()
  const acs = plan.seats.map((s) => {
    const units = s.units.map((n) => unitOf(s.district, n))
    for (const i of units) { if (used.has(i)) throw new Error(`${plan.code}: ${U[i].n} in two seats`); used.add(i) }
    return { no: s.no, name: s.name, d: DIST[s.district], units, res: s.res, pc: s.pc ?? 0 }
  })
  for (const d of Object.values(DIST)) {
    const left = U.map((u, i) => (u.d === d && !used.has(i) ? u.n : null)).filter(Boolean)
    if (left.length) console.warn(plan.code, d, 'units in no seat:', left.join(', '))
  }
  ed.plans.push({
    code: plan.code, title: plan.title, ds: 'state', approx: true, acs,
    pcs: plan.pcs.map((p) => ({ no: p.no, name: p.name })),
    rule: { band: 'district', tol: 0.1, st_total: acs.filter((a) => a.res === 'ST').length, sc: 'district_quota' },
  })
  added++
}
fs.writeFileSync(edFile, JSON.stringify(ed))
console.log('models_adbm_edit:', added, 'ADBM plans in the Plan editor')
