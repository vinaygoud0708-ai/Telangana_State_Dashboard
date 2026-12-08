"""Parse ECI 2023 Telangana Form-21 detailed results (all 119 ACs) into scripts/eci2023.json.

Every AC must reconcile: sum of candidate totals (incl. NOTA) == TURN OUT TOTAL.
"""
import json, os, re, sys
import pdfplumber

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.environ.get('TELANGANA_RAW', '/mnt/user-data/uploads/Adilabad&Nirmal all files').rstrip('/')
PDF = RAW + '/telangana_state_data/eci_2023_telangana_119_results.pdf'

txt = ''
with pdfplumber.open(PDF) as p:
    for pg in p.pages:
        txt += (pg.extract_text() or '') + '\n'
res, cur = {}, None
for line in txt.split('\n'):
    m = re.match(r'Constituency (\d+) - (.+?) TOTAL ELECTORS (\d+)', line)
    if m:
        cur = {'no': int(m.group(1)), 'name': m.group(2).strip(), 'electors': int(m.group(3)), 'cands': []}
        res[cur['no']] = cur
        continue
    if not cur:
        continue
    m = re.match(r'TURN OUT TOTAL: (\d+) (\d+) (\d+) ([\d.]+)', line)
    if m:
        cur['general'], cur['postal'], cur['total'], cur['turnout'] = int(m.group(1)), int(m.group(2)), int(m.group(3)), float(m.group(4))
        continue
    m = re.search(r'\b(GENERAL|SC|ST|NOTA)\s+(\S+)\s.*?(\d+)\s+(\d+)\s+(\d+)\s+(\S+)(\s+\d+)?$', line)
    if m and int(m.group(3)) + int(m.group(4)) == int(m.group(5)):
        party = m.group(2) if m.group(1) != 'NOTA' else 'NOTA'
        cur['cands'].append({'party': party, 'votes': int(m.group(5))})
# Page-break garbles one candidate line in AC 81 (Nagarkurnool): "13 Vanguri Jayashanker ... BARESP ... 150 0 150".
FIX = {81: {'party': 'BARESP', 'votes': 150}}
for n, cand in FIX.items():
    if sum(x['votes'] for x in res[n]['cands']) + cand['votes'] == res[n]['total']:
        res[n]['cands'].append(cand)
bad = []
for n, c in res.items():
    s = sum(x['votes'] for x in c['cands'])
    if s != c.get('total'):
        bad.append((n, c['name'], s, c.get('total')))
print(len(res), 'ACs parsed;', 'mismatches:', bad)
if len(res) != 119 or bad:
    sys.exit(1)
json.dump(res, open(os.path.join(HERE, 'eci2023.json'), 'w'), indent=1)
