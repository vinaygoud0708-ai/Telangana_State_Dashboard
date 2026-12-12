"""Border pieces between the mandal units of the Plan editor -> public/models/edges-<dataset>.json

    python3 scripts/models_edges.py

Reads public/models/pc-editor.json (written by scripts/models.mjs). The unit shapes were simplified one by one, so
two neighbouring mandals do not share exact edges and seat lines cannot be found from shared edges. Instead every
unit's outline is cut into pieces, each tagged with the neighbour it runs along (within EPS = 250 m) or -1 for the
outer edge. Units that overlap (alternative versions of the same ground used by different plans) are not neighbours. The editor then draws a seat line along a piece when the two sides are in different seats, so the lines
follow every edit. Coordinates stay in the data's own units (UTM 44N metres / 100, y down).
"""
import json, os
from shapely.geometry import Polygon, LineString, MultiLineString, GeometryCollection
from shapely.ops import unary_union, linemerge
from shapely import STRtree

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'models')
EPS = 2.5
MIN_LEN = 0.6  # drop crumbs shorter than 60 m


def unit_geom(path):
    rings = []
    for r in path.split('M'):
        r = r.replace('Z', '').strip()
        if r:
            pts = [tuple(map(float, p.split(','))) for p in r.split('L')]
            if len(pts) >= 3:
                rings.append(Polygon(pts))
    rings.sort(key=lambda p: -abs(p.area))
    shells = []
    for p in rings:
        host = next((s for s in shells if s[0].contains(p.representative_point())), None)
        if host is not None:
            host[1].append(list(p.exterior.coords))
        else:
            shells.append([p, []])
    return unary_union([Polygon(s[0].exterior.coords, s[1]).buffer(0) for s in shells])


def lines_of(g):
    if g.is_empty:
        return []
    if isinstance(g, LineString):
        return [g]
    if isinstance(g, (MultiLineString, GeometryCollection)):
        out = []
        for x in g.geoms:
            out += lines_of(x)
        return out
    return []


def flat(line):
    out = []
    for x, y in line.coords:
        out += [round(x), round(y)]
    # drop repeated points after rounding
    pts = [(out[i], out[i + 1]) for i in range(0, len(out), 2)]
    ded = [pts[0]] + [p for a, p in zip(pts, pts[1:]) if p != a]
    return [c for p in ded for c in p] if len(ded) >= 2 else []


def main():
    data = json.load(open(os.path.join(ROOT, 'pc-editor.json')))
    for ds, d in data['datasets'].items():
        G = [unit_geom(u['path']) for u in d['units']]
        tree = STRtree(G)
        pieces = []
        for i, g in enumerate(G):
            b = g.boundary
            near = [int(j) for j in tree.query(g.buffer(EPS)) if int(j) != i and G[int(j)].distance(g) <= EPS]
            # skip alternative versions of the same ground (e.g. whole Soan vs its parts): they overlap, not touch
            near = [j for j in near if g.intersection(G[j]).area <= 0.05 * min(g.area, G[j].area)]
            bufs = {j: G[j].buffer(EPS) for j in near}
            for j in near:
                part = linemerge(lines_of(b.intersection(bufs[j]))) if not b.intersection(bufs[j]).is_empty else None
                for ln in lines_of(part) if part is not None else []:
                    if ln.length >= MIN_LEN:
                        f = flat(ln)
                        if f:
                            pieces.append([i, j, f])
            rest = b.difference(unary_union(list(bufs.values()))) if bufs else b
            rest = linemerge(lines_of(rest)) if not rest.is_empty else rest
            for ln in lines_of(rest):
                if ln.length >= MIN_LEN:
                    f = flat(ln)
                    if f:
                        pieces.append([i, -1, f])
        out = os.path.join(ROOT, f'edges-{ds}.json')
        with open(out, 'w') as fh:
            json.dump({'eps': EPS, 'pieces': pieces}, fh, separators=(',', ':'))
        print(ds, len(G), 'units', len(pieces), 'pieces', os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
