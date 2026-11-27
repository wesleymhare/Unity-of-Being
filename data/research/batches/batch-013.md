# Batch 013 of 035: polities that lasted 100+ years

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
| 1 | Q5724 | Anurādhapura (Wikipedia: Anurādhapura) | 291 BCE to 1017 CE | 7.1, 80.8 | -95, 365, 820 |
| 2 | Q1472004 | Yan (Wikipedia: Yan (state)) | 750 BCE to 204 BCE | 40.7, 123.2 | -670, -475, -285 |
| 3 | Q255931 | Haripuñjaya (Wikipedia: Haripuñjaya) | 661 CE to 1293 CE | 18.2, 99.5 | 755, 975, 1200 |
| 4 | Q939852 | Salian Franks (Wikipedia: Salian Franks) | 358 CE to 509 CE | 49.2, 2.8 | 380, 435, 485 |
| 5 | Q863279 | Sukhothai Kingdom (Wikipedia: Sukhothai Kingdom) | 1241 CE to 1458 CE | 17.0, 100.4 | 1275, 1350, 1425 |
| 6 | Q202687 | Songhai Empire (Wikipedia: Songhai Empire) | 1463 CE to 1594 CE | 15.1, -6.9 | 1495, 1560 |
| 7 | Q6737189 | Maitraka Dynasty (Wikipedia: Maitraka dynasty) | 476 CE to 731 CE | 24.3, 75.6 | 515, 605, 695 |
| 8 | Q2361927 | Duchy of Masovia (Wikipedia: Duchy of Masovia) | 1139 CE to 1351 CE | 51.9, 19.3 | 1170, 1245, 1320 |
| 9 | Q1315339 | Lohara Dynasty (Wikipedia: Lohara dynasty) | 1003 CE to 1259 CE | 37.4, 73.8 | 1040, 1130, 1220 |
| 10 | Q46652 | Sultanate of Malacca (Wikipedia: Malacca Sultanate) | 1459 CE to 1861 CE | 0.5, 101.7 | 1520, 1660, 1800 |
| 11 | Q2132267 | Rasulid Dynasty (Wikipedia: Rasulid dynasty) | 1236 CE to 1458 CE | 15.4, 45.2 | 1270, 1345, 1425 |
| 12 | Q206789 | Ghana Empire (Wikipedia: Ghana Empire) | 793 CE to 1201 CE | 15.4, -6.2 | 855, 995, 1140 |
| 13 | Q105092 | Kingdom of Mercia (Wikipedia: Mercia) | 534 CE to 883 CE | 52.1, -0.8 | 585, 710, 829 |
| 14 | Q940123 | Rustamid dynasty (Wikipedia: Rustamid dynasty) | 778 CE to 910 CE | 34.5, 2.9 | 810, 875 |
| 15 | Q170174 | Papal States (Wikipedia: Papal States) | 755 CE to 1870 CE | 43.1, 12.7 | 920, 1310, 1705 |
| 16 | Q909583 | Norse (Wikipedia: Norse) | 161 CE to 499 CE | 60.2, 9.7 | 210, 330, 450 |
| 17 | Q170072 | Dutch Republic (Wikipedia: Dutch Republic) | 1582 CE to 1795 CE | 52.6, 6.0 | 1615, 1690, 1765 |
| 18 | Q230791 | Kingdom of Scotland (Wikipedia: Kingdom of Scotland) | 1294 CE to 1608 CE | 56.6, -4.3 | 1340, 1450, 1560 |
| 19 | Q1177379 | Minaeans (Wikipedia: Minaeans) | 383 BCE to 26 BCE | 19.1, 42.5 | -330, -205, -80 |
| 20 | Q466433 | Karkota Dynasty (Wikipedia: Karkota dynasty) | 592 CE to 859 CE | 36.5, 65.8 | 630, 725, 820 |
