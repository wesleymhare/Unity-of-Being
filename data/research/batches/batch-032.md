# Batch 032 of 035: polities that lasted 100+ years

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
| 1 | Q1122980 | Comtat Venaissin (Wikipedia: Comtat Venaissin) | 1272 CE to 1790 CE | 44.1, 5.1 | 1350, 1530, 1710 |
| 2 | Q244796 | Achaean League (Wikipedia: Achaean League) | 279 BCE to 145 BCE | 37.9, 22.0 | -245, -180 |
| 3 | Q13522657 | County of Rosellón (Wikipedia: Roussillon) | 896 CE to 1176 CE | 42.7, 2.7 | 940, 1035, 1135 |
| 4 | Q584435 | Patani Kingdom (Wikipedia: Patani Kingdom) | 1572 CE to 1690 CE | 6.3, 101.5 | 1600, 1660 |
| 5 | Q1968654 | Beylik of Saruhan (Wikipedia: Sarukhanids) | 1314 CE to 1414 CE | 38.5, 27.8 | 1340, 1390 |
| 6 | Q1069690 | Chen (Wikipedia: Chen (state)) | 750 BCE to 451 BCE | 34.5, 114.2 | -705, -600, -495 |
| 7 | Q23148 | Cornwall (Wikipedia: Cornwall) | 710 CE to 946 CE | 50.5, -4.7 | 745, 830, 910 |
| 8 | Q1588434 | Nayaks of Thanjavur (Wikipedia: Thanjavur Nayak kingdom) | 1534 CE to 1676 CE | 10.7, 79.4 | 1570, 1640 |
| 9 | Q5769444 | Sultanate of Terengganu (Wikipedia: Sultan of Terengganu) | 1727 CE to 1904 CE | 5.2, 102.9 | 1755, 1815, 1875 |
| 10 | Q2723760 | Giudicato of Gallura (Wikipedia: Judicate of Gallura) | 866 CE to 1209 CE | 40.5, 9.5 | 915, 1040, 1160 |
| 11 | Q332137 | Kingdom of Commagene (Wikipedia: Commagene) | 63 BCE to 77 CE | 38.2, 38.8 | -30, 43 |
| 12 | Q3284315 | Samudera Pasai Sultanate (Wikipedia: Samudera Pasai Sultanate) | 1272 CE to 1520 CE | 5.0, 96.9 | 1310, 1395, 1485 |
| 13 | Q1356151 | Teng (Wikipedia: Teng (state)) | 750 BCE to 451 BCE | 35.0, 116.7 | -705, -600, -495 |
| 14 | Q3530610 | Thanjavur Maratha Kingdom (Wikipedia: Thanjavur Maratha Kingdom) | 1677 CE to 1799 CE | 10.7, 79.4 | 1710, 1770 |
| 15 | Q204077 | Cao (Wikipedia: Cao (state)) | 750 BCE to 451 BCE | 35.4, 114.8 | -705, -600, -495 |
| 16 | Q1183407 | Taifa of Algeciras (Wikipedia: Taifa of Algeciras) | 1028 CE to 1168 CE | 36.7, -4.8 | 1065, 1147 |
| 17 | Q3446232 | Sultanate of Sukadana (Wikipedia: Tanjungpura Kingdom) | 1619 CE to 1833 CE | -2.6, 110.2 | 1650, 1725, 1800 |
| 18 | Q605930 | Taifa of Tortosa (Wikipedia: Taifa of Tortosa) | 1010 CE to 1110 CE | 41.4, 0.9 | 1035, 1085 |
| 19 | Q2594661 | Kingdom of Gwent (Wikipedia: Kingdom of Gwent) | 540 CE to 1055 CE | 51.7, -3.0 | 615, 800, 980 |
| 20 | Q7636765 | Sultanate of Selangor (Wikipedia: Sultan of Selangor) | 1744 CE to 1876 CE | 3.0, 101.6 | 1775, 1845 |
