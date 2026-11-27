# Batch 023 of 035: polities that lasted 100+ years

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
| 1 | Q311341 | Bahrani Dynasty (Wikipedia: Al-Ahsa Oasis) | 1260 CE to 1520 CE | 25.2, 51.2 | 1300, 1390, 1480 |
| 2 | Q783 | Honduras (Wikipedia: Honduras) | 1840 CE to 2026 CE | 14.8, -87.1 | 1870, 1935, 2000 |
| 3 | Q1311990 | Principality of Serbia (Wikipedia: Principality of Serbia) | 768 CE to 961 CE | 44.1, 18.1 | 795, 865, 925 |
| 4 | Q105946539 | Dongye (Wikipedia: Dongye) | 91 BCE to 391 CE | 37.8, 128.2 | -20, 150, 320 |
| 5 | Q9326 | Vientiane (Wikipedia: Vientiane) | 1709 CE to 1827 CE | 17.2, 104.4 | 1740, 1800 |
| 6 | Q2301908 | Nguyễn lords (Wikipedia: Nguyễn lords) | 1572 CE to 1775 CE | 14.1, 108.4 | 1600, 1675, 1745 |
| 7 | Q774 | Guatemala (Wikipedia: Guatemala) | 1840 CE to 2026 CE | 15.0, -90.5 | 1870, 1935, 2000 |
| 8 | Q870517 | Odrysian Kingdom (Wikipedia: Odrysian kingdom) | 450 BCE to 338 BCE | 42.5, 25.9 | -420, -365 |
| 9 | Q237234 | Kingdom of Osroene (Wikipedia: Osroene) | 63 BCE to 214 CE | 36.7, 39.2 | -20, 75, 170 |
| 10 | Q582948 | Norse Greenland (Wikipedia: Norse colonization of North America) | 1072 CE to 1271 CE | 64.4, -50.5 | 1100, 1170, 1240 |
| 11 | Q266923 | Kingdom of Mysore (Wikipedia: Kingdom of Mysore) | 1572 CE to 1799 CE | 13.4, 77.2 | 1605, 1685, 1765 |
| 12 | Q356524 | Kalinga (Wikipedia: Kalinga) | 318 BCE to 171 BCE | 19.5, 83.4 | -280, -210 |
| 13 | Q1572529 | Hanthawaddy Kingdom (Wikipedia: Hanthawaddy Kingdom) | 1294 CE to 1546 CE | 17.0, 95.8 | 1330, 1420, 1510 |
| 14 | Q1232887 | County of Savoy (Wikipedia: County of Savoy) | 1260 CE to 1539 CE | 45.5, 7.0 | 1300, 1400, 1495 |
| 15 | Q1796223 | Kingdom of Lunda (Wikipedia: Kingdom of Lunda) | 1709 CE to 1889 CE | -6.2, 14.7 | 1735, 1800, 1860 |
| 16 | Q200229 | House of Savoy (Wikipedia: House of Savoy) | 1564 CE to 1720 CE | 45.0, 7.5 | 1585, 1640, 1695 |
| 17 | Q849623 | Oyo Empire (Wikipedia: Oyo Empire) | 1609 CE to 1835 CE | 7.2, 3.0 | 1645, 1720, 1800 |
| 18 | Q918153 | Ceylon (Wikipedia: Sri Lanka) | 1236 CE to 1506 CE | 7.1, 80.8 | 1275, 1370, 1465 |
| 19 | Q168352 | House of Ascania (Wikipedia: House of Ascania) | 1260 CE to 1486 CE | 51.2, 13.3 | 1295, 1375, 1450 |
| 20 | Q463871 | Lower Egypt (Wikipedia: Old Kingdom of Egypt) | 2200 BCE to 2001 BCE | 30.4, 31.3 | -2170, -2100, -2030 |

Reply now with only the JSON array.
