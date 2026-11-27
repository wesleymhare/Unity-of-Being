# Batch 011 of 035: polities that lasted 100+ years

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
| 1 | Q853477 | Lan Xang (Wikipedia: Lan Xang) | 1363 CE to 1708 CE | 16.2, 104.9 | 1415, 1535, 1655 |
| 2 | Q204920 | Crown of Aragon (Wikipedia: Crown of Aragon) | 1169 CE to 1515 CE | 41.5, -0.5 | 1220, 1340, 1465 |
| 3 | Q128938 | Shang Dynasty (Wikipedia: Shang dynasty) | 1600 BCE to 1001 BCE | 36.5, 115.4 | -1510, -1300, -1090 |
| 4 | Q167639 | Vijayanagara Empire (Wikipedia: Vijayanagara Empire) | 1344 CE to 1571 CE | 14.1, 77.4 | 1380, 1460, 1535 |
| 5 | Q26472 | Kingdom of Dali (Wikipedia: Dali Kingdom) | 947 CE to 1259 CE | 24.4, 101.1 | 995, 1105, 1210 |
| 6 | Q42585 | Kingdom of Bohemia (Wikipedia: Kingdom of Bohemia) | 1202 CE to 1528 CE | 50.2, 16.4 | 1250, 1365, 1480 |
| 7 | Q146862 | Emirate of Nejd (Wikipedia: Emirate of Nejd) | 1824 CE to 1925 CE | 24.3, 46.1 | 1850, 1905 |
| 8 | Q1322662 | Principality of Chernigov (Wikipedia: Principality of Chernigov) | 1056 CE to 1240 CE | 53.4, 37.9 | 1085, 1150, 1210 |
| 9 | Q4948 | Republic of Venice (Wikipedia: Republic of Venice) | 705 CE to 1796 CE | 45.6, 11.6 | 870, 1250, 1630 |
| 10 | Q47261 | Duchy of Bavaria (Wikipedia: Duchy of Bavaria) | 1260 CE to 1805 CE | 52.9, 13.7 | 1352, 1530, 1725 |
| 11 | Q1337854 | Emirate of Córdoba (Wikipedia: Emirate of Córdoba) | 757 CE to 935 CE | 39.2, -3.5 | 785, 845, 910 |
| 12 | Q975405 | Sultanate of Rum (Wikipedia: Sultanate of Rum) | 1094 CE to 1313 CE | 39.1, 32.6 | 1125, 1205, 1259 |
| 13 | Q43 | Republic of Turkey (Wikipedia: Turkey) | 1924 CE to 2026 CE | 39.2, 33.3 | 1950, 2000 |
| 14 | Q582861 | Marinid Sultanate (Wikipedia: Marinid Sultanate) | 1344 CE to 1467 CE | 31.5, -7.2 | 1375, 1435 |
| 15 | Q1627675 | Pyu City-States (Wikipedia: Pyu city-states) | 84 CE to 1045 CE | 21.3, 95.6 | 230, 565, 900 |
| 16 | Q943191 | Lakhmid Kingdom (Wikipedia: Lakhmid kingdom) | 270 CE to 633 CE | 30.8, 42.6 | 325, 450, 580 |
| 17 | Q179293 | Kingdom of Castile (Wikipedia: Kingdom of Castile) | 961 CE to 1235 CE | 41.7, -6.7 | 1000, 1100, 1195 |
| 18 | Q911440 | Protectorate of the Western Regions (Wikipedia: Protectorate of the Western Regions) | 117 CE to 223 CE | 39.5, 81.3 | 145, 195 |
| 19 | Q4765854 | Shan States (Wikipedia: Shan States) | 1294 CE to 1563 CE | 23.5, 95.9 | 1335, 1430, 1525 |
| 20 | Q171740 | Caliphate of Córdoba (Wikipedia: Caliphate of Córdoba) | 936 CE to 1071 CE | 39.2, -2.4 | 970, 1035 |

Reply now with only the JSON array.
