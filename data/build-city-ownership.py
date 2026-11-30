"""Exact source-point polygon membership for city markers; no border or population edits.

python data/build-city-ownership.py after city additions or polity shape rebuilds.
Uses the same overlapping-polity ordering as Board.ownersAt at runtime, not modern nationality.
"""
import hashlib
import json
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent


def main():
    path = ROOT / 'public/data/hex/meta.json'
    meta = json.loads(path.read_text(encoding='utf8'))
    props = json.loads((ROOT / 'public/data/polities-props.json').read_text(encoding='utf8'))
    shapes_path = ROOT / 'public/data/polities.geojson'
    features = json.loads(shapes_path.read_text(encoding='utf8'))['features']
    records, geoms = [], []
    for f in features:
        p = f['properties']
        if p.get('g') or not f['geometry']:
            continue
        geom = shape(f['geometry'])
        if not geom.is_valid:
            from shapely import make_valid
            geom = make_valid(geom)
        records.append(p['k'])
        geoms.append(geom)
    tree = STRtree(geoms)
    for c in meta['cities']:
        hits = set()
        for offset in (0, -360, 360):
            point = Point(c['lng'] + offset, c['lat'])
            hits.update(records[i] for i in tree.query(point, predicate='intersects'))
        c['polities'] = sorted(hits, key=lambda k: (-props[k]['sz'], k))
    meta['sources']['cityOwnership'] = 'Source coordinates intersected with the map polity polygons; same date/overlap ordering as tile owners. See data/build-city-ownership.py. Coastal markers may move one hex; unresolved mismatches are withheld.'
    path.write_text(json.dumps(meta, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
    audit = {'cities': len(meta['cities']), 'no_polygon_at_any_date': [c['n'] for c in meta['cities'] if not c['polities']],
             'sha256': {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in
                        [shapes_path, ROOT / 'public/data/polities-props.json']},
             'method': 'Exact source point, including longitude wrap; polygon boundary counts as intersection. Smallest active polity wins; record order breaks equal-size ties.'}
    (ROOT / 'data/research/city-ownership-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps(audit, ensure_ascii=False))


if __name__ == '__main__':
    main()
