# Project instructions

## Who does what (owner, 30 Nov 2026)

"ill let u handle the cities chat can just handle the tbds now." **Claude owns cities**: the city list and its
populations, which cities show, spacing, placement, city names and their code and data (`src/hex/cities.ts`,
`cityPopulation`, city drawing in Tiles and Painted, `meta.json` cities, `data/add-research-cities.mjs`, the
city collectors and candidate files). **ChatGPT and DeepSeek fill TBD values only** (docs/FILL-VALUES.md) and
change nothing else; they report a city problem in PROGRESS.md instead of fixing it.

## Modes (owner, 30 Nov 2026)

**Owner, 24 Dec 2026, latest: the modes are Learn, Biomes (replaces the planned Text), Tile mode, Painted, Strategy and Street. There is no Play switch: Strategy is the game, Edit works in every mode, and all share one world ([docs/MODES.md](docs/MODES.md), top).** Worldbuild was renamed Painted. **Owner, 22 Dec 2026: the modes are Learn (default), Turn-based (renamed Tile mode, 23 Dec 2026) and Worldbuild; Play is gone. Street is a city builder ([docs/STREET.md](docs/STREET.md)); Text was planned.** Learn shows the sources' own figures again, without game values or AI fills. Read the top of [docs/MODES.md](docs/MODES.md); it supersedes the Play wording and the Unknown gate below. Era content for Text: [data/era-packs/README.md](data/era-packs/README.md).

**Owner, 16 Dec 2026: Learn must be historical, with no guesstimates.** Supersedes the population/grid and all-lenses permissions below. Read docs/MODES.md, "Historical-only Learn" before changing Learn. Never fill its gaps from Play formulas, grid sums, interpolations, AI replies, economic conversions or heuristic classifications. Unaudited quantities read Unknown. Keep the display gate in src/learn.ts; do not mark a source observation reviewed without checking its source, date, scope and whether it is modeled/estimated.

Learn (default: historical map, Map and Painted), Play (conquest, Map and Tiles) and Edit (all views): [docs/MODES.md](docs/MODES.md). Population stays visible in Learn; game yields belong to Play only.

## Cross-thread methods and handoff

Owner testing preference (29 Nov 2026): do not control desktop browsers or apps. Use local code/build/data checks or read-only GitHub Pages inspection; owner performs visual inspection. The TBD checklist display was removed on 29 Nov at the owner's request (Tiles and Painted views restored); do not put it back unasked. Its field list stays in docs/POLITY-STATS.md, "Era research TBD review". Later the same day the owner asked for values to fill to read TBD: this is done inline, in [docs/FILL-VALUES.md](docs/FILL-VALUES.md); keep recorded figures visible and add no checklist or folded sections. Happiness shows per tile only (owner, 30 Nov): no polity bar or average, in any panel or in Play.

Read the shared [workspace guide](../WORKSPACE_GUIDE.md) for task routing and handoff. Before repeating a task, locate and follow its established method. Save progress in the existing project records and update the existing process description when the method changes; verify the saved handoff before reporting completion. This does not change existing publishing, asset or implementation permissions.

For timeline era markers, era cards or technology-era categories, read [docs/HISTORY-ERAS.md](docs/HISTORY-ERAS.md). Regenerate the shared data from its original source; do not invent another era list or discard old research tags.

## Research handoff

For research packets, replies or the tile research queue, read [docs/HANDOFF.md](docs/HANDOFF.md). Receive replies only with `data/research/receive.py`. Run every check with `data\check.ps1`.

## Tiles hex board

For fixed geographical tile names, follow docs/TILES.md, "Fixed geographical tile names" and data/name-tiles.py. The owner explicitly says names are the same across eras and must not change terrain. Current fill definitions: one total troop number (no type or standing/nonstanding distinction), commercial reuse required, no displayed GDP per person, Production is numeric; control is polygon-overlap percentage and is deferred with happiness. Older importer contracts still require migration; never invent classifications to bypass them.

Before changing `src/hex/`, `data/build-hexes.mjs` or tile research, read [docs/TILES.md](docs/TILES.md).
