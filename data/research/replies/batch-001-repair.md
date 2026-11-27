# Batch 001 — correction pass

Revise your preceding JSON response using the original contract and table below. Return a FULL
corrected JSON array, not a patch, so it can be validated as one file.

Corrections:
1. Every wealth value was null. Make a serious second pass using defensible published output,
   revenue or treasury estimates. Convert to tonnes of gold-equivalent with the historical monetary
   basis and conversion stated in wealth_note. Do not use modern gold prices on historical GDP.
   Leave null if no defensible estimate is available; never invent a source or a conversion.
2. The Golden Horde at 1635 is an ERROR IN OUR REQUEST: the Great Horde ended in 1502. OMIT the
   1635 snapshot entirely. Do not substitute Crimean, Kazan, Astrakhan or other successor figures.
   Review the 1495 territorial identity too. The source map's later end date is not historical proof.
3. Moscow in 1510 cannot have streltsy: those units were established in the mid-sixteenth century.
   Correct the troops_note and review the number. Do not just remove a word to disguise a bad estimate.
4. Standing troops means permanently embodied personnel, not the maximum war levy, militia or
   total population capable of fighting. Review descriptions including levies, town militia,
   conscripts and nomadic cavalry. Separate permanent personnel from mobilisation where possible;
   otherwise leave troops null. Do not label a wartime total as a standing army.
5. Use the SAME territorial scope for population, military and wealth. For British Empire snapshots,
   explain whether forces include colonial/Indian troops and other services; do not silently combine
   whole-empire population with only Britain's army. In 1955 exclude independent former colonies.
6. Give specific source section/table, dated figure or named work with page where possible in src.
   Mark extrapolated year estimates low confidence and explain the interpolation. Do not imply
   you checked sources that you cannot actually access. Preserve good figures; no invented precision.

The original request follows. The corrections above override its Golden Horde 1635 row.

# Batch 001 of 035: polities that lasted 100+ years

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
| 1 | Q34266 | Russian Empire (Wikipedia: Russian Empire) | 1721 CE to 1916 CE | 64.5, 92.5 | 1750, 1820, 1885 |
| 2 | Q8680 | British Colonial Empire (Wikipedia: British Empire) | 1709 CE to 1999 CE | 59.1, -120.2 | 1750, 1855, 1955 |
| 3 | Q186096 | Tsardom of Russia (Wikipedia: Tsardom of Russia) | 1547 CE to 1720 CE | 64.9, 98.2 | 1575, 1635, 1695 |
| 4 | Q30 | United States of America (Wikipedia: United States) | 1776 CE to 2026 CE | 38.8, -98.0 | 1815, 1900, 1990 |
| 5 | Q12544 | Roman Empire (Wikipedia: Roman Empire) | 31 BCE to 632 CE | 47.6, 4.8 | 70, 300, 535 |
| 6 | Q223 | Greenland (Wikipedia: Greenland) | 1734 CE to 1940 CE | 74.1, -42.9 | 1765, 1835, 1910 |
| 7 | Q8733 | Qing Dynasty (Wikipedia: Qing dynasty) | 1645 CE to 1911 CE | 37.4, 105.6 | 1685, 1780, 1870 |
| 8 | Q80702 | Spanish Empire (Wikipedia: Spanish Empire) | 1516 CE to 1879 CE | -27.1, -63.5 | 1570, 1700, 1825 |
| 9 | Q79965 | Golden Horde (Wikipedia: Golden Horde) | 1294 CE to 1695 CE | 50.1, 65.3 | 1355, 1495, 1635 |
| 10 | Q188836 | Xiongnu (Wikipedia: Xiongnu) | 208 BCE to 153 CE | 46.6, 98.2 | -155, -30, 100 |
| 11 | Q12560 | Ottoman Empire (Wikipedia: Ottoman Empire) | 1305 CE to 1923 CE | 37.7, 44.3 | 1400, 1615, 1830 |
| 12 | Q9683 | Tang Dynasty (Wikipedia: Tang dynasty) | 623 CE to 910 CE | 33.1, 111.8 | 665, 765, 865 |
| 13 | Q151536 | Novgorod Republic (Wikipedia: Novgorod Republic) | 1056 CE to 1481 CE | 64.5, 58.7 | 1120, 1285, 1415 |
| 14 | Q2477776 | Kimek-Kipchak confederation (Wikipedia: Kimek-Kipchak confederation) | 750 CE to 1235 CE | 50.4, 45.1 | 825, 990, 1160 |
| 15 | Q12536 | Abbasid Caliphate (Wikipedia: Abbasid Caliphate) | 750 CE to 1055 CE | 34.3, 43.0 | 795, 900, 1010 |
| 16 | Q200464 | Portuguese Empire (Wikipedia: Portuguese Empire) | 1502 CE to 1910 CE | -11.9, -48.7 | 1565, 1705, 1850 |
| 17 | Q1661685 | Sasanian Empire (Wikipedia: Sasanian Empire) | 215 CE to 643 CE | 32.9, 59.0 | 280, 430, 580 |
| 18 | Q170770 | Grand Principality of Moscow (Wikipedia: Principality of Moscow) | 1294 CE to 1546 CE | 63.8, 51.8 | 1330, 1420, 1510 |
| 19 | Q1068371 | Han Dynasty (Wikipedia: Han dynasty) | 202 BCE to 237 CE | 30.9, 111.6 | -135, 30, 170 |
| 20 | Q112039853 | Byzantine Empire (Wikipedia: Byzantine Empire) | 633 CE to 1467 CE | 26.5, 31.1 | 760, 1050, 1340 |

Reply now with only the JSON array.
