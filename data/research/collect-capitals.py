"""Stage reviewed CC0/public-domain capital influence entries through the existing era receiver.

Run after downloading the preserved Wikidata country JSON + Natural Earth city GeoJSON.
Writes NEW manifests/replies only; does not ingest or modify app data itself.
Not a troop importer; no type or standing/nonstanding inference is made.
"""
import json
import hashlib
import re
from pathlib import Path

import tiles_research as tiles

ROOT = Path(tiles.ROOT)
HERE = Path(__file__).resolve().parent


def year(claim, prop):
    values = claim.get('qualifiers', {}).get(prop, [])
    if not values:
        return None
    raw = values[0].get('datavalue', {}).get('value', {}).get('time', '')
    m = re.match(r'([+-]\d+)-', raw)
    return int(m[1]) if m else None


def main():
    assert not (HERE / 'capital-source-audit.json').exists(), 'Already staged; preserve originals and audit'
    countries = json.loads((ROOT / 'data/raw/wikidata-capitals-2026-11-29.json').read_text(encoding='utf-8'))['entities']
    features = json.loads((ROOT / 'data/raw/low-hanging-fruit/natural-earth-populated-places.geojson').read_text(encoding='utf-8'))['features']
    by_qid = {}
    for f in features:
        qid = f['properties'].get('WIKIDATAID')
        if qid:
            by_qid.setdefault(qid, []).append(f)
    alive = tiles.alive_by_era()
    era = next(e for e in tiles.ERA_DATA if e['start'] <= 2026 <= e['end'])
    active = {r['qid']: r for r in alive[era['id']] if r['s'] <= 2026 <= r['e']}
    folder = Path(tiles.ERA_DIR)
    existing_numbers = [int(p.stem[4:]) for p in folder.glob('era-*.md') if re.fullmatch(r'era-\d+', p.stem)]
    number = max(existing_numbers, default=1)
    audit = []
    for qid, entity in countries.items():
        if qid not in active:
            continue
        claims = [c for c in entity.get('claims', {}).get('P36', [])
                  if c.get('rank') != 'deprecated' and year(c, 'P582') is None
                  and (year(c, 'P580') is None or year(c, 'P580') <= 2026)]
        preferred = [c for c in claims if c.get('rank') == 'preferred']
        claims = preferred or claims
        capids = {c['mainsnak'].get('datavalue', {}).get('value', {}).get('id') for c in claims}
        assert len(capids) == 1 and None not in capids, f'Unresolved capital identity: {qid}'
        capital = next(iter(capids))
        points = by_qid.get(capital, [])
        assert len(points) == 1, f'Unresolved capital coordinates: {capital}'
        f = points[0]
        lng, lat = f['geometry']['coordinates']
        name = f['properties'].get('NAME_EN') or f['properties']['NAME']
        starts = [year(c, 'P580') for c in claims if year(c, 'P580') is not None]
        # Bound to the map's modern record. Undated capital claims cover retrieval year only.
        start = max(2016, era['start'], min(starts)) if starts else 2026
        assert start <= 2026
        snapshot = hashlib.sha256((ROOT / 'data/raw/wikidata-capitals-2026-11-29.json').read_bytes()).hexdigest()
        source = (f"Wikidata {qid}, P36 capital {capital} (CC0), retrieved 2026-11-29, snapshot SHA256 {snapshot}; "
                  f"Natural Earth populated places NE_ID {f['properties']['NE_ID']} (public domain). "
                  f"https://www.wikidata.org/wiki/{qid}#P36")
        number += 1
        packet = f'era-{number:03d}'
        manifest = {'kind': 'era', 'qid': qid, 'name': active[qid]['name'],
                    'slots': [{'era': era['id'], 'year': 2026}]}
        reply = {'qid': qid, 'name': active[qid]['name'], 'slots': [{
            'era': era['id'], 'year': 2026, 'identity_status': 'valid', 'scope': active[qid]['name'],
            'population': None, 'troops': {}, 'tech': None, 'gdp_per_person_2011usd': None,
            'src': source, 'conf': 'medium', 'methods': {'influence': 'Documented capital flag only; no score or extra figures inferred.'}
        }], 'where': {'src': source, 'influence': [{
            'place': name, 'lat': lat, 'lng': lng, 'flags': ['capital'], 'from': start, 'to': 2026,
            'note': 'Capital identity and dated qualifiers from Wikidata; coordinates from Natural Earth. No city population asserted.'
        }]}}
        assert tiles.write_packet(str(folder), packet,
            f'# {packet}: source extraction, not an owner paste task\n\n{source}\n\n'
            f'One documented capital influence flag for {active[qid]["name"]}, {start}–2026. No totals inferred.\n', manifest)
        path = HERE / 'replies' / f'{packet}-source-capital.json'
        assert not path.exists(), 'Preserve original reply'
        path.write_text(json.dumps(reply, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        audit.append({'packet': packet, 'qid': qid, 'capital_qid': capital, 'capital': name,
                      'from': start, 'to': 2026, 'source': source, 'reply': str(path.relative_to(ROOT))})
    path = HERE / 'capital-source-audit.json'
    assert not path.exists(), 'Preserve earlier source audit'
    path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps([{'packet': r['packet'], 'capital': r['capital'], 'from': r['from']} for r in audit], indent=2))


if __name__ == '__main__':
    main()
