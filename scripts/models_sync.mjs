// Makes the Ready plans figures agree with the Plan editor and with themselves (run after models.mjs; it also runs at
// the end of models.mjs). Usage: node scripts/models_sync.mjs
//  - Plans that are also in the Plan editor: each seat's population is the sum of its editor units (whole people),
//    so Ready plans and Plan editor show the same totals. The exports carry fractional people for split city units.
//  - Every plan: seat populations are whole numbers and each PC's population is the sum of its seats.
//  - Plans with fewer than 179 seats whose basis starts "179 AC" (the Adilabad models are 15 seats of a 179-seat state
//    scheme) say so: "15 of the 179 statewide AC seats, ...".
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models')
const catFile = path.join(dir, 'catalog.json')
const cat = JSON.parse(fs.readFileSync(catFile, 'utf8'))
const ed = fs.existsSync(path.join(dir, 'pc-editor.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'pc-editor.json'), 'utf8')) : { plans: [], datasets: {} }
let changed = 0
for (const plan of cat.plans) {
  // approx: the editor's mandal frame differs a little from the plan's own units (ADBM); keep the plan's figures
  const e = ed.plans.find((p) => p.code === plan.code && !p.approx)
  const units = e ? ed.datasets[e.ds]?.units : null
  for (const s of plan.seats) {
    const a = e && units ? e.acs.find((x) => x.no === s.no) : null
    const pop = a ? a.units.reduce((t, u) => t + units[u].p, 0) : Math.round(s.pop)
    if (pop !== s.pop) { s.pop = pop; changed++ }
  }
  const byNo = new Map(plan.seats.map((s) => [s.no, s.pop]))
  for (const pc of plan.pcs) {
    if (!pc.acs?.length) continue
    const pop = pc.acs.reduce((t, n) => t + (byNo.get(n) ?? 0), 0)
    if (pop !== pc.pop) { pc.pop = pop; changed++ }
  }
  const n = plan.seats.length
  if (n !== 179 && /^179 AC, /.test(plan.basis)) { plan.basis = plan.basis.replace(/^179 AC, /, `${n} of the 179 statewide AC seats, `); changed++ }
}
fs.writeFileSync(catFile, JSON.stringify(cat))
console.log('models_sync:', changed, 'figures aligned')
