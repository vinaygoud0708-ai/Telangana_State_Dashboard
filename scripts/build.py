"""Build the statewide Telangana dataset: Census 2011 population on today's villages, mandals and districts.

Inputs (person's raw folder, override with TELANGANA_RAW):
  telangana_state_data/telangana_villages_tgrac.geojson   TGRAC village / urban-area polygons, current district + mandal,
                                                           Census 2011 PCA counts, Assembly + Parliament tags
  Telangana_2011_Census_Reorg_Complete_v2.xlsx            Census 2011 PCA frame (cross-check of every coded unit)
  telangana_state_data/eci_2023_telangana_119_results.*   ECI 2023 Form-21 (parsed by eci.py -> eci2023.json)
  telangana_state_data/ssr_2025_telangana_electors.*      CEO Telangana SSR-2025 electors per AC
  muslim population state (1).xlsx                        Census 2011 Muslim population, district x 2011 tahsil
  adilabad_data/raw/datameet_extracted/ac.geojson         2008 AC boundaries (map lines only)
Outputs: src/data/*.json|geojson, public/villages/<district>.geojson, scripts/issues summary on stdout.
"""
import collections, json, os, re, sys
import pandas as pd
from shapely.geometry import shape, mapping, Polygon
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.environ.get('TELANGANA_RAW', '/mnt/user-data/uploads/Adilabad&Nirmal all files').rstrip('/') + '/'
ST = RAW + 'telangana_state_data/'
OUT = os.path.join(HERE, '..', 'src', 'data')
PUB = os.path.join(HERE, '..', 'public', 'villages')
ADILABAD = os.environ.get('ADILABAD_DATA', '/home/user/newrepo/src/data/data.json')  # corrected Adilabad dataset (caste roll)
os.makedirs(OUT, exist_ok=True); os.makedirs(PUB, exist_ok=True)

issues = []
def issue(cat, sev, where, found, fixed, evidence):
    issues.append(dict(category=cat, severity=sev, where=where, found=found, fixed=fixed, evidence=evidence))
def slug(s): return re.sub(r'[^a-z0-9]+', '-', str(s).lower()).strip('-')
def norm(s): return re.sub(r'[^a-z]', '', str(s).lower())
def clean(s): return re.sub(r'\s+', ' ', str(s or '')).strip()

# ------------------------------------------------------------------ elections (verified sources)
eci = json.load(open(os.path.join(HERE, 'eci2023.json')))
eci_csv = pd.read_csv(ST + 'eci_2023_telangana_119_results.csv')
ssr = pd.read_csv(ST + 'ssr_2025_telangana_electors.csv')
assert len(eci) == 119 and len(eci_csv) == 119 and len(ssr) == 119
for _, r in eci_csv.iterrows():
    e = eci[str(r.ac_no)]; cs = sorted(e['cands'], key=lambda k: -k['votes'])
    assert e['electors'] == r.total_electors_2023 and e['total'] == r.votes_polled_2023, r.ac_no
    assert (cs[0]['votes'], cs[1]['votes'], cs[0]['party'], cs[1]['party']) == (r.winning_votes, r.runner_up_votes, r.winning_party, r.runner_up_party), r.ac_no
for _, r in ssr.iterrows():
    assert r.male_electors + r.female_electors + r.tg_electors == r.general_electors_total
    assert r.general_electors_total + r.service_electors == r.total_electors

def ac_norm(s):
    s = re.sub(r'\((sc|st)\)|assembly|\.', '', str(s).lower())
    return norm(s)
AC_ALIAS = {'bellampalli': 'bellampalle', 'devarakdra': 'devarkadra', 'huzuranagar': 'huzurnagar', 'jagitial': 'jagtial',
            'mahabubnagar': 'mahbubnagar', 'sirisilla': 'sircilla', 'secunderabadcontt': 'secunderabadcantt',
            'kukatpalle': 'kukatpalle', 'waradhanapet': 'wardhannapet', 'vicarabad': 'vikarabad'}
def ac_key(s):
    k = ac_norm(s); return AC_ALIAS.get(k, k)
ssr_by_no = {int(r.ac_no): r for _, r in ssr.iterrows()}
csv_by_no = {int(r.ac_no): r for _, r in eci_csv.iterrows()}
AC = {}
for no in range(1, 120):
    r = ssr_by_no[no]
    name = r.ac_name.replace('Bellampalli', 'Bellampalle')
    AC[ac_key(name)] = dict(no=no, id=slug(name), name=name, reservation=r.reservation, ssrDistrict=r.district)
# make every ECI name resolve too
for no in range(1, 120):
    k = ac_key(csv_by_no[no].ac_name)
    if k not in AC:
        AC[k] = next(v for v in AC.values() if v['no'] == no)
AC_BY_NO = {v['no']: v for v in AC.values()}

# ------------------------------------------------------------------ Census 2011 frame (cross-check)
v2 = pd.read_excel(RAW + 'Telangana_2011_Census_Reorg_Complete_v2.xlsx', sheet_name='Village_PCA_2011',
                   dtype={'census_2011_code': str, 'lgd_code': str})
v2 = v2[v2.change_status != 'TRANSFERRED_TO_AP_POLAVARAM']
assert v2.TOT_P.sum() == 35003674
code_pop = v2.groupby('census_2011_code').TOT_P.sum().to_dict()
code_tru = v2.groupby('census_2011_code').tru.first().to_dict()
code_lit = v2.groupby('census_2011_code').P_LIT.sum().to_dict()

# ------------------------------------------------------------------ village polygons (the unit frame)
G = json.load(open(ST + 'telangana_villages_tgrac.geojson'))
F = G['features']
assert sum((f['properties']['TOT_P'] or 0) for f in F) == 35003674

def mandal_display(m):
    m = clean(m)
    m = re.sub(r'_([A-Z])$', r' (\1)', m)
    m = m.replace('_', ' ')
    return m[:1].upper() + m[1:]
MANDAL_FIX = {('Mulugu', 'wazeed'): 'Wazeed'}

# tag -> AC
def acs_of(tag):
    parts = [t.strip() for t in str(tag or '').split(',') if t.strip()]
    out = []
    for t in parts:
        k = ac_key(t)
        if k not in AC: raise SystemExit(f'unknown AC tag {t!r}')
        out.append(AC[k]['id'])
    return out

units = []
for f in F:
    p = f['properties']
    code = clean(p.get('Census_2011_Code'))
    pop = int(p['TOT_P'] or 0)
    district = clean(p['District'])
    mandal = MANDAL_FIX.get((district, clean(p['Mandal'])), mandal_display(p['Mandal']))
    name = clean(p['Village']) or 'Unnamed'
    acs = acs_of(p['Assembly'])
    uid = code if code else f"U{p['OBJECTID']}"
    if code:
        cp = code_pop.get(code)
        urban = code_tru.get(code) == 'Urban' or bool(clean(p.get('ULB')))
    else:
        urban = pop > 0
    kind = 'Urban' if urban and pop else ('Un-inhabited' if pop == 0 else 'Rural')
    if not code and pop == 0:
        kind = 'Forest / water' if re.search(r'forest|river|sagar|reservoir|lake|project', name, re.I) else 'Un-inhabited'
    units.append(dict(id=uid, code=code or None, name=name, district=district, mandal=mandal,
                      oldMandal=clean(p.get('Old_Mandal')), oldDistrict=clean(p.get('Old_Dist')),
                      acs=acs, pc=clean(p.get('Parliament')), urban=bool(urban and pop), kind=kind,
                      ulb=clean(p.get('ULB')) or None,
                      households=int(p.get('No_HH') or 0), population=pop, male=int(p.get('TOT_M') or 0), female=int(p.get('TOT_F') or 0),
                      child06=int(p.get('P_06') or 0), sc=int(p.get('P_SC') or 0), scMale=int(p.get('M_SC') or 0), scFemale=int(p.get('F_SC') or 0),
                      st=int(p.get('P_ST') or 0), stMale=int(p.get('M_ST') or 0), stFemale=int(p.get('F_ST') or 0),
                      geom=shape(f['geometry']).buffer(0)))
ids = collections.Counter(u['id'] for u in units)
assert all(n == 1 for n in ids.values())

# arithmetic checks on every unit
for u in units:
    if u['male'] + u['female'] != u['population']:
        issue('Census arithmetic', 'medium', f"{u['name']} ({u['mandal']}, {u['district']})", f"male {u['male']:,} + female {u['female']:,} != total {u['population']:,}", 'Total kept as published', 'TGRAC polygon attributes')
    if u['sc'] > u['population'] or u['st'] > u['population']:
        issue('Census arithmetic', 'high', u['name'], 'SC or ST larger than population', 'Flagged', 'TGRAC polygon attributes')

# cross-check coded polygons against the Census 2011 frame
mismatch = [u for u in units if u['code'] and code_pop.get(u['code']) is not None and code_pop[u['code']] != u['population']]
gain = sum(u['population'] - code_pop[u['code']] for u in mismatch if u['population'] > code_pop[u['code']])
issue('Census frame', 'info', f"{len(mismatch)} village polygons",
      'Polygon population differs from the single Census 2011 village of the same code',
      'Kept the polygon figure: it is the 2011 population re-cut to the current village / urban boundary',
      f"State totals agree exactly (35,003,674 in both). The differences come from towns, outgrowths and merged villages being re-cut into today's polygons (net {gain:,} moved into coded polygons).")
nopoly = v2[~v2.census_2011_code.isin({u['code'] for u in units if u['code']})]
issue('Census frame', 'info', f"{len(nopoly)} Census 2011 units with no polygon of their own",
      f"{int(nopoly.TOT_P.sum()):,} people (mostly towns and GHMC parts)",
      'Counted inside the current urban-area polygon that contains them', 'TGRAC urban polygons carry these populations; totals reconcile to the person')

# ------------------------------------------------------------------ AC assignment checks
# Known wrong GIS tags (verified against the Delimitation Order 2008 in the Adilabad audit)
AC_FIX = {'569002': 'adilabad', '569263': 'asifabad-st'}
for u in units:
    if u['code'] in AC_FIX and u['acs'] != [AC_FIX[u['code']]]:
        issue('AC assignment', 'high', f"{u['name']} ({u['code']}), {u['oldMandal']} tahsil", f"GIS tag {', '.join(u['acs'])}",
              AC_FIX[u['code']], 'Delimitation Order 2008: whole tahsil belongs to that AC (Adilabad audit)')
        u['acs'] = [AC_FIX[u['code']]]
# isolated tags: a tahsil whose rural villages all carry one AC except 1-2 villages
by_t = collections.defaultdict(list)
for u in units:
    if u['code'] and len(u['acs']) == 1 and not u['urban']: by_t[(u['oldDistrict'], u['oldMandal'])].append(u)
stray = []
for t, us in by_t.items():
    c = collections.Counter(u['acs'][0] for u in us)
    if len(c) < 2 or len(us) < 8: continue
    major, n = c.most_common(1)[0]
    for ac, k in c.items():
        if ac != major and k <= 2: stray += [(u, major) for u in us if u['acs'][0] == ac]
for u, major in stray:
    issue('AC assignment (check)', 'medium', f"{u['name']} ({u['code']}), {u['oldMandal']} tahsil, {u['population']:,} people",
          f"GIS tags it {AC_BY_ID[u['acs'][0]]['name'] if False else u['acs'][0]} while the rest of the tahsil is {major}",
          'Kept the GIS tag (not changed)', 'May be a legitimate village-level split in the Delimitation Order 2008; verify before relying on AC totals')

AC_BY_ID = {v['id']: v for v in AC.values()}
shared = [u for u in units if len(u['acs']) > 1]
for u in shared:
    issue('AC assignment', 'high', f"{u['name']} ({u['mandal']}, {u['district']}), {u['population']:,} people",
          f"One urban polygon covers parts of {len(u['acs'])} ACs: {', '.join(AC_BY_ID[a]['name'] for a in u['acs'])}",
          'Not split: counted in no single AC (no ward-level Census data to divide it)',
          'GHMC and other city ACs are made of municipal wards; 2011 village data cannot divide a ward-built city polygon')

# ------------------------------------------------------------------ Muslim units (Census 2011 tahsil, exact only)
# Workbook rows are (district as of 2019) x (2011 tahsil). Match each row to a Census 2011 tahsil of the frame,
# check its population against the Census, then tie tahsils to today's polygons. Where polygons were re-cut across
# tahsil lines, neighbouring tahsils are merged into one cluster whose totals agree; anything else stays unavailable.
import difflib
v2all = pd.read_excel(RAW + 'Telangana_2011_Census_Reorg_Complete_v2.xlsx', sheet_name='Village_PCA_2011', dtype={'census_2011_code': str})
tah_full = v2all.groupby(['old_district', 'old_mandal']).TOT_P.sum().to_dict()
tah_ts = v2.groupby(['old_district', 'old_mandal']).TOT_P.sum().to_dict()
d2old = collections.defaultdict(set)
for (nd, od) in v2all.groupby(['new_district', 'old_district']).size().index: d2old[norm(nd)].add(od)
D19 = {'komarambheem': 'kumurambheemasifabad', 'mahbubnagar': 'mahabubnagar', 'warangalrural': 'warangal', 'warangalurban': 'hanumakonda',
       'jagtial': 'jagitial', 'jangaon': 'jangoan', 'jayashankarbhupalpally': 'jayashankarbhupalapally', 'rangareddy': 'rangareddy'}
d2old['warangal'] |= d2old.get('hanumakonda', set())
nd_tah = {(D19.get(norm(a), norm(a)), b, c) for a, b, c in v2all.groupby(['new_district', 'old_district', 'old_mandal']).size().index}
nd_tah |= {(norm(a), b, c) for a, b, c in v2all.groupby(['new_district', 'old_district', 'old_mandal']).size().index}
tidx = collections.defaultdict(list)
for k in tah_full: tidx[norm(k[1])].append(k)
mu = pd.read_excel(RAW + 'muslim population state (1).xlsx')
wb = collections.defaultdict(lambda: [0, 0])
for _, r in mu.iterrows():
    t = norm(r['Tahsil Name'])
    cands = tidx.get(t) or tidx.get((difflib.get_close_matches(t, list(tidx), n=1, cutoff=0.8) or [''])[0]) or []
    dn = norm(r['District Name']); dn = D19.get(dn, dn)
    olds = d2old.get(dn, set()) | (d2old['warangal'] if dn in ('warangal', 'hanumakonda') else set())
    c = [k for k in cands if k[0] in olds] or cands
    if len(c) > 1:  # same tahsil name in two old districts: keep the one with villages in this (new) district
        c = [k for k in c if (dn, k[0], k[1]) in nd_tah] or c
    if len(c) > 1:
        c = [k for k in c if tah_full[k] == int(r['Total Population'])] or c
    if len(c) != 1:
        issue('Muslim population', 'medium', f"{r['Tahsil Name']} ({r['District Name']})", 'Could not tie the row to one Census tahsil', 'Not used', f"{len(c)} candidates")
        continue
    wb[c[0]][0] += int(r['Total Population']); wb[c[0]][1] += int(r['Muslim Population'])
tah_mus = {}
for k, (tot, mus) in wb.items():
    if tot != tah_full[k]:
        issue('Muslim population', 'medium', f"{k[1]} tahsil ({k[0]})", f"Workbook population {tot:,}", 'Not used', f"Census 2011 PCA total for the tahsil is {tah_full[k]:,}")
    elif tah_ts.get(k, 0) != tah_full[k]:
        issue('Muslim population', 'low', f"{k[1]} tahsil ({k[0]})", f"Part of the tahsil ({tah_full[k] - tah_ts.get(k, 0):,} people) went to Andhra Pradesh (Polavaram)",
              'Not used (Muslim split unknown)', 'Census 2011 frame, change_status TRANSFERRED_TO_AP_POLAVARAM')
    else:
        tah_mus[k] = mus
for k in tah_ts:
    if k not in wb: issue('Muslim population', 'medium', f"{k[1]} tahsil ({k[0]})", 'No row in the Muslim workbook', 'Shown as unavailable', '')
# today's polygons -> Census tahsil
code_tah = {}
for _, r in v2.sort_values('TOT_P').iterrows(): code_tah[r.census_2011_code] = (r.old_district, r.old_mandal)
tg2tah = collections.defaultdict(collections.Counter)
for u in units:
    if u['code'] in code_tah: tg2tah[(u['oldDistrict'], u['oldMandal'])][code_tah[u['code']]] += 1
od_names = {norm(k[0]): k[0] for k in tah_ts}
def tah_by_name(od, om):
    o = od_names.get(norm(od)) or od_names.get((difflib.get_close_matches(norm(od), list(od_names), n=1, cutoff=0.75) or [''])[0])
    if not o: return None
    cand = {norm(k[1]): k for k in tah_ts if k[0] == o}
    m = cand.get(norm(om)) or cand.get((difflib.get_close_matches(norm(om), list(cand), n=1, cutoff=0.75) or [''])[0])
    return m
for u in units:
    peer = tg2tah[(u['oldDistrict'], u['oldMandal'])]
    u['tah'] = code_tah.get(u['code']) or (peer.most_common(1)[0][0] if peer else tah_by_name(u['oldDistrict'], u['oldMandal']))
nomatch = [u for u in units if u['tah'] is None and u['population']]
if nomatch:
    issue('Muslim population', 'low', f"{len(nomatch)} polygons", f"No 2011 tahsil could be identified ({sum(u['population'] for u in nomatch):,} people)", 'Muslim unavailable for areas containing them', ', '.join(sorted({u['oldMandal'] for u in nomatch}))[:200])
poly_pop = collections.Counter()
for u in units: poly_pop[u['tah']] += u['population']
# clusters: start with every tahsil alone; merge mismatched tahsils of the same old district into one cluster
cluster = {k: k for k in poly_pop}
bad = [k for k in poly_pop if k is None or poly_pop[k] != tah_ts.get(k)]
by_od = collections.defaultdict(list)
for k in bad: by_od[k[0] if k else None].append(k)
from itertools import combinations
for od, ks in by_od.items():
    left = [k for k in ks if k is not None]
    diff = {k: poly_pop[k] - (tah_ts.get(k) or 0) for k in left}
    n_cl = 0
    for size in range(2, len(left) + 1):  # smallest groups whose differences cancel out
        for combo in combinations(sorted(left, key=str), size):
            if all(k in left for k in combo) and sum(diff[k] for k in combo) == 0:
                n_cl += 1
                for k in combo: cluster[k] = ('cluster', f'{od}-{n_cl}'); left.remove(k)
    for k in left: cluster[k] = ('cluster', f'{od}-rest')
    if None in ks: cluster[None] = ('cluster', 'none')
units_by_c = collections.defaultdict(list)
for u in units:
    if u['population'] == 0: u['muUnit'] = None; continue
    units_by_c[cluster[u['tah']]].append(u)

muslim_units = {}
used = 0
for c, us in units_by_c.items():
    tahs = sorted({u['tah'] for u in us}, key=str)
    pop = sum(u['population'] for u in us)
    census = sum(tah_ts.get(t, 0) for t in tahs if t)
    ok = all(t in tah_mus for t in tahs) and pop == census
    key = slug('|'.join(f'{t[0]}-{t[1]}' if t else 'none' for t in tahs))[:60] if c[0] == 'cluster' else slug(f'{c[0]}-{c[1]}')
    if c[0] == 'cluster': key = 'c-' + slug(str(c[1]))
    name = (f"{tahs[0][1]} tahsil (2011)" if len(tahs) == 1 and tahs[0] else ' + '.join(t[1] for t in tahs if t) + ' tahsils (2011, merged: towns re-cut across them)')
    muslim_units[key] = dict(villages=len(us), muslim=sum(tah_mus[t] for t in tahs) if ok else None, name=name)
    if ok: used += len(tahs)
    for u in us: u['muUnit'] = key
    if not ok and c[0] == 'cluster':
        issue('Muslim population', 'low', name, f"Today's polygons hold {pop:,} people vs {census:,} in the Census tahsils", 'Shown as unavailable', 'Polygons re-cut across tahsil lines could not be reconciled')

def muslim_for(us):
    have = collections.Counter(u['muUnit'] for u in us if u['muUnit'])
    tot = 0
    for t, n in have.items():
        m = muslim_units[t]
        if m['muslim'] is None or n != m['villages']: return None
        tot += m['muslim']
    return tot

# ------------------------------------------------------------------ caste roll (Nirmal, from the corrected Adilabad dataset)
caste = {}; roll_mandal = {}
if os.path.exists(ADILABAD):
    ad = json.load(open(ADILABAD))
    for v in ad['villages']:
        if v.get('casteProfile') and v['censusCode'] and not v['id'].endswith('-B'): caste[v['censusCode']] = v['casteProfile']
    for m in ad['mandals']:
        if m.get('rollSummary'): roll_mandal[(m['district'].replace('Kumurambheem Asifabad', 'Kumurambheem Asifabad'), m['name'])] = (m['rollSummary'], m.get('rollUnassigned'))

# ------------------------------------------------------------------ records
def r5(x): return round(x, 5)
def bbox(g):
    a = g.bounds; return [r5(a[0]), r5(a[1]), r5(a[2]), r5(a[3])]
mandal_id = {}
for u in units:
    key = (u['district'], u['mandal'])
    mandal_id.setdefault(key, slug(u['mandal']) if sum(1 for k in mandal_id if k[1] == u['mandal']) == 0 else slug(u['district'] + ' ' + u['mandal']))
# guarantee unique ids where a mandal name repeats across districts
names = collections.Counter(k[1] for k in {(u['district'], u['mandal']) for u in units})
for k in list(mandal_id):
    mandal_id[k] = slug(k[1]) if names[k[1]] == 1 else slug(f'{k[1]} {k[0]}')
assert len(set(mandal_id.values())) == len(mandal_id)

villages = []
for u in units:
    g = u['geom']
    a = u['acs'][0] if len(u['acs']) == 1 else None
    lp = g.representative_point().coords[0] if not g.is_empty else None
    villages.append(dict(
        id=u['id'], censusCode=u['code'], name=u['name'], district=u['district'], mandalId=mandal_id[(u['district'], u['mandal'])], mandalName=u['mandal'],
        oldMandal=u['oldMandal'], acId=a, acName=AC_BY_ID[a]['name'] if a else ' + '.join(AC_BY_ID[x]['name'] for x in u['acs']),
        acIds=u['acs'], pcName=u['pc'].title().replace('(Sc)', '(SC)').replace('(St)', '(ST)'),
        areaType=u['kind'], urban=u['urban'], ulb=u['ulb'],
        households=u['households'], population=u['population'], male=u['male'], female=u['female'],
        sc=u['sc'], scMale=u['scMale'], scFemale=u['scFemale'], st=u['st'], stMale=u['stMale'], stFemale=u['stFemale'],
        scSt=u['sc'] + u['st'], child06=u['child06'], literate=0,
        casteProfile=caste.get(u['code']) if u['code'] else None, muUnit=u['muUnit'],
        bbox=bbox(g) if not g.is_empty else None, labelPoint=[r5(lp[0]), r5(lp[1])] if lp else None))
assert sum(v['population'] for v in villages) == 35003674

SUMF = ['population', 'male', 'female', 'sc', 'scMale', 'scFemale', 'st', 'stMale', 'stFemale', 'households', 'literate', 'child06']
VBY = {v['id']: v for v in villages}
def agg(vs):
    o = {k: sum(v[k] for v in vs) for k in SUMF}
    o['scSt'] = o['sc'] + o['st']
    o['urban'] = sum(v['population'] for v in vs if v['urban']); o['rural'] = o['population'] - o['urban']
    p = o['population'] or 1
    o['scPct'] = round(o['sc'] / p * 100, 4); o['stPct'] = round(o['st'] / p * 100, 4)
    o['scStPct'] = round(o['scSt'] / p * 100, 4); o['urbanPct'] = round(o['urban'] / p * 100, 4)
    m = muslim_for([u for u in units if u['id'] in {v['id'] for v in vs}]) if vs else None
    o['muslim'] = m; o['muslimPct'] = round(m / p * 100, 4) if m is not None else None
    o['villageCount'] = len(vs); o['inhabited'] = sum(1 for v in vs if v['population'] > 0)
    xs = [v['bbox'] for v in vs if v['bbox']]
    o['bbox'] = [min(b[0] for b in xs), min(b[1] for b in xs), max(b[2] for b in xs), max(b[3] for b in xs)] if xs else None
    return o
UBY = {u['id']: u for u in units}
def muslim_ids(ids): return muslim_for([UBY[i] for i in ids])
def agg_fast(vs):
    o = {k: sum(v[k] for v in vs) for k in SUMF}
    o['scSt'] = o['sc'] + o['st']
    o['urban'] = sum(v['population'] for v in vs if v['urban']); o['rural'] = o['population'] - o['urban']
    p = o['population'] or 1
    for k, n in [('scPct', 'sc'), ('stPct', 'st'), ('scStPct', 'scSt'), ('urbanPct', 'urban')]: o[k] = round(o[n] / p * 100, 4)
    m = muslim_ids([v['id'] for v in vs]) if vs else None
    o['muslim'] = m; o['muslimPct'] = round(m / p * 100, 4) if m is not None else None
    o['villageCount'] = len(vs); o['inhabited'] = sum(1 for v in vs if v['population'] > 0)
    xs = [v['bbox'] for v in vs if v['bbox']]
    o['bbox'] = [min(b[0] for b in xs), min(b[1] for b in xs), max(b[2] for b in xs), max(b[3] for b in xs)] if xs else None
    return o

# ------------------------------------------------------------------ constituencies
PM = {'BHRS': 'BRS', 'INC': 'INC', 'BJP': 'BJP', 'AIMIM': 'AIMIM'}
# Parliamentary constituencies by AC number, Delimitation of Parliamentary and Assembly
# Constituencies Order 2008 (the GIS 'Parliament' tag is blank or wrong for 22 city/Warangal ACs).
PC_ACS = {
    'Adilabad (ST)': [1, 5, 6, 7, 8, 9, 10], 'Peddapalle (SC)': [2, 3, 4, 22, 23, 24, 25],
    'Karimnagar': [26, 27, 28, 29, 30, 31, 32], 'Nizamabad': [11, 12, 17, 18, 19, 20, 21],
    'Zahirabad': [13, 14, 15, 16, 35, 36, 38], 'Medak': [33, 34, 37, 39, 40, 41, 42],
    'Malkajgiri': [43, 44, 45, 46, 47, 49, 71], 'Secunderabad': [57, 59, 60, 61, 62, 63, 70],
    'Hyderabad': [58, 64, 65, 66, 67, 68, 69], 'Chevella': [50, 51, 52, 53, 54, 55, 56],
    'Mahabubnagar': [72, 73, 74, 75, 76, 77, 84], 'Nagarkurnool (SC)': [78, 79, 80, 81, 82, 83, 85],
    'Nalgonda': [86, 87, 88, 89, 90, 91, 92], 'Bhuvanagiri': [48, 93, 94, 95, 96, 97, 98],
    'Warangal (SC)': [99, 100, 104, 105, 106, 107, 108], 'Mahabubabad (ST)': [101, 102, 103, 109, 110, 111, 119],
    'Khammam': [112, 113, 114, 115, 116, 117, 118],
}
PC_OF_NO = {n: pc for pc, ns in PC_ACS.items() for n in ns}
assert sorted(PC_OF_NO) == list(range(1, 120))
PC_OF_ID = {AC_BY_NO[n]['id']: pc for n, pc in PC_OF_NO.items()}
for v in villages:
    pcs = sorted({PC_OF_ID[x] for x in v['acIds']})
    v['pcName'] = ' + '.join(pcs)
STATE_POP = 35003674
avg = STATE_POP / 119
constituencies = []
for no in range(1, 120):
    meta = AC_BY_NO[no]; cid = meta['id']
    vs = [v for v in villages if v['acId'] == cid]
    sh = [v for v in villages if v['acId'] is None and cid in v['acIds']]
    a = agg_fast(vs)
    e = eci[str(no)]; cs = sorted(e['cands'], key=lambda k: -k['votes'])
    parties = {'BRS': 0, 'INC': 0, 'BJP': 0, 'AIMIM': 0, 'Others': 0}
    for k in e['cands']: parties[PM.get(k['party'], 'Others')] += k['votes']
    c = csv_by_no[no]; s = ssr_by_no[no]
    ratio = a['population'] / s.total_electors if s.total_electors else 0
    reliable = not sh and 0.75 <= ratio <= 1.6
    pc = PC_OF_NO[no]
    a.update(dict(id=cid, no=no, name=meta['name'], reservation=meta['reservation'], parliamentConstituency=pc,
                  districts=sorted({v['district'] for v in vs + sh}), mandalIds=sorted({v['mandalId'] for v in vs + sh}),
                  mandalCount=len({v['mandalId'] for v in vs + sh}),
                  sharedVillageIds=[v['id'] for v in sh], sharedPopulation=sum(v['population'] for v in sh),
                  populationReliable=reliable, popPerElector=round(ratio, 3),
                  election2023=dict(electors=e['electors'], votesPolled=e['total'], postal=e['postal'], turnoutPct=e['turnout'],
                                    nota=sum(k['votes'] for k in e['cands'] if k['party'] == 'NOTA'),
                                    winner=dict(candidate=c.winning_candidate.title(), party=PM.get(cs[0]['party'], cs[0]['party']), votes=cs[0]['votes'], votePct=round(cs[0]['votes'] / e['total'] * 100, 2)),
                                    runnerUp=dict(candidate=c.runner_up_candidate.title(), party=PM.get(cs[1]['party'], cs[1]['party']), votes=cs[1]['votes'], votePct=round(cs[1]['votes'] / e['total'] * 100, 2)),
                                    margin=cs[0]['votes'] - cs[1]['votes'], parties=parties,
                                    candidates=[dict(party=k['party'], votes=k['votes']) for k in cs]),
                  ssr2025=dict(pollingStations=int(s.polling_stations), male=int(s.male_electors), female=int(s.female_electors), thirdGender=int(s.tg_electors),
                               ordinary=int(s.general_electors_total), service=int(s.service_electors), total=int(s.total_electors)),
                  deviationPct=round((a['population'] - avg) / avg * 100, 2) if reliable else None,
                  populationSharePct=round(a['population'] / STATE_POP * 100, 3)))
    if not reliable:
        why = (f"{len(sh)} shared city polygon(s) with {a['sharedPopulation'] if False else sum(v['population'] for v in sh):,} people cannot be divided between ACs" if sh
               else f"2011 population {a['population']:,} vs {int(s.total_electors):,} electors in 2025 (ratio {ratio:.2f}) points to city polygons tagged to a neighbouring AC")
        issue('AC population', 'high', meta['name'], f"Village-sum population {a['population']:,}", 'Marked as not reliable; no deviation computed', why)
    constituencies.append(a)

# ------------------------------------------------------------------ mandals, districts, region
mandals = []
for (d, m), mid in sorted(mandal_id.items(), key=lambda x: (x[0][0], x[0][1])):
    vs = [v for v in villages if v['mandalId'] == mid]
    a = agg_fast(vs)
    acs = collections.Counter()
    for v in vs:
        for x in v['acIds']: acs[x] += v['population'] / len(v['acIds'])
    top = [k for k, _ in acs.most_common()]
    rs = roll_mandal.get((d, m))
    a.update(dict(id=mid, name=m, gisName=m, district=d, acIds=top, acId=top[0] if top else None,
                  acPopulation={k: int(n) for k, n in acs.items()}, oldMandals=sorted({v['oldMandal'] for v in vs}),
                  acName=AC_BY_ID[top[0]]['name'] if top else '', pcName=vs[0]['pcName'] if vs else '',
                  split=len(acs) > 1, rollSummary=rs[0] if rs else None, rollUnassigned=rs[1] if rs else None))
    mandals.append(a)
districts = []
for d in sorted({v['district'] for v in villages}):
    vs = [v for v in villages if v['district'] == d]
    a = agg_fast(vs); a.update(dict(name=d, id=slug(d), mandalCount=len({v['mandalId'] for v in vs}), acIds=sorted({x for v in vs for x in v['acIds']})))
    districts.append(a)
region = agg_fast(villages)
region.update(dict(name='Telangana', mandalCount=len(mandals), acCount=119,
                   electors2023=sum(c['election2023']['electors'] for c in constituencies),
                   votesPolled2023=sum(c['election2023']['votesPolled'] for c in constituencies),
                   ssr2025=sum(c['ssr2025']['total'] for c in constituencies),
                   pollingStations=sum(c['ssr2025']['pollingStations'] for c in constituencies)))
towns = []
for v in villages:
    if v['urban']:
        towns.append(dict(code=v['censusCode'] or v['id'], name=v['name'], mandals=[v['mandalName']], acId=v['acId'], acName=v['acName'], district=v['district'],
                          population=v['population'], sc=v['sc'], st=v['st'], villageIds=[v['id']]))

# ------------------------------------------------------------------ geometry
def rnd(o):
    if isinstance(o, float): return round(o, 5)
    if isinstance(o, (list, tuple)): return [rnd(x) for x in o]
    if isinstance(o, dict): return {k: rnd(v) for k, v in o.items()}
    return o
def fc(feats): return dict(type='FeatureCollection', features=[dict(type='Feature', properties=p, geometry=rnd(mapping(g))) for p, g in feats])
def dump(obj, path): json.dump(obj, open(path, 'w'), separators=(',', ':'), ensure_ascii=False)

by_d = collections.defaultdict(list)
for u, v in zip(units, villages):
    if u['geom'].is_empty: continue
    by_d[v['district']].append(({'id': v['id'], 'm': v['mandalId'], 'a': v['acId'] or 'shared'}, u['geom'].simplify(0.00025, preserve_topology=True)))
for d, feats in by_d.items():
    dump(fc(feats), os.path.join(PUB, slug(d) + '.geojson'))

mfe = []
mgeo = {}
for m in mandals:
    g = unary_union([u['geom'] for u in units if mandal_id[(u['district'], u['mandal'])] == m['id']]).buffer(0.0002).buffer(-0.0002)
    mgeo[m['id']] = g
    m['labelPoint'] = [r5(c) for c in g.representative_point().coords[0]]
    mfe.append(({'id': m['id'], 'name': m['name'], 'a': m['acId'] or 'shared', 'd': slug(m['district'])}, g.simplify(0.0006, preserve_topology=True)))
dump(fc(mfe), os.path.join(OUT, 'mandals.geojson'))
dfe = []
for d in districts:
    g = unary_union([mgeo[m['id']] for m in mandals if m['district'] == d['name']]).buffer(0.0005).buffer(-0.0005)
    d['labelPoint'] = [r5(c) for c in g.representative_point().coords[0]]
    dfe.append(({'name': d['name'], 'id': d['id']}, g.simplify(0.0008, preserve_topology=True)))
dump(fc(dfe), os.path.join(OUT, 'districts.geojson'))
state_shape = unary_union([mgeo[m['id']] for m in mandals]).buffer(0.001).buffer(-0.001)
acg = json.load(open(RAW + 'adilabad_data/raw/datameet_extracted/ac.geojson'))
afe = []
for f in acg['features']:
    p = f['properties']
    if p.get('ST_NAME') != 'ANDHRA PRADESH' or not (1 <= int(p.get('AC_NO') or 0) <= 119): continue
    c = constituencies[int(p['AC_NO']) - 1]
    assert ac_norm(c['name']).startswith(ac_key(p['AC_NAME'])[:10]) or AC.get(ac_key(p['AC_NAME']), {}).get('no') == c['no'], p['AC_NAME']
    g = shape(f['geometry']).buffer(0).intersection(state_shape)  # 2008 lines include the Polavaram area now in AP
    c['labelPoint'] = [r5(x) for x in g.representative_point().coords[0]]
    afe.append(({'id': c['id'], 'name': c['name']}, g.simplify(0.0008, preserve_topology=True)))
assert len(afe) == 119
dump(fc(afe), os.path.join(OUT, 'constituencies.geojson'))

# multi-piece mandals -> selectable parts (map/selection only)
parts = {}
for m in mandals:
    g = mgeo[m['id']]
    if g.geom_type != 'MultiPolygon': continue
    pieces = sorted([p for p in g.geoms if p.area > 2e-5], key=lambda p: p.centroid.x)
    if len(pieces) < 2: continue
    mem = [[] for _ in pieces]
    for u in units:
        if mandal_id[(u['district'], u['mandal'])] != m['id'] or u['geom'].is_empty: continue
        best = max(range(len(pieces)), key=lambda i: pieces[i].intersection(u['geom']).area)
        mem[best].append(u['id'])
    keep = [(p, ids) for p, ids in zip(pieces, mem) if ids]
    if len(keep) < 2: continue
    lab = ['West', 'East'] if len(keep) == 2 else [None] * len(keep)
    parts[m['id']] = []
    for i, (p, ids) in enumerate(keep):
        lp = p.representative_point()
        parts[m['id']].append(dict(id=f"{m['id']}~{chr(65 + i)}", mandalId=m['id'],
                                   label=f"Part {chr(65 + i)}" + (f" ({lab[i]})" if lab[i] else ''), villageIds=sorted(ids),
                                   population=sum(VBY[x]['population'] for x in ids), labelPoint=[r5(lp.x), r5(lp.y)], bbox=bbox(p),
                                   geometry=rnd(mapping(p.simplify(0.0006, preserve_topology=True)))))
dump(parts, os.path.join(OUT, 'mandal-parts.json'))

# ------------------------------------------------------------------ meta + write
caste_vs = [v for v in villages if v['casteProfile']]
meta = dict(title='Telangana — Census 2011 on Today\'s Map', censusYear=2011, analysisYear=2026,
            generatedAt=pd.Timestamp.now('UTC').isoformat(),
            lokSabha=sorted({c['parliamentConstituency'] for c in constituencies}),
            casteCoverage=dict(villages=len(caste_vs), mandals=sorted({v['mandalName'] for v in caste_vs}), records=sum(v['casteProfile']['records'] for v in caste_vs)),
            muslimCoverage=dict(mandals=sum(1 for m in mandals if m['muslim'] is not None), acs=sum(1 for c in constituencies if c['muslim'] is not None),
                                districts=sum(1 for d in districts if d['muslim'] is not None), tahsils=used),
            reliableAcs=sum(1 for c in constituencies if c['populationReliable']),
            sources=[
                dict(name='TGRAC village and urban-area polygons with Census 2011 PCA counts', file='telangana_villages_tgrac.geojson', use='Map, current district/mandal of every unit, population, SC/ST, AC/PC tags'),
                dict(name='Census 2011 PCA, Telangana reorganised frame', file='Telangana_2011_Census_Reorg_Complete_v2.xlsx', use='Cross-check of every coded village'),
                dict(name='ECI 2023 detailed results (Form 21), 119 ACs', file='eci_2023_telangana_119_results.pdf / .csv', use='Electors, votes, winner, party totals (both files agree)'),
                dict(name='CEO Telangana SSR-2025 electors summary', file='ssr_2025_telangana_electors.pdf / .csv', use='2025 electors, polling stations (both files agree)'),
                dict(name='Census 2011 Muslim population by tahsil', file='muslim population state (1).xlsx', use='Muslim population (exact whole-tahsil units only)'),
                dict(name='AC boundaries 2008 (DataMeet)', file='ac.geojson', use='AC lines on the map'),
                dict(name='Nirmal electoral-roll caste enumeration', file='Master file Final Nirmal.xlsx (via Adilabad dashboard)', use='Religion / caste profile, 8 Nirmal mandals'),
            ])
data = dict(meta=meta, muslimUnits=muslim_units, region=region, districts=districts, constituencies=constituencies, mandals=mandals, villages=villages, towns=towns)
dump(rnd(data), os.path.join(OUT, 'data.json'))
json.dump(issues, open(os.path.join(OUT, 'issues.json'), 'w'), indent=1, ensure_ascii=False)
print('units', len(villages), 'mandals', len(mandals), 'districts', len(districts), 'parts', len(parts))
print('muslim', meta['muslimCoverage'], 'reliable ACs', meta['reliableAcs'], 'stray tags', len(stray), 'shared', len(shared))
print('issues', len(issues), collections.Counter(i['category'] for i in issues))
