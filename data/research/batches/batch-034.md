# Batch 034 of 035: polities that lasted 100+ years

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
| 1 | Q1376303 | Janapada of Malla (Wikipedia: Malla (tribe)) | 600 BCE to 451 BCE | 26.6, 84.1 | -565, -490 |
| 2 | Q1642472 | Tondo (Wikipedia: Tondo (historical polity)) | 1375 CE to 1571 CE | 14.8, 121.0 | 1405, 1475, 1540 |
| 3 | Q1400572 | Beylik of Menteshe (Wikipedia: Menteshe) | 1305 CE to 1414 CE | 37.4, 28.1 | 1330, 1385 |
| 4 | Q156418 | Kingdom of Hawaï'i (Wikipedia: Hawaiian Kingdom) | 1791 CE to 1894 CE | 19.5, -155.4 | 1815, 1870 |
| 5 | Q12719 | County of Pallars Sobirà (Wikipedia: Pallars Sobirà) | 1040 CE to 1201 CE | 42.5, 1.0 | 1065, 1120, 1175 |
| 6 | Q817 | Kuwait (Wikipedia: Kuwait) | 1757 CE to 1872 CE | 29.1, 48.0 | 1785, 1845 |
| 7 | Q603771 | Emirate of Crete (Wikipedia: Emirate of Crete) | 830 CE to 960 CE | 35.1, 24.9 | 860, 930 |
| 8 | Q605199 | Janapada of Vajji (Wikipedia: Vajjika League) | 600 BCE to 481 BCE | 26.8, 85.9 | -570, -510 |
| 9 | Q213893 | Negeri Sembilan (Wikipedia: Negeri Sembilan) | 1775 CE to 1894 CE | 2.6, 102.3 | 1805, 1865 |
| 10 | Q2719360 | Luxembourg (Wikipedia: Luxembourg) | 1890 CE to 2015 CE | 49.8, 6.0 | 1920, 1985 |
| 11 | Q124207979 | Janapada of Cedī (Wikipedia: Cedī (tribe)) | 600 BCE to 451 BCE | 25.5, 81.5 | -565, -490 |
| 12 | Q1541699 | County of Ampuria (Wikipedia: County of Empúries) | 1000 CE to 1414 CE | 42.3, 3.0 | 1060, 1205, 1350 |
| 13 | Q1331184 | Janapada of Vatsa (Wikipedia: Vatsa) | 600 BCE to 451 BCE | 25.8, 82.0 | -565, -490 |
| 14 | Q1178043 | Texcoco (Wikipedia: Texcoco) | 1202 CE to 1428 CE | 19.2, -98.9 | 1235, 1315, 1395 |
| 15 | Q43292 | Sultanate of Bone (Wikipedia: Sultan) | 1512 CE to 1858 CE | -4.9, 120.1 | 1565, 1685, 1805 |
| 16 | Q1051600 | Duchy of Naples (Wikipedia: Duchy of Naples) | 763 CE to 1138 CE | 40.8, 14.5 | 820, 950, 1080 |
| 17 | Q3037 | Kathmandu (Wikipedia: Kathmandu) | 1202 CE to 1761 CE | 27.8, 85.4 | 1285, 1480, 1675 |
| 18 | Q2919545 | Principality of Svaneti (Wikipedia: Principality of Svaneti) | 1721 CE to 1833 CE | 43.0, 42.7 | 1750, 1805 |
| 19 | Q1541779 | County of Osona (Wikipedia: County of Osona) | 990 CE to 1110 CE | 42.1, 2.5 | 1020, 1080 |
| 20 | Q2670895 | Taifa of Alpuente (Wikipedia: Taifa of Alpuente) | 1010 CE to 1110 CE | 40.2, -1.0 | 1035, 1085 |
