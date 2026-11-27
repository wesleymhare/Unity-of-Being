# Batch 011 of 035: polities that lasted 100+ years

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
| 1 | Q853477 | Lan Xang (Wikipedia: Lan Xang) | 1363 CE to 1708 CE | 16.2, 104.9 | 1415, 1535, 1655 |
| 2 | Q204920 | Crown of Aragon (Wikipedia: Crown of Aragon) | 1169 CE to 1515 CE | 41.5, -0.5 | 1220, 1340, 1465 |
| 3 | Q128938 | Shang Dynasty (Wikipedia: Shang dynasty) | 1600 BCE to 1001 BCE | 36.5, 115.4 | -1510, -1300, -1090 |
| 4 | Q167639 | Vijayanagara Empire (Wikipedia: Vijayanagara Empire) | 1344 CE to 1571 CE | 14.1, 77.4 | 1380, 1460, 1535 |
| 5 | Q26472 | Kingdom of Dali (Wikipedia: Dali Kingdom) | 947 CE to 1259 CE | 24.4, 101.1 | 995, 1105, 1210 |
| 6 | Q42585 | Kingdom of Bohemia (Wikipedia: Kingdom of Bohemia) | 1202 CE to 1528 CE | 50.2, 16.4 | 1250, 1365, 1480 |
| 7 | Q146862 | Emirate of Nejd (Wikipedia: Emirate of Nejd) | 1824 CE to 1925 CE | 24.3, 46.1 | 1850, 1905 |
| 8 | Q1322662 | Principality of Chernigov (Wikipedia: Principality of Chernigov) | 1056 CE to 1240 CE | 53.4, 37.9 | 1085, 1150, 1210 |
| 9 | Q4948 | Republic of Venice (Wikipedia: Republic of Venice) | 705 CE to 1796 CE | 45.6, 11.6 | 870, 1250, 1630 |
| 10 | Q47261 | Duchy of Bavaria (Wikipedia: Duchy of Bavaria) | 1260 CE to 1805 CE | 52.9, 13.7 | 1352, 1530, 1725 |
| 11 | Q1337854 | Emirate of Córdoba (Wikipedia: Emirate of Córdoba) | 757 CE to 935 CE | 39.2, -3.5 | 785, 845, 910 |
| 12 | Q975405 | Sultanate of Rum (Wikipedia: Sultanate of Rum) | 1094 CE to 1313 CE | 39.1, 32.6 | 1125, 1205, 1259 |
| 13 | Q43 | Republic of Turkey (Wikipedia: Turkey) | 1924 CE to 2026 CE | 39.2, 33.3 | 1950, 2000 |
| 14 | Q582861 | Marinid Sultanate (Wikipedia: Marinid Sultanate) | 1344 CE to 1467 CE | 31.5, -7.2 | 1375, 1435 |
| 15 | Q1627675 | Pyu City-States (Wikipedia: Pyu city-states) | 84 CE to 1045 CE | 21.3, 95.6 | 230, 565, 900 |
| 16 | Q943191 | Lakhmid Kingdom (Wikipedia: Lakhmid kingdom) | 270 CE to 633 CE | 30.8, 42.6 | 325, 450, 580 |
| 17 | Q179293 | Kingdom of Castile (Wikipedia: Kingdom of Castile) | 961 CE to 1235 CE | 41.7, -6.7 | 1000, 1100, 1195 |
| 18 | Q911440 | Protectorate of the Western Regions (Wikipedia: Protectorate of the Western Regions) | 117 CE to 223 CE | 39.5, 81.3 | 145, 195 |
| 19 | Q4765854 | Shan States (Wikipedia: Shan States) | 1294 CE to 1563 CE | 23.5, 95.9 | 1335, 1430, 1525 |
| 20 | Q171740 | Caliphate of Córdoba (Wikipedia: Caliphate of Córdoba) | 936 CE to 1071 CE | 39.2, -2.4 | 970, 1035 |
