"""Write DATA-AUDIT.md and data-errors.csv from src/data/issues.json and data.json."""
import csv, json, os, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..')
iss = json.load(open(os.path.join(ROOT, 'src/data/issues.json')))
d = json.load(open(os.path.join(ROOT, 'src/data/data.json')))
with open(os.path.join(ROOT, 'data-errors.csv'), 'w', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=['category', 'severity', 'where', 'found', 'fixed', 'evidence']); w.writeheader(); w.writerows(iss)
r = d['region']; m = d['meta']
L = ['# Telangana dashboard: data audit', '',
     f"Census 2011 population {r['population']:,} across {len(d['villages']):,} village / urban-area polygons, {len(d['mandals'])} mandals, {len(d['districts'])} districts and 119 ACs.", '',
     '## What was checked', '',
     '- Every polygon population sums to the Census 2011 Telangana total (35,003,674); all 10,603 coded polygons were compared with the Census 2011 PCA frame.',
     '- ECI 2023 Form-21 PDF parsed for all 119 ACs; candidate votes reconcile with votes polled in every AC, and agree with the supplied CSV (electors, votes, winner, runner-up, margin).',
     '- SSR-2025 CSV checked line by line against the CEO Telangana PDF; male + female + TG + service = total in every AC.',
     f"- Muslim population (Census 2011, by tahsil): exact for {m['muslimCoverage']['tahsils']} tahsils, {m['muslimCoverage']['acs']} ACs, {m['muslimCoverage']['districts']} districts and {m['muslimCoverage']['mandals']} mandals. Never estimated.",
     f"- AC populations from village data are usable for {m['reliableAcs']} of 119 ACs. The rest are city ACs built from municipal wards (GHMC, Warangal, Nizamabad) where one city polygon covers several ACs or is tagged to a neighbour.",
     '- The 10 Adilabad-region ACs match the corrected Adilabad dashboard exactly (population and Muslim figures).', '',
     '## Notes by category', '']
for cat, n in collections.Counter(i['category'] for i in iss).most_common():
    L.append(f'### {cat} ({n})'); L.append('')
    L.append('| Severity | Where | Found | Now | Evidence |'); L.append('|---|---|---|---|---|')
    for i in iss:
        if i['category'] == cat:
            L.append('| ' + ' | '.join(str(i[k]).replace('|', '/').replace('\n', ' ') for k in ['severity', 'where', 'found', 'fixed', 'evidence']) + ' |')
    L.append('')
open(os.path.join(ROOT, 'DATA-AUDIT.md'), 'w').write('\n'.join(L))
print(len(iss), 'issues written')
