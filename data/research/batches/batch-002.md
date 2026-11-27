# Batch 002 of 035: polities that lasted 100+ years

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
| 1 | Q83958 | Macedonian Empire (Wikipedia: Macedonia (ancient kingdom)) | 675 BCE to 292 BCE | 32.6, 63.4 | -620, -485, -350 |
| 2 | Q9903 | Ming Dynasty (Wikipedia: Ming dynasty) | 1375 CE to 1644 CE | 31.8, 110.8 | 1415, 1510, 1605 |
| 3 | Q190513 | Khanate of Sibir (Wikipedia: Khanate of Sibir) | 1429 CE to 1587 CE | 57.2, 76.4 | 1455, 1510, 1565 |
| 4 | Q1433867 | Kazakh Khanate (Wikipedia: Kazakh Khanate) | 1468 CE to 1847 CE | 46.7, 69.4 | 1525, 1660, 1790 |
| 5 | Q2320005 | Ptolemaic Kingdom (Wikipedia: Ptolemaic Kingdom) | 331 BCE to 28 BCE | 32.3, 61.8 | -285, -180, -75 |
| 6 | Q1986139 | Parthian Empire (Wikipedia: Parthian Empire) | 239 BCE to 237 CE | 32.4, 56.4 | -170, 1, 165 |
| 7 | Q861054 | Xianbei (Wikipedia: Xianbei) | 60 CE to 237 CE | 47.2, 108.7 | 85, 150, 210 |
| 8 | Q175881 | Roman Republic (Wikipedia: Roman Republic) | 480 BCE to 32 BCE | 46.9, 2.6 | -415, -255, -100 |
| 9 | Q389688 | Achaemenid Empire (Wikipedia: Achaemenid Empire) | 550 BCE to 327 BCE | 33.3, 62.1 | -515, -440, -360 |
| 10 | Q12548 | Holy Roman Empire (Wikipedia: Holy Roman Empire) | 962 CE to 1806 CE | 49.7, 10.3 | 1090, 1385, 1680 |
| 11 | Q19927420 | Mongol Khanate (Wikipedia: Mongol khanate) | 1468 CE to 1635 CE | 46.7, 96.9 | 1495, 1550, 1610 |
| 12 | Q188712 | Empire of Japan (Wikipedia: Empire of Japan) | 1868 CE to 2015 CE | 45.1, 124.9 | 1905, 1980 |
| 13 | Q148 | Republic of China (Wikipedia: Republic of China (1912-1949)) | 1912 CE to 2026 CE | 32.5, 109.4 | 1940, 2000 |
| 14 | Q45813 | Huns (Wikipedia: Huns) | 106 CE to 468 CE | 48.9, 20.9 | 160, 285, 415 |
| 15 | Q131802 | Scythia (Wikipedia: Scythians) | 650 BCE to 224 BCE | 47.3, 43.3 | -585, -435, -290 |
| 16 | Q33296 | Mughal Empire (Wikipedia: Mughal Empire) | 1529 CE to 1858 CE | 28.9, 73.0 | 1580, 1695, 1810 |
| 17 | Q45670 | Kingdom of Portugal (Wikipedia: Kingdom of Portugal) | 1147 CE to 1910 CE | -11.0, 16.7 | 1260, 1530, 1795 |
| 18 | Q19951607 | French Africa (Wikipedia: French Africa) | 1846 CE to 1957 CE | 23.4, 1.0 | 1875, 1930 |
| 19 | Q8575586 | Umayyad Caliphate (Wikipedia: Umayyad Caliphate) | 656 CE to 756 CE | 33.6, 42.6 | 680, 730 |
| 20 | Q2431480 | Tibetan Empire (Wikipedia: Tibetan Empire) | 623 CE to 849 CE | 36.8, 87.0 | 655, 735, 815 |
