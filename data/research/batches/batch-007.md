# Batch 007 of 035: polities that lasted 100+ years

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
| 1 | Q213649 | Scandinavian minor kingdoms (Wikipedia: Viking Age) | 800 CE to 1002 CE | 60.5, 7.7 | 830, 900, 970 |
| 2 | Q911440 | Protectorate of the Western Regions (Wikipedia: Protectorate of the Western Regions) | 306 CE to 601 CE | 39.5, 81.3 | 350, 455, 555 |
| 3 | Q1196201 | Tuyuhun (Wikipedia: Tuyuhun) | 287 CE to 665 CE | 39.3, 91.6 | 345, 475, 610 |
| 4 | Q7380487 | Kingdom of Pontus (Wikipedia: Kingdom of Pontus) | 281 BCE to 67 CE | 39.6, 33.5 | -230, -105, 15 |
| 5 | Q5324 | Gurjara-Pratihara Dynasty (Wikipedia: Gurjara-Pratihara dynasty) | 732 CE to 1039 CE | 25.0, 74.3 | 780, 885, 995 |
| 6 | Q577668 | Khanate of Bukhara (Wikipedia: Khanate of Bukhara) | 1516 CE to 1787 CE | 38.6, 64.2 | 1555, 1650, 1745 |
| 7 | Q194355 | House of Jagiellon (Wikipedia: Jagiellonian dynasty) | 1450 CE to 1571 CE | 52.1, 29.9 | 1480, 1540 |
| 8 | Q188161 | Dutch East Indies (Wikipedia: Dutch East Indies) | 1800 CE to 1949 CE | 32.0, 55.8 | 1835, 1910 |
| 9 | Q68518 | Haudenosaunee (Wikipedia: Iroquois) | 1450 CE to 1782 CE | 40.7, -80.7 | 1500, 1615, 1730 |
| 10 | Q189326 | Qajar Dynasty (Wikipedia: Qajar dynasty) | 1788 CE to 1923 CE | 32.0, 55.0 | 1820, 1890 |
| 11 | Q234197 | Srivijaya (Wikipedia: Srivijaya) | 682 CE to 1293 CE | -3.7, 104.2 | 775, 990, 1200 |
| 12 | Q2662180 | Qocho Kingdom (Wikipedia: Qocho) | 860 CE to 1138 CE | 42.1, 88.5 | 900, 1000, 1095 |
| 13 | Q28513 | Hungarian Nationalists (Wikipedia: Austria-Hungary) | 1849 CE to 2015 CE | 46.1, 19.5 | 1875, 1918, 1990 |
| 14 | Q829356 | Makuria (Wikipedia: Makuria) | 347 CE to 1518 CE | 19.2, 32.6 | 525, 930, 1340 |
| 15 | Q20 | Kingdom of Norway (Wikipedia: Norway) | 1905 CE to 2026 CE | 60.4, 7.7 | 1935, 1995 |
| 16 | Q65968 | House of Habsburg (Wikipedia: House of Habsburg) | 1260 CE to 1515 CE | 47.8, 16.7 | 1300, 1390, 1475 |
| 17 | Q47690 | Babylonia (Wikipedia: Babylonia) | 1800 BCE to 801 BCE | 31.9, 46.5 | -1650, -1300, -950 |
| 18 | Q419 | Republic of Peru (Wikipedia: Peru) | 1822 CE to 2026 CE | -11.0, -73.2 | 1855, 1925, 1995 |
| 19 | Q28573 | Inca Empire (Wikipedia: Inca Empire) | 1440 CE to 1571 CE | -18.9, -66.7 | 1475, 1540 |
| 20 | Q856691 | Rashtrakuta Dynasty (Wikipedia: Rashtrakuta dynasty) | 755 CE to 989 CE | 19.3, 77.1 | 790, 870, 955 |
