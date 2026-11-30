"""Inventory local polity-era evidence; never ingest, download or regenerate packets.

Run: python data/research/coverage.py
Uses tiles_research.alive_by_era and reference_year, the existing queue definitions.
Outputs coverage.json beside this script and docs/RESEARCH-COVERAGE.md.
Presence of old sheet entries is a review lead, not historical or geographic approval.
"""
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

import tiles_research as tiles

ROOT = Path(tiles.ROOT)
HERE = Path(__file__).resolve().parent
FIELDS = ('population', 'army', 'wealth', 'tech')


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def fingerprint(path):
    if not path.exists():
        return {'path': path.relative_to(ROOT).as_posix(), 'present': False}
    return {'path': path.relative_to(ROOT).as_posix(), 'present': True,
            'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def packet_count(pairs):
    counts = Counter(qid for qid, _ in pairs)
    return sum(math.ceil(n / tiles.SLOTS_PER_PACKET) for n in counts.values())


def build():
    alive = tiles.alive_by_era()
    stats = read(ROOT / 'public/data/polity-stats.json')
    meta = read(ROOT / 'public/data/hex/meta.json')
    maddison = read(ROOT / 'public/data/maddison.json')
    store = tiles.load_store()
    rows, eras = [], []
    pairs = set()
    for era_id, polities in alive.items():
        era = tiles.ERA_BY_ID[era_id]
        leads = Counter()
        for polity in polities:
            qid = polity['qid']
            # A source date must intersect real map coverage in this era, not just the era's label.
            def covered(y):
                return (isinstance(y, int) and not isinstance(y, bool) and y != 0
                        and any(a <= y <= b for a, b in polity['covered']))
            legacy = {field: [r['y'] for r in stats.get(qid, {}).get(field, [])
                              if isinstance(r, dict) and covered(r.get('y'))] for field in FIELDS}
            for field, years in legacy.items():
                if years:
                    leads[field] += 1
            slot = store.get('polities', {}).get(qid, {}).get('slots', {}).get(era_id, {})
            missing = [f for f in ('population', 'troops', 'gdp_per_person_2011usd', 'tech')
                       if (slot.get(f) is None or slot.get(f) == {})
                       and not (f == 'gdp_per_person_2011usd' and slot.get('wealth_total_2011usd') is not None)]
            present_fields = [f for f in ('population', 'troops', 'gdp_per_person_2011usd', 'wealth_total_2011usd', 'tech')
                              if slot.get(f) is not None and slot.get(f) != {}]
            # Local importer acceptance is not source verification. Never call this "verified".
            rows.append({'qid': qid, 'name': polity['name'], 'era': era_id,
                         'reference_year': tiles.reference_year(polity),
                         'map_intervals': polity['covered'], 'size_proxy': polity['size'],
                         'tile_store_fields_present': present_fields,
                         'tile_store_fields_missing': missing,
                         'tier': store.get('tags', {}).get(era_id, {}).get(qid, {}).get('tier'),
                         'legacy_sheet_years_for_review': legacy,
                         'legacy_wealth_compatible_with_tile_gdp': False,
                         'baseline': 'grid/terrain available; spatial scope not audited per slot',
                         'research_status': 'review_existing' if any(legacy.values()) else 'gap'})
            assert (qid, era_id) not in pairs, 'duplicate polity-era'
            pairs.add((qid, era_id))
        eras.append({'era': era_id, 'label': era['label'], 'slots': len(polities),
                     'legacy_leads': dict(leads),
                     'maddison_country_series_intersecting_era': sum(
                         any(era['start'] <= y <= era['end'] for y, _ in r.get('g', []))
                         for r in maddison.values())})

    scenarios = []
    for limit in (5, 10, 15):
        selected = {(r['qid'], e) for e, ps in alive.items()
                    for r in sorted(ps, key=lambda p: (-p['size'], p['qid']))[:limit]}
        scenarios.append({'area_candidates_per_era': limit, 'slots': len(selected),
                          'distinct_qids': len({q for q, _ in selected}),
                          'packets_one_qid_max8': packet_count(selected)})
    paths = [ROOT / p for p in ('public/data/polities-props.json', 'src/data/history-eras.json',
             'public/data/polity-stats.json', 'public/data/maddison.json',
             'public/data/hex/meta.json', 'public/data/hex/board.bin',
             'public/data/hex/owners.bin', 'public/data/hex/research.json',
             'data/research/tile-research.json', 'data/research/received.json',
             'data/raw/maddison/mpd2023_web.xlsx')]
    paths += [ROOT / f'public/data/hex/pop/{year}.bin' for year in meta['popYears']]
    files = [fingerprint(p) for p in paths]
    assert all(f['present'] for f in files if '/hex/pop/' in f['path']), 'missing population grid'
    assert sum(e['slots'] for e in eras) == len(rows) == len(pairs)
    props = read(ROOT / 'public/data/polities-props.json')
    summary = {'populated_eras': len(eras), 'defined_eras': len(tiles.ERA_DATA),
               'qid_polities': len({r['qid'] for r in rows}), 'polity_era_slots': len(rows),
               'full_manual_packets_one_qid_max8': packet_count(pairs),
               'mixed_polity_max8_theoretical_lower_bound': math.ceil(len(rows) / tiles.SLOTS_PER_PACKET),
               'slots_with_legacy_leads': sum(r['research_status'] == 'review_existing' for r in rows),
               'slots_with_any_tile_store_fields': sum(bool(r['tile_store_fields_present']) for r in rows),
               'non_group_map_records_without_qid': sum(not p.get('g') and not p.get('q') for p in props),
               'maddison_country_series': len(maddison), 'city_points': len(meta['cities']),
               'population_snapshots': len(meta['popYears'])}
    result = {'summary': summary, 'era_counts': eras, 'packet_scenarios': scenarios,
              'limits': ['area candidates are workload scenarios, not historical great-power classifications',
                         'legacy years are presence only, not verified figures or approved transfers',
                         'modern-country GDP joins are accepted only for the audited bulk subset; unmapped small states remain flagged',
                         'missing tile-store fields do not mean the underlying historical evidence is absent',
                         'file hashes identify this local snapshot; they do not recover upstream revisions'],
              'inputs': files, 'metadata_sources_as_recorded': meta.get('sources'), 'slots': rows}
    (HERE / 'coverage.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    lines = ['# Research coverage: generated local inventory', '',
             'Regenerate: `python data/research/coverage.py`. Inputs are read only; no download or ingestion.',
             'Machine-readable slot gaps and input hashes: `data/research/coverage.json`.', '',
             'Research unit: polity × history era. Source years remain provenance, not annual research tasks.', '',
             '## Counts', '']
    lines += [f'- {k}: {v}' for k, v in summary.items()]
    lines += ['', '## Era coverage', '',
              '| Era | Slots | Population leads | Army leads | Wealth leads | Tech leads | GDP country series* |',
              '|---|---:|---:|---:|---:|---:|---:|']
    for e in eras:
        c = e['legacy_leads']
        lines.append(f"| {e['label']} | {e['slots']} | " + ' | '.join(str(c.get(f, 0)) for f in FIELDS) + f" | {e['maddison_country_series_intersecting_era']} |")
    lines += ['', '*Country series with at least one GDP observation inside the era; no historical-polity join implied.', '',
              '## Manual-work scenarios', '',
              '| Area candidates per era | Slots | Distinct polity IDs | Packets (one polity, max 8 slots) |',
              '|---|---:|---:|---:|']
    lines += [f"| {s['area_candidates_per_era']} | {s['slots']} | {s['distinct_qids']} | {s['packets_one_qid_max8']} |" for s in scenarios]
    lines += ['', 'These are reproducible workload scenarios, not an approved research queue or a forecast of verified coverage.',
              'Area is only a shortlist proxy and misses small wealthy/influential states. Do not treat these candidates as historical great powers.',
              'Rates/tag packets and review/repair work are additional; dataset reuse may reduce manual work.', '',
              '## Priority and missing work', '',
              '1. Reconcile input provenance/versions and map scopes. Raw Maddison workbook presence is recorded in JSON.',
              '2. Review existing sheet observations before requesting duplicate research; wealth in period gold cannot substitute for tile GDP.',
              '3. Use existing population/terrain baselines. Modern-country income is an allocated estimate until crosswalk reviewed.',
              '4. Research selected polity-era gaps and exceptional cities/resources, grouping up to eight eras for one polity.',
              '5. Build regional-share allocation and a reviewed priority shortlist. Neither is implemented by this inventory.', '',
              '## Resources to locate', '',
              'Only two researched economic resource categories: **production** (raw materials and industry) and **luxuries** (high-value trade goods).',
              'Record what, place, coordinates, minor/major/dominant importance and applicable period; examples are not a fixed commodity catalogue.',
              'Food remains terrain-derived; research notes only famine/surplus/irrigation. Population, GDP, armies, technology, cities, influence and core/control are separate facts.', '',
              '## Limits', '']
    lines += ['- ' + v for v in result['limits']]
    (ROOT / 'docs/RESEARCH-COVERAGE.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(json.dumps({'summary': summary, 'packet_scenarios': scenarios}, indent=2))


if __name__ == '__main__':
    build()
