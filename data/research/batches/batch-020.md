# Batch 020 of 035: polities that lasted 100+ years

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
| 1 | Q2039087 | Chandela Kingdom (Wikipedia: Chandelas of Jejakabhukti) | 960 CE to 1313 CE | 24.8, 80.2 | 1015, 1135, 1260 |
| 2 | Q842 | Sultanate of Oman (Wikipedia: Oman) | 1744 CE to 1899 CE | 22.1, 58.5 | 1765, 1820, 1875 |
| 3 | Q174306 | Republic of Genoa (Wikipedia: Republic of Genoa) | 1010 CE to 1795 CE | 42.1, 9.0 | 1130, 1400, 1675 |
| 4 | Q190165 | Kingdom of Luang Phrabang (Wikipedia: Luang Prabang) | 1709 CE to 1894 CE | 21.0, 103.2 | 1735, 1800, 1865 |
| 5 | Q157070 | County of Flanders (Wikipedia: County of Flanders) | 990 CE to 1384 CE | 50.1, 2.7 | 1050, 1185, 1325 |
| 6 | Q1884830 | Mahdids (Wikipedia: Mahdids) | 1169 CE to 1506 CE | 23.0, 57.5 | 1220, 1340, 1455 |
| 7 | Q41642 | Phoenicia (Wikipedia: Phoenicia) | 1150 BCE to 501 BCE | 33.6, 35.7 | -1055, -825, -600 |
| 8 | Q588672 | Hammadid Dynasty (Wikipedia: Hammadid dynasty) | 1018 CE to 1151 CE | 35.7, 3.5 | 1050, 1120 |
| 9 | Q421372 | Mahan (Wikipedia: Mahan) | 91 BCE to 346 CE | 36.2, 127.2 | -25, 130, 280 |
| 10 | Q2162698 | Duchy of Bohemia (Wikipedia: Duchy of Bohemia) | 896 CE to 1002 CE | 50.0, 17.0 | 920, 975 |
| 11 | Q260437 | Atropatene (Wikipedia: Atropatene) | 307 BCE to 165 BCE | 37.0, 47.0 | -270, -200 |
| 12 | Q680472 | Principality of Volhynia (Wikipedia: Principality of Volhynia) | 1056 CE to 1201 CE | 52.6, 24.0 | 1090, 1165 |
| 13 | Q13590051 | Burgundians (Wikipedia: Burgundians) | 224 CE to 346 CE | 52.2, 17.5 | 255, 315 |
| 14 | Q13590051 | Burgundians (Wikipedia: Burgundians) | 407 CE to 533 CE | 46.0, 5.5 | 438, 500 |
| 15 | Q1147823 | Gahadavala Dynasty (Wikipedia: Gahadavala dynasty) | 1085 CE to 1201 CE | 26.4, 82.1 | 1115, 1170 |
| 16 | Q136884 | Lazica (Wikipedia: Lazica) | 63 BCE to 545 CE | 42.5, 42.1 | 30, 240, 455 |
| 17 | Q858841 | Kingdom of Croatia (Wikipedia: Kingdom of Croatia (925–1102)) | 926 CE to 1098 CE | 45.0, 16.5 | 950, 1010, 1070 |
| 18 | Q320930 | Wei (Wikipedia: Wei (state)) | 404 BCE to 204 BCE | 38.4, 115.6 | -375, -305, -235 |
| 19 | Q10800789 | Lê Dynasty (Wikipedia: Lê dynasty) | 1429 CE to 1571 CE | 21.3, 105.9 | 1465, 1535 |
| 20 | Q156199 | Electorate of Saxony (Wikipedia: Electorate of Saxony) | 1363 CE to 1699 CE | 51.4, 13.8 | 1415, 1530, 1650 |
