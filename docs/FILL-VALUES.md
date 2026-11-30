# Values ChatGPT fills (29 Nov 2026)

## Latest owner definitions (29 Nov 2026)
**Latest bulk pass:** wealth now fills for 134 compatible modern polities from exact MPD2023 2022 annual output anchors (141 source records, seven currently unmappable); bounded to 2016–2026, allocated across tiles by population. No national population is overwritten. Raw input is GDP/person × source population; display is the existing gold-equivalent/year game unit, not physical gold holdings or wealth stocks. Source dates and allocation labels remain explicit. Polity and tile strips, city banners and wealth lenses use only the accepted anchors. 57 additional dated city observations and 175 current capital flags were received; named tile coverage is 24,676. City minimum is **four hex steps**, excluding distances below four. Source/hold/citation details and regeneration method: TILES.md, Bulk source pass and annual output anchors. Older blanket wealth-TBD statements below apply to unvetted values, not these sourced anchors.

**Global nonpopulation audit, later 29 Nov:** all existing game-stat values were reviewed, not only the example card. The 222 legacy AI entries (62 troop, 12 wealth, 148 technology) were preserved in `data/research/nonpopulation-audit-2026-11-29.json` and removed from active polity stats; population entries are unchanged. Date-based technology labels and old gold/revenue/treasury estimates are not vetted era figures. Unreviewed World Bank/infobox military fallback is withheld in the display adapter. Food/production formulas and modern-country wealth allocation remain internal game estimates, but no longer fill research cells, yield plates, city banners or numerical lens ramps. Production and luxuries stay numeric TBD until a defensible method/value exists; resource names alone are not numerical output. Ten documented capital influence flags remain. Physical terrain/climate/elevation and population-derived city information are not fabricated game-stat values and are retained.

GDP/person was removed from the visible rows/strip, Production is named Production, and troops display one total with no type breakdown. Legacy storage keys remain for compatibility. Food yield has its own `food` TBD key. Core/control and happiness stay deferred.

City pass completed later 29 Nov: four dated city observations added (Reykjavík, Kigali, Doha, Port Moresby); Abuja/Suva populations held. Six more current capital influence flags fill those tiles in 2026 only. Original source claims, revisions, scopes and placement checks are preserved in city-expansion-source-audit.json and city-placement-audit.json. No production/wealth/troop/food/tech/tier quantities inferred. Unique tile titles and global city ownership/spacing method: TILES.md.

- Troops are **one total number** for the game. Do not research or classify troops by type or standing/nonstanding status. This supersedes those distinctions in older prompts/docs below. The current UI/importer still has legacy type/standing fields; this data pass did not alter them or mislabel source figures to bypass them. A total-only compatibility update is a separate remaining task.
- GDP per person is not a requested displayed value. It may remain an internal input for deriving total output; do not add more displayed GDP-per-person figures. "Production resources" is called **Production**; production/luxury quantities need a consistent numerical method, not arbitrary numbers inferred from names.
- Only commercially reusable data may be added. Attribution is acceptable; public domain/CC0 are acceptable without required credit. Verify the actual data licence, including upstream terms, rather than assuming a software licence covers data.
- Core/control means **the share of the tile's geographic area covered by that polity**, not the old core/controlled/nominal historical classification. Core/control and happiness are deferred; do not fill them now.
- Each tile gets one fixed geographical name for all eras. Names identify locations; they must not alter terrain or imply that a modern city existed in ancient times. Naming method is in docs/TILES.md, "Fixed geographical tile names".

The key table below describes the existing implementation/storage, not permission to reinstate superseded owner definitions. Existing recorded values are still protected.

Owner: "demarcated for chatgpt what values it needs to fill. mark any value that needs filling TBD."

The app writes **TBD** where one of these has no figure, tagged `data-tbd="<key>"` (`src/tbd.ts`).
**Fill these and only these.** A figure the app already shows (grid population, estimated wealth, terrain
yields, curated and wiki facts) is not on this list: do not overwrite it. `data/test-fill.mjs` keeps this
table and the code in step.

**Where TBD shows (owner, 29 Nov: "make the frame for where it'd all go"):** a stat strip of coloured icons
and amounts (`src/stat-strip.ts`) at the top of the polity panel (Map and Painted views) and the tile card
(Tiles view), styled for each view, with one cell per stat and troops split by land, cavalry, navy and air.
The polity sheet rows below it carry the same TBD marks.

Packets, the receive command and the queue order are in [HANDOFF.md](HANDOFF.md). "Era packet" means
`data/research/era-batches/era-NNN` (great powers); "figure packet" means `data/research/batches/batch-NNN`.

| Key | Shown as | Where it shows | Where it is written | How to fill |
| --- | --- | --- | --- | --- |
| `population` | Population | polity panel | `public/data/polity-stats.json` or the era packet's `population` | figure packets; era packets |
| `gdp_per_person` | GDP per person (2011 dollars) | polity panel | `tile-research.json`: slot or tier rate | era packets; rate packets (paused) |
| `wealth` | Wealth | polity panel, tile, banners/lenses | era slot `wealth_total_2011usd` with explicit bounds; legacy polity-stats gold entries retained separately | received source output anchor; convert once and allocate by people, no inferred stock wealth |
| `standing_troops` | Standing troops | polity panel | `polity-stats.json` or the era packet's `troops` | figure packets; era packets |
| `tech_era` | Tech era | polity panel, tile | `polity-stats.json` or the era packet's `tech` | figure packets; era packets |
| `tier` | Tier | polity panel | `tile-research.json`: `tags` | `tags-NNN` and `powers-001` packets |
| `production` | Production resources | tile, polity panel | `tile-research.json`: `where.production` | era packets |
| `luxuries` | Luxury resources | tile, polity panel | `tile-research.json`: `where.luxuries` | era packets |
| `tile_troops` | Troops | tile | derived from slot or tier troops, plus `where.garrisons` | era packets; rate packets (paused) |
| `influence` | Influence | tile, polity panel | `tile-research.json`: `where.influence` | era packets |
| `food` | Food yield | tile | No vetted numerical yield yet; terrain formula is an uncalibrated game estimate | source/calibration review first |
| `food_conditions` | Food conditions | tile | `tile-research.json`: `where.food_notes` | era packets |
| `control` | Control (core, controlled, nominal) | tile | era packets collect it by region, **not yet put on tiles** | code task first (below) |
| `happiness` | Happiness | tile (under the population); Play mode average | `public/data/hex/happiness.json` | **ask the owner first** (below) |

`tile-research.json` is `data/research/tile-research.json`. The receiver and its importers write it,
`polity-stats.json` and the app's `public/data/hex/research.json`: never type research figures into them by hand.

## What stays TBD with today's packets
- Era packets cover great powers only, so places (production, luxuries, influence, food conditions) on other
  polities' tiles stay TBD. A tile reads "None recorded here" once its holder's research lists places of that
  kind but none on that tile.
- `control` stays TBD on every tile until someone writes the step that puts region control on tiles.
- Tier rates are held after review (HANDOFF.md), so tier defaults do not fill anything yet.

## Happiness
Per tile only; a polity has none of its own. The polity panel does not list it. Play mode shows the average of
the controlled tiles that have a figure, weighted by people, and says "N of M tiles" while some are missing.

No source or rule exists for the figures. **Before writing any, propose a rule to the owner (what raises or
lowers it, and for which years) and wait for a yes.** Then add entries to `public/data/hex/happiness.json`:

```json
[{"lat": 48.86, "lng": 2.35, "v": 55, "from": 1500, "to": 1572, "why": "the rule that gave this figure"}]
```

`lat`/`lng` is any point inside the tile; `v` is 0 to 100; `from` and `to` (years, negative = BCE) are
optional. Where two entries cover a year, the later `from` wins. An edit-mode figure beats the file. Invalid
entries are ignored: check with `data\check.ps1` and by reading the entry count back.

## Rules
Those in HANDOFF.md, "Rules that do not change": never invent figures, sources or conversions; a reasoned gap
stays TBD; model figures stay marked AI-filled and unverified.
