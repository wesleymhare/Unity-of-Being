# Batch 008 of 035: polities that lasted 100+ years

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
| 1 | Q148837 | Greek City-States (Wikipedia: Polis) | 800 BCE to 77 CE | 41.3, 21.9 | -670, -360, -55 |
| 2 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 1905 CE to 2026 CE | 65.9, 18.7 | 1935, 1995 |
| 3 | Q1139762 | Empire of Kanem (Wikipedia: Kanem-Bornu Empire) | 1072 CE to 1894 CE | 12.7, 13.6 | 1195, 1485, 1770 |
| 4 | Q239502 | Halych-Volhynia occupation (Wikipedia: Kingdom of Galicia-Volhynia) | 1056 CE to 1351 CE | 47.4, 28.1 | 1100, 1205, 1305 |
| 5 | Q203817 | First Bulgarian Empire (Wikipedia: First Bulgarian Empire) | 682 CE to 1017 CE | 45.5, 21.5 | 730, 850, 965 |
| 6 | Q199688 | Almohad Caliphate (Wikipedia: Almohad Caliphate) | 1139 CE to 1343 CE | 31.5, -7.2 | 1170, 1240, 1310 |
| 7 | Q10957559 | Principality of Moldavia (Wikipedia: Moldavia) | 1363 CE to 1858 CE | 45.8, 24.6 | 1435, 1610, 1785 |
| 8 | Q875305 | Northern Wei (Wikipedia: Northern Wei) | 387 CE to 533 CE | 36.5, 115.0 | 425, 495 |
| 9 | Q555994 | Aq Qoyunlu (Wikipedia: Aq Qoyunlu) | 1407 CE to 1511 CE | 36.4, 45.0 | 1435, 1485 |
| 10 | Q35216 | Zhou Dynasty (Wikipedia: Zhou dynasty) | 1000 BCE to 751 BCE | 35.8, 115.8 | -965, -875, -790 |
| 11 | Q289577 | Himyarite Kingdom (Wikipedia: Himyarite Kingdom) | 110 BCE to 601 CE | 14.5, 44.3 | -5, 245, 495 |
| 12 | Q488880 | Greco-Bactrian Kingdom (Wikipedia: Greco-Bactrian Kingdom) | 247 BCE to 127 BCE | 37.8, 68.2 | -215, -155 |
| 13 | Q83618 | Maratha Empire (Wikipedia: Maratha Empire) | 1677 CE to 1845 CE | 23.4, 79.0 | 1690, 1760, 1820 |
| 14 | Q33 | Republic of Finland (Wikipedia: Finland) | 1918 CE to 2026 CE | 63.5, 27.8 | 1945, 2000 |
| 15 | Q422253 | Gothia (Wikipedia: Gothia) | 207 CE to 382 CE | 47.9, 26.2 | 235, 295, 355 |
| 16 | Q756617 | Kingdom of Denmark (Wikipedia: Danish Realm) | 936 CE to 1401 CE | 56.2, 9.0 | 1005, 1170, 1330 |
| 17 | Q5406 | Hittites (Wikipedia: Hittites) | 1600 BCE to 1151 BCE | 38.3, 33.4 | -1535, -1375, -1220 |
| 18 | Q1936158 | Yue (Wikipedia: Yue (state)) | 500 BCE to 111 BCE | 27.2, 117.0 | -440, -305, -171 |
| 19 | Q217196 | Crown of Castile (Wikipedia: Crown of Castile) | 1236 CE to 1515 CE | 39.4, -4.2 | 1280, 1375, 1475 |
| 20 | Q1194765 | Kamarupa Kingdom (Wikipedia: Kamarupa) | 353 CE to 1138 CE | 26.4, 93.0 | 470, 745, 1020 |

Reply now with only the JSON array.
