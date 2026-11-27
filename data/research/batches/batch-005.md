# Batch 005 of 035: polities that lasted 100+ years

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
| 1 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 980 CE to 1401 CE | 62.2, 24.5 | 1045, 1190, 1340 |
| 2 | Q668412 | Pala Empire (Wikipedia: Pala Empire) | 750 CE to 1168 CE | 23.8, 84.5 | 815, 960, 1105 |
| 3 | Q160307 | Fatimid Caliphate (Wikipedia: Fatimid Caliphate) | 911 CE to 1176 CE | 30.5, 37.8 | 950, 1045, 1135 |
| 4 | Q494354 | Kara-Khanids (Wikipedia: Kara-Khanid Khanate) | 850 CE to 1138 CE | 41.4, 76.2 | 895, 995, 1095 |
| 5 | Q282428 | Mamluk Sultanate (Wikipedia: Mamluk Sultanate) | 1241 CE to 1518 CE | 26.7, 31.0 | 1285, 1380, 1475 |
| 6 | Q10914393 | Neo-Assyrian Empire (Wikipedia: Neo-Assyrian Empire) | 900 BCE to 601 BCE | 37.4, 41.7 | -855, -750, -645 |
| 7 | Q180568 | New Kingdom of Egypt (Wikipedia: New Kingdom of Egypt) | 1500 BCE to 801 BCE | 27.0, 30.7 | -1395, -1150, -905 |
| 8 | Q491106 | Khanate of Khiva (Wikipedia: Khanate of Khiva) | 1512 CE to 1919 CE | 40.5, 60.1 | 1575, 1715, 1860 |
| 9 | Q173282 | Khazaria (Wikipedia: Khazars) | 630 CE to 979 CE | 46.3, 43.8 | 680, 805, 925 |
| 10 | Q23666 | Kingdom of Great Britain (Wikipedia: Great Britain) | 1709 CE to 2015 CE | 52.7, -1.6 | 1755, 1860, 1970 |
| 11 | Q172107 | Polish-Lithuanian Commonwealth (Wikipedia: Polish-Lithuanian Commonwealth) | 1572 CE to 1793 CE | 52.8, 26.7 | 1605, 1680, 1760 |
| 12 | Q171150 | Kingdom of Hungary (Wikipedia: Kingdom of Hungary) | 1000 CE to 1546 CE | 47.0, 19.3 | 1080, 1275, 1465 |
| 13 | Q68962 | Avar Khaganate (Wikipedia: Pannonian Avars) | 561 CE to 805 CE | 48.0, 26.3 | 600, 685, 770 |
| 14 | Q1191125 | Moghulistan (Wikipedia: Moghulistan) | 1463 CE to 1686 CE | 40.6, 79.8 | 1495, 1575, 1655 |
| 15 | Q66504140 | Habsburg Monarchy (Wikipedia: Habsburg Austria) | 1487 CE to 1805 CE | 48.1, 22.3 | 1535, 1645, 1755 |
| 16 | Q1275225 | Scandinavian minor kingdoms (Wikipedia: Vendel Period) | 500 CE to 799 CE | 60.5, 7.7 | 545, 650, 755 |
| 17 | Q28370 | Goguryeo (Wikipedia: Goguryeo) | 36 BCE to 673 CE | 41.9, 126.3 | 70, 320, 565 |
| 18 | Q486181 | Samanid Empire (Wikipedia: Samanid Empire) | 886 CE to 999 CE | 33.0, 61.5 | 915, 970 |
| 19 | Q49683 | Grand Duchy of Lithuania (Wikipedia: Grand Duchy of Lithuania) | 1220 CE to 1449 CE | 52.3, 28.4 | 1255, 1335, 1415 |
| 20 | Q631210 | Nogai Horde (Wikipedia: Nogai Horde) | 1450 CE to 1737 CE | 50.7, 51.8 | 1495, 1595, 1695 |
