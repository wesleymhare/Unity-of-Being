# Batch 032 of 035: polities that lasted 100+ years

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
| 1 | Q1122980 | Comtat Venaissin (Wikipedia: Comtat Venaissin) | 1272 CE to 1790 CE | 44.1, 5.1 | 1350, 1530, 1710 |
| 2 | Q244796 | Achaean League (Wikipedia: Achaean League) | 279 BCE to 145 BCE | 37.9, 22.0 | -245, -180 |
| 3 | Q13522657 | County of Rosellón (Wikipedia: Roussillon) | 896 CE to 1176 CE | 42.7, 2.7 | 940, 1035, 1135 |
| 4 | Q584435 | Patani Kingdom (Wikipedia: Patani Kingdom) | 1572 CE to 1690 CE | 6.3, 101.5 | 1600, 1660 |
| 5 | Q1968654 | Beylik of Saruhan (Wikipedia: Sarukhanids) | 1314 CE to 1414 CE | 38.5, 27.8 | 1340, 1390 |
| 6 | Q1069690 | Chen (Wikipedia: Chen (state)) | 750 BCE to 451 BCE | 34.5, 114.2 | -705, -600, -495 |
| 7 | Q23148 | Cornwall (Wikipedia: Cornwall) | 710 CE to 946 CE | 50.5, -4.7 | 745, 830, 910 |
| 8 | Q1588434 | Nayaks of Thanjavur (Wikipedia: Thanjavur Nayak kingdom) | 1534 CE to 1676 CE | 10.7, 79.4 | 1570, 1640 |
| 9 | Q5769444 | Sultanate of Terengganu (Wikipedia: Sultan of Terengganu) | 1727 CE to 1904 CE | 5.2, 102.9 | 1755, 1815, 1875 |
| 10 | Q2723760 | Giudicato of Gallura (Wikipedia: Judicate of Gallura) | 866 CE to 1209 CE | 40.5, 9.5 | 915, 1040, 1160 |
| 11 | Q332137 | Kingdom of Commagene (Wikipedia: Commagene) | 63 BCE to 77 CE | 38.2, 38.8 | -30, 43 |
| 12 | Q3284315 | Samudera Pasai Sultanate (Wikipedia: Samudera Pasai Sultanate) | 1272 CE to 1520 CE | 5.0, 96.9 | 1310, 1395, 1485 |
| 13 | Q1356151 | Teng (Wikipedia: Teng (state)) | 750 BCE to 451 BCE | 35.0, 116.7 | -705, -600, -495 |
| 14 | Q3530610 | Thanjavur Maratha Kingdom (Wikipedia: Thanjavur Maratha Kingdom) | 1677 CE to 1799 CE | 10.7, 79.4 | 1710, 1770 |
| 15 | Q204077 | Cao (Wikipedia: Cao (state)) | 750 BCE to 451 BCE | 35.4, 114.8 | -705, -600, -495 |
| 16 | Q1183407 | Taifa of Algeciras (Wikipedia: Taifa of Algeciras) | 1028 CE to 1168 CE | 36.7, -4.8 | 1065, 1147 |
| 17 | Q3446232 | Sultanate of Sukadana (Wikipedia: Tanjungpura Kingdom) | 1619 CE to 1833 CE | -2.6, 110.2 | 1650, 1725, 1800 |
| 18 | Q605930 | Taifa of Tortosa (Wikipedia: Taifa of Tortosa) | 1010 CE to 1110 CE | 41.4, 0.9 | 1035, 1085 |
| 19 | Q2594661 | Kingdom of Gwent (Wikipedia: Kingdom of Gwent) | 540 CE to 1055 CE | 51.7, -3.0 | 615, 800, 980 |
| 20 | Q7636765 | Sultanate of Selangor (Wikipedia: Sultan of Selangor) | 1744 CE to 1876 CE | 3.0, 101.6 | 1775, 1845 |

Reply now with only the JSON array.
