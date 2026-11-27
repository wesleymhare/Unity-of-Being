# Batch 021 of 035: polities that lasted 100+ years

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
| 1 | Q661980 | Duchy of Opole (Wikipedia: Duchy of Opole) | 1177 CE to 1304 CE | 51.3, 19.5 | 1210, 1270 |
| 2 | Q241748 | Kingdom of Serbia (Wikipedia: Kingdom of Serbia) | 1188 CE to 1351 CE | 43.0, 20.5 | 1210, 1270, 1325 |
| 3 | Q1076173 | Zaporozhian Cossacks (Wikipedia: Zaporozhian Cossacks) | 1662 CE to 1774 CE | 48.4, 33.5 | 1690, 1745 |
| 4 | Q316860 | Ripuarian Franks (Wikipedia: Ripuarian Franks) | 238 CE to 509 CE | 50.5, 7.7 | 280, 375, 470 |
| 5 | Q796583 | Kingdom of Kongo (Wikipedia: Kingdom of Kongo) | 1440 CE to 1669 CE | -6.6, 14.6 | 1475, 1555, 1635 |
| 6 | Q237325 | Antigonid Dynasty (Wikipedia: Antigonid dynasty) | 291 BCE to 165 BCE | 41.0, 21.6 | -260, -195 |
| 7 | Q655621 | Principality of Transylvania (Wikipedia: Principality of Transylvania (1570-1711)) | 1572 CE to 1695 CE | 47.0, 23.6 | 1605, 1665 |
| 8 | Q25227 | Netherlands Antilles (Wikipedia: Netherlands Antilles) | 1815 CE to 2015 CE | 4.0, -56.1 | 1845, 1915, 1985 |
| 9 | Q1059707 | Lan Na Kingdom (Wikipedia: Lan Na) | 1294 CE to 1618 CE | 19.1, 99.3 | 1345, 1455, 1563 |
| 10 | Q478805 | Puebloans - Chaco Regional System (Wikipedia: Ancestral Puebloans) | 850 CE to 1151 CE | 35.5, -108.7 | 895, 1000, 1105 |
| 11 | Q267816 | Duchy of Benevento (Wikipedia: Duchy of Benevento) | 741 CE to 1084 CE | 40.7, 15.7 | 787, 910, 1035 |
| 12 | Q3503555 | Sultanate of Palembang (Wikipedia: Palembang Sultanate) | 1459 CE to 1821 CE | -3.0, 104.3 | 1515, 1640, 1765 |
| 13 | Q466581 | Hoysala Kingdom (Wikipedia: Hoysala Kingdom) | 1111 CE to 1351 CE | 13.4, 76.1 | 1145, 1230, 1315 |
| 14 | Q211661 | Jaemtland (Wikipedia: Jämtland) | 947 CE to 1187 CE | 63.0, 13.7 | 985, 1065, 1150 |
| 15 | Q27260 | Sind-Samma Dynasty (Wikipedia: Samma dynasty) | 1344 CE to 1525 CE | 25.8, 68.2 | 1370, 1435, 1500 |
| 16 | Q199442 | Kingdom of Aragon (Wikipedia: Kingdom of Aragon) | 1015 CE to 1168 CE | 42.0, -1.6 | 1040, 1090, 1145 |
| 17 | Q269109 | Principality of Ryazan (Wikipedia: Principality of Ryazan) | 1094 CE to 1240 CE | 54.3, 39.8 | 1130, 1205 |
| 18 | Q400998 | Ahmadnagar Sultanate (Wikipedia: Ahmadnagar Sultanate) | 1492 CE to 1652 CE | 20.6, 77.5 | 1515, 1570, 1630 |
| 19 | Q210443 | Greek Dark Ages (Wikipedia: Greek Dark Ages) | 1100 BCE to 801 BCE | 38.1, 22.3 | -1055, -950, -845 |
| 20 | Q1481436 | County of Foix (Wikipedia: County of Foix) | 1236 CE to 1555 CE | 42.9, -1.5 | 1285, 1395, 1505 |
