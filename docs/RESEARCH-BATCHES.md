# Research batches: current method (27 Nov 2026, v3)

The owner pastes ONE Markdown packet per reply. `PROGRESS.md` records the current next packet.
The assistant handles validation, source spot-checks and exclusions locally. Do not reflexively send
partial research back for another pass: reasonable, explained gaps remain labelled game estimates.
No prompt can guarantee historical correctness; a format pass is never historical approval.

## Actual sourced troop fill (30 Nov 2026)
434 WDI/IISS troop observations are now accepted (131 postwar, 133 optimism, 170 digital-era). This supersedes the earlier status that no values had been entered. The new source stager `python data/research/collect-troops.py` uses preserved API/license snapshots, stages only missing numeric totals, and writes immutable original replies. `--history` uses the 1985–2000 snapshot and selects the nearest available year to each era midpoint. Without it, the latest 2016–2025 observation is selected (2020 in this release). ISO3 is joined through Natural Earth country IDs and checked against actual map years; aggregates/unmatched identities are excluded. Five documented zeros remain known values. The metadata explicitly licenses this indicator CC BY 4.0 and identifies IISS.

Dry-run then receive the explicit `*-source-troops.json` and `*-source-troops-history.json` paths through receive.py. This was completed for era-213–646. Both source audits are excluded from full-era completion, keeping other missing fields visible. Troop-year/source metadata preserves pre-existing output anchors. Data verification matched every accepted total/year to its source audit and confirmed all previous fields/places were unchanged. Dataset details/caveats: DATA-SOURCES.md, Actual troop fills. Coverage inventory has been regenerated. No city generator, terrain/border rebuild or UI change is part of this procedure.

## Total-only troop migration (30 Nov 2026, local/uncommitted)
The current figure prompt is contract **v4**; newly generated era manifests/prompts are **v5**. Both accept one numeric `troops` total or null; sources describe actual coverage/date and never need a service-status label or branch breakdown. Explicit zero is valid, missing is not zero. Counts over the scoped population or the broad 100,000,000-person input guard are held; this is an input sanity limit, not a historical estimate. Boolean, negative, infinite and typed-map values are held. Dated garrison totals are also untyped; incoming legacy type metadata is not promoted into a new classification. Original replies are unchanged. Existing typed store/rate data has read-only bake compatibility; new totals leave branch arrays empty.

Era slots save numeric `troops`, `troops_year`, `troops_src`, `troops_method`, `troops_scope`, `troops_conf`. A troop-only partial reply fills a missing troop value while retaining all previous slot values and metadata, including a different wealth anchor year. A repeat/new replacement is held for review. Other new fields with a conflicting existing reference year are held rather than silently redated. The bake stores `troopsTotal` plus an allocation rate based on its own source-year population; no separate researched population is required. Reference-year troop sums conserve the total; garrison over-allocation remains flagged. Figure entries retain the legacy `army` key and a receiver `troop_total` provenance flag; the profile data adapter carries it through to the existing Troops row, preserving AI/unverified markings. This is a data-binding change, not a visual redesign.

`python data/research/make-batches.py --refresh-prompts` updates **pending** figure packets only: batch-004–035 (32 packets). Received batch-001–003 and every original reply/receipt are preserved. Paused rates-001/002 wording was refreshed using `rate_packets` after checking manifests match; rates remain paused. There were no pending manual era packets to rewrite; original source-only era packets remain archival. Future `era_packets` output includes version 5 and cannot import city/region/control or unapproved production/luxury records. Future prompts ask only allowed totals, garrisons, influence and supported food-condition notes. Do not paste the superseded pilot.

Regression checks cover numeric totals and zero, scope/date/source requirements, protected existing values, differing troop/wealth reference dates, garrison floors, conserved tile sums and no invented force types. Proposed production/luxury/food units are in FILL-VALUES.md and await owner approval. No numerical research observations were added during this migration.

## Owner rule: era-sized research (reaffirmed 29 Nov 2026)
Latest owner definitions are at the top of FILL-VALUES.md: one troop total, no type or standing/nonstanding classification; commercial reuse mandatory; geographic-area control and happiness deferred. Current figure/era contracts are v4/v5; legacy archival inputs are preserved. Never mislabel source data to satisfy an obsolete contract.
One research record per polity × history era, not one per year. Gather a representative set of totals, sources and places for that slot; preserve source dates/periods and territorial scope without requiring annual observations. Reuse one dataset/source across many slots and derive tile allocations automatically. Slider-year calculations may use existing grids and borders, but must not be presented as independently researched annual facts. Exceptional additional detail is optional, not the default completion criterion. Do not turn incomplete yearly series into thousands of new research tasks. This reaffirms docs/TILES.md's original one-slot plan and supersedes contrary implications in the 29 Nov scale-up wording.

The receiver still uses a slot reference year for arithmetic and placement. That is an implementation anchor, not a demand to source every year in the era. Keep evidence dates distinct in methods/source_refs; do not silently relabel an observation from another year. No schema/importer changes were made by this clarification.

## Reviewed source-only city/capital imports (29 Nov 2026)
Six automatic source packets era-012–017 were staged with `data/research/collect-city-expansion.py` and received as explicit `*-source-city.json` reply paths. Four city observations plus six current capital influence flags were accepted. These are completed automatic receipts, not six owner paste tasks. Original replies are immutable; claim IDs/revisions/source snapshot hash, held population reasons and scope are in `city-expansion-source-audit.json`. No national totals, tiers or other quantities are inferred. The era queue excludes audited partial source imports in both capital-source-audit.json and city-expansion-source-audit.json from its completed full-era set. City metadata/ownership and four-step spacing follow the single method in [TILES.md](TILES.md#city-additions-ownership-and-spacing-29-nov-2026).

## Bulk automatic source records (later 29 Nov 2026)
The owner asks to fill a larger batch locally. 195 source-only per-polity records (era-018–212, `*-source-bulk.json`) were staged and received automatically: 57 city observations, 175 current capital flags, 141 annual GDP anchors (134 mappable; seven flagged). No owner paste is needed for these. bulk-source-audit.json joins the other partial-import audits excluded from full-era completion by era_packets. Coverage inventory was regenerated and recognises the alternative total-output field, avoiding duplicate GDP/person requests for these slots. Actual manual gaps remain open. Receiver adds bounded `wealth_total_2011usd`, `wealth_from`, `wealth_to`, not an arbitrary gold figure; no population is imported with this anchor. Full method, dates/scopes, commercial licences, holds and original-paper citations are in [TILES.md](TILES.md#bulk-source-pass-and-annual-output-anchors-29-nov-2026). Preserve replies and source quantities; missing scope is a hold, never zero.

## Local coverage inventory (29 Nov 2026)
Run `python data/research/coverage.py` from the repo root. It imports the existing `alive_by_era` and `reference_year` methods without regenerating any packets. Outputs: [coverage report](RESEARCH-COVERAGE.md) and `data/research/coverage.json` (one row per polity-era, legacy source-date leads, missing tile-store fields, input fingerprints and workload scenarios). No download, ingestion, receipt change or source verification occurs. The input hashes identify the local snapshot, not the original upstream revision; downloaders use moving upstream URLs, so that historical revision is not recovered.

Worked run: 2,934 unique polity-era slots, 1,465 keyed polities, 16 populated of 19 defined eras; four non-group map records lack a Wikidata ID and are explicitly outside the keyed slot queue. Independently recomputed all polygon/era overlaps to check the slot set and checked input hashes. All 32 population snapshot files are present. Legacy sheet dates intersect 101 slots, but these are review leads, not 101 verified slots. Period-gold wealth cannot automatically become tile GDP; migrated calendar-tech labels are not independent research. There are no accepted tile-store values yet.

Packet sizing remains the existing one-polity/max-eight-era method. All keyed slots would require 1,468 detailed packets; area-only top-5/10/15-per-era scenarios produce 45/88/130. These are workload estimates, not historical great-power selections; area misses small influential states. A provisional first-pass budget of about 100–150 packets allows the middle/broader shortlist and existing classification/calibration overhead, excluding the independent old sheet queue and unbounded repairs. It does NOT promise every polity individually researched. Reuse datasets and review legacy evidence first; broad global fallback calibration remains held. Use the gap JSON to assemble focused packets after historical selection/scope review, preserving existing packet memberships. Do not auto-promote area candidates to great powers.

## Evidence calibration pilot (29 Nov 2026)

### Scaling after the pilot review (29 Nov 2026)
Source-coverage reply received 29 Nov; original `data/research/replies/source-coverage-001-original.txt`, review `source-coverage-001-review.md` beside it. It is review material, not receiver input. Source verification and England citation repair stay local; no additional broad overview packet is needed. Historical rate estimates remain paused. Existing numbered packets are preserved. Apply the era-sized research rule above to the scale-up plan below.

Implementation direction (planned, not yet built):
1. Inventory actual existing dataset coverage first. Reuse gridded population, dated city observations and income datasets. Check new source licences and access before integration. Dataset metadata should be reviewed once per version, rather than rediscovered for every polity.
2. Maintain original observations with source/version, actual year, territorial scope, definition, unit and provenance. A reviewed dataset can cover many records; model extractions need source spot-checks and anomaly-focused review. Keep raw replies unchanged.
3. Join evidence to changing polity polygons with explicit crosswalks/overlap weights; do not attach a modern-country total to an historical empire by name. Show approximation where the join cannot resolve geography.
4. Compute a baseline and researched overrides per polity-era slot from available grids/series. Apply supported polity totals, regional constraints and city floors without double counting; tile sums should reconcile with the corresponding polity scope. Regional shares still require implementation. Source dates and changing borders inform scope checks; do not require a separately researched value for each slider year. Derived intermediate-year views remain estimates. Extra event-specific observations are optional.
5. Queue research only for meaningful gaps/conflicts, grouped by region, period and statistic so citations and methods are reusable. Prioritize large effects, major discontinuities and frequently viewed states, then expand coverage. Prefer directly researched regional/city/army exceptions over dozens of unsupported tier multipliers.
6. Store direct/source-reconstructed, project-interpolated, project-allocated and fallback estimates distinctly. Avoid claiming a global accuracy percentage or calling a fine grid measured evidence. Unknown income/troops/tech can remain unknown, with explicitly identified game defaults if needed.
7. Future queue needs coverage, scope, unit and reconciliation reports. Structural acceptance remains separate from historical review. The existing receiver does not implement a general source registry, boundary crosswalk, evidence-state model or gap-driven queue; do not claim those are done.

This replaces the idea of deriving global tier calibration from the single England pilot; it does not supersede the owner's population-weighted allocation rule or authorise publishing/downloading restricted sources.
The first real `rates-001` reply passed all structural checks (27 rows) but is held in full after source/method review; see `data/research/replies/rates-001-review.md`. Pause further rate pastes while testing an evidence-first pilot. Existing packets and receipts are preserved.

Pilot packet: `data/research/pilots/england-1700.md`. Paste it into one browsing-capable ChatGPT or DeepSeek chat; return the original report here. It asks for dated, territorially defined population, income, military and city observations with exact source locators. It intentionally uses Markdown for review, not the receiver's JSON schema. Save its original response as a new `.txt` file under `data/research/replies/`; do not pass it to `receive.py`. Review source access, original units, territorial compatibility and calculations before mapping evidence into existing data contracts.

Success means traceable observations and explicit gaps, not all fields filled. Next, reconcile the pilot's scope with the actual map and inspect tile allocation. One pilot cannot establish worldwide tier rates; calibrating fallbacks requires multiple appropriate anchors. Keep assumptions separately identified. No fallback replacement, prompt regeneration or new allocation code has been implemented by this pilot note. Worked example/review will be recorded here after the reply arrives.

Pilot reply received 29 Nov: original `data/research/replies/england-1700-original.txt`; worked review `england-1700-review.md` beside it. London estimate and a legal army ceiling have corroboration, but no new map values ingested. Lessons: homepage URLs and snippets are leads until their exact tables can be checked; failure to retrieve a source is not proof the evidence does not exist. Check existing local datasets before asking a model to rebase or recreate them. Preserve competing estimates separately rather than calling them a published uncertainty range. Army ceilings, actual strength and mobilisation are different observations. City definitions need explicit coverage and overlap checks, not identical administrative boundaries. Finish citation/scope repairs locally rather than routinely asking the owner for another paste.

## Tech-era vocabulary update (27 Nov, v3)
The owner replaced the old material tags with tab 03 history-era categories. All numbered prompts
are refreshed in place. Python and the map share `src/data/history-eras.json`; the method, 148-entry
legacy archive, explicitly marked calendar migration and old-reply compatibility are described in
[HISTORY-ERAS.md](HISTORY-ERAS.md). Do not require the owner to repaste pending research just for
this vocabulary change. The existing v2 coverage/scope/null-reason contract below still applies.

## Packet generation
`python data/research/make-batches.py --refresh-prompts` upgrades the existing numbered queue in place.
All existing packet numbers/memberships are retained; only the 32 pending figure packets are upgraded. Received packets and original replies are preserved. Each packet has
a same-name JSON manifest of expected Wikidata-id/year pairs. A fresh full generation is still
`python data/research/make-batches.py --min-years 100 --size 20`; it rebuilds the queue, so do not run
it in the middle of an owner batch sequence merely to change wording.

V2 requires the model to check identity and territory BEFORE figures, distinguish map coverage from
historical existence, use the same territory for population/army/wealth, record one troop total with its
source coverage and date, research wealth with explicit conversion arithmetic, give per-field
references/methods, explain each null and self-correct in the SAME response. Estimates are welcome;
invented citations, conversions and precision are not. A reasoned null is a completed research attempt.
Known historical exclusions live in `schema.py`, with evidence: Golden Horde research after 1502 is
held out. The map's original dates are unchanged; other map identities still need checking.

## Receiving a reply
1. Save the original unchanged as `data/research/replies/batch-NNN.json` (use a numbered revision if
   that filename already exists). Never overwrite an earlier different reply.
2. Run `python data/research/ingest.py --dry-run --batch data/research/batches/batch-NNN.md data/research/replies/batch-NNN.json`.
   V2 preflight checks exact coverage, duplicates/substitutions, identity/scope, references/methods,
   one numeric troop total and per-field null reasons BEFORE writing anything. All files
   passed to one --batch invocation must individually be complete responses for that packet.
3. Review the response locally. Save individual held fields and reasons alongside it; keep all original
   data. Accept plausible estimates as AI-filled/unverified; do not silently certify them. Do not let
   unsupported conversions or a stated territory mismatch become historical facts. If a v2 contract
   error can be safely resolved locally, document it; do not manufacture missing evidence to pass.
4. For a full accepted v2 reply, remove `--dry-run` from that same command. For a reviewed subset,
   keep a `batch-NNN-reviewed.json` and explicit exclusions/review; use the importer without --batch,
   since nulls/exclusions intentionally differ from the full reply contract. Legacy v1 replies also
   use this explicit review path. The broad bounds/date checks still run. No automatic merge on failure.
5. Report accepted/held counts, remaining gaps and the next packet. Do not ask the owner to repeat
   already useful research simply because a field is genuinely unavailable.

The importer preserves full conversion notes (the old 120-character limit silently lost long notes),
per-field sources/methods, territorial scope and wealth basis. Existing curated entries are preserved;
AI results retain `by: ai`, source and confidence. No game-map rebake is needed for stats-only merges:
conquest reads the same researched figures as the polity sheet at runtime.

## Tile research packets (28 Nov 2026)
**Documented source-only imports (29 Nov):** `data/research/collect-capitals.py` stages ten extracted Wikidata P36 capital flags joined to Natural Earth coordinates using the existing era manifests and receiver. Source originals/audit and replies are preserved; `era-002`–`011` were processed automatically, not tasks for owner pasting. They contain no researched totals. `capital-source-audit.json` distinguishes these partial place imports: `era_packets` excludes them from its completed full-era set, so they cannot block later population/economy/troop research. The receiver retains its conservative AI-filled/unverified labels even for these source extractions. Worked commands: run collector once on preserved raw source files, then `python data/research/receive.py --dry-run data/research/replies/era-002-source-capital.json` and, after review, the same command without --dry-run (and likewise 003–011). Re-running the collector refuses to overwrite the audit or earlier replies. Source access/licences and temporal limits are in DATA-SOURCES.md; tile names have their own nonresearch generator documented in TILES.md.

`python data/research/tiles_research.py packets` writes any missing packet: `tile-batches/` (rates, powers,
tags) and, for named great powers, `era-batches/era-NNN`. Existing packets are never rewritten, so changing a
prompt affects only packets that do not exist yet; to reissue an unpasted one, delete its `.md` and `.json`.

`python data/research/receive.py` (or `Receive replies.cmd`) is the receiving step for every queue,
including `batch-NNN`, for which it runs the contract check in "Receiving a reply" and merges only a reply
that passes whole. Tile replies are kept item by item in `data/research/tile-research.json` (`by: "ai"`);
held items are printed and logged in `ingest-log.md`. `received.json` records which packets are done; a
corrected reply can be passed by file name (for example `replies/tags-002-b.json`). The app reads the baked
copy, `public/data/hex/research.json` ([TILES.md](TILES.md), "Research on tiles"), which the receiver rebuilds. Worked check: `data/research/test_tiles_research.py` (made-up replies).

Great-power era contract v3 (28 Nov, owner "fix that"; made before any v2 packet was generated): every place
has `lat`/`lng`; a region also lists the modern countries and first-level units it covers and gives its
population `shares` by year; a city gives `populations` by year; a garrison troop count has a year. The
checker holds a place without a location, and holds a number whose year is missing, 0 or outside the packet's
eras while keeping the place. Shares over 1 in a year are held for that year only. A later packet adds years
to the same city or region and never rewrites one. Control, capital, production, luxuries and influence take
optional `from`/`to`. No province boundary file is on this PC, so `units` are names not yet checked against a
map.

Contract v4 (28 Nov, owner chose 2011 dollars): rates and great-power packets ask wealth as
`gdp_per_person_2011usd`, GDP per person in 2011 international dollars; no gold conversion, revenue or
treasury. The two unanswered rates packets were reissued under the same names (earlier text is in commit
`7705f3c`); no v3 era packet existed. Polity-figure packets (`batches/`) are unchanged and still ask
`wealth_t_gold` for the polity sheet.

## Checks and worked example
`data\check.ps1` runs all research tests; `python data/research/test_workflow.py` runs ten regressions: explained nulls, missing/duplicate/
substituted years, mixed forces, reviewed historical date guard, long notes/metadata, invalid identities,
zero-year sampling and preserving queue numbers. These do NOT verify historical claims or arithmetic
in arbitrary prose.
Batch 001: first response saved, second response reviewed, 162 fields merged provisionally and 12
held individually; see `data/research/replies/batch-001-review-02.md` and `batch-001-exclusions.json`.
Original correction packet remains saved; future packets use v2. The current queue position is in PROGRESS.md; do not maintain a second queue here.

## Superseded v1 method (preserved)
The following was replaced by the v2 method above after the first response exposed weak prompt scope
and completion checks. Its old instruction to routinely re-ask rejected material is superseded.

# Researched figures from a chat model (batch workflow)

For the worldbuilding rows in `docs/POLITY-STATS.md` (population, wealth in gold, standing troops,
military tech). There is no API key and nothing runs by itself: the
owner pastes a Markdown file into a chat (DeepSeek, ChatGPT...) and pastes the reply back.

## Steps
1. **Open the next file** in `data/research/batches/` (`batch-001.md`, `batch-002.md`, ...). It holds the
   instructions and a table of about 20 polities with the years to answer for.
2. **Paste the whole file into the chat.** The model answers with one JSON array.
3. **Paste the reply to the assistant** (or save it as `data/research/replies/batch-001.json`).
4. **Check and merge:** `python data/research/ingest.py data/research/replies/batch-001.json`
   (`--dry-run` checks only). Python is at `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`.
5. Rejections and reasons are appended to `data/research/ingest-log.md`; re-ask those polities if wanted.

## What the checker rejects
Field by field (a bad field is dropped, the rest of the snapshot is kept):
- a year the map does not show for that polity (so the Roman Empire at 900 CE, or year 0);
- a source that is missing, shorter than 8 characters, or "general knowledge", "various", "n/a"...;
- a confidence other than high, medium or low (the whole snapshot is dropped);
- population under 100 or over 2.5 billion; troops over a quarter of the population, over 1.5 million before
  1700 or over 15 million after;
- a technology that is not on the list or too early for the year (Gunpowder before 900, Industrial before 1760...);
- wealth that is not a positive tonnage with a basis of GDP, revenue or treasury;
- an unknown Wikidata id.

Accepted values are written with `by: "ai"`, so the app shows them as unverified. They never replace a
curated entry. A figure that passes is plausible, not true: a check can catch nonsense, not a confident
and reasonable-looking wrong answer, so a sample of each batch is worth checking by hand against Wikipedia.

## Making batches
`python data/research/make-batches.py [--min-years 100] [--size 20]` rewrites `data/research/batches/`.
The map's records are time slices, and one Wikidata id can carry unrelated periods, so each polity is split
into continuous runs (a gap over 60 years starts a new run) and each run is asked about separately, for one
to three years the map really covers. Big, long-lived polities come first.

Counts (26 Nov 2026), runs of at least: 500 years 86 (5 files), 300 years 233 (12), 200 years 404 (21),
100 years 693 (35), 50 years 1,015 (51). The default is 100 years (35 files of 20).

Twenty per file is a guess at what fits in one reply; if replies get cut off, lower `--size`.
