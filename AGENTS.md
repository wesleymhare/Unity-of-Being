# Project instructions

## Cross-thread methods and handoff

Owner testing preference (29 Nov 2026): do not control desktop browsers or apps. Use local code/build/data checks or read-only GitHub Pages inspection; owner performs visual inspection. The TBD checklist display was removed on 29 Nov at the owner's request (Tiles and Painted views restored); do not put it back unasked. Its field list stays in docs/POLITY-STATS.md, "Era research TBD review". Later the same day the owner asked for values to fill to read TBD: this is done inline, in [docs/FILL-VALUES.md](docs/FILL-VALUES.md); keep recorded figures visible and add no checklist or folded sections. Happiness shows per tile and in Play mode only, never on the polity panel.

Read the shared [workspace guide](../WORKSPACE_GUIDE.md) for task routing and handoff. Before repeating a task, locate and follow its established method. Save progress in the existing project records and update the existing process description when the method changes; verify the saved handoff before reporting completion. This does not change existing publishing, asset or implementation permissions.

For timeline era markers, era cards or technology-era categories, read [docs/HISTORY-ERAS.md](docs/HISTORY-ERAS.md). Regenerate the shared data from its original source; do not invent another era list or discard old research tags.

## Research handoff

For research packets, replies or the tile research queue, read [docs/HANDOFF.md](docs/HANDOFF.md). Receive replies only with `data/research/receive.py`. Run every check with `data\check.ps1`.

## Tiles hex board

For fixed geographical tile names, follow docs/TILES.md, "Fixed geographical tile names" and data/name-tiles.py. The owner explicitly says names are the same across eras and must not change terrain. Current fill definitions: one total troop number (no type or standing/nonstanding distinction), commercial reuse required, no displayed GDP per person, Production is numeric; control is polygon-overlap percentage and is deferred with happiness. Older importer contracts still require migration; never invent classifications to bypass them.

Before changing `src/hex/`, `data/build-hexes.mjs` or tile research, read [docs/TILES.md](docs/TILES.md).
