# Batch 012 of 035: polities that lasted 100+ years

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
| 1 | Q420759 | Second Bulgarian Empire (Wikipedia: Second Bulgarian Empire) | 1188 CE to 1394 CE | 43.4, 25.1 | 1220, 1290, 1365 |
| 2 | Q486918 | Khwarezmid Dynasty (Wikipedia: Anushtegin dynasty) | 1094 CE to 1201 CE | 43.1, 63.6 | 1120, 1175 |
| 3 | Q887803 | Sultanate of Brunei (Wikipedia: Bruneian Sultanate (1368-1888)) | 1363 CE to 1889 CE | 4.1, 114.4 | 1440, 1625, 1810 |
| 4 | Q101985 | Saxons (Wikipedia: Saxons) | 283 CE to 799 CE | 52.7, 9.6 | 360, 540, 720 |
| 5 | Q1332305 | Lavo Kingdom (Wikipedia: Lavo Kingdom) | 638 CE to 1394 CE | 14.7, 100.2 | 750, 1015, 1280 |
| 6 | Q1057118 | Chenla (Wikipedia: Chenla) | 555 CE to 805 CE | 13.4, 105.3 | 590, 680, 770 |
| 7 | Q752662 | Hafsid Dynasty (Wikipedia: Hafsid dynasty) | 1236 CE to 1571 CE | 35.6, 9.1 | 1285, 1405, 1520 |
| 8 | Q1469742 | Sunda Kingdom (Wikipedia: Sunda Kingdom) | 674 CE to 1578 CE | -7.5, 110.9 | 810, 1125, 1440 |
| 9 | Q1143524 | Qi (Wikipedia: Qi (state)) | 750 BCE to 204 BCE | 37.0, 117.8 | -670, -475, -285 |
| 10 | Q175276 | Kingdom of León (Wikipedia: Kingdom of León) | 911 CE to 1235 CE | 41.6, -7.0 | 960, 1071, 1185 |
| 11 | Q1154406 | Ashikaga Shogunate (Wikipedia: Ashikaga shogunate) | 1344 CE to 1571 CE | 36.7, 139.4 | 1380, 1460, 1535 |
| 12 | Q3271735 | Kingdom of Arles (Wikipedia: Kingdom of Arles) | 936 CE to 1384 CE | 46.5, 6.6 | 1005, 1160, 1315 |
| 13 | Q1155700 | Rattanakosin Kingdom (Wikipedia: Rattanakosin Kingdom (1782–1932)) | 1783 CE to 1931 CE | 15.3, 102.8 | 1820, 1895 |
| 14 | Q1517159 | Hadhramaut (Wikipedia: Hadhramaut) | 700 BCE to 305 CE | 15.6, 49.6 | -550, -200, 155 |
| 15 | Q1991742 | Kingdom of Alba (Wikipedia: Kingdom of Alba) | 900 CE to 1293 CE | 56.7, -4.1 | 960, 1095, 1235 |
| 16 | Q105313 | Kingdom of Wessex (Wikipedia: Wessex) | 534 CE to 935 CE | 52.1, -0.8 | 595, 735, 875 |
| 17 | Q844750 | Zapotec Civilization (Wikipedia: Zapotec civilization) | 500 BCE to 895 CE | 16.8, -96.8 | -290, 200, 685 |
| 18 | Q577867 | Kingdom of Poland (Wikipedia: Kingdom of Poland) | 1305 CE to 1449 CE | 51.1, 20.8 | 1340, 1415 |
| 19 | Q733 | Paraguay (Wikipedia: Paraguay) | 1811 CE to 2026 CE | -21.6, -60.2 | 1845, 1920, 1995 |
| 20 | Q5636647 | Sind-Habbari Dynasty (Wikipedia: Habbari dynasty) | 860 CE to 1201 CE | 27.4, 69.2 | 910, 1030, 1150 |

Reply now with only the JSON array.
