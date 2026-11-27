# Batch 009 of 035: polities that lasted 100+ years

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
| 1 | Q1501306 | Vakataka Kingdom (Wikipedia: Vakataka dynasty) | 260 CE to 554 CE | 20.8, 77.7 | 305, 405, 510 |
| 2 | Q888574 | Pagan Kingdom (Wikipedia: Pagan Kingdom) | 850 CE to 1293 CE | 22.0, 95.5 | 915, 1070, 1225 |
| 3 | Q6806806 | Chola Empire (Wikipedia: Chola Empire) | 850 CE to 1259 CE | 12.6, 77.6 | 910, 1055, 1200 |
| 4 | Q191324 | Middle Kingdom of Egypt (Wikipedia: Middle Kingdom of Egypt) | 2000 BCE to 1601 BCE | 26.5, 30.6 | -1940, -1800, -1660 |
| 5 | Q49326 | Majapahit (Wikipedia: Majapahit) | 1294 CE to 1518 CE | -0.0, 101.6 | 1330, 1405, 1485 |
| 6 | Q1475713 | Funj Sultanate (Wikipedia: Funj Sultanate) | 1507 CE to 1821 CE | 13.9, 33.1 | 1555, 1665, 1775 |
| 7 | Q43100 | Kashmir (Wikipedia: Kashmir) | 626 CE to 1343 CE | 33.8, 77.2 | 735, 985, 1235 |
| 8 | Q1395011 | Chalukya Dynasty (Wikipedia: Chalukya dynasty) | 555 CE to 756 CE | 18.6, 77.0 | 585, 655, 725 |
| 9 | Q841364 | Ayutthaya Kingdom (Wikipedia: Ayutthaya Kingdom) | 1352 CE to 1768 CE | 15.6, 99.9 | 1415, 1560, 1705 |
| 10 | Q1136188 | Saadi Sultanate (Wikipedia: Saadi Sultanate) | 1556 CE to 1740 CE | 30.9, -7.1 | 1585, 1650, 1710 |
| 11 | Q717 | Republic of Venezuela (Wikipedia: Venezuela) | 1811 CE to 2026 CE | 7.1, -64.3 | 1845, 1920, 1995 |
| 12 | Q854062 | Wusun (Wikipedia: Wusun) | 66 BCE to 450 CE | 43.4, 78.0 | 10, 190, 375 |
| 13 | Q62389 | Icelandic Commonwealth (Wikipedia: Icelandic Commonwealth) | 936 CE to 1271 CE | 64.9, -18.8 | 985, 1105, 1220 |
| 14 | Q1028 | Morocco (Wikipedia: Morocco) | 1670 CE to 2026 CE | 31.9, -6.4 | 1725, 1850, 1975 |
| 15 | Q216786 | Chámpa (Wikipedia: Champa) | 207 CE to 1652 CE | 12.9, 108.4 | 425, 930, 1435 |
| 16 | Q739 | Republic of Colombia (Wikipedia: Colombia) | 1866 CE to 2026 CE | 3.4, -73.4 | 1890, 1945, 2000 |
| 17 | Q12567 | Viking settlements (Wikipedia: Vikings) | 793 CE to 1325 CE | 53.8, -1.0 | 875, 1060, 1245 |
| 18 | Q1179 | Aquitaine (Wikipedia: Aquitaine) | 629 CE to 767 CE | 47.9, 3.8 | 665, 730 |
| 19 | Q28322 | Balhae (Wikipedia: Balhae) | 705 CE to 925 CE | 41.9, 126.3 | 740, 815, 890 |
| 20 | Q7427 | Western Xia (Wikipedia: Western Xia) | 990 CE to 1226 CE | 40.5, 100.2 | 1025, 1110, 1190 |
