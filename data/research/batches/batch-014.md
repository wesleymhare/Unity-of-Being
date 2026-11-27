# Batch 014 of 035: polities that lasted 100+ years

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
| 1 | Q1474791 | Sultanate of Darfur (Wikipedia: Sultanate of Darfur) | 1609 CE to 1876 CE | 13.6, 25.1 | 1650, 1740, 1835 |
| 2 | Q18211496 | Chaulukya Dynasty (Wikipedia: Chaulukya dynasty) | 947 CE to 1249 CE | 24.1, 71.7 | 990, 1100, 1205 |
| 3 | Q309272 | Mauretania (Wikipedia: Mauretania) | 212 BCE to 42 CE | 35.7, 3.5 | -175, -85, 5 |
| 4 | Q83821 | Bijapur Sultanate (Wikipedia: Adil Shahi dynasty) | 1492 CE to 1686 CE | 14.8, 76.5 | 1520, 1590, 1655 |
| 5 | Q1132786 | Wadai Empire (Wikipedia: Wadai Empire) | 1636 CE to 1910 CE | 13.0, 20.2 | 1675, 1775, 1870 |
| 6 | Q2365048 | Adal Sultanate (Wikipedia: Adal Sultanate) | 1415 CE to 1578 CE | 9.2, 40.1 | 1440, 1495, 1555 |
| 7 | Q274488 | Wu (Wikipedia: Wu (state)) | 750 BCE to 451 BCE | 33.5, 119.7 | -705, -600, -495 |
| 8 | Q6201794 | Jin (Wikipedia: Jin (Chinese state)) | 750 BCE to 405 BCE | 36.6, 113.4 | -700, -580, -455 |
| 9 | Q172579 | Kingdom of Italy (Wikipedia: Kingdom of Italy) | 587 CE to 774 CE | 45.1, 10.7 | 615, 680, 745 |
| 10 | Q154667 | Kingdom of Georgia (Wikipedia: Kingdom of Georgia) | 1010 CE to 1240 CE | 41.0, 44.4 | 1045, 1125, 1205 |
| 11 | Q703919 | Ngô Dynasty (Wikipedia: Ngô dynasty) | 947 CE to 1406 CE | 21.7, 105.5 | 1015, 1175, 1335 |
| 12 | Q638064 | Shirvan (Wikipedia: Shirvan) | 825 CE to 1235 CE | 40.1, 46.0 | 885, 1030, 1175 |
| 13 | Q746558 | Emirate of Bukhara (Wikipedia: Emirate of Bukhara) | 1788 CE to 1919 CE | 39.1, 66.7 | 1820, 1867 |
| 14 | Q4083686 | Sultanate of Bengal (Wikipedia: Bengal Sultanate) | 1352 CE to 1533 CE | 24.0, 86.8 | 1380, 1440, 1505 |
| 15 | Q171393 | Principality of Wallachia (Wikipedia: Wallachia) | 1314 CE to 1858 CE | 44.6, 24.7 | 1395, 1585, 1775 |
| 16 | Q185488 | Volga Bulgaria (Wikipedia: Volga Bulgaria) | 682 CE to 1235 CE | 55.5, 49.5 | 765, 960, 1150 |
| 17 | Q107299 | Kingdom of Northumbria (Wikipedia: Northumbria) | 612 CE to 935 CE | 53.2, -1.4 | 660, 775, 885 |
| 18 | Q148499 | Margraviate of Brandenburg (Wikipedia: Margraviate of Brandenburg) | 1260 CE to 1618 CE | 52.9, 13.7 | 1315, 1440, 1565 |
| 19 | Q154667 | Kingdom of Georgia (Wikipedia: Kingdom of Georgia) | 1333 CE to 1578 CE | 41.2, 43.2 | 1370, 1455, 1540 |
| 20 | Q178665 | Mitanni (Wikipedia: Mitanni) | 1500 BCE to 1241 BCE | 36.4, 38.5 | -1460, -1370, -1280 |
