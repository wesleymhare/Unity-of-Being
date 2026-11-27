# Batch 027 of 035: polities that lasted 100+ years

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
| 1 | Q153529 | Duchy of Milan (Wikipedia: Duchy of Milan) | 1402 CE to 1539 CE | 45.4, 9.6 | 1435, 1501 |
| 2 | Q837998 | Kingdom of East Anglia (Wikipedia: Kingdom of East Anglia) | 534 CE to 869 CE | 52.5, 0.8 | 585, 700, 840 |
| 3 | Q2816439 | Dabuyid Dynasty (Wikipedia: Dabuyid dynasty) | 644 CE to 756 CE | 36.9, 54.6 | 670, 730 |
| 4 | Q1794352 | Electorate of Trier (Wikipedia: Electorate of Trier) | 1333 CE to 1618 CE | 49.5, 11.9 | 1375, 1475, 1575 |
| 5 | Q1709007 | Portuguese Ceylon (Wikipedia: Portuguese Ceylon) | 1507 CE to 1686 CE | 7.1, 81.0 | 1535, 1595, 1660 |
| 6 | Q769782 | Kingdom of Powys (Wikipedia: Kingdom of Powys) | 540 CE to 1168 CE | 52.6, -3.2 | 635, 855, 1085 |
| 7 | Q713393 | Dong-okjeo (Wikipedia: Okjeo) | 36 BCE to 153 CE | 40.3, 127.2 | -10, 60, 125 |
| 8 | Q786 | Dominican Republic (Wikipedia: Dominican Republic) | 1846 CE to 2026 CE | 19.1, -70.8 | 1875, 1935, 2000 |
| 9 | Q800 | Republic of Costa Rica (Wikipedia: Costa Rica) | 1840 CE to 2026 CE | 10.0, -84.0 | 1870, 1935, 2000 |
| 10 | Q2006756 | Haiti (Wikipedia: Haiti) | 1792 CE to 1915 CE | 19.1, -71.1 | 1825, 1885 |
| 11 | Q2070440 | County of Nevers (Wikipedia: County of Nevers) | 1010 CE to 1325 CE | 47.6, 3.1 | 1055, 1170, 1285 |
| 12 | Q402145 | Mataram Sultanate (Wikipedia: Mataram Sultanate) | 1588 CE to 1743 CE | -7.5, 110.9 | 1610, 1665, 1720 |
| 13 | Q1530838 | Nayaks of Madurai (Wikipedia: Madurai Nayak dynasty) | 1529 CE to 1737 CE | 9.9, 78.0 | 1560, 1635, 1705 |
| 14 | Q804 | Republic of Panama (Wikipedia: Panama) | 1905 CE to 2026 CE | 8.2, -81.0 | 1935, 1995 |
| 15 | Q1947408 | County of Périgord (Wikipedia: County of Périgord) | 1206 CE to 1481 CE | 45.1, 1.0 | 1245, 1345, 1440 |
| 16 | Q26385 | County of Vermandois (Wikipedia: Vermandois) | 990 CE to 1215 CE | 49.5, 3.1 | 1025, 1100, 1188 |
| 17 | Q87791 | Magna Frisia (Wikipedia: Frisian Kingdom) | 602 CE to 771 CE | 53.1, 5.9 | 625, 685, 745 |
| 18 | Q751868 | County of Brabant (Wikipedia: Landgraviate of Brabant) | 1260 CE to 1430 CE | 51.3, 4.8 | 1285, 1345, 1405 |
| 19 | Q7038 | County of Barcelona (Wikipedia: Girona) | 898 CE to 1168 CE | 42.0, 2.1 | 940, 1040, 1130 |
| 20 | Q424 | Cambodia (Wikipedia: Cambodia Middle Period) | 1700 CE to 1802 CE | 11.5, 107.6 | 1725, 1775 |
