"""Export web-ready (EPSG:4326 GeoJSON + JSON) versions of the main mapping outputs
for the React/TypeScript dashboard.

Run after _tools/setup_paths.sh has recreated the /tmp working paths:
    python3 _tools/export_web.py <ROOT of imported-models> <OUT dir>
"""
import sys, os, json, pickle, collections
ROOT = sys.argv[1]; OUT = sys.argv[2]
os.makedirs(OUT + '/plans', exist_ok=True)
import geopandas as gpd, pandas as pd
from shapely.ops import unary_union

SIMPL = 60  # metres, simplification tolerance in UTM 44N before reprojecting


def save(gdf, path):
    gdf = gdf.copy()
    gdf['geometry'] = gdf.geometry.buffer(0).simplify(SIMPL, preserve_topology=True)
    gdf = gdf.to_crs(4326)
    gdf.to_file(path, driver='GeoJSON', COORDINATE_PRECISION=5)
    print('wrote', path, len(gdf))


def r1(x):
    return round(float(x), 2)

# ---------------------------------------------------------------- base layers
M = gpd.read_file('/tmp/w/data/M.shp').set_crs(32644, allow_override=True)
save(M[['District', 'Mandal', 'geometry']].rename(columns={'District': 'district', 'Mandal': 'mandal'}),
     OUT + '/telangana_mandals_621.geojson')
D = gpd.read_file('/tmp/w/data/D.shp').set_crs(32644, allow_override=True)
save(D[['DISTRICT_N', 'geometry']].rename(columns={'DISTRICT_N': 'district'}), OUT + '/telangana_districts_33.geojson')

# erstwhile Adilabad units with 2011 census (71 units: Nirmal Rural split W/E, Bhoraj+Jainad+Sathnala, Boath+Sonala)
U = gpd.read_file('/tmp/w/out/units2.gpkg')
U['district'] = U.District
save(U[['label', 'district', 'pop', 'sc', 'st', 'geometry']].rename(columns={'label': 'unit'}),
     OUT + '/adilabad_units_2011.geojson')

# statewide units used by TS179-01 / TSFD179-01 / ADBNST (780 mandals + GHMC wards + urban parts)
SU = gpd.read_file(ROOT + '/telangana-179-erstwhile/units.gpkg')
save(SU[['uid', 'en', 'kind', 'nd', 'ed', 'pop', 'sc', 'st', 'geometry']].rename(
    columns={'en': 'name', 'nd': 'district33', 'ed': 'erstwhile_district'}), OUT + '/telangana_units_780.geojson')

# present (2008 Order) assembly constituencies
AC8 = gpd.read_file(ROOT + '/present-constituencies/ac2008_ts.gpkg')
save(AC8[['AC_NO', 'AC_NAME', 'PC_NO', 'PC_NAME', 'DIST_NAME', 'geometry']].to_crs(32644),
     OUT + '/present_ac_2008.geojson')

catalog = collections.OrderedDict()

# ---------------------------------------------------------------- TS179-01 (statewide, erstwhile districts)
A = gpd.read_file(ROOT + '/telangana-179-erstwhile/acs.gpkg')
F = json.load(open(ROOT + '/telangana-179-erstwhile/final.json'))
meta = {a['no']: a for a in F['acs']}
A['name'] = A.no.map(lambda n: meta[n]['name']); A['pop'] = A.no.map(lambda n: meta[n].get('pop'))
A['sc_pct'] = A.no.map(lambda n: meta[n].get('sc')); A['st_pct'] = A.no.map(lambda n: meta[n].get('st'))
save(A[['no', 'name', 'pc', 'ed', 'res', 'pop', 'sc_pct', 'st_pct', 'geometry']], OUT + '/plans/TS179-01_acs.geojson')
P = A.dissolve(by='pc').reset_index()
pm = {p['no']: p for p in F['pcs']}
P['name'] = P.pc.map(lambda n: pm[n]['name']); P['res'] = P.pc.map(lambda n: pm[n]['res'])
P['sc_pct'] = P.pc.map(lambda n: pm[n]['sc']); P['st_pct'] = P.pc.map(lambda n: pm[n]['st'])
save(P[['pc', 'name', 'res', 'sc_pct', 'st_pct', 'geometry']], OUT + '/plans/TS179-01_pcs.geojson')
catalog['TS179-01'] = dict(level='state', basis='179 AC / 26 PC, erstwhile 10 districts as units',
                           files=['plans/TS179-01_acs.geojson', 'plans/TS179-01_pcs.geojson'], acs=F['acs'], pcs=F['pcs'])

# ---------------------------------------------------------------- TSFD179-01 (statewide, 33 districts) + ADBNST
FD = json.load(open(ROOT + '/telangana-full-delimitation-179/final.json'))
G = {r.uid: r.geometry for r in SU.itertuples()}
rows = []
for a in FD['ACS']:
    rows.append(dict(no=a['no'], name=a['name'], district=a['d'], parent=a['par'], pc=a['pcno'], res=a['res'],
                     pop=a['pop'], sc_pct=r1(a['sc']), st_pct=r1(a['st']), dev_district_pct=r1(a['ddev']),
                     dev_state_pct=r1(a['sdev']), geometry=unary_union([G[u].buffer(20) for u in a['units']]).buffer(-20)))
FDA = gpd.GeoDataFrame(rows, crs=SU.crs)
save(FDA, OUT + '/plans/TSFD179-01_acs.geojson')
pco = {p['no']: p for p in FD['PCO']}
FDP = FDA.dissolve(by='pc').reset_index()[['pc', 'geometry']]
FDP['name'] = FDP.pc.map(lambda n: pco[n]['name']); FDP['res'] = FDP.pc.map(lambda n: pco[n]['res'])
FDP['sc_pct'] = FDP.pc.map(lambda n: r1(pco[n]['sc'])); FDP['st_pct'] = FDP.pc.map(lambda n: r1(pco[n]['st']))
save(FDP, OUT + '/plans/TSFD179-01_pcs.geojson')
catalog['TSFD179-01'] = dict(level='state', basis='179 AC / 26 PC inside 33 districts, Commission-style',
                             files=['plans/TSFD179-01_acs.geojson', 'plans/TSFD179-01_pcs.geojson'],
                             acs=[{k: v for k, v in a.items() if k not in ('units',)} | {'unit_uids': a['units']} for a in FD['ACS']],
                             pcs=FD['PCO'])
for code, f in (('ADBNST-01', ROOT + '/adilabad-nonst-pc/new.json'), ('ADBNST-02', ROOT + '/adilabad-nonst-pc/v2/new2.json')):
    N = json.load(open(f)); pcmap = {int(k): v for k, v in N['pc'].items()}
    X = FDA.copy(); X['pc'] = X.no.map(pcmap)
    rm = {r['no']: r for r in N['rows']}
    XP = X.dissolve(by='pc').reset_index()[['pc', 'geometry']]
    XP['name'] = XP.pc.map(lambda n: rm[n]['name']); XP['res'] = XP.pc.map(lambda n: rm[n].get('res'))
    XP['sc_pct'] = XP.pc.map(lambda n: r1(rm[n]['sc'])); XP['st_pct'] = XP.pc.map(lambda n: r1(rm[n]['st']))
    save(XP, OUT + f'/plans/{code}_pcs.geojson')
    catalog[code] = dict(level='state PCs', basis='TSFD179-01 ACs regrouped into PCs', files=[f'plans/{code}_pcs.geojson'],
                         ac_to_pc=pcmap, pcs=N['rows'])

# ---------------------------------------------------------------- erstwhile Adilabad 14-seat plans (ADB179 / ADBN)
sys.path.insert(0, '/tmp/w/cmp'); cwd = os.getcwd(); os.chdir('/tmp/w/cmp')
import seatsC as S
os.chdir(cwd)
import plans as PL
AVG179 = 35003674 / 179
allplans = dict(S.PLANS)
for p in PL.PLANS:
    if p['code'] not in allplans:
        allplans[p['code']] = [p['nirmal'][0]] + p['adb'] + [p['nirmal'][1], p['nirmal'][2]] + PL.EAST7
for code, seats in allplans.items():
    rows = []
    for k, (nm, ms) in enumerate(seats):
        p = sum(S.POP[m] for m in ms); sc = sum(S.SC[m] for m in ms); st = sum(S.ST[m] for m in ms); mu = sum(S.MUS[m] for m in ms)
        g = unary_union([S.G[m].buffer(40) for m in ms if not S.G[m].is_empty]).buffer(-40)
        rows.append(dict(seat=k + 1, name=nm, units=' | '.join(ms), pop=int(p), dev_pct=r1((p / AVG179 - 1) * 100),
                         sc_pct=r1(sc / p * 100), st_pct=r1(st / p * 100), muslim_est_pct=r1(mu / p * 100),
                         obc_oc_rest_pct=r1(100 - (sc + st + mu) / p * 100), pc=1 if k < 7 else 2,
                         districts=', '.join(sorted(set(S.DIST[m] for m in ms))), geometry=g))
    gdf = gpd.GeoDataFrame(rows, crs=U.crs)
    save(gdf, OUT + f'/plans/{code}_acs.geojson')
    catalog[code] = dict(level='erstwhile Adilabad, 14 ACs', basis='179 AC, erstwhile district as one unit, ±10% of state avg 1,95,551',
                         files=[f'plans/{code}_acs.geojson'], seats=[{k: v for k, v in r.items() if k != 'geometry'} for r in rows])

# ---------------------------------------------------------------- D33-04 (user's priority Nirmal plan, village splits)
B = ROOT + '/adilabad-179-plan/d33/d33-04/'
GEO = gpd.read_file(ROOT + '/adilabad-geography/data/units.gpkg'); GEO = GEO[GEO.dist == 'Nirmal']
GG = {r.name: r.geometry for r in GEO.itertuples()}
kp, kc, KV = pickle.load(open(B + 'kubcells.pkl', 'rb')); mp, mc, MV = pickle.load(open(B + 'mamcells.pkl', 'rb'))
KUB9 = {'Antharni', 'Bakot', 'Chondi', 'Khasra', 'Kupti', 'Malegaon', 'Pangra', 'Rajura', 'Sowna'}
MAM11 = {'Ananthpet', 'Bandal Khanapur', 'Dimmadurthy', 'Kamal Kote', 'Koratikal', 'Kotha Lingampalle (R.C)', 'Kotha Timbareni (R.C)', 'Naldurthi', 'Ponkal', 'Potharam', 'Venkatapur'}
K9 = unary_union([kc[v] for v in KUB9 if v in kc]).intersection(GG['Kubeer']).buffer(0)
M11 = unary_union([mc[v] for v in MAM11 if v in mc]).intersection(GG['Mamda']).buffer(0)
PP = dict(GG); PP['Kubeer (rest)'] = GG['Kubeer'].difference(K9); PP['Kubeer (9)'] = K9
PP['Mamda (11)'] = M11; PP['Mamda (rest)'] = GG['Mamda'].difference(M11)
RC = json.load(open('/tmp/rc/out.json'))['out']
SEATS = [('AMR', 'AMR (Dilawarpur–Sarangapur)', 'General', ['Dilawarpur', 'Sarangapur', 'Narsapur G', 'Kuntala', 'Lokeshwaram', 'Kubeer (rest)']),
         ('BHA', 'Bhainsa–Mudhole', 'General', ['Bhainsa', 'Tanoor', 'Mudhole', 'Basar', 'Kubeer (9)']),
         ('TWN', 'Nirmal Town', 'General', ['Nirmal', 'Nirmal Rural', 'Soan', 'Mamda (rest)']),
         ('KHN', 'Khanapur', 'SC', ['Khanapur', 'Kaddampeddur', 'Dasturabad', 'Pembi', 'Laxmanchanda', 'Mamda (11)'])]
rows = []
AV = 709418 / 4
for i, (k, nm, res, ms) in enumerate(SEATS):
    d = RC[k]; p = sum(x['pop'] for x in d.values()); sc = sum(x['sc'] for x in d.values()); st = sum(x['st'] for x in d.values()); mu = sum(x['mus'] for x in d.values())
    rows.append(dict(seat=i + 1, code=k, name=nm, reservation=res, units=' | '.join(ms), pop=int(p), dev_district_pct=r1((p / AV - 1) * 100),
                     sc_pct=r1(sc / p * 100), st_pct=r1(st / p * 100), muslim_est_pct=r1(mu / p * 100), obc_oc_rest_pct=r1(100 - (sc + st + mu) / p * 100),
                     geometry=unary_union([PP[m].buffer(30) for m in ms]).buffer(-30)))
save(gpd.GeoDataFrame(rows, crs=GEO.crs), OUT + '/plans/D33-04_nirmal_acs.geojson')
catalog['D33-04'] = dict(level='Nirmal district, 4 ACs', basis='179 AC, inside 33 districts, ±10% of district average 1,77,354; FINAL priority plan',
                         files=['plans/D33-04_nirmal_acs.geojson'], seats=[{k: v for k, v in r.items() if k != 'geometry'} for r in rows],
                         village_splits=dict(kubeer_to_bhainsa=sorted(KUB9), mamda_to_khanapur=sorted(MAM11)))

json.dump(catalog, open(OUT + '/plans_catalog.json', 'w'), ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, 'item') else str(o))
print('plans', list(catalog))
