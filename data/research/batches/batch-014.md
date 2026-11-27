# Batch 014 of 035: polities that lasted 100+ years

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
| 1 | Q1474791 | Sultanate of Darfur (Wikipedia: Sultanate of Darfur) | 1609 CE to 1876 CE | 13.6, 25.1 | 1650, 1740, 1835 |
| 2 | Q18211496 | Chaulukya Dynasty (Wikipedia: Chaulukya dynasty) | 947 CE to 1249 CE | 24.1, 71.7 | 990, 1100, 1205 |
| 3 | Q309272 | Mauretania (Wikipedia: Mauretania) | 212 BCE to 42 CE | 35.7, 3.5 | -175, -85, 5 |
| 4 | Q83821 | Bijapur Sultanate (Wikipedia: Adil Shahi dynasty) | 1492 CE to 1686 CE | 14.8, 76.5 | 1520, 1590, 1655 |
| 5 | Q1132786 | Wadai Empire (Wikipedia: Wadai Empire) | 1636 CE to 1910 CE | 13.0, 20.2 | 1675, 1775, 1870 |
| 6 | Q2365048 | Adal Sultanate (Wikipedia: Adal Sultanate) | 1415 CE to 1578 CE | 9.2, 40.1 | 1440, 1495, 1555 |
| 7 | Q274488 | Wu (Wikipedia: Wu (state)) | 750 BCE to 451 BCE | 33.5, 119.7 | -705, -600, -495 |
| 8 | Q6201794 | Jin (Wikipedia: Jin (Chinese state)) | 750 BCE to 405 BCE | 36.6, 113.4 | -700, -580, -455 |
| 9 | Q172579 | Kingdom of Italy (Wikipedia: Kingdom of Italy) | 587 CE to 774 CE | 45.1, 10.7 | 615, 680, 745 |
| 10 | Q154667 | Kingdom of Georgia (Wikipedia: Kingdom of Georgia) | 1010 CE to 1240 CE | 41.0, 44.4 | 1045, 1125, 1205 |
| 11 | Q703919 | Ngô Dynasty (Wikipedia: Ngô dynasty) | 947 CE to 1406 CE | 21.7, 105.5 | 1015, 1175, 1335 |
| 12 | Q638064 | Shirvan (Wikipedia: Shirvan) | 825 CE to 1235 CE | 40.1, 46.0 | 885, 1030, 1175 |
| 13 | Q746558 | Emirate of Bukhara (Wikipedia: Emirate of Bukhara) | 1788 CE to 1919 CE | 39.1, 66.7 | 1820, 1867 |
| 14 | Q4083686 | Sultanate of Bengal (Wikipedia: Bengal Sultanate) | 1352 CE to 1533 CE | 24.0, 86.8 | 1380, 1440, 1505 |
| 15 | Q171393 | Principality of Wallachia (Wikipedia: Wallachia) | 1314 CE to 1858 CE | 44.6, 24.7 | 1395, 1585, 1775 |
| 16 | Q185488 | Volga Bulgaria (Wikipedia: Volga Bulgaria) | 682 CE to 1235 CE | 55.5, 49.5 | 765, 960, 1150 |
| 17 | Q107299 | Kingdom of Northumbria (Wikipedia: Northumbria) | 612 CE to 935 CE | 53.2, -1.4 | 660, 775, 885 |
| 18 | Q148499 | Margraviate of Brandenburg (Wikipedia: Margraviate of Brandenburg) | 1260 CE to 1618 CE | 52.9, 13.7 | 1315, 1440, 1565 |
| 19 | Q154667 | Kingdom of Georgia (Wikipedia: Kingdom of Georgia) | 1333 CE to 1578 CE | 41.2, 43.2 | 1370, 1455, 1540 |
| 20 | Q178665 | Mitanni (Wikipedia: Mitanni) | 1500 BCE to 1241 BCE | 36.4, 38.5 | -1460, -1370, -1280 |

Reply now with only the JSON array.
