# Handoff: ChatGPT, Gemini and DeepSeek do the research (28 Nov 2026)

**Bulk DeepSeek packets, 30 November 2026.** Paste deepseek-001 through deepseek-005 from data/research/deepseek-batches, one message per packet. Save each JSON reply in data/research/replies using its packet ID or give it to Codex. Each packet has 50 polity-era rows and requests only eligible blank values. A source table gives one citation and commercial licence per reused source. Replies contain values and locators only. The owner trusts DeepSeek to check sources and commercial terms. The normal receiver checks structure, IDs and values, preserves existing entries and saves the original reply with any published production, luxury and edible food quantities for later calibration. Control and happiness stay deferred. Once these five are received, refresh coverage with data/research/coverage.py and use data/research/make-deepseek-batches.py for the next five. Earlier single-polity prompts are superseded for this workflow.


Owner, 29 Nov: "is it ready for the chatgpt and gemini heavy lifting?" Gemini web chat takes packets exactly as
ChatGPT and DeepSeek do: one pasted packet per message, reply saved and received the same way.

Owner direction: once the style work is done, ChatGPT and DeepSeek "wrap up on the heavy lifting"; 28 Nov:
"make sure UoB is ready to entirely hand to chat and deepseek batches". This page is the work queue. Status
and history stay in [PROGRESS.md](../PROGRESS.md); the packet method is in
[RESEARCH-BATCHES.md](RESEARCH-BATCHES.md).

## Scope since 30 Nov 2026: TBD values only

Owner: "ill let u handle the cities chat can just handle the tbds now." ChatGPT and DeepSeek fill the values the
app marks TBD ([FILL-VALUES.md](FILL-VALUES.md)), plus the receiver, checker and test code those values need.
Gemini web chat has the same scope.
They do **not** add, remove, move, space or rename cities, edit city populations or city code, or change terrain,
borders or the look of any view; Claude owns cities ([AGENTS.md](../AGENTS.md)). This overrides older notes below.

## Who does what

**Latest local source pass, 29 Nov:** owner corrected city minimum to four hex steps. 57 more cities, 18,689 additional named tiles, 175 current capital flags and 134 usable modern wealth anchors are filled. 141 wealth records accepted; seven unmappable small states flagged. The 195 `*-source-bulk.json` receipts were processed automatically, not owner paste assignments. Coverage inventory regenerated: 141 era slots with accepted output fields, 1,763 source cities; research remains per era, not every year. Holds/citations and next numerical-calibration work are in PROGRESS Current and TILES, Bulk source pass. Earlier “none accepted”/baseline counts below are superseded. No new owner paste is needed to complete this pass.


**Coverage inventory completed 29 Nov:** see [RESEARCH-COVERAGE.md](RESEARCH-COVERAGE.md); regenerate with `python data/research/coverage.py`. Keyed queue: 2,934 polity-era slots / 1,465 IDs; legacy source-date leads in 101 slots, none automatically approved as tile data. Gap rows and fingerprints are in `data/research/coverage.json`. Next: use these rows to review historical priority selection and group missing era fields into the existing packet method, reusing legacy observations and datasets first. Area-only workload scenarios are not an approved great-power queue. Initial budget roughly 100–150 packets is a planning range, not complete individual coverage of all polities; exhaustive one-polity manual work would be 1,468 packets. No new research paste is required for this local inventory.

**Owner reaffirmed 29 Nov:** research is per polity × history era, not every year. Keep source dates as provenance; reuse evidence across the slot. Source-coverage reply has now arrived and been reviewed (`data/research/replies/source-coverage-001-review.md`). Earlier "next paste" instructions below are completed historical steps. Next local task is era-slot coverage/version inventory and a targeted gap queue, not another broad research overview. Rates stay held.

| Who | Job | Needs the folder? |
| --- | --- | --- |
| ChatGPT, Gemini or DeepSeek web chat | answers one pasted packet at a time | no |
| Owner | pastes packets, saves replies, double-clicks the receiver, says when to commit and push | |
| ChatGPT / Codex, opened on this folder | reviews held replies, does the code tasks below, tests | yes |

A web chat cannot run these files. Chat replies are proposals; the checker catches format and range errors,
not wrong history.

## The batch loop (no assistant needed)

**29 Nov review update:** further **rate** packets are paused: the first reply structurally passes but all 27 rows are held after review. England pilot received and reviewed; citation repair stays local. The source-coverage pilot has been pasted and reviewed (`replies/source-coverage-001-review.md`). Scaling plan: [RESEARCH-BATCHES.md](RESEARCH-BATCHES.md#scaling-after-the-pilot-review-29-nov-2026).

**Paused queues (30 Nov):** the receiver no longer offers a paused queue as next; it lists it last as "do not
paste", and holds any reply to it with nothing written (`PAUSED` in `data/research/receive.py`). Rates are
paused. Remove the entry only when this page reopens the queue.

1. Double-click `data/research/Receive replies.cmd`. It lists the next packet in each open queue.
2. Paste that whole `.md` file into ChatGPT, Gemini or DeepSeek. One packet per message.
3. Save the reply unchanged as `data/research/replies/<packet name>.json` (for example `tags-001.json`;
   a ```` ```json ```` fence is fine).
4. Double-click `Receive replies.cmd` again. It checks the reply, keeps what passes, puts accepted tile
   research into the map (`data/build-research.mjs`) and names the next packet.
5. Anything printed as "held" stays out. Only if a whole reply is held, give it to ChatGPT / Codex.

## What to fill

[FILL-VALUES.md](FILL-VALUES.md) lists every value the app marks **TBD** and where each is written (owner,
29 Nov). Happiness has no rule yet: propose one and wait for the owner before writing figures.

## Queues, in this order

| Queue | Packets | What it gives |
| --- | --- | --- |
| Tier rates (**paused**, see above) | `tile-batches/rates-001`, `002` | default output (2011 dollars), troops, production and luxuries per person, per era and tier |
| Great powers from 1776 | `tile-batches/powers-001` | which polities get researched by hand from 1776 |
| Tier tags before 1776 | `tile-batches/tags-001` to `014` | great / major / minor / undeveloped for every polity-era |
| Great-power eras | `era-batches/era-002` onward; written automatically after the two queues above | totals per era and where things were |
| Polity figures | `batches/batch-004` to `035` | population, standing troops, technology era, wealth on the polity sheet |

Paths are under `data/research/`. Polity figures are independent of the tile queues and can be done at any
point. Great-power packets keep appearing while tag replies arrive.

`era-batches/era-001.md` (hand-written pilot) is superseded by the generated packets; do not paste it.

## ChatGPT / Codex: paste this to start

> Open the unity-of-being folder. Read AGENTS.md, START_HERE.md, docs/HANDOFF.md, docs/FILL-VALUES.md (its
> "Latest owner definitions" beat anything older) and the Current section of PROGRESS.md. Run `data\check.ps1`.
> Your job is filling TBD values only. Do not touch cities (list, populations, placement, spacing, city code or
> data/cities), terrain, borders or how any view looks.
> First job: make the packets, importer and checker take troops as one total (no types, no standing or
> non-standing), add no displayed GDP per person, and test it. Then propose how to put numbers on production,
> luxuries and food, and wait for my yes before writing any. Leave control and happiness alone. Use only data
> licensed for commercial reuse and never invent figures. Reuse the existing scripts and methods, run the checks,
> update PROGRESS.md, and do not commit or push unless I ask.

**30 Nov, prerequisite completed locally:** figure v4 and future era v5 packets, importer/checker and troop data bindings now use one numeric total. The 32 pending figure packets are refreshed; received packets/replies are preserved. Source/identity/null checks still apply, and rate queues remain paused. No new replies were present and no values have been invented. First-job regression checks pass; the existing chronology source/copy mismatch remains. Proposed numerical Production/Luxuries/Food units are in FILL-VALUES.md and await the owner's yes before any values are written. No commits/pushes or city/view/terrain/border changes are authorised by this status note.

## ChatGPT / Codex code tasks, in order

Only where a task fills a TBD value.

Tasks 1 to 3 and 5 are not started; task 4 is built. The tasks read `data/research/tile-research.json` (created by the first accepted tile reply):
`tags[eraId][qid] = {tier, by}`, `rates[eraId][tier]`, `polities[qid] = {name, slots[eraId], where}`.
The board is described in [TILES.md](TILES.md).

1. **Review held replies** by the method in RESEARCH-BATCHES.md. Done when: accepted and held counts are
   reported in PROGRESS.md.
2. **Tiers from 1776.** Great powers come from `powers-001`; tag every other polity-era major, minor or
   undeveloped from Maddison GDP per person (`public/data/maddison.json`), ranked within the era. Where the
   cut-offs fall is an owner question. Done when: stored in the same `tags` shape with `by: "data"`, tested.
3. **Modern great-power totals** from Maddison and Correlates of War NMC, replacing model estimates from
   1816. Ask the owner before downloading anything and check its licence. Done when: sources recorded, tested.
4. **Put figures on tiles: done 28 Nov** (owner: "Follow population map", replacing the even split). Rules,
   limits and open points: [TILES.md](TILES.md), "Research on tiles". Checked with made-up figures only;
   recheck the flags it raises once real great-power replies arrive (`node data/build-research.mjs` prints them).

5. **Control on tiles.** Era packets collect `control` per region; put it on tiles so the tile card's
   Control row stops reading TBD. Region shares are not allocated yet either ([TILES.md](TILES.md)). Done
   when: shown on tiles, tested.

## Rules that do not change

- Never invent figures, sources or conversions. A reasoned gap is a valid answer; model replies stay marked
  AI-filled and unverified.
- Keep original replies unchanged. Never overwrite a packet, a reply or a curated entry.
- All art is the project's own. Nothing copied from games, Inkarnate or other maps.
- Keep the owner's personal details out of prompts and outside requests.
- Never push unasked: a push to `main` publishes the site.

## Checks

`powershell -NoProfile -ExecutionPolicy Bypass -File data\check.ps1` runs the type check, the eight
`data/test-*.mjs` scripts and the research tests; add `-Build` for the production build. It uses Node if
present, otherwise GitHub Desktop's Electron.

## Choices Claude made for the new packets (28 Nov; the owner has not reviewed them)

- Tier wording is in the tag prompt (`tiles_research.py`); "unsure" is allowed and held.
- Rates: GDP a year per person in 2011 dollars (owner, 28 Nov; was grams of gold), troops per 1,000, production and luxuries as an index with the
  era's "major" tier as 1, and a 0 or 1 technology lag.
- Great powers from 1776 are chosen by the model from the 60 largest shapes per era (it may add others).
- Great-power packets ask totals per era and one set of places per polity; every place has coordinates, and
  every population, share or troop number has a year (contract v4, [RESEARCH-BATCHES.md](RESEARCH-BATCHES.md)).
  Totals after 1815 are model estimates until task 3.

## Still open on the style side (owner)

- The owner has not yet judged the Painted view ([PAINTED.md](PAINTED.md), limits).
- When an overlord is annexed, do its puppets go free (current) or pass to the conqueror?
- "In edit you should be able to edit anything": only happiness was added so far.

## Optional: painted art (not research)

The Painted view draws its own pictures in code (`src/painted/stamps.ts`). To use painted pictures instead,
an image tool can make transparent PNGs from this brief; **code to load them is not written**.

> Hand-painted fantasy atlas map pieces, seen from high above and slightly south, lit from the upper left,
> warm muted colours with crisp edges, transparent background, one object per image, no text, no frame, no
> ground slab. Make 4–6 variants of each: snow mountain, brown mountain, green mountain, hill, volcano, fir
> cluster, broadleaf tree cluster, olive or cypress cluster, palm cluster, desert dune, rock group, farm
> field patch, hamlet, village, walled town, walled city, sailing ship.

## Not in yet (26 Dec 2026)

- Tile armies in Play are not fully checked. Research and yields still follow history's own eras, not edited ones.
- Biomes: climate itself cannot be edited, and there is no editing in deep time. Worldviews and Biomes have one style each.
- Painted's prebaked border lines do not follow moved borders, nor do the ideology and worldview lenses.
- Edit mode has no fill for tile values, no "split along a line", no Laws lens in Strategy, and no "raise land" outside Painted.
- Info box pictures, accounts and live sessions between two browsers are not built (the last two need a decision or a server).
- The Old Japan character pack is not drawn. `src/wild/` looks unused.
