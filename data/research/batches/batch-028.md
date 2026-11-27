# Batch 028 of 035: polities that lasted 100+ years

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
| 1 | Q252323 | Taifa of Dénia (Wikipedia: Taifa of Dénia) | 1010 CE to 1151 CE | 38.6, -0.9 | 1045, 1115 |
| 2 | Q669317 | Bidar Sultanate (Wikipedia: Bidar Sultanate) | 1492 CE to 1618 CE | 18.4, 78.0 | 1525, 1585 |
| 3 | Q149747 | Kingdom of Adiabene (Wikipedia: Adiabene) | 63 BCE to 370 CE | 37.0, 42.1 | 1, 155, 305 |
| 4 | Q940785 | Sabaeans (Wikipedia: Sabaeans) | 154 CE to 282 CE | 16.0, 43.7 | 185, 250 |
| 5 | Q118780154 | Emirate of Sicily (Wikipedia: Emirate of Sicily) | 850 CE to 1093 CE | 37.6, 14.6 | 885, 970, 1055 |
| 6 | Q580447 | Duchy of Styria (Wikipedia: Duchy of Styria) | 1260 CE to 1501 CE | 47.0, 10.8 | 1295, 1380, 1465 |
| 7 | Q2907860 | Principality of Mingrelia (Wikipedia: Principality of Mingrelia) | 1468 CE to 1810 CE | 42.8, 42.1 | 1520, 1640, 1760 |
| 8 | Q1264808 | Beylik of Dulkadir (Wikipedia: Beylik of Dulkadir) | 1344 CE to 1515 CE | 38.1, 38.3 | 1370, 1430, 1490 |
| 9 | Q3185305 | Kingdom of Israel (Wikipedia: Kingdom of Israel (united monarchy)) | 1000 BCE to 701 BCE | 32.0, 35.5 | -955, -850, -745 |
| 10 | Q403369 | Kingdom of Champasak (Wikipedia: Champasak) | 1709 CE to 1894 CE | 15.3, 106.7 | 1735, 1800, 1865 |
| 11 | Q52028 | Chiangmai (Wikipedia: Chiang Mai) | 1775 CE to 1884 CE | 19.1, 99.3 | 1800, 1855 |
| 12 | Q2596884 | Principality of Drutsk (Wikipedia: Principality of Drutsk) | 1111 CE to 1249 CE | 54.2, 29.6 | 1145, 1215 |
| 13 | Q2649311 | Sultanate of Perak (Wikipedia: Sultan of Perak) | 1529 CE to 1876 CE | 4.4, 101.0 | 1580, 1700, 1825 |
| 14 | Q208742 | Peloponnesian League (Wikipedia: Peloponnesian League) | 550 BCE to 338 BCE | 37.5, 22.1 | -520, -445, -370 |
| 15 | Q1687929 | Principality of Jersika (Wikipedia: Principality of Jersika) | 1111 CE to 1215 CE | 56.4, 26.7 | 1135, 1190 |
| 16 | Q5228183 | Kingdom of Vaspurakan (Wikipedia: Kingdom of Vaspurakan) | 911 CE to 1027 CE | 38.5, 43.8 | 940, 1000 |
| 17 | Q154816 | Kingdom of the Iberians (Wikipedia: Kingdom of the Iberians) | 814 CE to 999 CE | 40.9, 41.9 | 840, 905, 970 |
| 18 | Q2991084 | County of Anjou (Wikipedia: County of Anjou) | 990 CE to 1125 CE | 47.6, -0.3 | 1025, 1090 |
| 19 | Q1065299 | Principality of Salerno (Wikipedia: Principality of Salerno) | 840 CE to 1084 CE | 40.5, 15.7 | 875, 960, 1045 |
| 20 | Q29237 | Kingdom of Gordyene (Wikipedia: Corduene) | 63 BCE to 259 CE | 37.7, 41.2 | -15, 100, 210 |
