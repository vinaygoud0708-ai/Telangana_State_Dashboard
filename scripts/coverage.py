"""Clean village coverage for the scenario planner.

The per-district village files (public/villages/*.geojson) are simplified one polygon at a time, so neighbours
no longer share exact edges (small gaps and overlaps). This rebuilds a gap-free, overlap-free partition:
all village outlines are noded together, polygonized into faces, and each face goes to the village that
covers most of it (gaps go to the neighbour sharing the longest edge). Neighbours then share identical
edges, so TopoJSON can draw proposed AC / PC boundaries exactly.

Output: scripts/coverage.geojson (input to scripts/topo.mjs). Population data is not touched.
"""
import glob, json, os, sys, collections
import shapely
from shapely.geometry import shape, mapping
from shapely.ops import unary_union, polygonize
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', 'public', 'villages')
OUT = os.path.join(HERE, 'coverage.geojson')
GRID = 1e-6

ids, geoms = [], []
for f in sorted(glob.glob(os.path.join(SRC, '*.geojson'))):
    for ft in json.load(open(f))['features']:
        g = shapely.set_precision(shapely.make_valid(shape(ft['geometry'])), GRID)
        g = unary_union([p for p in getattr(g, 'geoms', [g]) if p.geom_type in ('Polygon', 'MultiPolygon')])
        ids.append(ft['properties']['id']); geoms.append(g)
print('villages', len(ids), file=sys.stderr)

lines = unary_union([g.boundary for g in geoms])          # nodes every outline against every other
faces = list(polygonize(lines))
print('faces', len(faces), file=sys.stderr)
tree = STRtree(geoms)
owner = [None] * len(faces)
gaps = []
for i, f in enumerate(faces):
    pt = f.representative_point()
    best, area = None, 0.0
    for j in tree.query(f):
        if not geoms[j].intersects(pt) and not geoms[j].intersects(f):
            continue
        a = geoms[j].intersection(f).area
        if a > area: best, area = j, a
    if best is not None and area >= 0.5 * f.area: owner[i] = best
    else: gaps.append(i)
# gaps (and slivers no village mostly covers): give to the owned neighbour with the longest shared edge
ftree = STRtree(faces)
for _ in range(5):
    left = []
    for i in gaps:
        f = faces[i]; best, length = None, 0.0
        for k in ftree.query(f):
            if owner[k] is None or k == i: continue
            l = f.boundary.intersection(faces[k].boundary).length
            if l > length: best, length = owner[k], l
        if best is None: left.append(i)
        else: owner[i] = best
    gaps = left
    if not gaps: break
# faces outside every village that touch nothing owned are outside the state: drop them
outside = sum(1 for i in gaps)
by = collections.defaultdict(list)
for i, o in enumerate(owner):
    if o is not None: by[o].append(faces[i])
feats = []
missing = []
for j, vid in enumerate(ids):
    if j not in by: missing.append(vid); continue
    g = unary_union(by[j])
    feats.append(dict(type='Feature', properties=dict(id=vid), geometry=mapping(g)))
json.dump(dict(type='FeatureCollection', features=feats), open(OUT, 'w'), separators=(',', ':'))
print('written', len(feats), 'missing', missing, 'unowned faces dropped', outside, file=sys.stderr)
