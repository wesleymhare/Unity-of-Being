# Batch 008 of 035: polities that lasted 100+ years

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
| 1 | Q148837 | Greek City-States (Wikipedia: Polis) | 800 BCE to 77 CE | 41.3, 21.9 | -670, -360, -55 |
| 2 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 1905 CE to 2026 CE | 65.9, 18.7 | 1935, 1995 |
| 3 | Q1139762 | Empire of Kanem (Wikipedia: Kanem-Bornu Empire) | 1072 CE to 1894 CE | 12.7, 13.6 | 1195, 1485, 1770 |
| 4 | Q239502 | Halych-Volhynia occupation (Wikipedia: Kingdom of Galicia-Volhynia) | 1056 CE to 1351 CE | 47.4, 28.1 | 1100, 1205, 1305 |
| 5 | Q203817 | First Bulgarian Empire (Wikipedia: First Bulgarian Empire) | 682 CE to 1017 CE | 45.5, 21.5 | 730, 850, 965 |
| 6 | Q199688 | Almohad Caliphate (Wikipedia: Almohad Caliphate) | 1139 CE to 1343 CE | 31.5, -7.2 | 1170, 1240, 1310 |
| 7 | Q10957559 | Principality of Moldavia (Wikipedia: Moldavia) | 1363 CE to 1858 CE | 45.8, 24.6 | 1435, 1610, 1785 |
| 8 | Q875305 | Northern Wei (Wikipedia: Northern Wei) | 387 CE to 533 CE | 36.5, 115.0 | 425, 495 |
| 9 | Q555994 | Aq Qoyunlu (Wikipedia: Aq Qoyunlu) | 1407 CE to 1511 CE | 36.4, 45.0 | 1435, 1485 |
| 10 | Q35216 | Zhou Dynasty (Wikipedia: Zhou dynasty) | 1000 BCE to 751 BCE | 35.8, 115.8 | -965, -875, -790 |
| 11 | Q289577 | Himyarite Kingdom (Wikipedia: Himyarite Kingdom) | 110 BCE to 601 CE | 14.5, 44.3 | -5, 245, 495 |
| 12 | Q488880 | Greco-Bactrian Kingdom (Wikipedia: Greco-Bactrian Kingdom) | 247 BCE to 127 BCE | 37.8, 68.2 | -215, -155 |
| 13 | Q83618 | Maratha Empire (Wikipedia: Maratha Empire) | 1677 CE to 1845 CE | 23.4, 79.0 | 1690, 1760, 1820 |
| 14 | Q33 | Republic of Finland (Wikipedia: Finland) | 1918 CE to 2026 CE | 63.5, 27.8 | 1945, 2000 |
| 15 | Q422253 | Gothia (Wikipedia: Gothia) | 207 CE to 382 CE | 47.9, 26.2 | 235, 295, 355 |
| 16 | Q756617 | Kingdom of Denmark (Wikipedia: Danish Realm) | 936 CE to 1401 CE | 56.2, 9.0 | 1005, 1170, 1330 |
| 17 | Q5406 | Hittites (Wikipedia: Hittites) | 1600 BCE to 1151 BCE | 38.3, 33.4 | -1535, -1375, -1220 |
| 18 | Q1936158 | Yue (Wikipedia: Yue (state)) | 500 BCE to 111 BCE | 27.2, 117.0 | -440, -305, -171 |
| 19 | Q217196 | Crown of Castile (Wikipedia: Crown of Castile) | 1236 CE to 1515 CE | 39.4, -4.2 | 1280, 1375, 1475 |
| 20 | Q1194765 | Kamarupa Kingdom (Wikipedia: Kamarupa) | 353 CE to 1138 CE | 26.4, 93.0 | 470, 745, 1020 |
