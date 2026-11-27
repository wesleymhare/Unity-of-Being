# Batch 003 of 035: polities that lasted 100+ years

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
| 1 | Q202266 | Old Kingdom of Norway (Wikipedia: Norway) | 866 CE to 1401 CE | 62.0, 11.8 | 945, 1135, 1320 |
| 2 | Q1108445 | Rus' (Wikipedia: Rus) | 880 CE to 1240 CE | 54.9, 33.4 | 935, 1060, 1185 |
| 3 | Q62651 | Denmark-Norway (Wikipedia: Denmark-Norway) | 1526 CE to 1940 CE | 69.9, 24.4 | 1590, 1735, 1880 |
| 4 | Q155 | Brazilian Republic (Wikipedia: Brazil) | 1890 CE to 2026 CE | -12.2, -49.1 | 1925, 1990 |
| 5 | Q7462 | Northern Song (Wikipedia: Song dynasty) | 961 CE to 1278 CE | 31.5, 113.0 | 1010, 1120, 1230 |
| 6 | Q408 | Commonwealth of Australia (Wikipedia: Australia) | 1905 CE to 2026 CE | -23.1, 132.2 | 1935, 1995 |
| 7 | Q155361 | Rouran Khaganate (Wikipedia: Rouran Khaganate) | 402 CE to 554 CE | 45.0, 108.7 | 425, 480, 530 |
| 8 | Q1471995 | Qin (Wikipedia: Qin (state)) | 750 BCE to 219 BCE | 33.3, 111.8 | -670, -485, -300 |
| 9 | Q146246 | Kingdom of the Franks (Wikipedia: Francia) | 462 CE to 849 CE | 48.9, 7.4 | 520, 655, 790 |
| 10 | Q207162 | Kingdom of France (Wikipedia: Kingdom of France) | 990 CE to 1847 CE | 46.8, 2.3 | 1120, 1420, 1720 |
| 11 | Q201705 | Khmer Empire (Wikipedia: Khmer Empire) | 800 CE to 1867 CE | 13.8, 105.7 | 960, 1335, 1705 |
| 12 | Q187985 | Tibetans (Wikipedia: Tibetan people) | 850 CE to 1259 CE | 32.9, 88.8 | 910, 1055, 1200 |
| 13 | Q705904 | Seleucid Empire (Wikipedia: Seleucid dynasty) | 318 BCE to 64 BCE | 32.6, 59.8 | -280, -190, -100 |
| 14 | Q3708094 | Great Seljuk Empire (Wikipedia: Seljuk Empire) | 1040 CE to 1201 CE | 38.1, 61.8 | 1065, 1120, 1175 |
| 15 | Q215443 | Swedish Empire (Wikipedia: Swedish Empire) | 1612 CE to 1814 CE | 65.9, 18.6 | 1640, 1715, 1785 |
| 16 | Q484195 | Timurid Empire (Wikipedia: Timurid Empire) | 1375 CE to 1506 CE | 35.0, 63.1 | 1410, 1475 |
| 17 | Q1923401 | Dzungar Khanate (Wikipedia: Dzungar Khanate) | 1609 CE to 1756 CE | 42.3, 84.5 | 1618, 1720 |
| 18 | Q42534 | Indus Valley Civilization (Wikipedia: Indus Valley Civilisation) | 2700 BCE to 1701 BCE | 31.2, 72.9 | -2550, -2200, -1850 |
| 19 | Q12844800 | Ghaznavid Empire (Wikipedia: Ghaznavids) | 962 CE to 1191 CE | 32.9, 60.2 | 995, 1075, 1155 |
| 20 | Q7352 | Western Jin (Wikipedia: Jin dynasty (266-420)) | 265 CE to 425 CE | 29.6, 110.0 | 290, 345, 400 |

Reply now with only the JSON array.
