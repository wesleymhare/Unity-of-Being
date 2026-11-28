# Research batches: current method (27 Nov 2026, v3)

The owner pastes ONE Markdown packet per reply. `PROGRESS.md` records the current next packet.
The assistant handles validation, source spot-checks and exclusions locally. Do not reflexively send
partial research back for another pass: reasonable, explained gaps remain labelled game estimates.
No prompt can guarantee historical correctness; a format pass is never historical approval.

## Tech-era vocabulary update (27 Nov, v3)
The owner replaced the old material tags with tab 03 history-era categories. All numbered prompts
are refreshed in place. Python and the map share `src/data/history-eras.json`; the method, 148-entry
legacy archive, explicitly marked calendar migration and old-reply compatibility are described in
[HISTORY-ERAS.md](HISTORY-ERAS.md). Do not require the owner to repaste pending research just for
this vocabulary change. The existing v2 coverage/scope/null-reason contract below still applies.

## Packet generation
`python data/research/make-batches.py --refresh-prompts` upgrades the existing numbered queue in place.
All 35 existing packet numbers/memberships are retained; no replies are overwritten. Each packet has
a same-name JSON manifest of expected Wikidata-id/year pairs. A fresh full generation is still
`python data/research/make-batches.py --min-years 100 --size 20`; it rebuilds the queue, so do not run
it in the middle of an owner batch sequence merely to change wording.

V2 requires the model to check identity and territory BEFORE figures, distinguish map coverage from
historical existence, use the same territory for population/army/wealth, separate standing personnel
from levies/mobilisation, research every wealth field with period conversion arithmetic, give per-field
references/methods, explain each null and self-correct in the SAME response. Estimates are welcome;
invented citations, conversions and precision are not. A reasoned null is a completed research attempt.
Known historical exclusions live in `schema.py`, with evidence: Golden Horde research after 1502 is
held out. The map's original dates are unchanged; other map identities still need checking.

## Receiving a reply
1. Save the original unchanged as `data/research/replies/batch-NNN.json` (use a numbered revision if
   that filename already exists). Never overwrite an earlier different reply.
2. Run `python data/research/ingest.py --dry-run --batch data/research/batches/batch-NNN.md data/research/replies/batch-NNN.json`.
   V2 preflight checks exact coverage, duplicates/substitutions, identity/scope, references/methods,
   standing-force classification and per-field null reasons BEFORE writing anything. All files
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
`python data/research/tiles_research.py packets` writes any missing packet: `tile-batches/` (rates, powers,
tags) and, for named great powers, `era-batches/era-NNN`. Existing packets are never rewritten, so changing a
prompt affects only packets that do not exist yet; to reissue an unpasted one, delete its `.md` and `.json`.

`python data/research/receive.py` (or `Receive replies.cmd`) is the receiving step for every queue,
including `batch-NNN`, for which it runs the contract check in "Receiving a reply" and merges only a reply
that passes whole. Tile replies are kept item by item in `data/research/tile-research.json` (`by: "ai"`);
held items are printed and logged in `ingest-log.md`. `received.json` records which packets are done; a
corrected reply can be passed by file name (for example `replies/tags-002-b.json`). Nothing in the app reads
`tile-research.json` yet. Worked check: `data/research/test_tiles_research.py` (made-up replies).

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
