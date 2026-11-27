# Batch 001 of 035: polities that lasted 100+ years

You are researching starting statistics for historical polities, not designing game balance.
This is contract version 3. Complete your source, identity and consistency checks BEFORE
returning the answer. Return your corrected final result in one response; do not ask the owner to run
separate research passes. Estimates are wanted where defensible, with the method stated.

FIRST: IDENTITY AND TERRITORY
- The table's dates and labels are MAP COVERAGE, NOT certified dates of historical existence.
- Check that the named polity actually existed in each requested year. Do not silently use a successor,
  predecessor, a namesake or today's state. For an impossible or unresolved identity, retain that year
  with identity_status="invalid", four null values and missing_reasons explaining the problem.
- For valid entries use identity_status="valid" and scope: a short description of the territory covered.
  Use that SAME scope for people, troops and wealth. Empire-wide population cannot be paired silently
  with metropolitan-only troops or revenue. Exclude former colonies already independent that year.
- A point labelled Centre is just a map anchor; it is NOT an instruction to use only that province.

RESEARCH ALL FOUR FIELDS FOR EVERY REQUESTED YEAR
1. population: people within the stated polity/scope, not today's borders. A nearby dated count may be
   interpolated/extrapolated conservatively; state the reference year and method in methods.population.
2. troops: standing/permanently embodied personnel, including permanently paid garrisons/auxiliaries
   where appropriate. NOT the total levy, wartime mobilisation, paper establishment or all adult men.
   troops_basis must be "standing", "mixed", "mobilised" or "unknown". A mixed/mobilised figure is not
   a standing-army answer: leave troops null unless a standing component can be defensibly separated.
   troops_note: a few words naming included services/forces. Check unit names against the exact year
   (for example, do not put streltsy in Moscow in 1510). Explain uncertainty in methods.troops.
3. tech: ONE era from the owner's history scheme below, replacing the former material tags.
   Choose the closest supported era of the polity's regular technological/institutional capability;
   don't claim the calendar alone proves its capabilities. Older eras can persist locally; don't use
   an era before its starting date. If insufficient evidence, null with a reason. main_arm: one of
   ["infantry", "cavalry", "archers", "chariots", "navy", "artillery", "mixed"]. Explain the classification in methods.tech and cite its basis.
   Era reference (label, start/end CE; negative = BCE):
   [["Dawn of man", -300000, -115001], ["Ice age", -115000, -10001], ["Neolithic", -10000, -5001], ["Copper age", -5000, -3301], ["Bronze Age", -3300, -1201], ["Iron Age", -1200, -601], ["High axial age", -600, -337], ["Cosmopolitan empires", -336, 842], ["The Iron Century", 843, 1023], ["High Middle Ages", 1024, 1349], ["Renaissance", 1350, 1572], ["Early modern and Enlightenment", 1573, 1775], ["Revolutionary Era", 1776, 1847], ["The Long 19th Century", 1848, 1917], ["Roaring 20s", 1918, 1928], ["Depression and World War II", 1929, 1945], ["Postwar era", 1947, 1994], ["Era of optimism", 1995, 2000], ["Digital globalization and now", 2001, 2026]]
   The editorial gap in 1946 is "Between eras"; do not invent a new historical era for it.
4. wealth_t_gold: tonnes of gold-equivalent. Actively research/estimate this field for EVERY snapshot;
   do not skip the entire column because no source states a ready-made gold number. Prefer annual GDP,
   else annual state revenue, else treasury stock; wealth_basis is ["GDP", "revenue", "treasury"].
   Use a documented period-specific monetary/metal conversion. wealth_note must show the original
   amount and units, conversion rate and arithmetic yielding tonnes (1 tonne = 1,000,000 grams).
   Do not multiply historical GDP in modern international dollars by today's gold price. Do not confuse
   annual revenue/output with a stock of treasury gold. methods.wealth explains estimates and coverage.

EVIDENCE AND GAPS
- src: real work(s) with author/year/title or real article titles; add section/table/page or a specific
  dated figure where available. source_refs maps each non-null field (population, troops, tech, wealth)
  to the particular reference and locator supporting it. Reuse compact references where appropriate.
- Do not fabricate citations, page numbers, access claims, exact-year measurements or precision.
  If you cannot browse, say so in methods; distinguish remembered estimates from inspected evidence.
- conf: "high", "medium" or "low"; interpolations and uncertain reconstructions are normally low.
- A defensible estimate is better than an unexplained null. If evidence or a monetary conversion is
  genuinely unavailable, use null and a SPECIFIC missing_reasons entry (population, troops, tech,
  wealth). A reasoned null is an acceptable completed attempt; an omitted field is not.

FINAL SELF-CHECK (do this silently before answering)
- Every table polity/year appears exactly once. No omitted or substituted years; no year zero.
- Identity/territorial scope checked, permanent vs mobilised forces distinguished, technology dated.
- All four fields explicitly answered or null with a reason. All wealth nulls individually justified.
- Gold conversion arithmetic/units checked. Troops/population sensible. No invented sources.
- Fix inconsistencies in this SAME response. Do not claim uncertain estimates are verified facts.

OUTPUT: ONLY one JSON array in one ```json block. Keep the table order. No prose outside the JSON.
Use this shape (the placeholders below describe types, NOT historical example numbers):
[{"qid":"Q...","name":"name from table","snapshots":[{
 "year":150,"identity_status":"valid","scope":"territory and services included",
 "population":null,"troops":null,"troops_basis":"unknown","troops_note":"",
 "tech":null,"main_arm":null,"wealth_t_gold":null,"wealth_basis":null,"wealth_note":"",
 "src":"specific real reference(s)","conf":"low",
 "source_refs":{},"methods":{},
 "missing_reasons":{"population":"specific gap","troops":"specific gap","tech":"specific gap","wealth":"specific gap"}
}]}]
Replace all placeholders. Include source_refs/methods entries for non-null fields. Do not return a
filled-in copy of the null template. Keep prose concise so the full array fits in one response.

## Polities

| # | Wikidata | Polity | Map coverage (check identity) | Map anchor (lat, lng) | Requested years |
|---|---|---|---|---|---|
| 1 | Q34266 | Russian Empire (Wikipedia: Russian Empire) | 1721 CE to 1916 CE | 64.5, 92.5 | 1750, 1820, 1885 |
| 2 | Q8680 | British Colonial Empire (Wikipedia: British Empire) | 1709 CE to 1999 CE | 59.1, -120.2 | 1750, 1855, 1955 |
| 3 | Q186096 | Tsardom of Russia (Wikipedia: Tsardom of Russia) | 1547 CE to 1720 CE | 64.9, 98.2 | 1575, 1635, 1695 |
| 4 | Q30 | United States of America (Wikipedia: United States) | 1776 CE to 2026 CE | 38.8, -98.0 | 1815, 1900, 1990 |
| 5 | Q12544 | Roman Empire (Wikipedia: Roman Empire) | 31 BCE to 632 CE | 47.6, 4.8 | 70, 300, 535 |
| 6 | Q223 | Greenland (Wikipedia: Greenland) | 1734 CE to 1940 CE | 74.1, -42.9 | 1765, 1835, 1910 |
| 7 | Q8733 | Qing Dynasty (Wikipedia: Qing dynasty) | 1645 CE to 1911 CE | 37.4, 105.6 | 1685, 1780, 1870 |
| 8 | Q80702 | Spanish Empire (Wikipedia: Spanish Empire) | 1516 CE to 1879 CE | -27.1, -63.5 | 1570, 1700, 1825 |
| 9 | Q79965 | Golden Horde (Wikipedia: Golden Horde) | 1294 CE to 1695 CE | 50.1, 65.3 | 1355, 1495 |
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
