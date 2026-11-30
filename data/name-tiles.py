"""One fixed geographical name per existing tile. No terrain/population/owner writes.

Run from repo root: python data/name-tiles.py
Inputs: existing hex board; Natural Earth populated places + physical label polygons
in data/raw/low-hanging-fruit/. Both Natural Earth datasets are public domain.
Outputs: public/data/hex/names.json and data/research/tile-names-audit.json.
Uses the project's JS grid through tile-name-grid.mjs, not a second grid implementation.
"""
import hashlib
import json
import math
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree
from shapely.geometry import Point, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def xyz(lng, lat):
    a, b = math.radians(lng), math.radians(lat)
    return (math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b))


def main():
    grid = json.loads(subprocess.check_output(['node', 'data/tile-name-grid.mjs'], cwd=ROOT, encoding='utf-8'))
    city_path = 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson'
    region_path = 'data/raw/low-hanging-fruit/natural-earth-geography-regions.geojson'
    source_cities = read(city_path)['features']
    cities, per_hex, per_country = [], defaultdict(list), defaultdict(list)
    for f, h in zip(source_cities, grid['cityHexes'], strict=True):
        p = f['properties']
        name = p.get('NAME_EN') or p.get('NAME')
        lng, lat = f['geometry']['coordinates']
        if not name or not (-180 <= lng <= 180 and -90 <= lat <= 90):
            continue
        c = {'name': name, 'xy': [lng, lat], 'country': p.get('ADM0_A3'),
             'population_rank_only': max(0, p.get('POP_MAX') or 0), 'id': p.get('NE_ID')}
        i = len(cities)
        cities.append(c)
        per_hex[h].append(i)
        per_country[c['country']].append(i)
    # Nearest searches are on the sphere, so date-line neighbours remain neighbours.
    global_tree = cKDTree(np.array([xyz(*c['xy']) for c in cities]))
    country_trees = {code: (indices, cKDTree(np.array([xyz(*cities[i]['xy']) for i in indices])))
                     for code, indices in per_country.items() if code}
    regions = []
    for f in read(region_path)['features']:
        p = f['properties']
        if p.get('FEATURECLA') in ('Continent', 'Dragons-be-here'):
            continue
        geom = shape(f['geometry'])
        name = p.get('NAME_EN') or p.get('NAME')
        if name and not geom.is_empty and geom.is_valid:
            regions.append({'name': name, 'geometry': geom, 'id': p.get('NE_ID')})
    region_tree = STRtree([r['geometry'] for r in regions])
    names, methods, counts = {}, {}, Counter()
    for tile in grid['tiles']:
        h, (lng, lat), country = tile['h'], tile['xy'], tile['country']
        here = per_hex.get(h, [])
        same_country = [i for i in here if cities[i]['country'] == country]
        # Cities within this actual hex first; population is only a naming tie-break, never imported.
        eligible = same_country if country else here
        if eligible:
            i = max(eligible, key=lambda i: cities[i]['population_rank_only'])
            name, method = cities[i]['name'], 'settlement_in_tile'
        else:
            # Only settlement points inside this exact tile qualify. No broad areas or nearby guesses.
            continue
        assert name.strip() and h not in names
        names[h], methods[h] = name, method
        counts[method] += 1
    assert len(names) <= len(grid['tiles'])
    hashes = {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in
              [city_path, region_path, 'public/data/hex/board.bin', 'public/data/hex/owners.bin']}
    output = {'version': 2, 'names': names,
              'source': 'Natural Earth settlement points inside this exact hex, same country where known; public domain. Uncertain names withheld.',
              'licence': 'https://www.naturalearthdata.com/about/terms-of-use/'}
    (ROOT / 'public/data/hex/names.json').write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    audit = {'tiles': len(grid['tiles']), 'named': len(names), 'unnamed': len(grid['tiles'])-len(names), 'unique_labels': len(set(names.values())), 'methods': dict(counts),
             'settlement_records': len(cities), 'physical_label_areas': len(regions), 'sha256': hashes,
             'limits': ['Names are geographical locators, not historical city-existence or population claims.',
                        'A settlement point lies in the tile; this is not a claim its urban area covers the whole hex.',
                        'Broad physical labels and nearest-settlement guesses are withheld.',
                        'Several tiles may share a geographic name; names are not required to be unique.'],
             'method_by_hex': methods}
    (ROOT / 'data/research/tile-names-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps({k: audit[k] for k in ('tiles', 'named', 'unnamed', 'unique_labels', 'methods')}, indent=2))


if __name__ == '__main__':
    main()
