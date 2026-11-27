# Batch 024 of 035: polities that lasted 100+ years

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
| 1 | Q2247225 | Tarumanagara (Wikipedia: Tarumanagara) | 367 CE to 673 CE | -7.0, 107.9 | 415, 520, 625 |
| 2 | Q31 | Kingdom of Belgium (Wikipedia: Belgium) | 1830 CE to 2026 CE | 50.8, 4.6 | 1860, 1930, 1995 |
| 3 | Q3532152 | Early Pandyas (Wikipedia: Early Pandyas) | 291 BCE to 305 CE | 9.5, 78.0 | -200, 5, 215 |
| 4 | Q127885 | Serbs (Wikipedia: Serbs) | 1805 CE to 1915 CE | 43.6, 21.2 | 1830, 1890 |
| 5 | Q79861 | Michoacán (Wikipedia: Michoacán) | 1305 CE to 1533 CE | 19.2, -101.4 | 1340, 1420, 1500 |
| 6 | Q191 | Estonia (Wikipedia: Estonia) | 1919 CE to 2026 CE | 58.6, 26.4 | 1939, 2000 |
| 7 | Q1014 | Republic of Liberia (Wikipedia: Liberia) | 1848 CE to 2026 CE | 6.9, -10.1 | 1875, 1935, 2000 |
| 8 | Q546266 | County of Champagne (Wikipedia: County of Champagne) | 990 CE to 1284 CE | 48.5, 4.2 | 1040, 1125, 1240 |
| 9 | Q148540 | Republic of Florence (Wikipedia: Republic of Florence) | 1260 CE to 1737 CE | 43.5, 11.2 | 1330, 1500, 1665 |
| 10 | Q1574107 | Zhao (Wikipedia: Zhao (state)) | 404 BCE to 226 BCE | 36.5, 113.1 | -375, -315, -255 |
| 11 | Q3627069 | Banate of Bosnia (Wikipedia: Banate of Bosnia) | 1188 CE to 1384 CE | 43.9, 18.2 | 1215, 1285, 1355 |
| 12 | Q1155101 | Korean Jin (Wikipedia: Jin (Korean state)) | 197 BCE to 92 BCE | 36.5, 128.0 | -170, -120 |
| 13 | Q3532146 | Early Cholas (Wikipedia: Early Cholas) | 291 BCE to 305 CE | 10.7, 77.4 | -200, 5, 215 |
| 14 | Q317078 | Pskov Republic (Wikipedia: Pskov Republic) | 1285 CE to 1511 CE | 57.7, 28.5 | 1320, 1400, 1475 |
| 15 | Q701273 | Jinhan (Wikipedia: Jinhan confederacy) | 91 BCE to 377 CE | 36.5, 128.8 | -20, 145, 305 |
| 16 | Q1716871 | House of Valois-Anjou (Wikipedia: House of Valois-Anjou) | 1363 CE to 1486 CE | 47.6, -0.3 | 1395, 1455 |
| 17 | Q1365493 | Republic of Pisa (Wikipedia: Republic of Pisa) | 1010 CE to 1401 CE | 39.2, 8.7 | 1070, 1205, 1340 |
| 18 | Q402580 | Mataram Kingdom (Wikipedia: Mataram Kingdom) | 741 CE to 1009 CE | -7.5, 110.9 | 780, 875, 970 |
| 19 | Q157727 | Ifat Sultanate (Wikipedia: Sultanate of Ifat) | 1285 CE to 1414 CE | 10.2, 42.1 | 1315, 1380 |
| 20 | Q638064 | Shirvan (Wikipedia: Shirvan) | 1344 CE to 1539 CE | 40.6, 48.5 | 1375, 1440, 1510 |
