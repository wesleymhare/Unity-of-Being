# Batch 004 of 035: polities that lasted 100+ years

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
| 1 | Q521263 | Tibet (Wikipedia: History of Tibet) | 1363 CE to 1793 CE | 32.2, 92.7 | 1430, 1580, 1730 |
| 2 | Q25979 | Kushan Empire (Wikipedia: Kushan Empire) | 43 CE to 346 CE | 30.6, 71.4 | 90, 195, 300 |
| 3 | Q29 | Kingdom of Spain (Wikipedia: Spain) | 1516 CE to 2026 CE | 40.0, -3.5 | 1581, 1770, 1931 |
| 4 | Q161205 | Safavid Dynasty (Wikipedia: Safavid dynasty) | 1502 CE to 1726 CE | 32.8, 58.5 | 1535, 1615, 1690 |
| 5 | Q241790 | Kingdom of Kush (Wikipedia: Kingdom of Kush) | 1000 BCE to 346 CE | 17.7, 33.1 | -800, -325, 145 |
| 6 | Q83142 | Yenisei Kyrgyz (Wikipedia: Yenisei Kyrgyz) | 555 CE to 1219 CE | 55.4, 97.3 | 655, 885, 1120 |
| 7 | Q41137 | Assyria (Wikipedia: Assyria) | 1800 BCE to 901 BCE | 37.1, 41.6 | -1665, -1350, -1035 |
| 8 | Q3402317 | Tümed (Wikipedia: Tumed) | 1547 CE to 1699 CE | 47.0, 92.2 | 1570, 1625, 1675 |
| 9 | Q240123 | Indo-Scythians (Wikipedia: Indo-Scythians) | 144 BCE to 282 CE | 27.5, 71.9 | -80, 70, 220 |
| 10 | Q4958 | Liao Dynasty (Wikipedia: Liao dynasty) | 911 CE to 1125 CE | 43.5, 116.2 | 945, 1020, 1095 |
| 11 | Q207521 | Ethiopian Empire (Wikipedia: Ethiopian Empire) | 1272 CE to 1935 CE | 8.5, 38.5 | 1370, 1605, 1835 |
| 12 | Q62623 | Kalmar Union (Wikipedia: Kalmar Union) | 1402 CE to 1525 CE | 61.8, 13.6 | 1435, 1495 |
| 13 | Q28567 | Mayan City-States (Wikipedia: Maya civilization) | 247 BCE to 1546 CE | 16.4, -91.0 | 20, 650, 1275 |
| 14 | Q41761342 | White Huns (Wikipedia: White Huns) | 410 CE to 560 CE | 32.7, 68.1 | 430, 485, 540 |
| 15 | Q487829 | Chagatai Khanate (Wikipedia: Chagatai Khanate) | 1294 CE to 1462 CE | 41.0, 77.3 | 1320, 1380, 1435 |
| 16 | Q11774 | Gupta Empire (Wikipedia: Gupta Empire) | 324 CE to 554 CE | 27.5, 73.8 | 360, 440, 520 |
| 17 | Q2118293 | Turks (Wikipedia: Turk) | 666 CE to 1055 CE | 44.0, 76.5 | 717, 860, 995 |
| 18 | Q467985 | Yuezhi (Wikipedia: Yuezhi) | 404 BCE to 42 CE | 39.8, 80.2 | -335, -180, -25 |
| 19 | Q62943 | Maurya Empire (Wikipedia: Maurya Empire) | 318 BCE to 171 BCE | 23.5, 79.5 | -280, -210 |
| 20 | Q208404 | Kingdom of Armenia (Wikipedia: Kingdom of Armenia (antiquity)) | 326 BCE to 489 CE | 39.2, 43.2 | -211, 80, 365 |
