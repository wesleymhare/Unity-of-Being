# Batch 015 of 035: polities that lasted 100+ years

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
| 1 | Q837 | Nepal (Wikipedia: Nepal) | 1775 CE to 2026 CE | 28.9, 81.8 | 1815, 1900, 1990 |
| 2 | Q177076 | Caucasian Albania (Wikipedia: Caucasian Albania) | 63 BCE to 509 CE | 40.5, 48.4 | 25, 225, 425 |
| 3 | Q5790 | Yadava Dynasty (Wikipedia: Yadava Dynasty) | 1188 CE to 1325 CE | 19.4, 75.3 | 1220, 1290 |
| 4 | Q28208 | Goryeo (Wikipedia: Goryeo) | 922 CE to 1259 CE | 36.5, 128.0 | 975, 1090, 1210 |
| 5 | Q374521 | Bahmani Sultanate (Wikipedia: Bahmani Sultanate) | 1352 CE to 1491 CE | 18.9, 78.6 | 1385, 1455 |
| 6 | Q1048918 | Kingdom of the Suebi (Wikipedia: Kingdom of the Suebi) | 414 CE to 586 CE | 39.3, -7.2 | 440, 500, 560 |
| 7 | Q1150344 | Sultanate of Johor (Wikipedia: Johor Sultanate) | 1529 CE to 1884 CE | 0.5, 101.7 | 1580, 1705, 1830 |
| 8 | Q192319 | Hyksos (Wikipedia: Hyksos) | 1800 BCE to 1401 BCE | 29.8, 33.8 | -1740, -1600, -1460 |
| 9 | Q39 | Swiss Confederation (Wikipedia: Switzerland) | 1294 CE to 2026 CE | 47.0, 8.8 | 1405, 1660, 1915 |
| 10 | Q123027565 | Kashmiri Sultanate (Wikipedia: Kashmir Sultanate) | 1344 CE to 1587 CE | 33.8, 77.2 | 1380, 1465, 1550 |
| 11 | Q42211 | Vandals (Wikipedia: Vandals) | 337 CE to 438 CE | 39.5, -7.0 | 360, 415 |
| 12 | Q204023 | Warring States Japan (Wikipedia: Sengoku period) | 1468 CE to 1601 CE | 36.7, 139.4 | 1500, 1570 |
| 13 | Q42193 | Goths (Wikipedia: Goths) | 30 CE to 206 CE | 57.6, 15.3 | 55, 120, 180 |
| 14 | Q250515 | Eastern Ganga Kingdom (Wikipedia: Eastern Ganga dynasty) | 1056 CE to 1351 CE | 21.2, 84.4 | 1100, 1205, 1305 |
| 15 | Q32579 | Phrygia (Wikipedia: Phrygia) | 900 BCE to 676 BCE | 38.9, 31.4 | -865, -790, -710 |
| 16 | Q1483430 | Principality of Kiev (Wikipedia: Principality of Kiev) | 1056 CE to 1240 CE | 51.4, 28.2 | 1085, 1150, 1210 |
| 17 | Q1000124 | Ganzhou Kingdom (Wikipedia: Ganzhou Uyghur Kingdom) | 860 CE to 1039 CE | 39.6, 100.0 | 885, 950, 1010 |
| 18 | Q170604 | New France (Wikipedia: New France) | 1609 CE to 1790 CE | 45.4, -75.3 | 1635, 1700, 1765 |
| 19 | Q1068371 | Chauhan Dynasty (Wikipedia: Chauhan Dynasty) | 980 CE to 1201 CE | 28.4, 74.6 | 1015, 1090, 1170 |
| 20 | Q736839 | Kamakura Shogunate (Wikipedia: Kamakura shogunate) | 1188 CE to 1332 CE | 36.7, 139.4 | 1225, 1295 |
