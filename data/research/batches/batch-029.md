# Batch 029 of 035: polities that lasted 100+ years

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
| 1 | Q332005 | Principality of Achaea (Wikipedia: Principality of Achaea) | 1206 CE to 1430 CE | 37.7, 22.2 | 1240, 1320, 1395 |
| 2 | Q1154556 | Later Zhou (Wikipedia: Later Zhou) | 750 BCE to 257 BCE | 35.0, 112.7 | -675, -505, -330 |
| 3 | Q2576305 | Duchy of Croatia (Wikipedia: Duchy of Croatia) | 741 CE to 925 CE | 44.5, 15.9 | 770, 850, 895 |
| 4 | Q1760473 | Principality of Abkhazia (Wikipedia: Principality of Abkhazia) | 1468 CE to 1829 CE | 42.9, 41.8 | 1520, 1650, 1775 |
| 5 | Q1069959 | Kingdom of Imereti (Wikipedia: Kingdom of Imereti) | 1468 CE to 1810 CE | 42.3, 43.1 | 1520, 1640, 1760 |
| 6 | Q954585 | Kingdom of Brycheiniog (Wikipedia: Brycheiniog) | 540 CE to 1084 CE | 51.8, -3.3 | 620, 810, 1000 |
| 7 | Q2991012 | Earldom of Desmond (Wikipedia: Earl of Desmond) | 1333 CE to 1458 CE | 52.5, -7.9 | 1365, 1425 |
| 8 | Q7185566 | Philistia (Wikipedia: Philistia) | 1150 BCE to 701 BCE | 31.5, 34.7 | -1085, -925, -770 |
| 9 | Q104028 | Judea (Wikipedia: Judea) | 144 BCE to 5 CE | 31.2, 35.1 | -105, -30 |
| 10 | Q1679856 | Sultanate of Jambi (Wikipedia: Jambi Sultanate) | 1670 CE to 1904 CE | -1.4, 103.1 | 1705, 1785, 1870 |
| 11 | Q1311219 | Jaffna kingdom (Wikipedia: Jaffna kingdom) | 1314 CE to 1594 CE | 8.6, 80.5 | 1355, 1455, 1550 |
| 12 | Q156108 | Obotrites (Wikipedia: Obotrites) | 793 CE to 946 CE | 53.7, 11.8 | 815, 870, 925 |
| 13 | Q7440601 | First Sealand Dynasty (Wikipedia: First Sealand dynasty) | 1700 BCE to 1401 BCE | 30.3, 47.4 | -1655, -1550, -1445 |
| 14 | Q287996 | Blambangan Kingdom (Wikipedia: Blambangan Kingdom) | 1519 CE to 1743 CE | -8.2, 113.8 | 1555, 1630, 1710 |
| 15 | Q846 | Qatar Dynasty (Wikipedia: Qatar) | 1820 CE to 2026 CE | 25.1, 51.2 | 1850, 1915, 1995 |
| 16 | Q606377 | Itza Mayans (Wikipedia: Itza people) | 1547 CE to 1699 CE | 17.2, -90.0 | 1570, 1625, 1675 |
| 17 | Q622032 | Paphlagonia (Wikipedia: Paphlagonia) | 279 BCE to 127 BCE | 41.0, 33.7 | -255, -205, -150 |
| 18 | Q2077648 | Sultanate of Cirebon (Wikipedia: Sultanate of Cirebon) | 1482 CE to 1676 CE | -7.2, 108.6 | 1510, 1580, 1645 |
| 19 | Q135364 | Olmec Civilization (Wikipedia: Olmecs) | 650 BCE to 351 BCE | 18.0, -94.2 | -605, -500, -395 |
| 20 | Q213638 | Kingdom of Cyprus (Wikipedia: Kingdom of Cyprus) | 1192 CE to 1491 CE | 35.0, 33.3 | 1235, 1340, 1445 |

Reply now with only the JSON array.
