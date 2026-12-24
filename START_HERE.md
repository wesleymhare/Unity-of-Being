# Unity of Being - entry point

This standalone project is distinct from similarly named material in The Path Forward. The README records automatic GitHub Pages publishing on main pushes; treat a push as publishing.

## Relevant originals
- [README.md](README.md)
- [PROGRESS.md](PROGRESS.md)
- [docs/RESEARCH-COVERAGE.md](docs/RESEARCH-COVERAGE.md): generated local polity-era gap inventory and packet-count scenarios; method in docs/RESEARCH-BATCHES.md.

Read the repository instructions, then the current status and task-specific documents. Search for the relevant topic before reading large directories. Source code, saved assets, builds, generated outputs and archives are not default context attachments.

## Fundamentals
- [docs/MODES.md](docs/MODES.md), "Historical-only Learn": owner forbids guesstimates in Learn (16 Dec); observed-source gate, Unknown gaps and withheld unaudited views. Read before changing Learn, modes or stat adapters.
- [docs/TILES.md](docs/TILES.md), "Fixed geographical tile names": one name per tile for all eras; public-domain/CC BY 4.0 sources, attribution and generator; read before changing names, never alter terrain to name tiles.
- [docs/HISTORY-ERAS.md](docs/HISTORY-ERAS.md): owner history/tech era scheme, source import, slider carets and info cards; read before changing those.
- [docs/THEMATIC-LENSES.md](docs/THEMATIC-LENSES.md): Ideologies, Worldviews and the de facto control fill under Societies; how the rules in `src/thematic.ts` are ordered, how to audit them, and how to build or preview without a Node install (GitHub Desktop's Electron as Node). Read before changing those lenses.
- [docs/POLITY-STATS.md](docs/POLITY-STATS.md): the entity sheet (one fact block for polities, provinces, civilizations, societies and ecoregions), where each figure comes from, the curated-figures file format. Read before changing the side panel or adding researched figures.
- [docs/GAME.md](docs/GAME.md): the real-time strategy game at `game.html`: its files, tile maps, rules and how figures are used. Read before changing the game; rerun `data/build-game.mjs` after polity data changes.
- [docs/HANDOFF.md](docs/HANDOFF.md): the research work queue for ChatGPT, Gemini and DeepSeek, the receive command and `data\check.ps1` (28 November 2026).
- [docs/FILL-VALUES.md](docs/FILL-VALUES.md): the values marked TBD in the app and where ChatGPT writes each one (29 November 2026).
- [docs/PAINTED.md](docs/PAINTED.md): the Painted view (`src/painted/`): data, method and limits.
- [docs/TILES.md](docs/TILES.md): the Tiles hex board: grid, data sources, the population grids, per-era terrain, yields, cities, districts, wonders, and the agreed research plan (polity-era slots, generic tiers, tiles summing to polities). Read before changing `src/hex/` or its data.

## Consultation scope - owner clarification, 6 November 2026

Gemini chat and DeepSeek web chat are quick pasted consultations for text and research, intended to reduce repeated context and token use. Send the task, necessary constraints and only the relevant excerpts; attach a full generated briefing only when its wider context is needed. Their replies are proposals for review, not accepted project decisions or tested implementation.

Claude and ChatGPT/Codex retain the established local implementation role. Google AI Studio retains its existing consulting scope unless the owner explicitly assigns a different task. OpenRouter and Leonardo AI are possible future tools, not enabled integrations or permission to incur costs, send assets or change repository access. No new service or automation is configured by this note.

Save accepted outcomes and the next step in the existing project records, then refresh the Obsidian reading copies when local access permits. Existing project instructions and asset permissions continue to apply.

## Modes and era packs (22 Dec 2026)

- [docs/MODES.md](docs/MODES.md): Learn, Tile mode, Painted and Street, each with Play and Edit; Text planned. Read before changing a mode or Learn.
- [data/era-packs/README.md](data/era-packs/README.md): the per-era Invisible Hand frame.
