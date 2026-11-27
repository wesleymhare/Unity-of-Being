# Batch 026 of 035: polities that lasted 100+ years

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
| 1 | Q3762571 | Kingdom of Bithynia (Wikipedia: Kingdom of Bithynia) | 333 BCE to 67 BCE | 40.6, 31.4 | -295, -200, -105 |
| 2 | Q1378584 | Byeonhan (Wikipedia: Byeonhan confederacy) | 91 BCE to 566 CE | 35.3, 128.0 | 10, 240, 465 |
| 3 | Q5032034 | Chandra Dynasty (Wikipedia: Chandra dynasty) | 900 CE to 1055 CE | 22.0, 92.5 | 925, 980, 1030 |
| 4 | Q138803 | Qarmatians (Wikipedia: Qarmatians) | 899 CE to 1071 CE | 25.2, 55.6 | 925, 985, 1045 |
| 5 | Q2096678 | Beylik of Sinop (Wikipedia: Candar dynasty) | 1305 CE to 1462 CE | 41.1, 33.7 | 1330, 1385, 1440 |
| 6 | Q770281 | Neo-Hittite states (Wikipedia: Neo-Hittite states) | 1150 BCE to 801 BCE | 36.6, 36.9 | -1100, -975, -855 |
| 7 | Q756895 | Kediri Kingdom (Wikipedia: Kediri Kingdom) | 1046 CE to 1226 CE | -7.5, 110.9 | 1075, 1135, 1200 |
| 8 | Q1658411 | Kingdom of Sarawak (Wikipedia: Raj of Sarawak) | 1842 CE to 1946 CE | 2.4, 113.7 | 1870, 1894 |
| 9 | Q309197 | Breton Kingdoms (Wikipedia: Bretons) | 587 CE to 824 CE | 48.3, -3.4 | 625, 705, 790 |
| 10 | Q921067 | Taifa of Murcia (Wikipedia: Taifa of Murcia) | 1147 CE to 1249 CE | 39.2, -1.4 | 1170, 1236 |
| 11 | Q124661 | Strathclyde (Wikipedia: Strathclyde) | 644 CE to 1033 CE | 55.7, -4.1 | 700, 840, 975 |
| 12 | Q1660566 | Sultanate of Banjar (Wikipedia: Sultanate of Banjar) | 1526 CE to 1859 CE | -3.5, 114.9 | 1575, 1690, 1810 |
| 13 | Q422065 | Sultanate of Sulu (Wikipedia: Sultanate of Sulu) | 1673 CE to 1879 CE | 5.3, 117.7 | 1705, 1775, 1850 |
| 14 | Q1152 | County of Auvergne (Wikipedia: Auvergne) | 1206 CE to 1501 CE | 45.5, 3.0 | 1250, 1351, 1455 |
| 15 | Q676811 | Taifa of Valencia (Wikipedia: Taifa of Valencia) | 1010 CE to 1151 CE | 39.6, -1.3 | 1045, 1098 |
| 16 | Q842091 | Duchy of Normandy (Wikipedia: Duchy of Normandy) | 922 CE to 1071 CE | 49.2, 0.7 | 960, 1035 |
| 17 | Q238445 | Emirate of Granada (Wikipedia: Emirate of Granada) | 1241 CE to 1491 CE | 37.2, -2.9 | 1280, 1365, 1455 |
| 18 | Q727710 | Tabal Kingdom (Wikipedia: Tabal (state)) | 900 BCE to 701 BCE | 37.7, 36.3 | -870, -800, -730 |
| 19 | Q762084 | Bamana Empire (Wikipedia: Bamana Empire) | 1713 CE to 1821 CE | 14.6, -4.5 | 1740, 1795 |
| 20 | Q200262 | Kingdom of Navarre (Wikipedia: Kingdom of Navarre) | 1139 CE to 1428 CE | 42.8, -2.2 | 1180, 1284, 1385 |

Reply now with only the JSON array.
