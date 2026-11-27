# Batch 016 of 035: polities that lasted 100+ years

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
| 1 | Q620765 | Lydia (Wikipedia: Lydia) | 700 BCE to 541 BCE | 39.0, 30.7 | -675, -620, -565 |
| 2 | Q156173 | Kingdom of Numidia (Wikipedia: Jugurtha) | 197 BCE to 47 BCE | 35.7, 3.6 | -175, -120, -70 |
| 3 | Q1297894 | County of Ribagorza (Wikipedia: County of Ribagorza) | 866 CE to 1084 CE | 42.0, -4.6 | 900, 975, 1050 |
| 4 | Q662410 | Twenty-sixth Dynasty of Egypt (Wikipedia: Twenty-sixth Dynasty of Egypt) | 615 BCE to 501 BCE | 26.6, 31.1 | -585, -530 |
| 5 | Q111471 | Dál Riata (Wikipedia: Dál Riata) | 540 CE to 899 CE | 57.1, -4.8 | 595, 720, 845 |
| 6 | Q13048507 | Bavarians (Wikipedia: Bavarians) | 540 CE to 787 CE | 47.6, 11.2 | 575, 665, 750 |
| 7 | Q1317991 | Đại Việt (Wikipedia: Mạc dynasty) | 1529 CE to 1833 CE | 21.3, 105.9 | 1575, 1680, 1785 |
| 8 | Q7135130 | Paramara Dynasty (Wikipedia: Paramara dynasty) | 980 CE to 1235 CE | 24.2, 76.3 | 1020, 1110, 1195 |
| 9 | Q5261548 | Qasimids (Wikipedia: Rassid dynasty) | 1636 CE to 1802 CE | 15.5, 45.2 | 1660, 1720, 1775 |
| 10 | Q382593 | New Netherland (Wikipedia: New Netherland) | 1622 CE to 1802 CE | -6.2, -37.5 | 1650, 1710, 1775 |
| 11 | Q321371 | Cimmerian Bosporus (Wikipedia: Bosporan Kingdom) | 404 BCE to 372 CE | 46.6, 38.9 | -290, -15, 255 |
| 12 | Q207017 | Ziyadid dynasty (Wikipedia: Ziyadid dynasty) | 866 CE to 1138 CE | 14.5, 44.6 | 905, 1000, 1095 |
| 13 | Q187979 | Early Dynastic Period of Egypt (Wikipedia: Early Dynastic Period (Egypt)) | 3000 BCE to 2501 BCE | 30.4, 31.2 | -2925, -2750, -2575 |
| 14 | Q914898 | Kingdom of Khotan (Wikipedia: Kingdom of Khotan) | 888 CE to 1009 CE | 39.9, 78.5 | 920, 980 |
| 15 | Q2577303 | Kingdom of Sardinia (Wikipedia: Kingdom of Sardinia (1720-1861)) | 1721 CE to 1861 CE | 43.8, 11.3 | 1755, 1825 |
| 16 | Q17161 | Etruscans (Wikipedia: Etruscan civilization) | 750 BCE to 265 BCE | 43.8, 11.1 | -675, -510, -340 |
| 17 | Q307697 | Zayyanid dynasty (Wikipedia: Zayyanid dynasty) | 1236 CE to 1555 CE | 35.6, 3.5 | 1285, 1395, 1505 |
| 18 | Q4807130 | Dutch Cape Colony (Wikipedia: Dutch Cape Coast) | 1653 CE to 1805 CE | -32.9, 19.9 | 1675, 1730, 1780 |
| 19 | Q2662372 | Principality of Minsk (Wikipedia: Principality of Minsk) | 1111 CE to 1313 CE | 54.9, 28.9 | 1140, 1210, 1285 |
| 20 | Q16933165 | Duchy of Sandomierz (Wikipedia: Duchy of Sandomierz) | 1139 CE to 1304 CE | 50.8, 21.0 | 1165, 1220, 1280 |
