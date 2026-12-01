# Research coverage: generated local inventory

Regenerate: `python data/research/coverage.py`. Inputs are read only; no download or ingestion.
Machine-readable slot gaps and input hashes: `data/research/coverage.json`.

Research unit: polity × history era. Source years remain provenance, not annual research tasks.

## Counts

- populated_eras: 16
- defined_eras: 19
- qid_polities: 1465
- polity_era_slots: 2934
- full_manual_packets_one_qid_max8: 1468
- mixed_polity_max8_theoretical_lower_bound: 367
- slots_with_legacy_leads: 98
- slots_with_any_tile_store_fields: 459
- non_group_map_records_without_qid: 4
- maddison_country_series: 169
- city_points: 1763
- population_snapshots: 32

## Era coverage

| Era | Slots | Population leads | Army leads | Wealth leads | Tech leads | GDP country series* |
|---|---:|---:|---:|---:|---:|---:|
| Copper age | 1 | 0 | 0 | 0 | 0 | 0 |
| Bronze Age | 23 | 1 | 0 | 0 | 0 | 0 |
| Iron Age | 52 | 1 | 0 | 0 | 0 | 0 |
| High axial age | 67 | 3 | 0 | 0 | 0 | 0 |
| Cosmopolitan empires | 319 | 20 | 0 | 0 | 0 | 15 |
| The Iron Century | 227 | 8 | 0 | 0 | 0 | 6 |
| High Middle Ages | 379 | 12 | 0 | 0 | 0 | 10 |
| Renaissance | 287 | 13 | 0 | 0 | 0 | 15 |
| Early modern and Enlightenment | 213 | 17 | 0 | 0 | 0 | 20 |
| Revolutionary Era | 267 | 9 | 0 | 0 | 0 | 60 |
| The Long 19th Century | 220 | 8 | 0 | 0 | 0 | 82 |
| Roaring 20s | 108 | 1 | 0 | 0 | 0 | 68 |
| Depression and World War II | 106 | 2 | 0 | 0 | 0 | 74 |
| Postwar era | 219 | 2 | 0 | 0 | 0 | 169 |
| Era of optimism | 174 | 1 | 0 | 0 | 0 | 169 |
| Digital globalization and now | 272 | 0 | 0 | 0 | 0 | 169 |

*Country series with at least one GDP observation inside the era; no historical-polity join implied.

## Manual-work scenarios

| Area candidates per era | Slots | Distinct polity IDs | Packets (one polity, max 8 slots) |
|---|---:|---:|---:|
| 5 | 76 | 45 | 45 |
| 10 | 151 | 88 | 88 |
| 15 | 226 | 130 | 130 |

These are reproducible workload scenarios, not an approved research queue or a forecast of verified coverage.
Area is only a shortlist proxy and misses small wealthy/influential states. Do not treat these candidates as historical great powers.
Rates/tag packets and review/repair work are additional; dataset reuse may reduce manual work.

## Priority and missing work

1. Reconcile input provenance/versions and map scopes. Raw Maddison workbook presence is recorded in JSON.
2. Review existing sheet observations before requesting duplicate research; wealth in period gold cannot substitute for tile GDP.
3. Use existing population/terrain baselines. Modern-country income is an allocated estimate until crosswalk reviewed.
4. Research selected polity-era gaps and exceptional cities/resources, grouping up to eight eras for one polity.
5. Build regional-share allocation and a reviewed priority shortlist. Neither is implemented by this inventory.

## Resources to locate

Only two researched economic resource categories: **production** (raw materials and industry) and **luxuries** (high-value trade goods).
Record what, place, coordinates, minor/major/dominant importance and applicable period; examples are not a fixed commodity catalogue.
Food remains terrain-derived; research notes only famine/surplus/irrigation. Population, GDP, armies, technology, cities, influence and core/control are separate facts.

## Limits

- area candidates are workload scenarios, not historical great-power classifications
- legacy years are presence only, not verified figures or approved transfers
- modern-country GDP joins are accepted only for the audited bulk subset; unmapped small states remain flagged
- missing tile-store fields do not mean the underlying historical evidence is absent
- file hashes identify this local snapshot; they do not recover upstream revisions
