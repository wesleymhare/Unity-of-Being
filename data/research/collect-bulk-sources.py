"""Stage source-only records using the existing era/receive contract. Never writes app stores.

Inputs: reviewed MPD2023 2022 extraction, preserved WD city/capital snapshots, NE points/countries.
Run once after source acquisition. Replies/audit are immutable; automatically receive explicit paths.
"""
import hashlib
import html
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.strtree import STRtree
import tiles_research as tiles

ROOT, HERE = Path(tiles.ROOT), Path(__file__).resolve().parent
SOURCES = {
    'cities': 'data/raw/bulk-2026-11-29/wikidata-cities.json',
    'capitals': 'data/raw/bulk-2026-11-29/wikidata-capitals.json',
    'mpd': 'data/raw/maddison/reviewed-2022.json',
    'countries': 'data/raw/low-hanging-fruit/natural-earth-countries.geojson',
    'places': 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson',
}


def read(path):
    return json.loads((ROOT / path).read_text(encoding='utf8'))


def claim_year(claim):
    dates = claim.get('qualifiers', {}).get('P585', [])
    if len(dates) != 1:
        return None
    date = dates[0].get('datavalue', {}).get('value', {})
    if date.get('precision', 0) < 9:
        return None
    match = re.match(r'([+-]\d+)-', date.get('time', ''))
    return int(match[1]) if match else None


def main():
    audit_path = HERE / 'bulk-source-audit.json'
    assert not audit_path.exists(), 'Already staged; preserve original replies/audit'
    ne = [f['properties'] for f in read(SOURCES['countries'])['features']]
    places = read(SOURCES['places'])['features']
    by_city = defaultdict(list)
    for f in places:
        by_city[f['properties'].get('WIKIDATAID')].append(f)
    era = next(e for e in tiles.ERA_DATA if e['start'] <= 2026 <= e['end'])
    active = {r['qid']: r for r in tiles.alive_by_era()[era['id']] if r['s'] <= 2026 <= r['e']}
    shapes = [f for f in read('public/data/polities.geojson')['features']
              if f['properties']['s'] <= 2026 <= f['properties']['e'] and not f['properties'].get('g')]
    geoms = [shape(f['geometry']) for f in shapes]
    tree = STRtree(geoms)

    def point_owner(lng, lat):
        found = set()
        for shift in (0, -360, 360):
            found.update(int(i) for i in tree.query(Point(lng + shift, lat), predicate='intersects'))
        if not found:
            return None
        best = min(found, key=lambda i: (shapes[i]['properties']['sz'], -shapes[i]['properties']['k']))
        return shapes[best]['properties'].get('q')

    records, held = {}, []

    def entry(qid):
        return records.setdefault(qid, {'qid': qid, 'name': active[qid]['name'], 'where': {'influence': [], 'cities': []}})

    hashes = {k: hashlib.sha256((ROOT / p).read_bytes()).hexdigest() for k, p in SOURCES.items()}
    # Population is used only to reconstruct output, never to replace the existing population grids.
    mpd = read(SOURCES['mpd'])
    realm_parts = Counter(p['SOV_A3'] for p in ne)
    crosswalk = {p['ADM0_A3']: p for p in ne}
    disputed = {'RUS', 'UKR', 'MAR', 'ESH', 'ISR', 'PSE', 'CHN', 'TWN', 'IND', 'PAK', 'GEO', 'AZE', 'ARM', 'SRB', 'XKX', 'CYP', 'MDA'}
    for row in mpd['rows']:
        code = row['code']
        country = crosswalk.get(code)
        reason = None
        if not country or country.get('WIKIDATAID') not in active:
            reason = 'No unambiguous active state/country identifier join'
        elif realm_parts[country['SOV_A3']] > 1:
            reason = 'Map realm merges territories; country GDP is not a verified full-realm total'
        elif code in disputed:
            reason = 'Territorial/economic coverage requires specific review'
        if reason:
            held.append({'kind': 'wealth', 'code': code, 'reason': reason})
            continue
        qid = country['WIKIDATAID']
        if tiles.identity_problem(qid, 2022):
            held.append({'kind': 'wealth', 'code': code, 'reason': 'Reference-year identity not confirmed'})
            continue
        e = entry(qid)
        e['wealth'] = {**row, 'wealth_total_2011usd': row['gdppc_2011usd'] * row['population_thousands'] * 1000,
                      'workbook_sha256': mpd['source_sha256'], 'from': 2016, 'to': 2026}

    # Current capital claims only. Retain all nondeprecated current claims, preferring preferred rank.
    bindings = read(SOURCES['capitals'])['results']['bindings']
    grouped = defaultdict(list)
    for b in bindings:
        qid = b['country']['value'].rsplit('/', 1)[-1]
        if qid not in active or 'DeprecatedRank' in b['rank']['value'] or 'end' in b:
            continue
        if 'start' in b and int(b['start']['value'][:4]) > 2026:
            continue
        grouped[qid].append(b)
    existing = tiles.load_store()
    for qid, claims in grouped.items():
        preferred = [c for c in claims if 'PreferredRank' in c['rank']['value']]
        seen = set()
        for c in preferred or claims:
            city_qid = c['capital']['value'].rsplit('/', 1)[-1]
            if city_qid in seen:
                continue
            seen.add(city_qid)
            points = by_city.get(city_qid, [])
            if len(points) != 1:
                held.append({'kind': 'capital', 'qid': qid, 'city': city_qid, 'reason': 'No unique gazetteer coordinate join'})
                continue
            f = points[0]
            lng, lat = f['geometry']['coordinates']
            if point_owner(lng, lat) != qid:
                held.append({'kind': 'capital', 'qid': qid, 'city': city_qid, 'reason': 'Source point does not match map holder'})
                continue
            old = existing.get('polities', {}).get(qid, {}).get('where', {}).get('influence', {}).get('items', [])
            if any('capital' in p.get('flags', []) and abs(p['lat'] - lat) < .01 and abs(p['lng'] - lng) < .01
                   and (p.get('from') or -99999) <= 2026 <= (p.get('to') or 99999) for p in old):
                continue
            entry(qid)['where']['influence'].append({'place': f['properties'].get('NAME_EN') or f['properties']['NAME'],
                'lat': lat, 'lng': lng, 'from': 2026, 'to': 2026, 'flags': ['capital'],
                'note': f'Wikidata CC0 P36 statement {c["statement"]["value"]}; current snapshot only, no earlier date inferred.'})

    entities = read(SOURCES['cities'])['entities']
    for candidate in read('data/research/bulk-city-candidates.json'):
        qid, city_qid = candidate['country_qid'], candidate['qid']
        entity = entities.get(city_qid, {})
        claims = entity.get('claims', {})
        countries = {c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in claims.get('P17', [])
                     if c.get('rank') != 'deprecated' and not c.get('qualifiers', {}).get('P582')}
        usable = []
        for c in claims.get('P1082', []):
            year = claim_year(c)
            value = c['mainsnak'].get('datavalue', {}).get('value', {})
            refs = c.get('references', [])
            good_reference = any('P854' in r.get('snaks', {}) or 'P248' in r.get('snaks', {}) for r in refs)
            if (c.get('rank') != 'deprecated' and year is not None and 2016 <= year <= 2026
                    and value.get('unit') == '1' and good_reference
                    and not any(k in c.get('qualifiers', {}) for k in ('P518', 'P276', 'P1001'))):
                n = float(value['amount'])
                if 0 < n <= 50000000 and n.is_integer():
                    usable.append((c, year, int(n)))
        preferred = [c for c in usable if c[0].get('rank') == 'preferred']
        usable = preferred or usable
        if qid not in countries or point_owner(candidate['lng'], candidate['lat']) != qid or not usable:
            held.append({'kind': 'city', 'name': candidate['name'], 'qid': city_qid,
                         'reason': 'No recent referenced whole-entity population or country/point-owner mismatch'})
            continue
        latest = max(y for c, y, n in usable)
        usable = [(c, y, n) for c, y, n in usable if y == latest]
        if len({n for c, y, n in usable}) != 1:
            held.append({'kind': 'city', 'name': candidate['name'], 'qid': city_qid, 'reason': 'Conflicting latest-date figures'})
            continue
        c, year, population = usable[0]
        entry(qid)['where']['cities'].append({'name': candidate['name'], 'qid': city_qid,
            'lat': candidate['lat'], 'lng': candidate['lng'], 'from': year, 'to': 2026, 'display_city': True,
            'populations': [{'year': year, 'population': population}],
            'scope': f'Population of the Wikidata {city_qid} settlement entity; urban/administrative boundaries are not standardised.',
            'source_claim': c['id'], 'lastrevid': entity.get('lastrevid'),
            'src': f'Wikidata {city_qid} P1082/P585 (CC0), {year}; https://www.wikidata.org/wiki/{city_qid}#P1082',
            'source_references': c.get('references', [])})

    # Cite the dataset and ALL source-sheet papers, including originals, in a public attribution page.
    cite = ['<!doctype html><html lang="en"><meta charset="utf-8"><title>Maddison source citations</title>',
            '<h1>Maddison Project Database 2023: source citations</h1>',
            '<p>Bolt, Jutta and Jan Luiten van Zanden (2024), Maddison style estimates of the evolution of the world economy: A new 2023 update. Journal of Economic Surveys. <a href="https://doi.org/10.1111/joes.12618">DOI</a>. <a href="https://doi.org/10.34894/INZBF2">Dataset</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>',
            '<p>Project modification: 2022 annual GDP reconstructed as GDP per person × population, converted into the project’s fixed gold-equivalent unit and allocated to tiles. This is an era anchor and allocation estimate, not observed tile output. No population grid is replaced.</p>']
    for sheet in mpd['sources']:
        cite.append('<h2>' + html.escape(sheet['sheet']) + '</h2><table>')
        for row in sheet['rows']:
            if any(v is not None for v in row):
                cite.append('<tr>' + ''.join('<td>' + html.escape(str(v)) + '</td>' for v in row if v is not None) + '</tr>')
        cite.append('</table>')
    cite.append('</html>')
    (ROOT / 'public/data/maddison-sources.html').write_text('\n'.join(cite), encoding='utf8')

    number = max(int(p.stem[4:]) for p in Path(tiles.ERA_DIR).glob('era-*.json'))
    audit = []
    for qid, e in sorted(records.items()):
        if not e.get('wealth') and not any(e['where'].values()):
            continue
        number += 1
        packet = f'era-{number:03d}'
        year = 2022 if e.get('wealth') else 2026
        source = ('Reviewed source extraction, 2026-11-29: Wikidata P36/P1082/P585/P17 (CC0), '
                  'https://www.wikidata.org/ ; Natural Earth coordinates (public domain), https://www.naturalearthdata.com/ ; '
                  'Maddison Project Database 2023, Bolt and van Zanden (2024), CC BY 4.0, https://doi.org/10.34894/INZBF2 . '
                  'Individual source claims/scope and hashes are preserved in the bulk source audit and reply.')
        slot = {'era': era['id'], 'year': year, 'identity_status': 'valid', 'scope': e['name'],
                'population': None, 'troops': {}, 'tech': None, 'gdp_per_person_2011usd': None,
                'src': source, 'conf': 'medium'}
        if e.get('wealth'):
            w = e['wealth']
            slot.update(wealth_total_2011usd=w['wealth_total_2011usd'], wealth_from=2016, wealth_to=2026,
                source_refs={'wealth': f'MPD2023 Full data row {w["sheet_row"]}, {w["code"]}, 2022; workbook SHA256 {w["workbook_sha256"]}'},
                methods={'wealth': 'Exact source GDP/person × source population (thousands × 1000), annual 2011 international dollars. Fixed era anchor 2016–2026, source date 2022; tile allocation follows existing people, not measured tile GDP.'})
        reply = {'qid': qid, 'name': e['name'], 'slots': [slot], 'where': {'src': source, **e['where']}}
        manifest = {'kind': 'era', 'qid': qid, 'name': e['name'], 'slots': [{'era': era['id'], 'year': year}]}
        assert tiles.write_packet(tiles.ERA_DIR, packet, f'# {packet}: automatic source import, not an owner paste task\n\n{source}\n', manifest)
        path = HERE / 'replies' / f'{packet}-source-bulk.json'
        assert not path.exists()
        path.write_text(json.dumps(reply, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        audit.append({'packet': packet, 'qid': qid, 'name': e['name'], 'wealth': e.get('wealth'),
                      'cities': [{'name': c['name'], 'qid': c['qid'], 'claim': c['source_claim'], 'lastrevid': c['lastrevid']} for c in e['where']['cities']],
                      'capital_flags': len(e['where']['influence']), 'sha256': hashes, 'reply': path.relative_to(ROOT).as_posix()})
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    (HERE / 'bulk-source-held.json').write_text(json.dumps(held, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps({'automatic_records': len(audit), 'wealth_totals': sum(a['wealth'] is not None for a in audit),
                      'cities': sum(len(a['cities']) for a in audit), 'capital_flags': sum(a['capital_flags'] for a in audit),
                      'held': dict(Counter(h['kind'] for h in held))}))


if __name__ == '__main__':
    main()
