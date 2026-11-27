# Batch 026 of 035: polities that lasted 100+ years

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
| 1 | Q3762571 | Kingdom of Bithynia (Wikipedia: Kingdom of Bithynia) | 333 BCE to 67 BCE | 40.6, 31.4 | -295, -200, -105 |
| 2 | Q1378584 | Byeonhan (Wikipedia: Byeonhan confederacy) | 91 BCE to 566 CE | 35.3, 128.0 | 10, 240, 465 |
| 3 | Q5032034 | Chandra Dynasty (Wikipedia: Chandra dynasty) | 900 CE to 1055 CE | 22.0, 92.5 | 925, 980, 1030 |
| 4 | Q138803 | Qarmatians (Wikipedia: Qarmatians) | 899 CE to 1071 CE | 25.2, 55.6 | 925, 985, 1045 |
| 5 | Q2096678 | Beylik of Sinop (Wikipedia: Candar dynasty) | 1305 CE to 1462 CE | 41.1, 33.7 | 1330, 1385, 1440 |
| 6 | Q770281 | Neo-Hittite states (Wikipedia: Neo-Hittite states) | 1150 BCE to 801 BCE | 36.6, 36.9 | -1100, -975, -855 |
| 7 | Q756895 | Kediri Kingdom (Wikipedia: Kediri Kingdom) | 1046 CE to 1226 CE | -7.5, 110.9 | 1075, 1135, 1200 |
| 8 | Q1658411 | Kingdom of Sarawak (Wikipedia: Raj of Sarawak) | 1842 CE to 1946 CE | 2.4, 113.7 | 1870, 1894 |
| 9 | Q309197 | Breton Kingdoms (Wikipedia: Bretons) | 587 CE to 824 CE | 48.3, -3.4 | 625, 705, 790 |
| 10 | Q921067 | Taifa of Murcia (Wikipedia: Taifa of Murcia) | 1147 CE to 1249 CE | 39.2, -1.4 | 1170, 1236 |
| 11 | Q124661 | Strathclyde (Wikipedia: Strathclyde) | 644 CE to 1033 CE | 55.7, -4.1 | 700, 840, 975 |
| 12 | Q1660566 | Sultanate of Banjar (Wikipedia: Sultanate of Banjar) | 1526 CE to 1859 CE | -3.5, 114.9 | 1575, 1690, 1810 |
| 13 | Q422065 | Sultanate of Sulu (Wikipedia: Sultanate of Sulu) | 1673 CE to 1879 CE | 5.3, 117.7 | 1705, 1775, 1850 |
| 14 | Q1152 | County of Auvergne (Wikipedia: Auvergne) | 1206 CE to 1501 CE | 45.5, 3.0 | 1250, 1351, 1455 |
| 15 | Q676811 | Taifa of Valencia (Wikipedia: Taifa of Valencia) | 1010 CE to 1151 CE | 39.6, -1.3 | 1045, 1098 |
| 16 | Q842091 | Duchy of Normandy (Wikipedia: Duchy of Normandy) | 922 CE to 1071 CE | 49.2, 0.7 | 960, 1035 |
| 17 | Q238445 | Emirate of Granada (Wikipedia: Emirate of Granada) | 1241 CE to 1491 CE | 37.2, -2.9 | 1280, 1365, 1455 |
| 18 | Q727710 | Tabal Kingdom (Wikipedia: Tabal (state)) | 900 BCE to 701 BCE | 37.7, 36.3 | -870, -800, -730 |
| 19 | Q762084 | Bamana Empire (Wikipedia: Bamana Empire) | 1713 CE to 1821 CE | 14.6, -4.5 | 1740, 1795 |
| 20 | Q200262 | Kingdom of Navarre (Wikipedia: Kingdom of Navarre) | 1139 CE to 1428 CE | 42.8, -2.2 | 1180, 1284, 1385 |
