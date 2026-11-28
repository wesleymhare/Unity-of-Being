# Handoff: ChatGPT and DeepSeek do the research (28 Nov 2026)

Owner direction: once the style work is done, ChatGPT and DeepSeek "wrap up on the heavy lifting". This page
is the work queue. Status and history stay in [PROGRESS.md](../PROGRESS.md); each method stays in its own doc.

## Who does what

| Who | Job | Needs the folder? |
| --- | --- | --- |
| DeepSeek (web chat) | answers one pasted research packet at a time | no |
| ChatGPT / Codex, opened on this folder | checks and merges replies, writes the missing importers and packets, tests | yes |
| Owner | pastes packets and replies, judges the look, says when to commit and push | |

A ChatGPT web chat cannot run these files; use its coding agent on the folder. Chat replies are proposals
until checked here ([START_HERE.md](../START_HERE.md), consultation scope).

## Start here

1. **Save point.** Much of 27–28 Nov may still be uncommitted (`git status`). Ask the owner to say "commit"
   before new work. Never push unasked: a push to `main` publishes the site.
2. **Paste this into ChatGPT / Codex:**

   > Open the unity-of-being folder. Read AGENTS.md, START_HERE.md, docs/HANDOFF.md and the Current section
   > of PROGRESS.md. Do the first unfinished task in docs/HANDOFF.md. Reuse the existing scripts and methods,
   > run the checks, update PROGRESS.md, and do not commit or push unless I ask.

3. **Paste into DeepSeek:** the whole of `data/research/batches/batch-004.md`.

## DeepSeek queue (works today)

- Polity figures (population, standing troops, technology era, wealth): packets `batch-004.md` to
  `batch-035.md` in `data/research/batches/`, biggest and longest-lived polities first. 001–003 are merged.
- One packet per reply. Save the reply unchanged as `data/research/replies/batch-NNN.json`.
- Receiving, checking and merging: [RESEARCH-BATCHES.md](RESEARCH-BATCHES.md), "Receiving a reply".
- `data/research/era-batches/era-001.md` (United States by era, pilot) may be pasted too, but **nothing
  imports its reply yet** (task 2). Save it as `data/research/replies/era-001.json`.

## ChatGPT / Codex tasks, in order

The agreed plan is the Tiles research entry in PROGRESS.md; [TILES.md](TILES.md) describes the board.

1. **Merge replies as they arrive** with `data/research/ingest.py`, by the documented method.
   Done when: accepted and held counts are reported and the next packet is recorded in PROGRESS.md.
2. **Era packets.** Make `make-batches.py` generate them from the era-001 template (eras from
   `src/data/history-eras.json`, polities by Wikidata id), and make `ingest.py` check and store era replies.
   Totals, region shares, cities, garrisons, production and luxury resources, influence flags, food notes.
   Done when: the pilot reply passes a dry run or its problems are listed, and `test_workflow.py` covers it.
3. **Tier tags and rates** (replaces researching every polity by hand). Each polity-era that is not a great
   power is major, minor or undeveloped: DeepSeek one-word tags before 1776 (about 13 packets of 120),
   automatic from Maddison GDP per person, ranked within the era, after 1776. About 2 packets give per-era
   rates (people per km² of farmland, gold per person, troops per 1,000, production and luxuries per person).
   Done when: packets, checker and tests exist. Hand-researched values always override a tier value.
4. **Great powers** (about 5–15 per era): era packets; where things were is asked once per polity. Modern
   totals come from Maddison and Correlates of War NMC (ask the owner before downloading anything).
5. **Put figures on tiles.** A polity's tiles sum to its totals. Researched tiles and recorded cities come
   first; each unresearched tile gets the remainder divided by the number of unresearched tiles, never below 0
   (flag the packet if research exceeds the total). Terrain still decides food and production.
   Done when: `test-tiles.mjs` checks the sums.

## Rules that do not change

- Never invent figures, sources or conversions. A reasoned gap is a valid answer; model replies stay marked
  AI-filled and unverified; a format pass is not historical approval.
- Keep original replies unchanged. Never overwrite curated entries.
- All art is the project's own. Nothing copied from games, Inkarnate or other maps.
- Keep the owner's personal details out of prompts and outside requests.

## Checks

Node is not on this PC's PATH; run it as [THEMATIC-LENSES.md](THEMATIC-LENSES.md) describes.

- `node_modules/@typescript/typescript-win32-x64/lib/tsc.exe --noEmit`
- `node data/test-<name>.mjs` for `tiles`, `conquest`, `occupation`, `happiness`, `map-conquest`,
  `history-eras`, `game`
- `python data/research/test_workflow.py` (Python at `%LOCALAPPDATA%\Programs\Python\Python312\python.exe`)

## Optional: painted art (not research)

The Painted view draws its own pictures in code (`src/painted/stamps.ts`). To use painted pictures instead,
an image tool can make transparent PNGs from this brief; **code to load them is not written**.

> Hand-painted fantasy atlas map pieces, seen from high above and slightly south, lit from the upper left,
> warm muted colours with crisp edges, transparent background, one object per image, no text, no frame, no
> ground slab. Make 4–6 variants of each: snow mountain, brown mountain, green mountain, hill, volcano, fir
> cluster, broadleaf tree cluster, olive or cypress cluster, palm cluster, desert dune, rock group, farm
> field patch, hamlet, village, walled town, walled city, sailing ship.

## Still open on the style side

- The owner has not yet judged the Painted view ([PAINTED.md](PAINTED.md), limits).
- When an overlord is annexed, do its puppets go free (current) or pass to the conqueror?
- "In edit you should be able to edit anything": only happiness was added so far.
