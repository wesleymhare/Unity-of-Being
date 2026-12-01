"""Fill missing era troop totals from the preserved WDI MS.MIL.TOTL.P1 snapshot.

Stage only; actual writes use receive.py. No city/terrain/view work. Run once per snapshot.
"""
import hashlib
import json
import sys
from pathlib import Path

import tiles_research as t

ROOT, HERE = Path(t.ROOT), Path(__file__).resolve().parent
HISTORY = '--history' in sys.argv
RAW = ROOT / ('data/raw/wdi-troops-history-2026-11-30' if HISTORY else 'data/raw/wdi-troops-2026-11-30')
META_URL = 'https://databank.worldbank.org/metadataglossary/world-development-indicators/series/MS.MIL.TOTL.P1'
API_URL = ('https://api.worldbank.org/v2/country/all/indicator/MS.MIL.TOTL.P1?format=json&date='
           + ('1985:2000' if HISTORY else '2016:2025') + '&per_page=20000')


def main():
    audit_path = HERE / ('troop-history-source-audit.json' if HISTORY else 'troop-source-audit.json')
    assert not audit_path.exists(), 'Preserve previous source audit and replies'
    values = json.loads((RAW / 'values.json').read_text(encoding='utf8'))
    assert values[0]['pages'] == 1
    metadata = (RAW / 'licence.html').read_text(encoding='utf8')
    assert 'CC BY-4.0' in metadata and 'MS.MIL.TOTL.P1' in metadata
    hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in RAW.iterdir() if p.is_file()}
    countries = json.loads((ROOT / 'data/raw/low-hanging-fruit/natural-earth-countries.geojson').read_text(encoding='utf8'))['features']
    crosswalk = {}
    for f in countries:
        p = f['properties']
        for key in ('ISO_A3', 'ADM0_A3', 'ISO_A3_EH'):
            code = p.get(key)
            if code and code != '-99':
                crosswalk[code] = p.get('WIKIDATAID')
    # World Bank and Natural Earth use different ISO-like codes for Kosovo.
    if 'KOS' in crosswalk:
        crosswalk['XKX'] = crosswalk['KOS']
    props = json.loads((ROOT / 'public/data/polities-props.json').read_text(encoding='utf8'))
    by_qid = {}
    for p in props:
        if p.get('q') and not p.get('g') and p['s'] <= 2026 <= p['e']:
            by_qid.setdefault(p['q'], []).append(p)
    store = t.load_store()
    selected, held = {}, []
    for row in values[1]:
        n = row['value']
        if n is None:
            continue
        code, year = row['countryiso3code'], int(row['date'])
        qid = crosswalk.get(code)
        if qid not in by_qid or not any(p['s'] <= year <= p['e'] for p in props if p.get('q') == qid and not p.get('g')):
            continue  # Aggregates, dependencies merged into another realm, or unmatched identities.
        if not isinstance(n, (int, float)) or isinstance(n, bool) or not 0 <= n <= 100000000:
            held.append({'code': code, 'year': year, 'reason': 'Invalid personnel count'})
            continue
        era = next(e for e in t.ERA_DATA if e['start'] <= year <= e['end'])
        if store.get('polities', {}).get(qid, {}).get('slots', {}).get(era['id'], {}).get('troops') is not None:
            continue
        key = (qid, era['id'])
        midpoint = (era['start'] + era['end']) / 2
        better = (abs(year - midpoint), -year) < (abs(selected.get(key, {}).get('year', year) - midpoint), -selected.get(key, {}).get('year', year)) if HISTORY else year > selected.get(key, {}).get('year', -9999)
        if key not in selected or better:
            selected[key] = {'qid': qid, 'era': era['id'], 'year': year, 'troops': n,
                             'code': code, 'source_name': row['country']['value'], 'name': by_qid[qid][0]['n']}
    number = max(int(p.stem[4:]) for p in Path(t.ERA_DIR).glob('era-*.json'))
    audit = []
    for key, record in sorted(selected.items()):
        qid, era_id = key
        year, total = record['year'], record['troops']
        source = (f'World Bank World Development Indicators, MS.MIL.TOTL.P1, {record["code"]}, {year}: {total:g} personnel; '
                  f'original source International Institute for Strategic Studies, The Military Balance. '
                  f'WDI indicator licence CC BY 4.0: {META_URL} ; '
                  f'https://api.worldbank.org/v2/country/{record["code"]}/indicator/MS.MIL.TOTL.P1?format=json . '
                  f'Retrieved 2026-11-30; values snapshot SHA256 {hashes["values.json"]}.')
        note = ('Source total covers active armed forces and qualifying active paramilitary personnel; '
                'non-active reservists are excluded. Some national values are estimates. '
                'One source count retained without a force-type split or additional classification. '
                'This is a dated era anchor, not an independently observed figure for every slider year; tile allocations are estimates. '
                + ('The closest available observation to the era midpoint was selected, with newer year breaking ties.' if HISTORY else 'The latest non-null source observation was selected.'))
        number += 1
        packet = f'era-{number:03d}'
        manifest = {'kind': 'era', 'version': 5, 'qid': qid, 'name': record['name'], 'slots': [{'era': era_id, 'year': year}]}
        reply = {'qid': qid, 'name': record['name'], 'slots': [{
            'era': era_id, 'year': year, 'identity_status': 'valid',
            'scope': f'{record["source_name"]}: national armed-force personnel covered by WDI MS.MIL.TOTL.P1',
            'population': None, 'troops': total, 'troops_note': note, 'tech': None, 'gdp_per_person_2011usd': None,
            'src': source, 'conf': 'medium', 'source_refs': {'troops': source}, 'methods': {'troops': note},
            'missing_reasons': {'population': 'Existing population data preserved', 'tech': 'Not researched in this source extraction',
                                'gdp_per_person_2011usd': 'Existing income/wealth anchors preserved'}
        }], 'where': {'src': source}}
        assert t.write_packet(t.ERA_DIR, packet, f'# {packet}: automatic sourced troop total, not an owner paste task\n\n{source}\n\n{note}\n', manifest)
        path = HERE / 'replies' / f'{packet}-source-troops{"-history" if HISTORY else ""}.json'
        assert not path.exists()
        path.write_text(json.dumps(reply, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        audit.append({**record, 'packet': packet, 'reply': path.relative_to(ROOT).as_posix(), 'source': source,
                      'coverage': note, 'licence': 'CC BY 4.0', 'licence_url': META_URL, 'api_url': API_URL, 'sha256': hashes})
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    (HERE / ('troop-history-source-held.json' if HISTORY else 'troop-source-held.json')).write_text(json.dumps(held, indent=2) + '\n', encoding='utf8')
    print(json.dumps({'troop_totals': len(audit), 'source_years': sorted({a['year'] for a in audit}),
                      'zero_counts': sum(a['troops'] == 0 for a in audit),
                      'sample': [{k: a[k] for k in ('code', 'year', 'troops')} for a in audit[:8]]}))


if __name__ == '__main__':
    main()
