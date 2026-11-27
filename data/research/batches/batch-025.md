# Batch 025 of 035: polities that lasted 100+ years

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
| 1 | Q241 | Republic of Cuba (Wikipedia: Cuba) | 1905 CE to 2026 CE | 20.6, -76.5 | 1935, 1995 |
| 2 | Q1752110 | Yarubid dynasty (Wikipedia: Ya'rubids) | 1626 CE to 1743 CE | 23.0, 57.4 | 1655, 1715 |
| 3 | Q2272880 | Takrur (Wikipedia: Takrur) | 1040 CE to 1235 CE | 16.2, -14.3 | 1070, 1140, 1205 |
| 4 | Q939200 | Capetian House of Anjou (Wikipedia: Capetian House of Anjou) | 1250 CE to 1384 CE | 43.9, 6.1 | 1285, 1350 |
| 5 | Q5311389 | Duchy of Thuringia (Wikipedia: Duchy of Thuringia) | 567 CE to 723 CE | 50.4, 10.4 | 590, 645, 700 |
| 6 | Q178913 | Empire of Trebizond (Wikipedia: Empire of Trebizond) | 1206 CE to 1462 CE | 41.3, 35.5 | 1245, 1335, 1425 |
| 7 | Q4492881 | Frisia Kingdom (Wikipedia: Frisia) | 612 CE to 717 CE | 48.1, 8.7 | 644, 690 |
| 8 | Q2626105 | Kingdom of Sophene (Wikipedia: Kingdom of Sophene) | 256 BCE to 113 CE | 38.8, 39.9 | -200, -63, 60 |
| 9 | Q7903 | Barghawata Conference (Wikipedia: Casablanca) | 793 CE to 1065 CE | 32.3, -8.5 | 835, 930, 1025 |
| 10 | Q1317579 | Sultanate of Kedah (Wikipedia: Kedah Sultanate) | 1139 CE to 1910 CE | 6.7, 100.3 | 1255, 1525, 1795 |
| 11 | Q28405 | Gojoseon (Wikipedia: Gojoseon) | 197 BCE to 92 BCE | 40.0, 126.4 | -170, -120 |
| 12 | Q877155 | Early Cheras (Wikipedia: Chera dynasty) | 291 BCE to 305 CE | 10.0, 76.7 | -200, 5, 215 |
| 13 | Q7313 | Great Yuan (Wikipedia: Yuan dynasty) | 110 BCE to 50 CE | 40.7, 70.1 | -85, -30, 25 |
| 14 | Q55502 | Kingdom of Jerusalem (Wikipedia: Kingdom of Jerusalem) | 1099 CE to 1293 CE | 31.0, 35.1 | 1130, 1195, 1265 |
| 15 | Q1929987 | Karamanli Dynasty (Wikipedia: Karamanli dynasty) | 1713 CE to 1839 CE | 32.0, 14.9 | 1745, 1810 |
| 16 | Q1448688 | Uyunid Emirate (Wikipedia: Uyunid dynasty) | 1072 CE to 1235 CE | 25.2, 51.2 | 1095, 1155, 1210 |
| 17 | Q155019 | Duchy of Lorraine (Wikipedia: Duchy of Lorraine) | 1431 CE to 1768 CE | 48.4, 6.4 | 1482, 1600, 1715 |
| 18 | Q2379418 | Classic Veracruz Culture (Wikipedia: Classic Veracruz culture) | 555 CE to 1235 CE | 19.6, -96.7 | 655, 895, 1135 |
| 19 | Q676745 | County of Armagnac (Wikipedia: County of Armagnac) | 1206 CE to 1496 CE | 44.4, 1.8 | 1250, 1350, 1450 |
| 20 | Q3167772 | Kingdom of Polonnaruwa (Wikipedia: Kingdom of Polonnaruwa) | 1072 CE to 1259 CE | 8.6, 80.5 | 1100, 1165, 1230 |
