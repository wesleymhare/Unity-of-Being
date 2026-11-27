# Batch 023 of 035: polities that lasted 100+ years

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
| 1 | Q311341 | Bahrani Dynasty (Wikipedia: Al-Ahsa Oasis) | 1260 CE to 1520 CE | 25.2, 51.2 | 1300, 1390, 1480 |
| 2 | Q783 | Honduras (Wikipedia: Honduras) | 1840 CE to 2026 CE | 14.8, -87.1 | 1870, 1935, 2000 |
| 3 | Q1311990 | Principality of Serbia (Wikipedia: Principality of Serbia) | 768 CE to 961 CE | 44.1, 18.1 | 795, 865, 925 |
| 4 | Q105946539 | Dongye (Wikipedia: Dongye) | 91 BCE to 391 CE | 37.8, 128.2 | -20, 150, 320 |
| 5 | Q9326 | Vientiane (Wikipedia: Vientiane) | 1709 CE to 1827 CE | 17.2, 104.4 | 1740, 1800 |
| 6 | Q2301908 | Nguyễn lords (Wikipedia: Nguyễn lords) | 1572 CE to 1775 CE | 14.1, 108.4 | 1600, 1675, 1745 |
| 7 | Q774 | Guatemala (Wikipedia: Guatemala) | 1840 CE to 2026 CE | 15.0, -90.5 | 1870, 1935, 2000 |
| 8 | Q870517 | Odrysian Kingdom (Wikipedia: Odrysian kingdom) | 450 BCE to 338 BCE | 42.5, 25.9 | -420, -365 |
| 9 | Q237234 | Kingdom of Osroene (Wikipedia: Osroene) | 63 BCE to 214 CE | 36.7, 39.2 | -20, 75, 170 |
| 10 | Q582948 | Norse Greenland (Wikipedia: Norse colonization of North America) | 1072 CE to 1271 CE | 64.4, -50.5 | 1100, 1170, 1240 |
| 11 | Q266923 | Kingdom of Mysore (Wikipedia: Kingdom of Mysore) | 1572 CE to 1799 CE | 13.4, 77.2 | 1605, 1685, 1765 |
| 12 | Q356524 | Kalinga (Wikipedia: Kalinga) | 318 BCE to 171 BCE | 19.5, 83.4 | -280, -210 |
| 13 | Q1572529 | Hanthawaddy Kingdom (Wikipedia: Hanthawaddy Kingdom) | 1294 CE to 1546 CE | 17.0, 95.8 | 1330, 1420, 1510 |
| 14 | Q1232887 | County of Savoy (Wikipedia: County of Savoy) | 1260 CE to 1539 CE | 45.5, 7.0 | 1300, 1400, 1495 |
| 15 | Q1796223 | Kingdom of Lunda (Wikipedia: Kingdom of Lunda) | 1709 CE to 1889 CE | -6.2, 14.7 | 1735, 1800, 1860 |
| 16 | Q200229 | House of Savoy (Wikipedia: House of Savoy) | 1564 CE to 1720 CE | 45.0, 7.5 | 1585, 1640, 1695 |
| 17 | Q849623 | Oyo Empire (Wikipedia: Oyo Empire) | 1609 CE to 1835 CE | 7.2, 3.0 | 1645, 1720, 1800 |
| 18 | Q918153 | Ceylon (Wikipedia: Sri Lanka) | 1236 CE to 1506 CE | 7.1, 80.8 | 1275, 1370, 1465 |
| 19 | Q168352 | House of Ascania (Wikipedia: House of Ascania) | 1260 CE to 1486 CE | 51.2, 13.3 | 1295, 1375, 1450 |
| 20 | Q463871 | Lower Egypt (Wikipedia: Old Kingdom of Egypt) | 2200 BCE to 2001 BCE | 30.4, 31.3 | -2170, -2100, -2030 |
