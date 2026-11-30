"""Fixed unique labels: python data/name-tiles.py. No terrain/people/owner writes.
Natural Earth settlement points (public domain); honest coordinate locators elsewhere.
"""
import hashlib
import json
import subprocess
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson'
GEONAMES = 'data/raw/geonames/cities500.zip'


def key(s):
    return unicodedata.normalize('NFKC', s).upper()


def locator(xy):
    lng, lat = xy
    return f'{abs(lat):.2f}°{"N" if lat >= 0 else "S"}, {abs(lng):.2f}°{"E" if lng >= 0 else "W"}'


def main():
    label_path = ROOT / 'data/research/current-city-labels.json'
    snapshot = ROOT / 'data/raw/bulk-2026-11-29/wikidata-cities.json'
    if snapshot.exists():
        entities = json.loads(snapshot.read_text(encoding='utf8'))['entities']
        current_labels = {q: {'name': e['labels']['en']['value'], 'lastrevid': e.get('lastrevid')}
                          for q, e in entities.items() if e.get('labels', {}).get('en', {}).get('value')}
        label_path.write_text(json.dumps({'source': 'Wikidata English labels (CC0), retrieved 2026-11-29',
            'snapshot_sha256': hashlib.sha256(snapshot.read_bytes()).hexdigest(), 'labels': current_labels}, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    current_labels = json.loads(label_path.read_text(encoding='utf8'))['labels'] if label_path.exists() else {}
    countries = {}
    for line in (ROOT / 'data/raw/geonames/countryInfo.txt').read_text(encoding='utf8').splitlines():
        if line and not line.startswith('#'):
            row = line.split('\t')
            countries[row[0]] = (row[1], row[4])
    admins = {}
    for line in (ROOT / 'data/raw/geonames/admin1CodesASCII.txt').read_text(encoding='utf8').splitlines():
        row = line.split('\t')
        if len(row) >= 2:
            admins[row[0]] = row[1]
    with zipfile.ZipFile(ROOT / GEONAMES) as archive:
        rows = [line.split('\t') for line in archive.read('cities500.txt').decode('utf8').splitlines()]
    # Ignore suburb/neighbourhood, abandoned and historical-only feature codes.
    rows = [r for r in rows if len(r) == 19 and r[6] == 'P' and (r[7] in ('PPL', 'PPLC', 'PPLG') or r[7].startswith('PPLA'))]
    points = [[float(r[5]), float(r[4])] for r in rows]
    grid = json.loads(subprocess.check_output(['node', 'data/tile-name-grid.mjs'], input=json.dumps(points), cwd=ROOT, encoding='utf-8'))
    features = json.loads((ROOT / SOURCE).read_text(encoding='utf-8'))['features']
    per_hex = defaultdict(list)
    for f, h in zip(features, grid['cityHexes'], strict=True):
        p = f['properties']
        name = current_labels.get(p.get('WIKIDATAID'), {}).get('name') or p.get('NAME_EN') or p.get('NAME')
        if name:
            per_hex[h].append({'name': name.strip(), 'country': p.get('ADM0_A3'),
                              'admin': p.get('ADM1NAME'), 'country_name': p.get('ADM0NAME'),
                              'rank': p.get('POP_MAX') or 0, 'id': p.get('NE_ID')})
    extra = defaultdict(list)
    for r, h in zip(rows, grid['extraHexes'], strict=True):
        code, country_name = countries.get(r[8], (None, None))
        extra[h].append({'name': r[1], 'country': code, 'admin': admins.get(r[8] + '.' + r[10]),
                         'country_name': country_name, 'rank': int(r[14] or 0), 'id': int(r[0]), 'source': 'geonames'})
    chosen = {}
    for t in grid['tiles']:
        here = per_hex[t['h']]
        eligible = [c for c in here if c['country'] == t['country']] if t['country'] else here
        if eligible:
            chosen[t['h']] = max(eligible, key=lambda c: (c['rank'], c['name'], c['id']))
        else:
            eligible = [c for c in extra[t['h']] if c['country'] == t['country']] if t['country'] else extra[t['h']]
            if eligible:
                chosen[t['h']] = max(eligible, key=lambda c: (c['rank'], c['name'], c['id']))
    duplicates = Counter(key(c['name']) for c in chosen.values())
    names, methods = {}, {}
    for t in grid['tiles']:
        h = t['h']
        if h in chosen:
            c = chosen[h]
            name = c['name']
            if duplicates[key(name)] > 1:
                qualifiers = list(dict.fromkeys(v for v in [c['admin'], c['country_name']] if v and v != name))
                name += ' · ' + ', '.join(qualifiers) if qualifiers else ' · ' + locator(t['xy'])
            method = 'geonames_settlement_in_tile' if c.get('source') == 'geonames' else 'settlement_in_tile'
        else:
            name, method = 'Tile · ' + locator(t['xy']), 'coordinate_locator'
        names[h], methods[h] = name, method
    remaining = Counter(key(n) for n in names.values())
    for t in grid['tiles']:
        h = t['h']
        if remaining[key(names[h])] > 1:
            names[h] += ' · ' + locator(t['xy'])
    assert len(set(key(n) for n in names.values())) == len(grid['tiles'])
    out = {'version': 4, 'names': names,
           'source': 'Natural Earth (public domain) and GeoNames (CC BY 4.0), settlement points inside the exact hex, same country where known; reviewed Wikidata labels (CC0) update selected aliases. Region/coordinate disambiguation is a project modification. Otherwise a coordinate locator.',
           'licence': 'https://creativecommons.org/licenses/by/4.0/',
           'attribution': 'GeoNames, https://www.geonames.org/; Natural Earth, https://www.naturalearthdata.com/'}
    (ROOT / 'public/data/hex/names.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    audit = {'tiles': len(names), 'named_settlements': len(chosen), 'unique_labels': len(names),
             'disambiguated_settlement_tiles': sum(duplicates[key(c['name'])] > 1 for c in chosen.values()),
             'methods': dict(Counter(methods.values())),
             'sha256': {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in
                        [SOURCE, GEONAMES, 'data/raw/geonames/countryInfo.txt', 'data/raw/geonames/admin1CodesASCII.txt', 'data/research/current-city-labels.json', 'public/data/hex/board.bin', 'public/data/hex/owners.bin']},
             'limits': ['Contemporary settlement labels are geographic locators, not historical existence claims.',
                        'Coordinate locators are not researched place names. No Near or broad-region guesses.',
                        'Administrative qualifiers disambiguate repeated settlement names; coordinates break remaining ties.'],
             'settlement_hexes': [h for h, method in methods.items() if method != 'coordinate_locator'],
             'geonames_ids': {h: c['id'] for h, c in chosen.items() if c.get('source') == 'geonames'}}
    (ROOT / 'data/research/tile-names-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps({k: v for k, v in audit.items() if k not in ('sha256', 'limits', 'settlement_hexes', 'geonames_ids')}, indent=2))


if __name__ == '__main__':
    main()
