# Batch 001 review — 26 November 2026

Status: saved as a proposal; NOT merged into polity-stats.json.

Importer dry run: 174 accepted fields, 0 rejected. This validates structure, broad bounds and map
coverage, not historical accuracy. 20/20 polities, 60 snapshots, population 60, troops 57,
technology 57, wealth 0; 54 low-confidence and 6 medium-confidence snapshots.

Issues requiring revision:
- All 60 wealth figures are null. Null is honest where no estimate can be supported, but this leaves
  the whole wealth research objective unfinished. Request a separate evidenced estimation pass.
- Golden Horde at 1635: inconsistent historical identity/date (the Great Horde ended in 1502).
  Our generated request includes that date because the map record runs to 1695. This is an upstream
  map/prompt issue too: do not blame the return alone or silently relabel it as a successor.
- Moscow at 1510 describes streltsy, which were established in the mid-sixteenth century.
- Troops definitions mix permanent forces with levies, militia and conscripts. Review each affected
  snapshot rather than treating every total as standing troops. British snapshots mix empire-wide
  population with British regular army counts; explain territorial/service coverage consistently.
- Most citations are general Wikipedia titles, without a section/table or identifiable numeric
  derivation. The listed works have not all been checked and no blanket historical acceptance is implied.

Spot-check references:
- https://www.marines.mil/Portals/1/Publications/Mongolia%20Study_3.pdf?ver=2012-10-11-163251-830
  Library of Congress Mongolia country study, Historical Setting: destruction of the Golden Horde in 1502.
- https://academic.oup.com/isagsq/article/2/3/ksac032/6633707
  Exploring the Military Time (2022): Russian central standing army/streltsy in the 1550s.

Next: paste batch-001-repair.md, review the corrected full response, then use the established
importer to dry-run and merge only accepted material as AI-filled/unverified. No source map
boundaries or polity identities were changed in this review.
