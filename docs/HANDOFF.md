# Handoff: ChatGPT and DeepSeek do the research (28 Nov 2026)

Owner direction: once the style work is done, ChatGPT and DeepSeek "wrap up on the heavy lifting"; 28 Nov:
"make sure UoB is ready to entirely hand to chat and deepseek batches". This page is the work queue. Status
and history stay in [PROGRESS.md](../PROGRESS.md); the packet method is in
[RESEARCH-BATCHES.md](RESEARCH-BATCHES.md).

## Who does what

| Who | Job | Needs the folder? |
| --- | --- | --- |
| DeepSeek or ChatGPT web chat | answers one pasted packet at a time | no |
| Owner | pastes packets, saves replies, double-clicks the receiver, says when to commit and push | |
| ChatGPT / Codex, opened on this folder | reviews held replies, does the code tasks below, tests | yes |

A web chat cannot run these files. Chat replies are proposals; the checker catches format and range errors,
not wrong history.

## The batch loop (no assistant needed)

1. Double-click `data/research/Receive replies.cmd`. It lists the next packet in each queue.
2. Paste that whole `.md` file into DeepSeek or ChatGPT. One packet per message.
3. Save the reply unchanged as `data/research/replies/<packet name>.json` (for example `rates-001.json`;
   a ```` ```json ```` fence is fine).
4. Double-click `Receive replies.cmd` again. It checks the reply, keeps what passes and names the next packet.
5. Anything printed as "held" stays out. Only if a whole reply is held, give it to ChatGPT / Codex.

## Queues, in this order

| Queue | Packets | What it gives |
| --- | --- | --- |
| Tier rates | `tile-batches/rates-001`, `002` | default gold, troops, production and luxuries per person, per era and tier |
| Great powers from 1776 | `tile-batches/powers-001` | which polities get researched by hand from 1776 |
| Tier tags before 1776 | `tile-batches/tags-001` to `014` | great / major / minor / undeveloped for every polity-era |
| Great-power eras | `era-batches/era-002` onward; written automatically after the two queues above | totals per era and where things were |
| Polity figures | `batches/batch-004` to `035` | population, standing troops, technology era, wealth on the polity sheet |

Paths are under `data/research/`. Polity figures are independent of the tile queues and can be done at any
point. Great-power packets keep appearing while tag replies arrive.

`era-batches/era-001.md` (hand-written pilot) is superseded by the generated packets; do not paste it.

## ChatGPT / Codex: paste this to start

> Open the unity-of-being folder. Read AGENTS.md, START_HERE.md, docs/HANDOFF.md and the Current section of
> PROGRESS.md. Run `data\check.ps1`, then `python data\research\receive.py` for any new replies. Then do the
> first unfinished code task in docs/HANDOFF.md. Reuse the existing scripts and methods, run the checks,
> update PROGRESS.md, and do not commit or push unless I ask.

## ChatGPT / Codex code tasks, in order

Not started. The tasks read `data/research/tile-research.json` (created by the first accepted tile reply):
`tags[eraId][qid] = {tier, by}`, `rates[eraId][tier]`, `polities[qid] = {name, slots[eraId], where}`.
The board is described in [TILES.md](TILES.md).

1. **Review held replies** by the method in RESEARCH-BATCHES.md. Done when: accepted and held counts are
   reported in PROGRESS.md.
2. **Tiers from 1776.** Great powers come from `powers-001`; tag every other polity-era major, minor or
   undeveloped from Maddison GDP per person (`public/data/maddison.json`), ranked within the era. Where the
   cut-offs fall is an owner question. Done when: stored in the same `tags` shape with `by: "data"`, tested.
3. **Modern great-power totals** from Maddison and Correlates of War NMC, replacing model estimates from
   1816. Ask the owner before downloading anything and check its licence. Done when: sources recorded, tested.
4. **Put figures on tiles.** A polity's tiles sum to its totals. Hand-researched values override tier
   values; tier rates are per person and never set population. Researched places and recorded cities come
   first; each unresearched tile gets the remainder divided by the number of unresearched tiles, never below 0
   (flag it if research exceeds the total). Terrain still decides food and production. Done when:
   `data/test-tiles.mjs` checks the sums.

## Rules that do not change

- Never invent figures, sources or conversions. A reasoned gap is a valid answer; model replies stay marked
  AI-filled and unverified.
- Keep original replies unchanged. Never overwrite a packet, a reply or a curated entry.
- All art is the project's own. Nothing copied from games, Inkarnate or other maps.
- Keep the owner's personal details out of prompts and outside requests.
- Never push unasked: a push to `main` publishes the site.

## Checks

`powershell -NoProfile -ExecutionPolicy Bypass -File data\check.ps1` runs the type check, the seven
`data/test-*.mjs` scripts and the research tests; add `-Build` for the production build. It uses Node if
present, otherwise GitHub Desktop's Electron.

## Choices Claude made for the new packets (28 Nov; the owner has not reviewed them)

- Tier wording is in the tag prompt (`tiles_research.py`); "unsure" is allowed and held.
- Rates: gold in grams a year per person, troops per 1,000, production and luxuries as an index with the
  era's "major" tier as 1, and a 0 or 1 technology lag.
- Great powers from 1776 are chosen by the model from the 60 largest shapes per era (it may add others).
- Great-power packets ask totals per era and places once per polity (dated items allowed). Totals after
  1815 are model estimates until task 3.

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
