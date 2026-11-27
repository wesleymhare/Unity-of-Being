# Batch 005 of 035: polities that lasted 100+ years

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
| 1 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 980 CE to 1401 CE | 62.2, 24.5 | 1045, 1190, 1340 |
| 2 | Q668412 | Pala Empire (Wikipedia: Pala Empire) | 750 CE to 1168 CE | 23.8, 84.5 | 815, 960, 1105 |
| 3 | Q160307 | Fatimid Caliphate (Wikipedia: Fatimid Caliphate) | 911 CE to 1176 CE | 30.5, 37.8 | 950, 1045, 1135 |
| 4 | Q494354 | Kara-Khanids (Wikipedia: Kara-Khanid Khanate) | 850 CE to 1138 CE | 41.4, 76.2 | 895, 995, 1095 |
| 5 | Q282428 | Mamluk Sultanate (Wikipedia: Mamluk Sultanate) | 1241 CE to 1518 CE | 26.7, 31.0 | 1285, 1380, 1475 |
| 6 | Q10914393 | Neo-Assyrian Empire (Wikipedia: Neo-Assyrian Empire) | 900 BCE to 601 BCE | 37.4, 41.7 | -855, -750, -645 |
| 7 | Q180568 | New Kingdom of Egypt (Wikipedia: New Kingdom of Egypt) | 1500 BCE to 801 BCE | 27.0, 30.7 | -1395, -1150, -905 |
| 8 | Q491106 | Khanate of Khiva (Wikipedia: Khanate of Khiva) | 1512 CE to 1919 CE | 40.5, 60.1 | 1575, 1715, 1860 |
| 9 | Q173282 | Khazaria (Wikipedia: Khazars) | 630 CE to 979 CE | 46.3, 43.8 | 680, 805, 925 |
| 10 | Q23666 | Kingdom of Great Britain (Wikipedia: Great Britain) | 1709 CE to 2015 CE | 52.7, -1.6 | 1755, 1860, 1970 |
| 11 | Q172107 | Polish-Lithuanian Commonwealth (Wikipedia: Polish-Lithuanian Commonwealth) | 1572 CE to 1793 CE | 52.8, 26.7 | 1605, 1680, 1760 |
| 12 | Q171150 | Kingdom of Hungary (Wikipedia: Kingdom of Hungary) | 1000 CE to 1546 CE | 47.0, 19.3 | 1080, 1275, 1465 |
| 13 | Q68962 | Avar Khaganate (Wikipedia: Pannonian Avars) | 561 CE to 805 CE | 48.0, 26.3 | 600, 685, 770 |
| 14 | Q1191125 | Moghulistan (Wikipedia: Moghulistan) | 1463 CE to 1686 CE | 40.6, 79.8 | 1495, 1575, 1655 |
| 15 | Q66504140 | Habsburg Monarchy (Wikipedia: Habsburg Austria) | 1487 CE to 1805 CE | 48.1, 22.3 | 1535, 1645, 1755 |
| 16 | Q1275225 | Scandinavian minor kingdoms (Wikipedia: Vendel Period) | 500 CE to 799 CE | 60.5, 7.7 | 545, 650, 755 |
| 17 | Q28370 | Goguryeo (Wikipedia: Goguryeo) | 36 BCE to 673 CE | 41.9, 126.3 | 70, 320, 565 |
| 18 | Q486181 | Samanid Empire (Wikipedia: Samanid Empire) | 886 CE to 999 CE | 33.0, 61.5 | 915, 970 |
| 19 | Q49683 | Grand Duchy of Lithuania (Wikipedia: Grand Duchy of Lithuania) | 1220 CE to 1449 CE | 52.3, 28.4 | 1255, 1335, 1415 |
| 20 | Q631210 | Nogai Horde (Wikipedia: Nogai Horde) | 1450 CE to 1737 CE | 50.7, 51.8 | 1495, 1595, 1695 |

Reply now with only the JSON array.
