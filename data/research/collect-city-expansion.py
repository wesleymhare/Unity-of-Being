"""Stage a small reviewed CC0 city/capital batch through receive.py, never write app stores.

Input: preserved Wikidata snapshot + Natural Earth gazetteer in data/raw.
Run once; preserves replies. The four population claims below were individually reviewed.
Abuja/Suva populations are held for scope/source review; capital flags are accepted.
"""
import hashlib
import json
from pathlib import Path

import tiles_research as tiles

ROOT, HERE = Path(tiles.ROOT), Path(__file__).resolve().parent
RAW = ROOT / 'data/raw/wikidata-city-expansion-2026-11-29.json'
# qid, capital qid, selected source claim, scope, independent corroboration
REVIEWED = [
    ('Q189', 'Q1764', 'Q1764$D403F09E-7D5D-4F8D-AB3A-9D8A3673C344', 'Reykjavík municipality, not the capital metro area',
     'https://statice.is/publications/news-archive/inhabitants/population-in-reykjavik-by-districts-2025/'),
    ('Q1037', 'Q3859', 'Q3859$ae783d21-4de8-ad7f-ee56-54e0a951b399', 'City of Kigali administrative area, including its rural residents',
     'https://www.alpha.statistics.gov.rw/statistical-publications/population-size-and-population-characteristics'),
    ('Q846', 'Q3861', 'Q3861$7cc3827d-4b6d-2e79-6f7c-2a30598afd6c', 'Doha municipality, 2020 census; not metropolitan Doha',
     'https://www.psa.gov.qa/en/statistics1/StatisticsSite/Census/census2020/Pages/default.aspx'),
    ('Q691', 'Q36526', 'Q36526$C4F30CB4-C06B-47C8-8253-F85842EC703E', 'Port Moresby National Capital District, 2011 census',
     'https://www.nso.gov.pg/download/51/population-housing/1842/png-final-figures-2011-booklet.pdf'),
    ('Q1033', 'Q3787', None, 'Population held: administrative scope needs review', None),
    ('Q712', 'Q38807', None, 'Population held: only weakly sourced dated claim in snapshot', None),
]


def main():
    audit_path = HERE / 'city-expansion-source-audit.json'
    assert not audit_path.exists(), 'Already staged; preserve originals'
    entities = json.loads(RAW.read_text(encoding='utf8'))['entities']
    features = json.loads((ROOT / 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson').read_text(encoding='utf8'))['features']
    sha = hashlib.sha256(RAW.read_bytes()).hexdigest()
    era = next(e for e in tiles.ERA_DATA if e['start'] <= 2026 <= e['end'])
    active = {r['qid']: r for r in tiles.alive_by_era()[era['id']] if r['s'] <= 2026 <= r['e']}
    number = max(int(p.stem[4:]) for p in Path(tiles.ERA_DIR).glob('era-*.json'))
    audit = []
    for qid, city_qid, claim_id, scope, corroboration in REVIEWED:
        ent, city = entities[qid], entities[city_qid]
        current_countries = [c for c in city['claims']['P17'] if c['rank'] != 'deprecated' and not c.get('qualifiers', {}).get('P582')]
        assert qid in {c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in current_countries}
        caps = [c for c in ent['claims']['P36'] if c['rank'] != 'deprecated' and not c.get('qualifiers', {}).get('P582')]
        preferred = [c for c in caps if c['rank'] == 'preferred']
        assert {c['mainsnak']['datavalue']['value']['id'] for c in preferred or caps} == {city_qid}
        points = [f for f in features if f['properties'].get('WIKIDATAID') == city_qid]
        assert len(points) == 1
        point = points[0]
        lng, lat = point['geometry']['coordinates']
        name = point['properties'].get('NAME_EN') or point['properties']['NAME']
        source = f'Wikidata {qid} P36 and {city_qid} P1082/P585, CC0; retrieved 2026-11-29; snapshot SHA256 {sha}. https://www.wikidata.org/wiki/{city_qid} ; Natural Earth NE_ID {point["properties"]["NE_ID"]}, public domain.'
        where = {'src': source, 'influence': [{'place': name, 'lat': lat, 'lng': lng, 'flags': ['capital'], 'from': 2026, 'to': 2026,
                 'note': 'Current capital claim only; earlier capital dates not inferred.'}]}
        observed = None
        if claim_id:
            claim = next(c for c in city['claims']['P1082'] if c['id'] == claim_id)
            assert claim['rank'] != 'deprecated' and claim.get('references')
            amount = claim['mainsnak']['datavalue']['value']
            assert amount['unit'] == '1'
            year = int(claim['qualifiers']['P585'][0]['datavalue']['value']['time'][1:5])
            population = int(amount['amount'])
            assert era['start'] <= year <= 2026
            observed = {'year': year, 'population': population}
            where['cities'] = [{'name': name, 'lat': lat, 'lng': lng, 'capital': True, 'qid': city_qid,
                                'display_city': True, 'from': year, 'to': 2026, 'populations': [observed],
                                'scope': scope, 'source_claim': claim_id,
                                'src': f'Wikidata {city_qid} P1082/P585 (CC0), {year}; https://www.wikidata.org/wiki/{city_qid}#P1082',
                                'corroboration': corroboration}]
        number += 1
        packet = f'era-{number:03d}'
        manifest = {'kind': 'era', 'qid': qid, 'name': active[qid]['name'], 'slots': [{'era': era['id'], 'year': 2026}]}
        reply = {'qid': qid, 'name': active[qid]['name'], 'slots': [{'era': era['id'], 'year': 2026,
                 'identity_status': 'valid', 'scope': active[qid]['name'], 'population': None, 'troops': {}, 'tech': None,
                 'gdp_per_person_2011usd': None, 'src': source, 'conf': 'medium'}], 'where': where}
        assert tiles.write_packet(tiles.ERA_DIR, packet, f'# {packet}: automatic source extraction, not an owner paste task\n\n{source}\n\n{scope}\n', manifest)
        reply_path = HERE / 'replies' / f'{packet}-source-city.json'
        assert not reply_path.exists()
        reply_path.write_text(json.dumps(reply, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
        audit.append({'packet': packet, 'qid': qid, 'city_qid': city_qid, 'name': name, 'population': observed,
                      'scope': scope, 'claim': claim_id, 'lastrevid': city.get('lastrevid'), 'source_sha256': sha,
                      'corroboration': corroboration, 'reply': str(reply_path.relative_to(ROOT))})
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    print(json.dumps([{'name': a['name'], 'population': a['population'], 'reply': a['reply']} for a in audit], ensure_ascii=False))


if __name__ == '__main__':
    main()
