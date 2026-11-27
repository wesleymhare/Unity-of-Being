# Batch 020 of 035: polities that lasted 100+ years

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
| 1 | Q2039087 | Chandela Kingdom (Wikipedia: Chandelas of Jejakabhukti) | 960 CE to 1313 CE | 24.8, 80.2 | 1015, 1135, 1260 |
| 2 | Q842 | Sultanate of Oman (Wikipedia: Oman) | 1744 CE to 1899 CE | 22.1, 58.5 | 1765, 1820, 1875 |
| 3 | Q174306 | Republic of Genoa (Wikipedia: Republic of Genoa) | 1010 CE to 1795 CE | 42.1, 9.0 | 1130, 1400, 1675 |
| 4 | Q190165 | Kingdom of Luang Phrabang (Wikipedia: Luang Prabang) | 1709 CE to 1894 CE | 21.0, 103.2 | 1735, 1800, 1865 |
| 5 | Q157070 | County of Flanders (Wikipedia: County of Flanders) | 990 CE to 1384 CE | 50.1, 2.7 | 1050, 1185, 1325 |
| 6 | Q1884830 | Mahdids (Wikipedia: Mahdids) | 1169 CE to 1506 CE | 23.0, 57.5 | 1220, 1340, 1455 |
| 7 | Q41642 | Phoenicia (Wikipedia: Phoenicia) | 1150 BCE to 501 BCE | 33.6, 35.7 | -1055, -825, -600 |
| 8 | Q588672 | Hammadid Dynasty (Wikipedia: Hammadid dynasty) | 1018 CE to 1151 CE | 35.7, 3.5 | 1050, 1120 |
| 9 | Q421372 | Mahan (Wikipedia: Mahan) | 91 BCE to 346 CE | 36.2, 127.2 | -25, 130, 280 |
| 10 | Q2162698 | Duchy of Bohemia (Wikipedia: Duchy of Bohemia) | 896 CE to 1002 CE | 50.0, 17.0 | 920, 975 |
| 11 | Q260437 | Atropatene (Wikipedia: Atropatene) | 307 BCE to 165 BCE | 37.0, 47.0 | -270, -200 |
| 12 | Q680472 | Principality of Volhynia (Wikipedia: Principality of Volhynia) | 1056 CE to 1201 CE | 52.6, 24.0 | 1090, 1165 |
| 13 | Q13590051 | Burgundians (Wikipedia: Burgundians) | 224 CE to 346 CE | 52.2, 17.5 | 255, 315 |
| 14 | Q13590051 | Burgundians (Wikipedia: Burgundians) | 407 CE to 533 CE | 46.0, 5.5 | 438, 500 |
| 15 | Q1147823 | Gahadavala Dynasty (Wikipedia: Gahadavala dynasty) | 1085 CE to 1201 CE | 26.4, 82.1 | 1115, 1170 |
| 16 | Q136884 | Lazica (Wikipedia: Lazica) | 63 BCE to 545 CE | 42.5, 42.1 | 30, 240, 455 |
| 17 | Q858841 | Kingdom of Croatia (Wikipedia: Kingdom of Croatia (925–1102)) | 926 CE to 1098 CE | 45.0, 16.5 | 950, 1010, 1070 |
| 18 | Q320930 | Wei (Wikipedia: Wei (state)) | 404 BCE to 204 BCE | 38.4, 115.6 | -375, -305, -235 |
| 19 | Q10800789 | Lê Dynasty (Wikipedia: Lê dynasty) | 1429 CE to 1571 CE | 21.3, 105.9 | 1465, 1535 |
| 20 | Q156199 | Electorate of Saxony (Wikipedia: Electorate of Saxony) | 1363 CE to 1699 CE | 51.4, 13.8 | 1415, 1530, 1650 |

Reply now with only the JSON array.
