// scripts/coverage.geojson -> public/planner/villages.topo.json (shared-edge TopoJSON for the scenario planner)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { topology } from 'topojson-server'

const here = path.dirname(fileURLToPath(import.meta.url))
const src = JSON.parse(fs.readFileSync(path.join(here, 'coverage.geojson'), 'utf8'))
const t = topology({ v: src }, 1e5)
for (const g of t.objects.v.geometries) { g.id = g.properties.id; delete g.properties }
const out = path.join(here, '..', 'public', 'planner')
fs.mkdirSync(out, { recursive: true })
fs.writeFileSync(path.join(out, 'villages.topo.json'), JSON.stringify(t))
const use = new Map()
const walk = (a) => (Array.isArray(a) ? a.forEach(walk) : use.set(a < 0 ? ~a : a, (use.get(a < 0 ? ~a : a) ?? 0) + 1))
for (const g of t.objects.v.geometries) walk(g.arcs)
let ext = 0
for (const n of use.values()) if (n === 1) ext++
console.log(`villages ${t.objects.v.geometries.length}, arcs ${t.arcs.length}, outer arcs ${ext}, bytes ${fs.statSync(path.join(out, 'villages.topo.json')).size}`)
