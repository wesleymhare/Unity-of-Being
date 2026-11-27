# Batch 017 of 035: polities that lasted 100+ years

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
| 1 | Q715257 | Unified Silla (Wikipedia: Unified Silla) | 682 CE to 935 CE | 36.4, 127.9 | 720, 810, 895 |
| 2 | Q210688 | Asuka Japan (Wikipedia: Asuka period) | 540 CE to 709 CE | 36.6, 139.4 | 565, 625, 685 |
| 3 | Q186537 | Khanate of Kazan (Wikipedia: Khanate of Kazan) | 1440 CE to 1551 CE | 55.8, 49.6 | 1470, 1525 |
| 4 | Q10921634 | Khoshut Khanate (Wikipedia: Khoshut Khanate) | 1582 CE to 1695 CE | 41.4, 93.7 | 1610, 1665 |
| 5 | Q581741 | Chimor (Wikipedia: Chimor) | 911 CE to 1481 CE | -4.7, -80.7 | 995, 1195, 1395 |
| 6 | Q617219 | English Colonial Empire (Wikipedia: English overseas possessions) | 1612 CE to 1779 CE | 40.1, -74.7 | 1635, 1695, 1755 |
| 7 | Q33698 | Livonian Conference (Wikipedia: Livonian language) | 1422 CE to 1563 CE | 58.0, 25.9 | 1455, 1530 |
| 8 | Q465960 | Jesuit Reducciones (Wikipedia: Jesuit missions among the Guaraní) | 1595 CE to 1768 CE | -25.8, -55.7 | 1620, 1680, 1740 |
| 9 | Q940785 | Sabaeans (Wikipedia: Sabaeans) | 800 BCE to 20 BCE | 16.0, 43.7 | -685, -410, -135 |
| 10 | Q568523 | Nobatia (Wikipedia: Nobatia) | 347 CE to 655 CE | 22.1, 32.2 | 395, 500, 610 |
| 11 | Q431575 | Idrisids (Wikipedia: Idrisid dynasty) | 793 CE to 979 CE | 33.5, -5.3 | 820, 885, 950 |
| 12 | Q179876 | Kingdom of England (Wikipedia: Kingdom of England) | 936 CE to 1071 CE | 53.1, -1.5 | 970, 1046 |
| 13 | Q568638 | Duchy of Silesia (Wikipedia: Duchy of Silesia) | 1139 CE to 1304 CE | 51.4, 19.6 | 1169, 1220, 1280 |
| 14 | Q77 | Oriental Republic of Uruguay (Wikipedia: Uruguay) | 1828 CE to 2026 CE | -32.9, -56.3 | 1860, 1925, 1995 |
| 15 | Q1515009 | Duchy of Greater Poland (Wikipedia: Duchy of Greater Poland) | 1139 CE to 1304 CE | 52.5, 17.7 | 1165, 1220, 1280 |
| 16 | Q1061057 | Sultanate of Aceh (Wikipedia: Aceh Sultanate) | 1516 CE to 1959 CE | 4.4, 97.2 | 1580, 1740, 1895 |
| 17 | Q187684 | Despotate of Epirus (Wikipedia: Despotate of Epirus) | 1206 CE to 1481 CE | 40.2, 21.3 | 1245, 1343, 1440 |
| 18 | Q2428714 | Sena Dynasty (Wikipedia: Sena Dynasty) | 1072 CE to 1235 CE | 23.9, 89.0 | 1095, 1155, 1210 |
| 19 | Q4210248 | Kalmyk Khanate (Wikipedia: Kalmyk Khanate) | 1632 CE to 1771 CE | 45.9, 44.7 | 1665, 1735 |
| 20 | Q1071439 | Merina Kingdom (Wikipedia: Merina Kingdom) | 1792 CE to 1897 CE | -19.3, 46.9 | 1820, 1870 |
