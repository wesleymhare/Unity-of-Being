"""Fixed unique labels: python data/name-tiles.py. No terrain/people/owner writes.
Natural Earth settlement points (public domain); honest coordinate locators elsewhere.
"""
import hashlib
import json
import subprocess
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson'


def key(s):
    return unicodedata.normalize('NFKC', s).upper()


def locator(xy):
    lng, lat = xy
    return f'{abs(lat):.2f}°{"N" if lat >= 0 else "S"}, {abs(lng):.2f}°{"E" if lng >= 0 else "W"}'


def main():
    grid = json.loads(subprocess.check_output(['node', 'data/tile-name-grid.mjs'], cwd=ROOT, encoding='utf-8'))
    features = json.loads((ROOT / SOURCE).read_text(encoding='utf-8'))['features']
    per_hex = defaultdict(list)
    for f, h in zip(features, grid['cityHexes'], strict=True):
        p = f['properties']
        name = p.get('NAME_EN') or p.get('NAME')
        if name:
            per_hex[h].append({'name': name.strip(), 'country': p.get('ADM0_A3'),
                              'admin': p.get('ADM1NAME'), 'country_name': p.get('ADM0NAME'),
                              'rank': p.get('POP_MAX') or 0, 'id': p.get('NE_ID')})
    chosen = {}
    for t in grid['tiles']:
        here = per_hex[t['h']]
        eligible = [c for c in here if c['country'] == t['country']] if t['country'] else here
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
            method = 'settlement_in_tile'
        else:
            name, method = 'Tile · ' + locator(t['xy']), 'coordinate_locator'
        names[h], methods[h] = name, method
    remaining = Counter(key(n) for n in names.values())
    for t in grid['tiles']:
        h = t['h']
        if remaining[key(names[h])] > 1:
            names[h] += ' · ' + locator(t['xy'])
    assert len(set(key(n) for n in names.values())) == len(grid['tiles'])
    out = {'version': 3, 'names': names,
           'source': 'Natural Earth settlement points inside the exact hex (same country where known); otherwise a unique coordinate locator. Public domain.',
           'licence': 'https://www.naturalearthdata.com/about/terms-of-use/'}
    (ROOT / 'public/data/hex/names.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    audit = {'tiles': len(names), 'named_settlements': len(chosen), 'unique_labels': len(names),
             'disambiguated_settlement_tiles': sum(duplicates[key(c['name'])] > 1 for c in chosen.values()),
             'methods': dict(Counter(methods.values())),
             'sha256': {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for p in
                        [SOURCE, 'public/data/hex/board.bin', 'public/data/hex/owners.bin']},
             'limits': ['Contemporary settlement labels are geographic locators, not historical existence claims.',
                        'Coordinate locators are not researched place names. No Near or broad-region guesses.',
                        'Administrative qualifiers disambiguate repeated settlement names; coordinates break remaining ties.'],
             'settlement_hexes': [h for h, method in methods.items() if method == 'settlement_in_tile']}
    (ROOT / 'data/research/tile-names-audit.json').write_text(json.dumps(audit, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(json.dumps({k: v for k, v in audit.items() if k not in ('sha256', 'limits', 'settlement_hexes')}, indent=2))


if __name__ == '__main__':
    main()
