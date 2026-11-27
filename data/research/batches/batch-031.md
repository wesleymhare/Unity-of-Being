# Batch 031 of 035: polities that lasted 100+ years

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
| 1 | Q140446 | Zagwe dynasty (Wikipedia: Zagwe kingdom) | 947 CE to 1271 CE | 12.3, 39.0 | 995, 1110, 1220 |
| 2 | Q792 | Republic of El Salvador (Wikipedia: El Salvador) | 1840 CE to 2026 CE | 13.9, -89.2 | 1870, 1935, 2000 |
| 3 | Q235030 | Principality of Antioch (Wikipedia: Principality of Antioch) | 1099 CE to 1271 CE | 36.0, 36.5 | 1125, 1185, 1245 |
| 4 | Q13131807 | Kingdom of Morgannwg (Wikipedia: Kingdom of Morgannwg) | 540 CE to 1055 CE | 51.6, -3.4 | 615, 800, 980 |
| 5 | Q313136 | Dumnonia (Wikipedia: Dumnonia) | 602 CE to 709 CE | 50.8, -3.9 | 630, 680 |
| 6 | Q748595 | Qataban (Wikipedia: Qataban) | 350 BCE to 67 BCE | 15.2, 46.0 | -310, -210, -110 |
| 7 | Q122293 | House of Luxembourg (Wikipedia: House of Luxembourg) | 1260 CE to 1414 CE | 50.0, 5.6 | 1285, 1335, 1390 |
| 8 | Q676184 | Kingdom of Sussex (Wikipedia: Kingdom of Sussex) | 490 CE to 771 CE | 51.0, -1.0 | 530, 630, 730 |
| 9 | Q732738 | County of Maine (Wikipedia: Maine (province)) | 990 CE to 1110 CE | 48.0, -0.2 | 1020, 1080 |
| 10 | Q2650109 | Xu (Wikipedia: Xu (state)) | 750 BCE to 285 BCE | 34.7, 117.4 | -680, -520, -355 |
| 11 | Q770776 | Dutch Gold Coast (Wikipedia: Dutch Gold Coast) | 1653 CE to 1872 CE | 4.9, -2.1 | 1685, 1760, 1840 |
| 12 | Q227007 | Zhu (Wikipedia: Zhu (state)) | 750 BCE to 405 BCE | 35.3, 117.6 | -700, -580, -455 |
| 13 | Q2070440 | County of Nevers (Wikipedia: County of Nevers) | 1407 CE to 1520 CE | 47.5, 3.1 | 1435, 1490 |
| 14 | Q12491027 | Balinese Kingdom (Wikipedia: Bali Kingdom) | 1519 CE to 1686 CE | -8.7, 117.3 | 1545, 1600, 1660 |
| 15 | Q836894 | Patriarchate of Aquileia (Wikipedia: Patriarchate of Aquileia) | 1260 CE to 1449 CE | 46.2, 12.9 | 1290, 1355, 1420 |
| 16 | Q1709337 | Emirate of Nekor (Wikipedia: Emirate of Nekor) | 750 CE to 1027 CE | 35.0, -3.5 | 790, 890, 985 |
| 17 | Q762943 | County of Holland (Wikipedia: County of Holland) | 1260 CE to 1362 CE | 52.2, 4.6 | 1285, 1335 |
| 18 | Q12491027 | Early Balinese Kingdoms (Wikipedia: Bali Kingdom) | 922 CE to 1343 CE | -8.4, 115.1 | 985, 1130, 1285 |
| 19 | Q328818 | Kingdom of Kent (Wikipedia: Kingdom of Kent) | 490 CE to 762 CE | 51.2, 0.8 | 530, 625, 720 |
| 20 | Q2195101 | Principality of Guria (Wikipedia: Principality of Guria) | 1468 CE to 1829 CE | 41.8, 42.0 | 1520, 1650, 1775 |
