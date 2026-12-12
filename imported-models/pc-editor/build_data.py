"""Build pc-editor/data.json: unit-level data for every editable plan.

Run from the package root after `bash _tools/setup_paths.sh`:
    python3 pc-editor/build_data.py . pc-editor/data.json
then  python3 pc-editor/build.py   (inlines data + app into pc-editor/index.html)

Datasets
  state : 780 statewide units (33-district mandals, GHMC wards, urban parts)  -> TSFD179-01, ADBNST-01, ADBNST-02
  adb   : erstwhile Adilabad census units incl. split pieces                   -> ADB179-01/02/03/05/06/07/08/07b/07c, ADBN-01/02/03
  nir   : Nirmal district units incl. Kubeer / Mamda village splits            -> D33-04
Coordinates: EPSG:32644 metres / 100, y flipped (SVG), integers.
"""
import sys, os, json, pickle
import geopandas as gpd
from shapely.ops import unary_union, nearest_points
from shapely.geometry import Point
ROOT, OUT = sys.argv[1], sys.argv[2]
S100 = 100.0


def svg(g, tol):
    g = g.buffer(0).simplify(tol, preserve_topology=True)
    polys = [g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))
    out = []
    for p in polys:
        if p.is_empty or p.geom_type != 'Polygon': continue
        for ring in [p.exterior] + list(p.interiors):
            pts = [(round(x / S100), round(-y / S100)) for x, y in ring.coords]
            ded = [pts[0]] + [q for a, q in zip(pts, pts[1:]) if q != a]
            if len(ded) >= 3: out.append('M' + 'L'.join(f'{x},{y}' for x, y in ded) + 'Z')
    return ''.join(out)


def adjacency(geoms, buf=30, minlen=150):
    gs = gpd.GeoSeries(geoms)
    sidx = gs.sindex; edges = []
    for i, g in enumerate(geoms):
        if g.is_empty: continue
        for j in sidx.query(g.buffer(buf)):
            j = int(j)
            if j <= i or geoms[j].is_empty: continue
            L = g.boundary.intersection(geoms[j].buffer(buf)).length
            if L >= minlen or (L > 0 and min(g.area, geoms[j].area) < 2e6): edges.append([i, j])
    return edges


def pack(units, tol):
    for u in units:
        g = u.pop('geom'); u['path'] = svg(g, tol)
        c = g.representative_point() if not g.is_empty else Point(0, 0)
        u['cx'], u['cy'] = round(c.x / S100), round(-c.y / S100)
    return units

DATA = {'datasets': {}, 'plans': []}

# ------------------------------------------------------------------ state (TSFD179-01, ADBNST)
SU = gpd.read_file(ROOT + '/telangana-179-erstwhile/units.gpkg').sort_values('uid').reset_index(drop=True)
assert (SU.uid == SU.index).all()
geoms = list(SU.geometry.buffer(0))
units = [dict(n=r['en'], k=r['kind'], d=r['nd'], e=r['ed'], p=round(r['pop']), sc=round(r['sc']), st=round(r['st']), geom=geoms[i]) for i, r in SU.iterrows()]
adj = [[int(a), int(b)] for a, b, _ in json.load(open(ROOT + '/telangana-179-erstwhile/adj.json'))]  # same graph TSFD179-01 was built on
DATA['datasets']['state'] = dict(units=pack(units, 120), adj=adj, muslim=False)
FD = json.load(open(ROOT + '/telangana-full-delimitation-179/final.json'))
pco = {p['no']: p['name'] for p in FD['PCO']}
base_acs = [dict(no=a['no'], name=a['name'], d=a['d'], units=a['units'], res=a['res']) for a in FD['ACS']]


def stateplan(code, title, pcmap, pcnames):
    acs = [dict(a, pc=pcmap[a['no']]) for a in base_acs]
    DATA['plans'].append(dict(code=code, title=title, ds='state', acs=acs, pcs=[dict(no=k, name=v) for k, v in sorted(pcnames.items())],
                              rule=dict(band='district', tol=0.10, st_total=16, sc='district_quota', pcres='rank')))

stateplan('TSFD179-01', 'రాష్ట్ర పూర్తి కూర్పు 179 (33 జిల్లాలు)', {a['no']: a['pcno'] for a in FD['ACS']}, pco)
for code, f in (('ADBNST-01', '/adilabad-nonst-pc/new.json'), ('ADBNST-02', '/adilabad-nonst-pc/v2/new2.json')):
    N = json.load(open(ROOT + f))
    stateplan(code, 'ఆదిలాబాద్ పార్లమెంటు జనరల్ కూర్పు ' + code[-2:], {int(k): v for k, v in N['pc'].items()}, {r['no']: r['name'] for r in N['rows']})

# ------------------------------------------------------------------ erstwhile Adilabad (ADB179 / ADBN)
sys.path.insert(0, '/tmp/w/cmp'); cwd = os.getcwd(); os.chdir('/tmp/w/cmp')
import seatsC as S
os.chdir(cwd)
import plans as PL
allplans = dict(S.PLANS)
for p in PL.PLANS:
    if p['code'] not in allplans:
        allplans[p['code']] = [p['nirmal'][0]] + p['adb'] + [p['nirmal'][1], p['nirmal'][2]] + PL.EAST7
# Ashta village has no polygon: draw a 1.5 km disc on Mudhole's edge nearest the Basar/Lokeshwaram gap (approximate)
mud = S.G['Mudhole']; a, _ = nearest_points(mud, S.G['Lokeshwaram']); b, _ = nearest_points(mud, S.G['Basar'])
ash = Point((a.x + b.x) / 2, (a.y + b.y) / 2).buffer(1500).intersection(mud)
S.G['Mudhole (Ashta)'] = ash; S.G['Mudhole (rest)'] = mud.difference(ash)
names = sorted({m for seats in allplans.values() for _, ms in seats for m in ms})
idx = {m: i for i, m in enumerate(names)}
DN = {'Kumurambheem Asifabad': 'Asifabad'}
units = [dict(n=m, d=DN.get(S.DIST[m], S.DIST[m]), p=round(S.POP[m]), sc=round(S.SC[m]), st=round(S.ST[m]), mu=round(S.MUS[m]), geom=S.G[m].buffer(0)) for m in names]
geoms = [u['geom'] for u in units]
adj = adjacency(geoms)
# user rule: Basar touches only Mudhole (Basar–Tanoor corner contact is not real)
bad = {idx['Basar'], idx['Tanoor']}
adj = [e for e in adj if set(e) != bad]
# user rule: Ashta village (Mudhole) links Basar and Lokeshwaram
for m in ('Basar', 'Lokeshwaram', 'Mudhole (rest)'):
    e = sorted([idx['Mudhole (Ashta)'], idx[m]])
    if e not in adj: adj.append(e)
DATA['datasets']['adb'] = dict(units=pack(units, 40), adj=adj, muslim=True)
TITLE = {'ADB179-01': 'AMR: NR పడమర + ముధోల్ + బాసర', 'ADB179-02': 'ఖానాపూర్ ST', 'ADB179-03': 'AMR: NR మొత్తం + ముధోల్ + బాసర',
         'ADBN-01': 'సహజ సరిహద్దులు 1', 'ADBN-02': 'సహజ సరిహద్దులు 2 (SC పక్కపక్కన లేవు)', 'ADBN-03': 'AMR: దిలావర్‌పూర్ + బాసర',
         'ADB179-05': 'ADB13-01 పడమర + తూర్పు కొత్తది', 'ADB179-06': 'కొత్త పడమర + EAST7', 'ADB179-07': 'AMR సీటు (సోన్ 4 గ్రామాలు) + 05 తూర్పు',
         'ADB179-08': 'AMR సీటు (సోన్ 4 గ్రామాలు) + 06 ఆదిలాబాద్ + EAST7 (సిఫారసు)', 'ADB179-07b': '07 + సోన్ 7 గ్రామాలు', 'ADB179-07c': '07 + సోన్ మొత్తం'}
for code, seats in allplans.items():
    acs = [dict(no=k + 1, name=nm, d=', '.join(sorted({DN.get(S.DIST[m], S.DIST[m]) for m in ms})), units=[idx[m] for m in ms], pc=1 if k < 7 else 2) for k, (nm, ms) in enumerate(seats)]
    DATA['plans'].append(dict(code=code, title=TITLE.get(code, code), ds='adb', acs=acs,
                              pcs=[dict(no=1, name='PC 1 (పడమర: ఆదిలాబాద్–నిర్మల్)'), dict(no=2, name='PC 2 (తూర్పు: ఆసిఫాబాద్–మంచిర్యాల)')],
                              rule=dict(band='fixed', avg=35003674 / 179, tol=0.10, st=[2, 3], sc=[2, 3], sc_apart=True, pcres={1: ['GEN', ''], 2: ['SC', 'అవకాశం']})))

# ------------------------------------------------------------------ Nirmal D33-04
B = ROOT + '/adilabad-179-plan/d33/d33-04/'
GEO = gpd.read_file(ROOT + '/adilabad-geography/data/units.gpkg'); GEO = GEO[GEO.dist == 'Nirmal']
GG = {r.name: r.geometry.buffer(0) for r in GEO.itertuples()}
kp, kc, KV = pickle.load(open(B + 'kubcells.pkl', 'rb')); mp, mc, MV = pickle.load(open(B + 'mamcells.pkl', 'rb'))
KUB9 = {'Antharni', 'Bakot', 'Chondi', 'Khasra', 'Kupti', 'Malegaon', 'Pangra', 'Rajura', 'Sowna'}
MAM11 = {'Ananthpet', 'Bandal Khanapur', 'Dimmadurthy', 'Kamal Kote', 'Koratikal', 'Kotha Lingampalle (R.C)', 'Kotha Timbareni (R.C)', 'Naldurthi', 'Ponkal', 'Potharam', 'Venkatapur'}
K9 = unary_union([kc[v] for v in KUB9 if v in kc]).intersection(GG['Kubeer']).buffer(0)
M11 = unary_union([mc[v] for v in MAM11 if v in mc]).intersection(GG['Mamda']).buffer(0)
PG = dict(GG); PG['Kubeer (rest)'] = GG['Kubeer'].difference(K9); PG['Kubeer (9 villages)'] = K9
PG['Mamda (11 villages)'] = M11; PG['Mamda (rest)'] = GG['Mamda'].difference(M11)
for k in ('Kubeer', 'Mamda'): PG.pop(k)
RC = json.load(open('/tmp/rc/out.json'))['out']
REN = {'Kaddam Peddur': 'Kaddampeddur', 'Lokeswaram': 'Lokeshwaram', 'Nirmal U': 'Nirmal', 'Mamada (rest)': 'Mamda (rest)', 'Mamada (11 villages)': 'Mamda (11 villages)'}
units = []; seat_units = {}
for s, parts in RC.items():
    for part, u in parts.items():
        nm = REN.get(part, part)
        seat_units.setdefault(s, []).append(len(units))
        units.append(dict(n=nm, d='Nirmal', p=u['pop'], sc=u['sc'], st=u['st'], mu=round(u['mus']), geom=PG[nm]))
geoms = [u['geom'] for u in units]
adj = adjacency(geoms)
DATA['datasets']['nir'] = dict(units=pack(units, 30), adj=adj, muslim=True)
NM = {'AMR': 'AMR (దిలావర్‌పూర్–సారంగాపూర్)', 'BHA': 'భైంసా–ముధోల్', 'TWN': 'నిర్మల్ టౌన్', 'KHN': 'ఖానాపూర్'}
DATA['plans'].append(dict(code='D33-04', title='నిర్మల్ ప్రాధాన్య కూర్పు (జిల్లా సగటు)', ds='nir',
                          acs=[dict(no=i + 1, name=NM[s], d='Nirmal', units=seat_units[s], pc=1) for i, s in enumerate(['AMR', 'BHA', 'TWN', 'KHN'])],
                          pcs=[dict(no=1, name='నిర్మల్ జిల్లా 4 సీట్లు')], rule=dict(band='fixed', avg=709418 / 4, tol=0.10, st=[0, 0], sc=[1, 1], sc_apart=False)))

json.dump(DATA, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print('plans', [p['code'] for p in DATA['plans']], 'size', os.path.getsize(OUT) / 1e6, 'MB')
