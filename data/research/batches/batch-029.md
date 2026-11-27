# Batch 029 of 035: polities that lasted 100+ years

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
| 1 | Q332005 | Principality of Achaea (Wikipedia: Principality of Achaea) | 1206 CE to 1430 CE | 37.7, 22.2 | 1240, 1320, 1395 |
| 2 | Q1154556 | Later Zhou (Wikipedia: Later Zhou) | 750 BCE to 257 BCE | 35.0, 112.7 | -675, -505, -330 |
| 3 | Q2576305 | Duchy of Croatia (Wikipedia: Duchy of Croatia) | 741 CE to 925 CE | 44.5, 15.9 | 770, 850, 895 |
| 4 | Q1760473 | Principality of Abkhazia (Wikipedia: Principality of Abkhazia) | 1468 CE to 1829 CE | 42.9, 41.8 | 1520, 1650, 1775 |
| 5 | Q1069959 | Kingdom of Imereti (Wikipedia: Kingdom of Imereti) | 1468 CE to 1810 CE | 42.3, 43.1 | 1520, 1640, 1760 |
| 6 | Q954585 | Kingdom of Brycheiniog (Wikipedia: Brycheiniog) | 540 CE to 1084 CE | 51.8, -3.3 | 620, 810, 1000 |
| 7 | Q2991012 | Earldom of Desmond (Wikipedia: Earl of Desmond) | 1333 CE to 1458 CE | 52.5, -7.9 | 1365, 1425 |
| 8 | Q7185566 | Philistia (Wikipedia: Philistia) | 1150 BCE to 701 BCE | 31.5, 34.7 | -1085, -925, -770 |
| 9 | Q104028 | Judea (Wikipedia: Judea) | 144 BCE to 5 CE | 31.2, 35.1 | -105, -30 |
| 10 | Q1679856 | Sultanate of Jambi (Wikipedia: Jambi Sultanate) | 1670 CE to 1904 CE | -1.4, 103.1 | 1705, 1785, 1870 |
| 11 | Q1311219 | Jaffna kingdom (Wikipedia: Jaffna kingdom) | 1314 CE to 1594 CE | 8.6, 80.5 | 1355, 1455, 1550 |
| 12 | Q156108 | Obotrites (Wikipedia: Obotrites) | 793 CE to 946 CE | 53.7, 11.8 | 815, 870, 925 |
| 13 | Q7440601 | First Sealand Dynasty (Wikipedia: First Sealand dynasty) | 1700 BCE to 1401 BCE | 30.3, 47.4 | -1655, -1550, -1445 |
| 14 | Q287996 | Blambangan Kingdom (Wikipedia: Blambangan Kingdom) | 1519 CE to 1743 CE | -8.2, 113.8 | 1555, 1630, 1710 |
| 15 | Q846 | Qatar Dynasty (Wikipedia: Qatar) | 1820 CE to 2026 CE | 25.1, 51.2 | 1850, 1915, 1995 |
| 16 | Q606377 | Itza Mayans (Wikipedia: Itza people) | 1547 CE to 1699 CE | 17.2, -90.0 | 1570, 1625, 1675 |
| 17 | Q622032 | Paphlagonia (Wikipedia: Paphlagonia) | 279 BCE to 127 BCE | 41.0, 33.7 | -255, -205, -150 |
| 18 | Q2077648 | Sultanate of Cirebon (Wikipedia: Sultanate of Cirebon) | 1482 CE to 1676 CE | -7.2, 108.6 | 1510, 1580, 1645 |
| 19 | Q135364 | Olmec Civilization (Wikipedia: Olmecs) | 650 BCE to 351 BCE | 18.0, -94.2 | -605, -500, -395 |
| 20 | Q213638 | Kingdom of Cyprus (Wikipedia: Kingdom of Cyprus) | 1192 CE to 1491 CE | 35.0, 33.3 | 1235, 1340, 1445 |
