# Batch 006 of 035: polities that lasted 100+ years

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
| 1 | Q128904 | Elam (Wikipedia: Elam) | 2200 BCE to 601 BCE | 31.4, 47.8 | -1960, -1400, -840 |
| 2 | Q837187 | Hamdanid Emirates (Wikipedia: Hamdanid dynasty) | 936 CE to 1259 CE | 28.7, 65.1 | 985, 1100, 1210 |
| 3 | Q179876 | Kingdom of England (Wikipedia: Kingdom of England) | 1210 CE to 1708 CE | 52.7, -1.6 | 1285, 1460, 1635 |
| 4 | Q5062192 | Centralist Mexico (Wikipedia: Centralist Republic of Mexico) | 1836 CE to 2015 CE | 23.4, -101.7 | 1868, 1925, 1990 |
| 5 | Q5257 | Satavahana Dynasty (Wikipedia: Satavahana dynasty) | 225 BCE to 223 CE | 20.2, 77.4 | -160, 1, 155 |
| 6 | Q184536 | Mali Empire (Wikipedia: Mali Empire) | 1236 CE to 1611 CE | 13.5, -10.1 | 1290, 1425, 1555 |
| 7 | Q849967 | Brythons (Wikipedia: Celtic Britons) | 439 CE to 1235 CE | 52.6, -1.6 | 560, 835, 1115 |
| 8 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 1502 CE to 1611 CE | 66.0, 18.7 | 1530, 1585 |
| 9 | Q504759 | Chu (Wikipedia: Chu (state)) | 750 BCE to 224 BCE | 32.4, 118.0 | -670, -485, -305 |
| 10 | Q5066 | Great Jin (Wikipedia: Jin dynasty (1115-1234)) | 1126 CE to 1235 CE | 43.6, 126.1 | 1155, 1210 |
| 11 | Q139377 | Kingdom of Axum (Wikipedia: Kingdom of Aksum) | 50 BCE to 946 CE | 14.5, 44.6 | 100, 450, 795 |
| 12 | Q23039102 | First Toungoo Empire (Wikipedia: First Toungoo Empire) | 1502 CE to 1756 CE | 17.2, 101.1 | 1540, 1630, 1720 |
| 13 | Q750 | Bolivia (Wikipedia: Bolivia) | 1825 CE to 2026 CE | -17.5, -64.5 | 1855, 1925, 1995 |
| 14 | Q298 | Republic of Chile (Wikipedia: Chile) | 1812 CE to 2026 CE | -53.7, -70.2 | 1845, 1920, 1995 |
| 15 | Q83546 | Principality of Rostov-Suzdal (Wikipedia: Vladimir-Suzdal) | 1056 CE to 1486 CE | 58.1, 38.8 | 1120, 1294, 1420 |
| 16 | Q1968654 | Han (Wikipedia: Han (state)) | 404 BCE to 203 BCE | 32.4, 107.9 | -375, -305, -235 |
| 17 | Q2086608 | Western Satraps (Wikipedia: Western Satraps) | 43 CE to 409 CE | 25.7, 72.4 | 100, 225, 355 |
| 18 | Q2429397 | Carthage (Wikipedia: Ancient Carthage) | 650 BCE to 145 BCE | 39.1, -2.4 | -575, -400, -220 |
| 19 | Q46370 | West Franks (Wikipedia: West Francia) | 850 CE to 989 CE | 49.2, 7.6 | 885, 955 |
| 20 | Q126936 | Visigothic Kingdom (Wikipedia: Visigothic Kingdom) | 426 CE to 723 CE | 39.6, -3.9 | 470, 575, 680 |

Reply now with only the JSON array.
