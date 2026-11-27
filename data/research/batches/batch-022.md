# Batch 022 of 035: polities that lasted 100+ years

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
| 1 | Q1469100 | Beylik of Karaman (Wikipedia: Karamanids) | 1305 CE to 1467 CE | 38.3, 33.4 | 1330, 1385, 1445 |
| 2 | Q844910 | Pandya Dynasty (Wikipedia: Pandya dynasty) | 592 CE to 921 CE | 9.8, 77.4 | 640, 755, 870 |
| 3 | Q2622868 | Bagratid Armenia (Wikipedia: Bagratid Armenia) | 886 CE to 1045 CE | 39.3, 43.8 | 910, 965, 1020 |
| 4 | Q335088 | Armenian Kingdom of Cilicia (Wikipedia: Armenian Kingdom of Cilicia) | 1099 CE to 1374 CE | 37.6, 35.9 | 1140, 1235, 1335 |
| 5 | Q1514510 | County of Urgell (Wikipedia: County of Urgell) | 870 CE to 1808 CE | 42.0, 1.9 | 1010, 1340, 1665 |
| 6 | Q1334322 | County of Toulouse (Wikipedia: County of Toulouse) | 990 CE to 1249 CE | 43.6, 1.9 | 1030, 1120, 1210 |
| 7 | Q811 | Republic of Nicaragua (Wikipedia: Nicaragua) | 1840 CE to 2026 CE | 12.6, -85.1 | 1870, 1935, 2000 |
| 8 | Q671362 | Principality of Turov and Pinsk (Wikipedia: Principality of Turov) | 1188 CE to 1325 CE | 52.3, 26.8 | 1220, 1294 |
| 9 | Q173065 | Kingdom of Naples (Wikipedia: Kingdom of Naples) | 1285 CE to 1501 CE | 40.7, 15.7 | 1315, 1395, 1470 |
| 10 | Q2345840 | Sumerian City-States (Wikipedia: History of Sumer) | 2100 BCE to 1761 BCE | 31.2, 46.2 | -2050, -1930, -1810 |
| 11 | Q844910 | Pandya Empire (Wikipedia: Pandya Empire) | 1216 CE to 1325 CE | 11.2, 77.7 | 1245, 1300 |
| 12 | Q276841 | Taifa of Badajoz (Wikipedia: Taifa of Badajoz) | 1010 CE to 1151 CE | 39.4, -7.8 | 1045, 1093 |
| 13 | Q734867 | Sultanate of Banten (Wikipedia: Banten Sultanate) | 1529 CE to 1808 CE | -5.0, 104.9 | 1570, 1670, 1765 |
| 14 | Q1241847 | Giudicato of Arborea (Wikipedia: Judicate of Arborea) | 866 CE to 1421 CE | 40.0, 9.1 | 950, 1145, 1340 |
| 15 | Q7462 | Song (Wikipedia: Song (state)) | 750 BCE to 285 BCE | 35.1, 115.7 | -680, -520, -355 |
| 16 | Q211 | Republic of Latvia (Wikipedia: Latvia) | 1920 CE to 2026 CE | 56.7, 26.7 | 1939, 2000 |
| 17 | Q1411866 | Najahid Dynasty (Wikipedia: Najahid dynasty) | 1066 CE to 1168 CE | 14.5, 44.6 | 1090, 1140 |
| 18 | Q28428 | Baekje (Wikipedia: Baekje) | 347 CE to 660 CE | 36.2, 127.2 | 395, 505, 615 |
| 19 | Q4899891 | Beylik of Tunis (Wikipedia: Beylik of Tunis) | 1706 CE to 1884 CE | 35.3, 9.6 | 1735, 1795, 1855 |
| 20 | Q104815700 | Thracian Kingdom (Wikipedia: Thracian kingdom) | 87 BCE to 50 CE | 42.7, 24.9 | -55, 15 |

Reply now with only the JSON array.
