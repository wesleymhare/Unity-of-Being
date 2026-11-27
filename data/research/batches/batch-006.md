# Batch 006 of 035: polities that lasted 100+ years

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
| 1 | Q128904 | Elam (Wikipedia: Elam) | 2200 BCE to 601 BCE | 31.4, 47.8 | -1960, -1400, -840 |
| 2 | Q837187 | Hamdanid Emirates (Wikipedia: Hamdanid dynasty) | 936 CE to 1259 CE | 28.7, 65.1 | 985, 1100, 1210 |
| 3 | Q179876 | Kingdom of England (Wikipedia: Kingdom of England) | 1210 CE to 1708 CE | 52.7, -1.6 | 1285, 1460, 1635 |
| 4 | Q5062192 | Centralist Mexico (Wikipedia: Centralist Republic of Mexico) | 1836 CE to 2015 CE | 23.4, -101.7 | 1868, 1925, 1990 |
| 5 | Q5257 | Satavahana Dynasty (Wikipedia: Satavahana dynasty) | 225 BCE to 223 CE | 20.2, 77.4 | -160, 1, 155 |
| 6 | Q184536 | Mali Empire (Wikipedia: Mali Empire) | 1236 CE to 1611 CE | 13.5, -10.1 | 1290, 1425, 1555 |
| 7 | Q849967 | Brythons (Wikipedia: Celtic Britons) | 439 CE to 1235 CE | 52.6, -1.6 | 560, 835, 1115 |
| 8 | Q34 | Kingdom of Sweden (Wikipedia: Sweden) | 1502 CE to 1611 CE | 66.0, 18.7 | 1530, 1585 |
| 9 | Q504759 | Chu (Wikipedia: Chu (state)) | 750 BCE to 224 BCE | 32.4, 118.0 | -670, -485, -305 |
| 10 | Q5066 | Great Jin (Wikipedia: Jin dynasty (1115-1234)) | 1126 CE to 1235 CE | 43.6, 126.1 | 1155, 1210 |
| 11 | Q139377 | Kingdom of Axum (Wikipedia: Kingdom of Aksum) | 50 BCE to 946 CE | 14.5, 44.6 | 100, 450, 795 |
| 12 | Q23039102 | First Toungoo Empire (Wikipedia: First Toungoo Empire) | 1502 CE to 1756 CE | 17.2, 101.1 | 1540, 1630, 1720 |
| 13 | Q750 | Bolivia (Wikipedia: Bolivia) | 1825 CE to 2026 CE | -17.5, -64.5 | 1855, 1925, 1995 |
| 14 | Q298 | Republic of Chile (Wikipedia: Chile) | 1812 CE to 2026 CE | -53.7, -70.2 | 1845, 1920, 1995 |
| 15 | Q83546 | Principality of Rostov-Suzdal (Wikipedia: Vladimir-Suzdal) | 1056 CE to 1486 CE | 58.1, 38.8 | 1120, 1294, 1420 |
| 16 | Q1968654 | Han (Wikipedia: Han (state)) | 404 BCE to 203 BCE | 32.4, 107.9 | -375, -305, -235 |
| 17 | Q2086608 | Western Satraps (Wikipedia: Western Satraps) | 43 CE to 409 CE | 25.7, 72.4 | 100, 225, 355 |
| 18 | Q2429397 | Carthage (Wikipedia: Ancient Carthage) | 650 BCE to 145 BCE | 39.1, -2.4 | -575, -400, -220 |
| 19 | Q46370 | West Franks (Wikipedia: West Francia) | 850 CE to 989 CE | 49.2, 7.6 | 885, 955 |
| 20 | Q126936 | Visigothic Kingdom (Wikipedia: Visigothic Kingdom) | 426 CE to 723 CE | 39.6, -3.9 | 470, 575, 680 |
