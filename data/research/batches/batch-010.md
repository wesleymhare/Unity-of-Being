# Batch 010 of 035: polities that lasted 100+ years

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
| 1 | Q205662 | Tokugawa Shogunate (Wikipedia: Tokugawa shogunate) | 1600 CE to 1869 CE | 36.7, 139.4 | 1640, 1735, 1830 |
| 2 | Q577867 | Kingdom of Poland (Wikipedia: Kingdom of Poland) | 962 CE to 1138 CE | 51.2, 17.5 | 990, 1050, 1110 |
| 3 | Q28405 | Joseon (Wikipedia: Joseon) | 1395 CE to 1897 CE | 36.5, 127.9 | 1470, 1645, 1820 |
| 4 | Q189545 | Zengid dynasty (Wikipedia: Zengid dynasty) | 1139 CE to 1259 CE | 26.8, 31.0 | 1170, 1230 |
| 5 | Q48189 | Teutonic Order (Wikipedia: Teutonic Order) | 1236 CE to 1525 CE | 55.9, 22.5 | 1280, 1380, 1480 |
| 6 | Q14624218 | Western Chalukya Empire (Wikipedia: Western Chalukya Empire) | 980 CE to 1187 CE | 18.7, 76.6 | 1010, 1085, 1155 |
| 7 | Q2345840 | Sumerian City-States (Wikipedia: History of Sumer) | 3400 BCE to 2251 BCE | 31.7, 46.6 | -3230, -2825, -2425 |
| 8 | Q466803 | Late Pallava Empire (Wikipedia: Pallava dynasty) | 283 CE to 805 CE | 11.3, 77.9 | 360, 545, 725 |
| 9 | Q1045322 | Nanzhao (Wikipedia: Nanzhao) | 741 CE to 910 CE | 24.8, 104.2 | 765, 825, 885 |
| 10 | Q1483495 | Principality of Smolensk (Wikipedia: Principality of Smolensk) | 1056 CE to 1406 CE | 55.2, 33.0 | 1110, 1230, 1355 |
| 11 | Q160440 | Crimean Khanate (Wikipedia: Crimean Khanate) | 1450 CE to 1782 CE | 47.7, 34.2 | 1500, 1615, 1730 |
| 12 | Q449639 | Alodia (Wikipedia: Alodia) | 347 CE to 1506 CE | 16.8, 33.0 | 520, 925, 1330 |
| 13 | Q4461035 | Akkadian Empire (Wikipedia: Akkadian Empire) | 2300 BCE to 2101 BCE | 34.9, 43.0 | -2270, -2200, -2130 |
| 14 | Q654380 | Turk Shahis (Wikipedia: Kabul Shahi) | 561 CE to 874 CE | 33.5, 67.5 | 610, 720, 825 |
| 15 | Q867782 | Funan (Wikipedia: Funan) | 51 CE to 640 CE | 11.6, 105.6 | 140, 345, 550 |
| 16 | Q27306 | Kingdom of Prussia (Wikipedia: Kingdom of Prussia) | 1702 CE to 1863 CE | 52.6, 17.4 | 1725, 1780, 1840 |
| 17 | Q215643 | Indo-Greeks (Wikipedia: Indo-Greek Kingdom) | 126 BCE to 13 CE | 31.5, 71.5 | -90, -20 |
| 18 | Q193292 | Heian Japan (Wikipedia: Heian period) | 793 CE to 1187 CE | 36.7, 139.4 | 850, 990, 1130 |
| 19 | Q651377 | Shunga Empire (Wikipedia: Shunga Empire) | 170 BCE to 67 BCE | 24.4, 82.9 | -145, -95 |
| 20 | Q696241 | Khanate of Kokand (Wikipedia: Khanate of Kokand) | 1709 CE to 1876 CE | 42.0, 70.6 | 1735, 1790, 1850 |
