# Batch 002 of 035: polities that lasted 100+ years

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
| 1 | Q83958 | Macedonian Empire (Wikipedia: Macedonia (ancient kingdom)) | 675 BCE to 292 BCE | 32.6, 63.4 | -620, -485, -350 |
| 2 | Q9903 | Ming Dynasty (Wikipedia: Ming dynasty) | 1375 CE to 1644 CE | 31.8, 110.8 | 1415, 1510, 1605 |
| 3 | Q190513 | Khanate of Sibir (Wikipedia: Khanate of Sibir) | 1429 CE to 1587 CE | 57.2, 76.4 | 1455, 1510, 1565 |
| 4 | Q1433867 | Kazakh Khanate (Wikipedia: Kazakh Khanate) | 1468 CE to 1847 CE | 46.7, 69.4 | 1525, 1660, 1790 |
| 5 | Q2320005 | Ptolemaic Kingdom (Wikipedia: Ptolemaic Kingdom) | 331 BCE to 28 BCE | 32.3, 61.8 | -285, -180, -75 |
| 6 | Q1986139 | Parthian Empire (Wikipedia: Parthian Empire) | 239 BCE to 237 CE | 32.4, 56.4 | -170, 1, 165 |
| 7 | Q861054 | Xianbei (Wikipedia: Xianbei) | 60 CE to 237 CE | 47.2, 108.7 | 85, 150, 210 |
| 8 | Q175881 | Roman Republic (Wikipedia: Roman Republic) | 480 BCE to 32 BCE | 46.9, 2.6 | -415, -255, -100 |
| 9 | Q389688 | Achaemenid Empire (Wikipedia: Achaemenid Empire) | 550 BCE to 327 BCE | 33.3, 62.1 | -515, -440, -360 |
| 10 | Q12548 | Holy Roman Empire (Wikipedia: Holy Roman Empire) | 962 CE to 1806 CE | 49.7, 10.3 | 1090, 1385, 1680 |
| 11 | Q19927420 | Mongol Khanate (Wikipedia: Mongol khanate) | 1468 CE to 1635 CE | 46.7, 96.9 | 1495, 1550, 1610 |
| 12 | Q188712 | Empire of Japan (Wikipedia: Empire of Japan) | 1868 CE to 2015 CE | 45.1, 124.9 | 1905, 1980 |
| 13 | Q148 | Republic of China (Wikipedia: Republic of China (1912-1949)) | 1912 CE to 2026 CE | 32.5, 109.4 | 1940, 2000 |
| 14 | Q45813 | Huns (Wikipedia: Huns) | 106 CE to 468 CE | 48.9, 20.9 | 160, 285, 415 |
| 15 | Q131802 | Scythia (Wikipedia: Scythians) | 650 BCE to 224 BCE | 47.3, 43.3 | -585, -435, -290 |
| 16 | Q33296 | Mughal Empire (Wikipedia: Mughal Empire) | 1529 CE to 1858 CE | 28.9, 73.0 | 1580, 1695, 1810 |
| 17 | Q45670 | Kingdom of Portugal (Wikipedia: Kingdom of Portugal) | 1147 CE to 1910 CE | -11.0, 16.7 | 1260, 1530, 1795 |
| 18 | Q19951607 | French Africa (Wikipedia: French Africa) | 1846 CE to 1957 CE | 23.4, 1.0 | 1875, 1930 |
| 19 | Q8575586 | Umayyad Caliphate (Wikipedia: Umayyad Caliphate) | 656 CE to 756 CE | 33.6, 42.6 | 680, 730 |
| 20 | Q2431480 | Tibetan Empire (Wikipedia: Tibetan Empire) | 623 CE to 849 CE | 36.8, 87.0 | 655, 735, 815 |

Reply now with only the JSON array.
