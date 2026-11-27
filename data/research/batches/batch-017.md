# Batch 017 of 035: polities that lasted 100+ years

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
| 1 | Q715257 | Unified Silla (Wikipedia: Unified Silla) | 682 CE to 935 CE | 36.4, 127.9 | 720, 810, 895 |
| 2 | Q210688 | Asuka Japan (Wikipedia: Asuka period) | 540 CE to 709 CE | 36.6, 139.4 | 565, 625, 685 |
| 3 | Q186537 | Khanate of Kazan (Wikipedia: Khanate of Kazan) | 1440 CE to 1551 CE | 55.8, 49.6 | 1470, 1525 |
| 4 | Q10921634 | Khoshut Khanate (Wikipedia: Khoshut Khanate) | 1582 CE to 1695 CE | 41.4, 93.7 | 1610, 1665 |
| 5 | Q581741 | Chimor (Wikipedia: Chimor) | 911 CE to 1481 CE | -4.7, -80.7 | 995, 1195, 1395 |
| 6 | Q617219 | English Colonial Empire (Wikipedia: English overseas possessions) | 1612 CE to 1779 CE | 40.1, -74.7 | 1635, 1695, 1755 |
| 7 | Q33698 | Livonian Conference (Wikipedia: Livonian language) | 1422 CE to 1563 CE | 58.0, 25.9 | 1455, 1530 |
| 8 | Q465960 | Jesuit Reducciones (Wikipedia: Jesuit missions among the Guaraní) | 1595 CE to 1768 CE | -25.8, -55.7 | 1620, 1680, 1740 |
| 9 | Q940785 | Sabaeans (Wikipedia: Sabaeans) | 800 BCE to 20 BCE | 16.0, 43.7 | -685, -410, -135 |
| 10 | Q568523 | Nobatia (Wikipedia: Nobatia) | 347 CE to 655 CE | 22.1, 32.2 | 395, 500, 610 |
| 11 | Q431575 | Idrisids (Wikipedia: Idrisid dynasty) | 793 CE to 979 CE | 33.5, -5.3 | 820, 885, 950 |
| 12 | Q179876 | Kingdom of England (Wikipedia: Kingdom of England) | 936 CE to 1071 CE | 53.1, -1.5 | 970, 1046 |
| 13 | Q568638 | Duchy of Silesia (Wikipedia: Duchy of Silesia) | 1139 CE to 1304 CE | 51.4, 19.6 | 1169, 1220, 1280 |
| 14 | Q77 | Oriental Republic of Uruguay (Wikipedia: Uruguay) | 1828 CE to 2026 CE | -32.9, -56.3 | 1860, 1925, 1995 |
| 15 | Q1515009 | Duchy of Greater Poland (Wikipedia: Duchy of Greater Poland) | 1139 CE to 1304 CE | 52.5, 17.7 | 1165, 1220, 1280 |
| 16 | Q1061057 | Sultanate of Aceh (Wikipedia: Aceh Sultanate) | 1516 CE to 1959 CE | 4.4, 97.2 | 1580, 1740, 1895 |
| 17 | Q187684 | Despotate of Epirus (Wikipedia: Despotate of Epirus) | 1206 CE to 1481 CE | 40.2, 21.3 | 1245, 1343, 1440 |
| 18 | Q2428714 | Sena Dynasty (Wikipedia: Sena Dynasty) | 1072 CE to 1235 CE | 23.9, 89.0 | 1095, 1155, 1210 |
| 19 | Q4210248 | Kalmyk Khanate (Wikipedia: Kalmyk Khanate) | 1632 CE to 1771 CE | 45.9, 44.7 | 1665, 1735 |
| 20 | Q1071439 | Merina Kingdom (Wikipedia: Merina Kingdom) | 1792 CE to 1897 CE | -19.3, 46.9 | 1820, 1870 |

Reply now with only the JSON array.
