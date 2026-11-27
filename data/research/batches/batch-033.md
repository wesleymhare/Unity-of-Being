# Batch 033 of 035: polities that lasted 100+ years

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
| 1 | Q1194906 | Janapada of Aśmaka (Wikipedia: Asmaka) | 600 BCE to 351 BCE | 19.9, 78.2 | -565, -475, -390 |
| 2 | Q2817348 | Sultanate of Bima (Wikipedia: Bima Sultanate) | 1626 CE to 1889 CE | -8.6, 120.3 | 1665, 1760, 1850 |
| 3 | Q272033 | County of Tripoli (Wikipedia: County of Tripoli) | 1111 CE to 1271 CE | 34.6, 36.3 | 1135, 1190, 1245 |
| 4 | Q334714 | Duchy of Athens (Wikipedia: Duchy of Athens) | 1206 CE to 1313 CE | 38.2, 23.7 | 1235, 1285 |
| 5 | Q3125978 | Bali (Wikipedia: Bali) | 1687 CE to 1907 CE | -8.4, 115.1 | 1720, 1795, 1875 |
| 6 | Q717112 | Beylik of Aydin (Wikipedia: Aydinids) | 1305 CE to 1428 CE | 37.8, 27.6 | 1335, 1395 |
| 7 | Q1025803 | Cai (Wikipedia: Cai (state)) | 750 BCE to 451 BCE | 34.7, 113.5 | -705, -600, -495 |
| 8 | Q891 | Nizhny Novgorod (Wikipedia: Nizhny Novgorod) | 1294 CE to 1394 CE | 56.6, 42.5 | 1320, 1370 |
| 9 | Q646374 | French India (Wikipedia: French India) | 1673 CE to 1847 CE | -15.7, 49.5 | 1700, 1760, 1820 |
| 10 | Q110888 | Kingdom of Essex (Wikipedia: Kingdom of Essex) | 534 CE to 665 CE | 51.7, 0.1 | 565, 630 |
| 11 | Q185944 | Kelantan (Wikipedia: Kelantan) | 1762 CE to 1904 CE | 5.4, 102.0 | 1800, 1870 |
| 12 | Q2665398 | Janapada of Matsya (Wikipedia: Matsya (tribe)) | 600 BCE to 405 BCE | 27.5, 76.3 | -570, -500, -435 |
| 13 | Q5582862 | Cuzco (Wikipedia: Cusco) | 1294 CE to 1439 CE | -13.7, -72.4 | 1330, 1405 |
| 14 | Q1068408 | Janapada of Kuru (Wikipedia: Kuru Kingdom) | 600 BCE to 405 BCE | 28.7, 77.3 | -570, -500, -435 |
| 15 | Q134178 | Minoan civilization (Wikipedia: Minoan civilization) | 1600 BCE to 1401 BCE | 35.1, 24.9 | -1570, -1500, -1430 |
| 16 | Q1330149 | Janapada of Surasena (Wikipedia: Surasena) | 600 BCE to 405 BCE | 27.2, 77.7 | -570, -500, -435 |
| 17 | Q48685 | Kingdom of Judah (Wikipedia: Kingdom of Judah) | 900 BCE to 701 BCE | 31.6, 35.2 | -870, -800, -730 |
| 18 | Q1541787 | County of Pallars (Wikipedia: County of Pallars) | 875 CE to 1014 CE | 42.5, 1.0 | 910, 980 |
| 19 | Q208169 | Republic of Ragusa (Wikipedia: Republic of Ragusa) | 1385 CE to 1808 CE | 42.9, 18.0 | 1450, 1595, 1745 |
| 20 | Q3109927 | Sultanate of Sambas (Wikipedia: Sultanate of Sambas) | 1619 CE to 1821 CE | 1.4, 109.2 | 1650, 1720, 1790 |
