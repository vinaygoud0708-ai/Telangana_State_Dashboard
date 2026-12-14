"""Export the 10 ADBM models (erstwhile Adilabad, 179 AC basis, inside 33 districts) to _web-exports.
Usage: python3 _tools/export_adbm.py <package root>   (after `bash _tools/setup_paths.sh`)
Writes _web-exports/plans/ADBM-xx_acs.geojson (EPSG:4326) and adds ADBM-xx entries to plans_catalog.json."""
import sys, json, pickle
import geopandas as gpd
from shapely.ops import unary_union
ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = ROOT + '/_web-exports'
F = pickle.load(open(ROOT + '/adilabad-10-models/final.pkl', 'rb'))
g = gpd.read_file(ROOT + '/adilabad-geography/data/units.gpkg'); GEO = {r.name: r.geometry for r in g.itertuples()}
DS = {'Adilabad': 'ADI', 'Asifabad': 'ASI', 'Mancherial': 'MAN', 'Nirmal': 'NIR'}
RES = {'SC': 'SC', 'ST': 'ST', 'ST?': 'ST (borderline)', 'GEN': 'General', 'GEN?': 'General (ST borderline)'}
r2 = lambda x: round(float(x), 2)
cat = json.load(open(OUT + '/plans_catalog.json'))
for m in F['models']:
    rows = []
    for D in m['dists']:
        for s in D['seats']:
            geom = unary_union([GEO[n].buffer(30) for n in s['mandals']]).buffer(-30)
            rows.append(dict(seat=len(rows) + 1, code=f"{DS[D['d']]}-{s['no']}", name=s['name'], district=D['d'],
                             reservation=RES.get(s['res'][0], s['res'][0]), certainty_te=s['res'][1], reason_te=s['res'][2],
                             units=' | '.join(s['mandals']), pop=int(s['p']), dev_district_pct=r2(s['dev']),
                             sc_pct=r2(s['scp']), st_pct=r2(s['stp']), district_layout=D['lcode'], geometry=geom))
    gdf = gpd.GeoDataFrame(rows, crs=g.crs).to_crs(4326)
    gdf['geometry'] = gdf.geometry.simplify(0.0006)
    fn = f"plans/{m['code']}_acs.geojson"
    gdf.to_file(OUT + '/' + fn, driver='GeoJSON', COORDINATE_PRECISION=5)
    pc = m['pc']
    cat[m['code']] = dict(level='erstwhile Adilabad, 15 ACs (Adilabad 4, Asifabad 3, Mancherial 4, Nirmal 4)',
                          basis='179 AC, inside 33 districts, whole mandals, ±10% of district average; Commission-likely model',
                          likelihood_pct=r2(m['share']), scenarios_won=m['count'], scenarios_total=455,
                          district_layouts={D['d']: D['lcode'] for D in m['dists']},
                          files=[fn], seats=[{k: v for k, v in r.items() if k != 'geometry'} for r in rows],
                          pc_note=dict(adilabad_asifabad_pc=dict(pop=F['adbpc']['p'], st_pct=r2(F['adbpc']['st'] / F['adbpc']['p'] * 100), sc_pct=r2(F['adbpc']['sc'] / F['adbpc']['p'] * 100)),
                                       nirmal_mancherial_pc=dict(acs=pc['names'], pop=pc['p'], sc_pct=r2(pc['scp']), st_pct=r2(pc['stp']), mancherial_ac_out=pc['out'])))
    print(fn, len(rows))
json.dump(cat, open(OUT + '/plans_catalog.json', 'w'), ensure_ascii=False, indent=1)
