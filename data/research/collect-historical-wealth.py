"""Stage historical output anchors from the locally reviewed MPD2023 workbook."""
import argparse
import hashlib
import json
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

from shapely.geometry import shape
import tiles_research as t

here = Path(__file__).resolve().parent
root = here.parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--reviewed-scopes', action='store_true')
supplement = parser.parse_args().reviewed_scopes
suffix = 'wealth-reviewed' if supplement else 'wealth-history'
audit_path = here / f'{suffix}-source-audit.json'
# Conservative start of each reviewed national comparison window. For countries
# with a split or merger, use only full years after the change (UNSD M49).
review_start = dict.fromkeys(
    'BDI CUB GNB HTI ISL JAM LSO MWI QAT RWA SWZ UGA VNM'.split(), 1980)
review_start.update(DEU=1991, ETH=1994, HRV=1999, DJI=1980, COD=1998, KWT=1995)

assert not audit_path.exists() or json.loads(audit_path.read_text()) == [], 'Preserve staged evidence'
review = json.loads((here / 'bulk-source-audit.json').read_text(encoding='utf8'))
countries = {a['wealth']['code']: a for a in review if a['wealth']}
workbook = root / 'data/raw/maddison/mpd2023_web.xlsx'
digest = hashlib.sha256(workbook.read_bytes()).hexdigest()
assert all(a['wealth']['workbook_sha256'] == digest for a in countries.values())
series = defaultdict(dict)
with zipfile.ZipFile(workbook) as archive:
    strings = [''.join(si.itertext()) for si in ET.fromstring(archive.read('xl/sharedStrings.xml'))]
    with archive.open('xl/worksheets/sheet5.xml') as sheet:
        for _, row in ET.iterparse(sheet):
            if not row.tag.endswith('}row'):
                continue
            cells = {}
            for cell in row:
                value = cell.findtext('{*}v')
                if value is not None:
                    cells[cell.get('r')[0]] = strings[int(value)] if cell.get('t') == 's' else float(value)
            if row.get('r') == '1':
                assert list(cells.values()) == ['countrycode','country','region','year','gdppc','pop']
            elif cells.get('A') in countries and cells.get('E', 0) > 0 and cells.get('F', 0) > 0:
                series[cells['A']][int(cells['D'])] = (cells['E'], cells['F'], int(row.get('r')))
            row.clear()

features = json.loads((root / 'public/data/polities.geojson').read_text(encoding='utf8'))
geography = defaultdict(list)
for feature in features['features']:
    p = feature['properties']
    if not p.get('g') and p.get('q') and p['e'] >= 1850:
        geography[p['q']].append((p['s'], p['e'], feature['geometry']))

store = t.load_store()
number = max(int(p.stem[4:]) for p in Path(t.ERA_DIR).glob('era-*.json'))
audit = []
for code, country in sorted(countries.items()):
    if supplement and code not in review_start:
        continue
    qid = country['qid']
    spans = geography[qid]
    modern = [g for start, end, g in spans if start <= 2022 <= end]
    if len(modern) != 1:
        continue
    # The map changes cartographic source in 2016. Compare like-for-like historical
    # outlines against 2015, after screening 2015 against the reviewed modern scope.
    reference = [g for start, end, g in spans if start <= 2015 <= end]
    if len(reference) != 1 or not supplement and code in {'SDN','SSD','ETH','ERI','IDN','TLS','YEM','DEU','VNM'}:
        continue
    baseline = shape(reference[0]).buffer(0)
    current = shape(modern[0]).buffer(0)
    modern_overlap = baseline.intersection(current).area / baseline.union(current).area
    if supplement:
        if modern_overlap < .55 or baseline.hausdorff_distance(current) > 1.25:
            continue
    elif modern_overlap < .85:
        continue
    good = []
    for start, end, geom in spans:
        if end < 1850:
            continue
        historical = shape(geom).buffer(0)
        overlap = baseline.intersection(historical).area / baseline.union(historical).area
        if overlap >= .99:
            good.append((start, end, overlap))
    slots = []
    evidence = []
    for era in t.ERA_DATA:
        if supplement and era['end'] < review_start[code]:
            continue
        if era['end'] < 1850 or era['start'] >= 2001:
            continue
        # Earlier territorial joins are limited to reviewed, long-independent sovereign states.
        if era['start'] < 1947 and code not in {'CHE','URY','CRI','SWE','NOR','CHL','ARG','BRA','COL','VEN','MEX'}:
            continue
        old = store['polities'].get(qid, {}).get('slots', {}).get(era['id'], {})
        if old.get('wealth_total_2011usd') is not None or old.get(t.GDP) is not None:
            continue
        target = old.get('year', (era['start'] + era['end']) / 2)
        for year in sorted(series[code], key=lambda y: (abs(y-target), -y)):
            if supplement and year < review_start[code]:
                continue
            if code == 'SWE' and era['start'] < 1918:
                continue
            if not era['start'] <= year <= era['end'] or (old and year != target):
                continue
            matching = [(s,e,o) for s,e,o in good if s <= year <= e]
            if len(matching) != 1 or sum(s<=year<=e for s,e,_ in spans) != 1:
                continue
            start, end, overlap = matching[0]
            if supplement:
                start = max(start, review_start[code])
            gdp, pop, row = series[code][year]
            source = (f'Bolt and van Zanden, Maddison Project Database 2023 (CC BY 4.0), Full data row {row}, '
                      f'{code}, {year}. https://doi.org/10.34894/INZBF2')
            method = 'Annual 2011 international dollars from source GDP/person times population in thousands times 1000. Fixed dated estimate within the map interval.'
            slot = dict(era=era['id'], year=year, identity_status='valid', scope=country['name'],
                        src=source, conf='medium', source_refs={'wealth':source}, methods={'wealth':method},
                        wealth_total_2011usd=gdp*pop*1000, wealth_from=max(start, era['start'], year-5),
                        wealth_to=min(end, era['end'], year+5))
            slots.append(slot)
            evidence.append(dict(qid=qid, code=code, row=row, gdppc=gdp, population_thousands=pop,
                                 map_overlap=round(overlap,6), modern_map_overlap=round(modern_overlap,6), workbook_sha256=digest, **slot))
            break
    if slots:
        number += 1
        packet = f'era-{number:03d}'
        manifest = dict(kind='era', version=5, qid=qid, name=country['name'],
                        slots=[{'era':s['era'],'year':s['year']} for s in slots])
        reply = dict(qid=qid, slots=slots, where={'src':slots[0]['src']})
        count, problems = t.take_era(reply, manifest, store)
        assert count == len(slots) and not problems, (qid, problems)
        assert t.write_packet(t.ERA_DIR, packet, f'# {packet}: automatic dated MPD2023 wealth anchors\n', manifest)
        with (here / 'replies' / f'{packet}-source-{suffix}.json').open('x',encoding='utf8') as file:
            json.dump(reply,file,indent=2)
        audit.extend(dict(packet=packet, **r) for r in evidence)
audit_path.write_text(json.dumps(audit,indent=2),encoding='utf8')
print(len(audit), 'new wealth anchors')
