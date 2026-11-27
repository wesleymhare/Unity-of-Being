# History eras, tech categories and timeline cards

## Owner decisions (27 November 2026)
Use tab 03 History in `../tpf GITHUB/lonesome-road.html` for Unity of Being's history divisions and
era information. Replace the former Stone/Bronze/Iron/Steel/Gunpowder/Industrial/Nuclear tech-era
categories with this scheme. Owner-added intervals: **Roaring 20s, 1918-1928**, and **Era of optimism,
1995-2000**. Initially these had names/dates only. That placeholder-only rule is **superseded by the owner's
27 Nov follow-up** asking to fill their information. Authored supplements with source links now live
in `data/history-era-additions.json`; they are distinct from the verbatim TPF content. Keep the
owner's dates and labels. Do not silently change the source's editorial chronology.

## Source and import
`node data/import-history-eras.mjs` (`npm run data:history`) reads the source HTML, parses the History
script with the installed Rolldown AST parser, and accepts only static literal data. It NEVER executes
the page's scripts. It copies HS_STAGES, HS_ENV, HS_EVX, HS_IM, HS_PAST and the relevant HS_STR/HS_UR
overrides. Data is `src/data/history-eras.json`, including source SHA-256 and original stage indexes.
The TPF original is read only for this task. Do not hand-edit the generated JSON; change the owner's
source, or the explicit owner-addition/boundary table in the importer, then regenerate.

**Owner correction (27 Nov):** keep the original chronology bar at its existing size, with small RED
carets directly ON the bar. The earlier stacked marker rows/expanded footer are superseded. Keep the
original Year label and map/legend offsets. Every marker stays on a single row; close markers choose
the nearest actual boundary on pointer click, and remain individually keyboard-focusable.

**Exact HTML request (27 Nov):** opening a caret now uses an iframe containing the byte-for-byte
original `lonesome-road.html`, copied by `data/copy-history-page.mjs` into
`public/reference/lonesome-road/`, with its original local CSS, scripts, fonts and OFL licence files.
Hashes of all 190 copied files are in that folder's import.json. The original TPF source is unchanged.
`npm run data:history` refreshes both metadata and the exact page copy. The old recreated-card renderer
is superseded. The parent calls the original page's oiGo/hsGo functions to open tab 03 and the selected
stage. Only the two owner additions are injected into the frame's in-memory stage list, with associated
index maps shifted; their new names/dates are rendered by the original page's code. The source file on
disk is never patched. The original scripts execute inside the iframe when the owner opens it.
Unrelated TPF destination pages referenced by links are not bundled as a second full website.

Date boundaries come from the source's written calendar ranges, not its approximate `ya` drawing
anchors. A shared boundary year belongs to the newer era. The labels displayed on the source cards
are `p || n`; its narrative/alias, written date range, struggles, environmental line, completed measures,
intermediate events and main event list are retained. Source caveats about unsourced/rounded measures
remain in the cards. The popup now preserves the complete original page markup and native History rendering, including present-day dashboards; unrelated link destinations are outside this copy.
Hypothetical future forks are not historical markers. Earlier human eras can be browsed in the cards;
the polity map's range stays 3400 BCE-2026 CE. Copper age is therefore a partial era at its left edge.
1946 remains explicitly **Between eras**; the owner has not filled that source gap.

## One scheme in the map and research
`src/history-eras.ts` is the shared browser/simulation lookup and marker layout. Python's research
schema reads the same JSON. `src/era-timeline.ts/css` creates small red downward carets at actual boundary positions directly over the slider; the original footer/map offsets remain unchanged. The popup is a modal with an original-page iframe, outer Close and Escape support, and the original page's own era navigation, source links and text. Opening it stops historical year playback and suspends conquest;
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
  single-row marker positions at 280/390/768/1440 px, byte-identical copied HTML/supporting assets, all 148 migrations and Python/JS parity.
- `python data/research/test_workflow.py`: 10 checks including new categories and legacy replies.
- `node data/test-map-conquest.mjs`, `node data/test-game.mjs`: stat integration and simulation checks.
- TypeScript and Vite production build pass.
Not visually/browser-tested in this chronology session: native dialog focus, rendered caret alignment, the compact bar on phones, and source-card appearance. No desktop control or original source-page edits. The owner subsequently authorised commits and main pushes for GitHub Pages; deployment evidence is recorded in PROGRESS.md. Next: inspect the live slider, click crowded modern markers and confirm cards, then inspect Tech era rows and the 1946 unassigned interval. Research queue still continues at batch 004.

## Larger caret adjustment (27 Nov 2026)
Owner asked for larger red carets and explicitly allowed them to overlap the chronology line.
Use an 18-by-12 px CSS triangle (not a font-dependent tiny glyph), centred on the line, inside a
24-by-28 px button extending above/below the existing 20 px track overlay. Keep the original footer
height, year controls and map area. Original HTML popup and nearest-boundary click logic are unchanged.
Production build passes. Publishing is authorised by the owner's preceding push request.

## Popup-only trimming (27 Nov 2026)
Owner asked to remove the copied page's numbered Engine/Channels/History navigation, the
"We've got a whole lotta history" heading, and the long entropy/order-of-magnitude explanation.
Inject view-only CSS into the iframe: hide `.oi-tabs`, `#hs2-title`, `#hs2-cnote`. Do not delete these
nodes: the original source scripts update them on every era change. Keeping them hidden preserves
native previous/next rendering. The archived HTML remains byte-for-byte identical; the original TPF
page is unchanged. Other era information and its original styling remain visible. Build/type check pass.

## Filled eras, future removal and direct year entry (27 Nov 2026)
Owner asked to remove the last three grey future eras from the popup and fill Roaring 20s and Era of
optimism. `data/history-era-additions.json` holds original sourced summaries, struggle text,
environmental captions and dated event lists. The importer includes them in shared metadata; the
native copied page renders them after insertion. No invented completed-measure percentages are added.
Source links are displayed on the events. Regenerate with `node data/import-history-eras.mjs`.

`src/era-page.ts` prepares the iframe data: removes trailing speculative fork stages, keeps historical
side-array entries even where that source array has no future entries, inserts the owner eras and
shifts index maps, then recalculates HS_NOW. This is tested for repeated preparation and aligned
historical measures. It never edits the original HTML file or removes genuine historical stages.

**Spacing correction:** owner explicitly declined spreading carets unless they still match the years.
Keep native linear year mapping and exact boundary x coordinates; no era-equal or non-linear spacing.
Some recent markers remain close together. Their nearest-boundary click logic and keyboard focus stay.

`src/year-entry.ts` adds a field centred over the gap between -1 and +1 and makes the yellow year a
button that opens an inline editor. Enter or blur commits; Escape restores the current year. Both
use `parseYearInput` from history-eras.ts: signed integers or BC/BCE/CE/AD suffixes, commas allowed,
3400 BCE-2026 CE only, no year zero. Invalid input stays editable with a validation message. Typing
commits through the existing setYear, stops timeline playback and updates the hash. The normal slider
and step controls stay in sync. No footer expansion; the centre field fits the existing controls row.

Checks: TypeScript, build, history tests (filled content, future removal, indexes, linear coordinates,
typed date formats/bounds) and conquest data tests pass. Source links used for the new summaries:
Imperial War Museums, US National Archives, Federal Reserve/FDIC, WTO, CERN, ECB and the Financial
Crisis Inquiry Commission, linked directly in the event data. Historical narrative is original prose;
struggle labels/interpretations are authored framing, not measured game statistics. Browser visual
verification remains pending; the latest push/deployment evidence is in PROGRESS.md.
