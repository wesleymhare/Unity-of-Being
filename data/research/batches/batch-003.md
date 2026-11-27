# Batch 003 of 035: polities that lasted 100+ years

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
| 1 | Q202266 | Old Kingdom of Norway (Wikipedia: Norway) | 866 CE to 1401 CE | 62.0, 11.8 | 945, 1135, 1320 |
| 2 | Q1108445 | Rus' (Wikipedia: Rus) | 880 CE to 1240 CE | 54.9, 33.4 | 935, 1060, 1185 |
| 3 | Q62651 | Denmark-Norway (Wikipedia: Denmark-Norway) | 1526 CE to 1940 CE | 69.9, 24.4 | 1590, 1735, 1880 |
| 4 | Q155 | Brazilian Republic (Wikipedia: Brazil) | 1890 CE to 2026 CE | -12.2, -49.1 | 1925, 1990 |
| 5 | Q7462 | Northern Song (Wikipedia: Song dynasty) | 961 CE to 1278 CE | 31.5, 113.0 | 1010, 1120, 1230 |
| 6 | Q408 | Commonwealth of Australia (Wikipedia: Australia) | 1905 CE to 2026 CE | -23.1, 132.2 | 1935, 1995 |
| 7 | Q155361 | Rouran Khaganate (Wikipedia: Rouran Khaganate) | 402 CE to 554 CE | 45.0, 108.7 | 425, 480, 530 |
| 8 | Q1471995 | Qin (Wikipedia: Qin (state)) | 750 BCE to 219 BCE | 33.3, 111.8 | -670, -485, -300 |
| 9 | Q146246 | Kingdom of the Franks (Wikipedia: Francia) | 462 CE to 849 CE | 48.9, 7.4 | 520, 655, 790 |
| 10 | Q207162 | Kingdom of France (Wikipedia: Kingdom of France) | 990 CE to 1847 CE | 46.8, 2.3 | 1120, 1420, 1720 |
| 11 | Q201705 | Khmer Empire (Wikipedia: Khmer Empire) | 800 CE to 1867 CE | 13.8, 105.7 | 960, 1335, 1705 |
| 12 | Q187985 | Tibetans (Wikipedia: Tibetan people) | 850 CE to 1259 CE | 32.9, 88.8 | 910, 1055, 1200 |
| 13 | Q705904 | Seleucid Empire (Wikipedia: Seleucid dynasty) | 318 BCE to 64 BCE | 32.6, 59.8 | -280, -190, -100 |
| 14 | Q3708094 | Great Seljuk Empire (Wikipedia: Seljuk Empire) | 1040 CE to 1201 CE | 38.1, 61.8 | 1065, 1120, 1175 |
| 15 | Q215443 | Swedish Empire (Wikipedia: Swedish Empire) | 1612 CE to 1814 CE | 65.9, 18.6 | 1640, 1715, 1785 |
| 16 | Q484195 | Timurid Empire (Wikipedia: Timurid Empire) | 1375 CE to 1506 CE | 35.0, 63.1 | 1410, 1475 |
| 17 | Q1923401 | Dzungar Khanate (Wikipedia: Dzungar Khanate) | 1609 CE to 1756 CE | 42.3, 84.5 | 1618, 1720 |
| 18 | Q42534 | Indus Valley Civilization (Wikipedia: Indus Valley Civilisation) | 2700 BCE to 1701 BCE | 31.2, 72.9 | -2550, -2200, -1850 |
| 19 | Q12844800 | Ghaznavid Empire (Wikipedia: Ghaznavids) | 962 CE to 1191 CE | 32.9, 60.2 | 995, 1075, 1155 |
| 20 | Q7352 | Western Jin (Wikipedia: Jin dynasty (266-420)) | 265 CE to 425 CE | 29.6, 110.0 | 290, 345, 400 |
