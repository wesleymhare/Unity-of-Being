# Batch 022 of 035: polities that lasted 100+ years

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
| 1 | Q1469100 | Beylik of Karaman (Wikipedia: Karamanids) | 1305 CE to 1467 CE | 38.3, 33.4 | 1330, 1385, 1445 |
| 2 | Q844910 | Pandya Dynasty (Wikipedia: Pandya dynasty) | 592 CE to 921 CE | 9.8, 77.4 | 640, 755, 870 |
| 3 | Q2622868 | Bagratid Armenia (Wikipedia: Bagratid Armenia) | 886 CE to 1045 CE | 39.3, 43.8 | 910, 965, 1020 |
| 4 | Q335088 | Armenian Kingdom of Cilicia (Wikipedia: Armenian Kingdom of Cilicia) | 1099 CE to 1374 CE | 37.6, 35.9 | 1140, 1235, 1335 |
| 5 | Q1514510 | County of Urgell (Wikipedia: County of Urgell) | 870 CE to 1808 CE | 42.0, 1.9 | 1010, 1340, 1665 |
| 6 | Q1334322 | County of Toulouse (Wikipedia: County of Toulouse) | 990 CE to 1249 CE | 43.6, 1.9 | 1030, 1120, 1210 |
| 7 | Q811 | Republic of Nicaragua (Wikipedia: Nicaragua) | 1840 CE to 2026 CE | 12.6, -85.1 | 1870, 1935, 2000 |
| 8 | Q671362 | Principality of Turov and Pinsk (Wikipedia: Principality of Turov) | 1188 CE to 1325 CE | 52.3, 26.8 | 1220, 1294 |
| 9 | Q173065 | Kingdom of Naples (Wikipedia: Kingdom of Naples) | 1285 CE to 1501 CE | 40.7, 15.7 | 1315, 1395, 1470 |
| 10 | Q2345840 | Sumerian City-States (Wikipedia: History of Sumer) | 2100 BCE to 1761 BCE | 31.2, 46.2 | -2050, -1930, -1810 |
| 11 | Q844910 | Pandya Empire (Wikipedia: Pandya Empire) | 1216 CE to 1325 CE | 11.2, 77.7 | 1245, 1300 |
| 12 | Q276841 | Taifa of Badajoz (Wikipedia: Taifa of Badajoz) | 1010 CE to 1151 CE | 39.4, -7.8 | 1045, 1093 |
| 13 | Q734867 | Sultanate of Banten (Wikipedia: Banten Sultanate) | 1529 CE to 1808 CE | -5.0, 104.9 | 1570, 1670, 1765 |
| 14 | Q1241847 | Giudicato of Arborea (Wikipedia: Judicate of Arborea) | 866 CE to 1421 CE | 40.0, 9.1 | 950, 1145, 1340 |
| 15 | Q7462 | Song (Wikipedia: Song (state)) | 750 BCE to 285 BCE | 35.1, 115.7 | -680, -520, -355 |
| 16 | Q211 | Republic of Latvia (Wikipedia: Latvia) | 1920 CE to 2026 CE | 56.7, 26.7 | 1939, 2000 |
| 17 | Q1411866 | Najahid Dynasty (Wikipedia: Najahid dynasty) | 1066 CE to 1168 CE | 14.5, 44.6 | 1090, 1140 |
| 18 | Q28428 | Baekje (Wikipedia: Baekje) | 347 CE to 660 CE | 36.2, 127.2 | 395, 505, 615 |
| 19 | Q4899891 | Beylik of Tunis (Wikipedia: Beylik of Tunis) | 1706 CE to 1884 CE | 35.3, 9.6 | 1735, 1795, 1855 |
| 20 | Q104815700 | Thracian Kingdom (Wikipedia: Thracian kingdom) | 87 BCE to 50 CE | 42.7, 24.9 | -55, 15 |
