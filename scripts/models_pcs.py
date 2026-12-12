"""Lok Sabha (PC) outlines for the imported plans -> public/models/plans/<code>.pcs.json

    python3 scripts/models_pcs.py <path to imported-models>

The exported AC shapes were simplified one by one, so neighbouring ACs do not share exact edges and a PC line
cannot be found from shared edges. Statewide plans ship their own PC shapes (used as they are); for the 14-seat
Adilabad plans the PC shape is the union of its ACs, with tiny gaps between ACs closed first.
Run after scripts/models.mjs (it reads public/models/catalog.json for the AC -> PC lists).
"""
import json, os, sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union

src = sys.argv[1]
web = os.path.join(src, '_web-exports', 'plans')
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'models', 'plans')
cat = json.load(open(os.path.join(out, '..', 'catalog.json')))
EPS = 0.0009  # ~100 m in degrees: closes slivers between separately simplified ACs


def rnd(o):
    if isinstance(o, (list, tuple)):
        if o and isinstance(o[0], (int, float)):
            return [round(o[0], 5), round(o[1], 5)]
        return [rnd(x) for x in o]
    return o


def write(code, feats):
    fc = {'type': 'FeatureCollection', 'features': feats}
    p = os.path.join(out, f'{code}.pcs.json')
    json.dump(fc, open(p, 'w'), separators=(',', ':'))
    print(code, len(feats), 'PCs', os.path.getsize(p), 'bytes')


for plan in cat['plans']:
    code = plan['code']
    if not plan['pcs']:
        continue
    given = os.path.join(web, f'{code}_pcs.geojson')
    feats = []
    if os.path.exists(given):
        for f in json.load(open(given))['features']:
            g = shape(f['geometry']).buffer(0).simplify(0.0004)
            feats.append({'type': 'Feature', 'properties': {'no': int(f['properties']['pc'])}, 'geometry': rnd(mapping(g))})
    else:
        acs = {int(f['properties']['seat']): shape(f['geometry']).buffer(0) for f in json.load(open(os.path.join(web, f'{plan["geo"]}_acs.geojson')))['features']}
        for pc in plan['pcs']:
            g = unary_union([acs[n].buffer(EPS) for n in pc['acs']]).buffer(-EPS).simplify(0.0003)
            if g.geom_type == 'MultiPolygon':  # drop crumbs left by the buffer
                g = unary_union([p for p in g.geoms if p.area > 1e-5])
            feats.append({'type': 'Feature', 'properties': {'no': pc['no']}, 'geometry': rnd(mapping(g))})
    write(code, feats)
