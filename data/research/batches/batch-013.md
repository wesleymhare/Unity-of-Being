# Batch 013 of 035: polities that lasted 100+ years

You are a careful historian filling a worldbuilding database. For each polity below and each
year listed for it, give your best estimates of the fields below. Accuracy matters more than completeness.

RULES
- Unknown means null. Never invent a figure to fill a gap. A rough, honest estimate is fine; a made-up one is not.
- Every snapshot needs `src`: a real work (author, year, title) or a Wikipedia article title. Do not write
  "general knowledge", "various" or "n/a". Every snapshot needs `conf`: "high", "medium" or "low".
- Answer for the exact year listed, for this polity only (not the whole region or later periods).

FIELDS (per polity and year)
- `population`: people in the polity (number).
- `troops`: standing or permanently embodied troops (number), `troops_note`: 2 to 6 words on what they were.
- `tech`: one or two of ["Stone", "Bronze", "Iron", "Steel", "Gunpowder", "Industrial", "Nuclear"]: the most advanced material in regular military use.
  `main_arm`: one of ["infantry", "cavalry", "archers", "chariots", "navy", "artillery", "mixed"].
- `wealth_t_gold`: wealth in TONNES OF GOLD-EQUIVALENT (number). Use annual economic output if you can estimate it
  (`wealth_basis`: "GDP"), else annual state revenue ("revenue"), else the treasury ("treasury").
  Convert with the period's own coinage and metal ratios; show it briefly in `wealth_note`
  (for example "about 20bn sesterces; 1 aureus = 100 sesterces = 7.3 g gold").

Allowed `wealth_basis`: ["GDP", "revenue", "treasury"].

OUTPUT: reply with ONLY one JSON array inside a single ```json code block, no other text, in this shape:
[{"qid": "Q12544", "name": "Name as given", "snapshots": [
  {"year": 150, "population": 60000000, "troops": 400000, "troops_note": "legions and auxiliaries",
   "tech": ["Iron"], "main_arm": "infantry", "wealth_t_gold": 1500, "wealth_basis": "GDP",
   "wealth_note": "about 20bn sesterces; 1 aureus = 100 sesterces = 7.3 g gold",
   "src": "Scheidel and Friesen 2009; Wikipedia: Demographics of the Roman Empire", "conf": "low"}]}]
Leave a field out (or null) when you do not know it. Keep the order of the table.

## Polities

| # | Wikidata | Polity | Existed | Centre (lat, lng) | Years to answer (CE/BCE) |
|---|---|---|---|---|---|
| 1 | Q5724 | Anurādhapura (Wikipedia: Anurādhapura) | 291 BCE to 1017 CE | 7.1, 80.8 | -95, 365, 820 |
| 2 | Q1472004 | Yan (Wikipedia: Yan (state)) | 750 BCE to 204 BCE | 40.7, 123.2 | -670, -475, -285 |
| 3 | Q255931 | Haripuñjaya (Wikipedia: Haripuñjaya) | 661 CE to 1293 CE | 18.2, 99.5 | 755, 975, 1200 |
| 4 | Q939852 | Salian Franks (Wikipedia: Salian Franks) | 358 CE to 509 CE | 49.2, 2.8 | 380, 435, 485 |
| 5 | Q863279 | Sukhothai Kingdom (Wikipedia: Sukhothai Kingdom) | 1241 CE to 1458 CE | 17.0, 100.4 | 1275, 1350, 1425 |
| 6 | Q202687 | Songhai Empire (Wikipedia: Songhai Empire) | 1463 CE to 1594 CE | 15.1, -6.9 | 1495, 1560 |
| 7 | Q6737189 | Maitraka Dynasty (Wikipedia: Maitraka dynasty) | 476 CE to 731 CE | 24.3, 75.6 | 515, 605, 695 |
| 8 | Q2361927 | Duchy of Masovia (Wikipedia: Duchy of Masovia) | 1139 CE to 1351 CE | 51.9, 19.3 | 1170, 1245, 1320 |
| 9 | Q1315339 | Lohara Dynasty (Wikipedia: Lohara dynasty) | 1003 CE to 1259 CE | 37.4, 73.8 | 1040, 1130, 1220 |
| 10 | Q46652 | Sultanate of Malacca (Wikipedia: Malacca Sultanate) | 1459 CE to 1861 CE | 0.5, 101.7 | 1520, 1660, 1800 |
| 11 | Q2132267 | Rasulid Dynasty (Wikipedia: Rasulid dynasty) | 1236 CE to 1458 CE | 15.4, 45.2 | 1270, 1345, 1425 |
| 12 | Q206789 | Ghana Empire (Wikipedia: Ghana Empire) | 793 CE to 1201 CE | 15.4, -6.2 | 855, 995, 1140 |
| 13 | Q105092 | Kingdom of Mercia (Wikipedia: Mercia) | 534 CE to 883 CE | 52.1, -0.8 | 585, 710, 829 |
| 14 | Q940123 | Rustamid dynasty (Wikipedia: Rustamid dynasty) | 778 CE to 910 CE | 34.5, 2.9 | 810, 875 |
| 15 | Q170174 | Papal States (Wikipedia: Papal States) | 755 CE to 1870 CE | 43.1, 12.7 | 920, 1310, 1705 |
| 16 | Q909583 | Norse (Wikipedia: Norse) | 161 CE to 499 CE | 60.2, 9.7 | 210, 330, 450 |
| 17 | Q170072 | Dutch Republic (Wikipedia: Dutch Republic) | 1582 CE to 1795 CE | 52.6, 6.0 | 1615, 1690, 1765 |
| 18 | Q230791 | Kingdom of Scotland (Wikipedia: Kingdom of Scotland) | 1294 CE to 1608 CE | 56.6, -4.3 | 1340, 1450, 1560 |
| 19 | Q1177379 | Minaeans (Wikipedia: Minaeans) | 383 BCE to 26 BCE | 19.1, 42.5 | -330, -205, -80 |
| 20 | Q466433 | Karkota Dynasty (Wikipedia: Karkota dynasty) | 592 CE to 859 CE | 36.5, 65.8 | 630, 725, 820 |

Reply now with only the JSON array.
