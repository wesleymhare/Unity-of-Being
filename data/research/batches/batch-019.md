# Batch 019 of 035: polities that lasted 100+ years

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
| 1 | Q19083 | Caucasian Iberia (Wikipedia: Kingdom of Iberia) | 63 BCE to 533 CE | 41.9, 43.7 | 25, 235, 445 |
| 2 | Q29654286 | Kingdom of Cappadocia (Wikipedia: Kingdom of Cappadocia) | 239 BCE to 22 CE | 38.6, 35.5 | -200, -110, -15 |
| 3 | Q528546 | First Hellenic Republic (Wikipedia: First Hellenic Republic) | 1822 CE to 1940 CE | 39.7, 21.6 | 1850, 1910 |
| 4 | Q58389 | House of Bourbon (Wikipedia: House of Bourbon) | 1333 CE to 1594 CE | 45.7, 2.9 | 1370, 1465, 1555 |
| 5 | Q181264 | Mycenaean Greece (Wikipedia: Mycenaean Greece) | 1500 BCE to 1101 BCE | 38.2, 22.4 | -1440, -1300, -1160 |
| 6 | Q188586 | Kingdom of Sicily (Wikipedia: Kingdom of Sicily) | 1139 CE to 1384 CE | 40.7, 15.7 | 1175, 1260, 1345 |
| 7 | Q3332217 | Gorkha Kingdom (Wikipedia: Gorkha Kingdom) | 1588 CE to 1787 CE | 29.0, 82.0 | 1620, 1690, 1755 |
| 8 | Q1148042 | Golconda Sultanate (Wikipedia: Qutb Shahi dynasty) | 1519 CE to 1686 CE | 17.3, 79.6 | 1545, 1600, 1660 |
| 9 | Q210163 | Astrakhan Khanate (Wikipedia: Astrakhan Khanate) | 1642 CE to 1768 CE | 49.6, 42.6 | 1675, 1735 |
| 10 | Q177819 | Old Kingdom of Egypt (Wikipedia: Old Kingdom of Egypt) | 2500 BCE to 2201 BCE | 30.4, 31.2 | -2455, -2350, -2245 |
| 11 | Q19336869 | County of Blôis (Wikipedia: County of Blois) | 990 CE to 1401 CE | 48.5, 4.2 | 1050, 1195, 1340 |
| 12 | Q917 | Kingdom of Bhutan (Wikipedia: Bhutan) | 1636 CE to 2026 CE | 27.5, 90.0 | 1695, 1830, 1970 |
| 13 | Q722071 | Ashanti Empire (Wikipedia: Ashanti Empire) | 1702 CE to 1897 CE | 7.3, -0.7 | 1730, 1800, 1870 |
| 14 | Q26847 | Galatia (Wikipedia: Galatia) | 279 BCE to 26 BCE | 39.2, 32.5 | -240, -150, -65 |
| 15 | Q248572 | Sultanate of Maguindanao (Wikipedia: Sultanate of Maguindanao) | 1521 CE to 1852 CE | 8.1, 125.5 | 1570, 1685, 1800 |
| 16 | Q1406298 | Serbian Empire (Wikipedia: Serbian Empire) | 1352 CE to 1458 CE | 41.5, 21.1 | 1380, 1430 |
| 17 | Q2572901 | Kalabhra Dynasty (Wikipedia: Kalabhra dynasty) | 353 CE to 601 CE | 10.2, 77.8 | 390, 475, 565 |
| 18 | Q157367 | Brandenburg-Prussia (Wikipedia: Brandenburg-Prussia) | 1619 CE to 1720 CE | 53.4, 15.2 | 1645, 1695 |
| 19 | Q555994 | Lu (Wikipedia: Lu (state)) | 750 BCE to 248 BCE | 35.6, 118.9 | -675, -500, -325 |
| 20 | Q2500952 | Ava Kingdom (Wikipedia: Kingdom of Ava) | 1375 CE to 1528 CE | 21.9, 96.0 | 1400, 1450, 1505 |
