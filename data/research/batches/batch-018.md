# Batch 018 of 035: polities that lasted 100+ years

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
| 1 | Q736 | Republic of Ecuador (Wikipedia: Ecuador) | 1834 CE to 2026 CE | -1.2, -78.3 | 1865, 1930, 1995 |
| 2 | Q2086556 | Kakatiya Dynasty (Wikipedia: Kakatiya dynasty) | 1177 CE to 1325 CE | 17.5, 79.2 | 1215, 1290 |
| 3 | Q231392 | Kingdom of Asturias (Wikipedia: Kingdom of Asturias) | 724 CE to 925 CE | 42.4, -7.8 | 755, 825, 895 |
| 4 | Q816814 | Kingdom of Gwynedd (Wikipedia: Kingdom of Gwynedd) | 540 CE to 1284 CE | 52.9, -3.8 | 650, 910, 1170 |
| 5 | Q1324889 | Germiyanids (Wikipedia: Germiyanids) | 1305 CE to 1439 CE | 37.8, 40.9 | 1340, 1405 |
| 6 | Q71747 | Duchy of Brittany (Wikipedia: Duchy of Brittany) | 947 CE to 1491 CE | 48.0, -2.1 | 1030, 1220, 1410 |
| 7 | Q220594 | Nabataeans (Wikipedia: Nabataeans) | 164 BCE to 105 CE | 30.1, 34.2 | -125, -30, 65 |
| 8 | Q733668 | Ghassanids (Wikipedia: Ghassanids) | 510 CE to 633 CE | 31.8, 38.4 | 540, 600 |
| 9 | Q130900 | Lombards (Wikipedia: Lombards) | 480 CE to 586 CE | 45.7, 18.0 | 505, 560 |
| 10 | Q4962 | Georgia (Wikipedia: Georgia) | 724 CE to 1009 CE | 42.4, 42.5 | 765, 865, 965 |
| 11 | Q3045696 | Regency of Algiers (Wikipedia: Regency of Algiers) | 1706 CE to 1845 CE | 35.7, 3.5 | 1740, 1810 |
| 12 | Q1479952 | Kadamba Empire (Wikipedia: Kadamba Empire) | 353 CE to 554 CE | 16.6, 75.8 | 385, 455, 525 |
| 13 | Q2022162 | Kingdom of Pergamon (Wikipedia: Kingdom of Pergamon) | 279 BCE to 127 BCE | 38.8, 29.9 | -255, -205, -150 |
| 14 | Q7703611 | Duchy of Aquitaine (Wikipedia: Duchy of Aquitaine) | 990 CE to 1138 CE | 45.6, 0.3 | 1025, 1100 |
| 15 | Q1261908 | Principality of Pereyaslavl (Wikipedia: Principality of Pereyaslavl) | 1056 CE to 1240 CE | 50.3, 32.7 | 1085, 1150, 1210 |
| 16 | Q28456 | Silla (Wikipedia: Silla) | 378 CE to 681 CE | 37.9, 127.8 | 425, 530, 635 |
| 17 | Q10791211 | Kingdom of Mrauk U (Wikipedia: Kingdom of Mrauk U) | 1429 CE to 1787 CE | 21.1, 93.3 | 1485, 1610, 1735 |
| 18 | Q207600 | Aghlabid Dynasty (Wikipedia: Aghlabids) | 800 CE to 910 CE | 35.6, 9.1 | 830, 880 |
| 19 | Q2267508 | Trịnh lords (Wikipedia: Trịnh lords) | 1572 CE to 1787 CE | 21.4, 105.8 | 1605, 1680, 1755 |
| 20 | Q55 | Netherlands (Wikipedia: Netherlands) | 1811 CE to 2026 CE | 51.2, 4.9 | 1845, 1920, 1995 |
