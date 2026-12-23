"""Big places that lost their city tile (owner: "no important ones missing"):  python data/audit-cities-big.py
For each era, recorded cities (Chandler, Modelski; meta.json) of at least 100,000 people at the era's middle year, and
modern places of 1.5 million or more (GeoNames), with no city tile within 0.6 degrees. Spacing can drop a real city next to
a bigger one, so read the list, then mark the loser great in data/cities/*.txt (or merge the names)."""
import json, math, pathlib, zipfile, io
root = pathlib.Path(__file__).resolve().parent.parent
d = json.loads((root / 'public/data/hex/city-tiles.json').read_text(encoding='utf8'))
meta = json.loads((root / 'public/data/hex/meta.json').read_text(encoding='utf8'))
eras = json.loads((root / 'src/data/history-eras.json').read_text(encoding='utf8'))['eras']
def interp(p, year):
    s = [(p[i], p[i + 1] * 1000) for i in range(0, len(p), 2)]
    if year < s[0][0]: return 0
    if year >= s[-1][0]: return s[-1][1] if year - s[-1][0] < 150 or s[-1][0] >= 2000 else 0
    for (a, x), (b, y) in zip(s, s[1:]):
        if a <= year <= b: return x + (y - x) * (year - a) / ((b - a) or 1)
    return 0
modern = []
z = zipfile.ZipFile(root / 'data/raw/geonames/cities500.zip')
for l in io.TextIOWrapper(z.open('cities500.txt'), encoding='utf8'):
    r = l.split('\t')
    if int(r[14]) >= 1_500_000: modern.append((r[2], float(r[4]), float(r[5]), int(r[14])))
for e in d['eras']:
    if not e['tiles']: continue
    era = next(x for x in eras if x['id'] == e['id']); mid = (era['start'] + era['end']) // 2
    pts = [(d['cities'][t[0]][3], d['cities'][t[0]][2]) for t in e['tiles']]
    def covered(lat, lng):
        return any(abs(a - lat) < 0.6 and abs(b - lng) * max(0.4, math.cos(math.radians(lat))) < 0.6 for a, b in pts)
    lost = sorted(((interp(c['p'], mid), c['n']) for c in meta['cities'] if interp(c['p'], mid) >= 100000 and not covered(c['lat'], c['lng'])), reverse=True)
    if e['id'] in ('history-45',):
        lost += sorted(((p, n) for n, lat, lng, p in modern if not covered(lat, lng)), reverse=True)
    print(f"{e['id']} (mid {mid}): " + (', '.join(f'{n} {int(p/1000)}k' for p, n in lost[:40]) or '-'))
