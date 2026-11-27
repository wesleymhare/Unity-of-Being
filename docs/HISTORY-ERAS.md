# History eras, tech categories and timeline cards

## Owner decisions (27 November 2026)
Use tab 03 History in `../tpf GITHUB/lonesome-road.html` for Unity of Being's history divisions and
era information. Replace the former Stone/Bronze/Iron/Steel/Gunpowder/Industrial/Nuclear tech-era
categories with this scheme. Owner-added intervals: **Roaring 20s, 1918-1928**, and **Era of optimism,
1995-2000**. These two have names/dates but no supplied description; their cards say so. Do not invent
missing owner prose or silently change the source's editorial chronology.

## Source and import
`node data/import-history-eras.mjs` (`npm run data:history`) reads the source HTML, parses the History
script with the installed Rolldown AST parser, and accepts only static literal data. It NEVER executes
the page's scripts. It copies HS_STAGES, HS_ENV, HS_EVX, HS_IM, HS_PAST and the relevant HS_STR/HS_UR
overrides. Data is `src/data/history-eras.json`, including source SHA-256 and original stage indexes.
The TPF original is read only for this task. Do not hand-edit the generated JSON; change the owner's
source, or the explicit owner-addition/boundary table in the importer, then regenerate.

Date boundaries come from the source's written calendar ranges, not its approximate `ya` drawing
anchors. A shared boundary year belongs to the newer era. The labels displayed on the source cards
are `p || n`; its narrative/alias, written date range, struggles, environmental line, completed measures,
intermediate events and main event list are retained. Source caveats about unsourced/rounded measures
remain in the cards. The cards do not embed other TPF tabs or the present-day interactive dashboards.
Hypothetical future forks are not historical markers. Earlier human eras can be browsed in the cards;
the polity map's range stays 3400 BCE-2026 CE. Copper age is therefore a partial era at its left edge.
1946 remains explicitly **Between eras**; the owner has not filled that source gap.

## One scheme in the map and research
`src/history-eras.ts` is the shared browser/simulation lookup and marker layout. Python's research
schema reads the same JSON. `src/era-timeline.ts/css` creates downward carets at actual boundary
positions; close markers get different rows, keeping their true x coordinate. Footer/map offsets grow
with row count. The era card is a modal with keyboard focus, Escape/Close, previous/next browsing,
source links and original text. Opening it stops historical year playback and suspends conquest;
closing it preserves the conquest's explicit pause state. Era buttons remain available during a game.

The sheet now labels the field **Tech era**; the storage key stays `tech` for compatibility. Conquest
uses the same names. Future prompts request one supported local technological/institutional era
classification, with its evidence; an earlier era can persist, but a future one cannot be used before
its start date. Calendar estimates are NOT independently researched local capability assessments.
Strength coefficients remain game mechanics in the importer's explicit table, not historical facts.
They retain the previous broad .7-2 range; source-era names themselves do not measure combat power.

## Existing research and pending replies
`python data/research/migrate-tech-eras.py` replaced 148 saved old-category entries by a calendar-based
estimate, marked low confidence and `classification: calendar-era-migration`. Original full technology
entries were preserved in `data/research/legacy-tech-before-history-eras-2026-11-27.json`; each migrated
entry also retains legacyTech/legacySource/legacyMethod/legacyBy. Population, troops and wealth are
unchanged. The sheet explicitly says when an era was estimated from a snapshot date.
Do not present that migration as DeepSeek having researched the new classification.

All 35 numbered research packets were refreshed in place to v3; queue membership and prior raw
replies are unchanged. `schema.py` reads the generated vocabulary. The importer still accepts an
old-format pending reply: it preserves its material tags and marks the date-based conversion explicitly,
so the owner does not need to redo a pasted packet solely because the vocabulary changed.

## Verification and exact next step
- `node data/test-history-eras.mjs`: source hash, 19 eras, boundary/gap handling, both owner additions,
  non-overlapping marker hit areas at 280/390/768/1440 px, all 148 migrations and Python/JS parity.
- `python data/research/test_workflow.py`: 10 checks including new categories and legacy replies.
- `node data/test-map-conquest.mjs`, `node data/test-game.mjs`: stat integration and simulation checks.
- TypeScript and Vite production build pass.
Not visually/browser-tested: native dialog focus, rendered caret alignment, the expanded footer on
phones, and source-card appearance. No desktop control, Git, commit, push, publication or source-page
edits. Next: inspect the local map's slider, click crowded modern markers and confirm cards, then inspect
Tech era rows and the 1946 unassigned interval. Research queue still continues at batch 004.
