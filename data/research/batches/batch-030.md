# Batch 030 of 035: polities that lasted 100+ years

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
| 1 | Q605051 | County of Touraine (Wikipedia: Touraine) | 1206 CE to 1491 CE | 46.0, 1.7 | 1250, 1363, 1450 |
| 2 | Q136884 | Kingdom of Lazica (Wikipedia: Lazica) | 638 CE to 777 CE | 42.5, 42.2 | 675, 740 |
| 3 | Q197598 | Zheng (Wikipedia: Zheng (state)) | 750 BCE to 367 BCE | 35.1, 113.7 | -695, -560, -425 |
| 4 | Q15487 | County of Berga (Wikipedia: Berga) | 898 CE to 1235 CE | 42.7, 2.8 | 950, 1065, 1185 |
| 5 | Q5519387 | Galuh Kingdom (Wikipedia: Galuh Kingdom) | 674 CE to 824 CE | -7.2, 108.1 | 695, 750, 800 |
| 6 | Q459188 | Kingdom of the Isles (Wikipedia: Kingdom of the Isles) | 1085 CE to 1271 CE | 57.4, -6.4 | 1115, 1180, 1245 |
| 7 | Q2297073 | Giudicato of Cagliari (Wikipedia: Judicate of Cagliari) | 866 CE to 1187 CE | 39.5, 9.4 | 915, 1025, 1140 |
| 8 | Q1147897 | Wey (Wikipedia: Wey (state)) | 750 BCE to 248 BCE | 36.3, 115.2 | -675, -500, -325 |
| 9 | Q1761381 | Giudicato of Logudoro (Wikipedia: Judicate of Logudoro) | 866 CE to 1259 CE | 40.6, 8.8 | 925, 1060, 1200 |
| 10 | Q373988 | Beylik of Teke (Wikipedia: Beylik of Teke) | 1326 CE to 1428 CE | 36.9, 29.8 | 1350, 1400 |
| 11 | Q2288 | Tver (Wikipedia: Tver) | 1294 CE to 1486 CE | 57.2, 36.5 | 1325, 1390, 1455 |
| 12 | Q5519387 | Galuh Kingdom (Wikipedia: Galuh Kingdom) | 896 CE to 1027 CE | -7.2, 108.1 | 930, 995 |
| 13 | Q203751 | Upper Egypt (Wikipedia: Old Kingdom of Egypt) | 2200 BCE to 2001 BCE | 26.2, 32.1 | -2170, -2100, -2030 |
| 14 | Q1841483 | Dutch Ceylon (Wikipedia: Dutch Ceylon) | 1687 CE to 1795 CE | 6.9, 81.3 | 1715, 1770 |
| 15 | Q2261321 | Ramadanid Emirate (Wikipedia: Ramadanid Emirate) | 1385 CE to 1515 CE | 37.3, 35.5 | 1420, 1480 |
| 16 | Q1209822 | Kingdom of Kakheti (Wikipedia: Kingdom of Kakheti) | 1468 CE to 1578 CE | 41.5, 46.1 | 1495, 1550 |
| 17 | Q7703611 | Duchy of Aquitaine (Wikipedia: Duchy of Aquitaine) | 1206 CE to 1439 CE | 45.2, 1.6 | 1240, 1320, 1405 |
| 18 | Q172613 | Teotihuacan (Wikipedia: Teotihuacan) | 50 BCE to 704 CE | 19.3, -98.5 | 65, 325, 590 |
| 19 | Q229 | Cyprus Condominium (Wikipedia: Cyprus) | 692 CE to 959 CE | 35.0, 33.3 | 730, 825, 920 |
| 20 | Q2580032 | Taifa of Almería (Wikipedia: Taifa of Almería) | 1015 CE to 1151 CE | 37.5, -2.4 | 1050, 1093 |
