# Values ChatGPT fills (29 Nov 2026)

**16 Dec owner correction — Learn is historical only.** The older permissions below to show grid population, estimates, allocated output and resource fallbacks do not apply to Learn. Its independent display gate in src/learn.ts requires audited observations and their actual dates; unreviewed quantities remain Unknown. Game yields stay in Play. See docs/MODES.md, Historical-only Learn. Existing source data is preserved; a citation alone is not proof a number was observed rather than modeled.

## Latest owner definitions (29 Nov 2026)

**30 November national resource readings.** The owner asked to show the gathered resource values. Existing polity and tile cards show dated source readings in published units. Production uses industry value added as a percentage of GDP. Food is the sum of matched wheat, corn and milled rice output in metric tonnes for one marketing year. Luxuries uses recorded gold mine output in metric tonnes. The tile strip marks these amounts as polity figures. The application uses the map identity at the source year and clips display to its map interval and era. Food and luxury coverage reflects the recorded commodity subtotal. The proposed conversion below applies to future game yields. Browse-time resource readings do not alter those yields.

**30 Nov actual values filled:** 434 sourced troop totals are now in the accepted store: 131 postwar-era values, 133 for the era of optimism (1995–2000), and 170 for the digital era. The current-era observation year is 2020, labelled as a source anchor. Values include qualifying active paramilitary personnel as defined by the WDI source; five genuine zeros are retained. Original country/source dates, references, CC BY4 licence and IISS attribution are preserved. Existing values and place records are unchanged. These automatic source records were already received; no owner paste needed. See DATA-SOURCES.md and troop-source-audit/troop-history-source-audit.json. The earlier “no figures imported” note describes the prerequisite-only pass, not the current data state.

**30 Nov, total-only troop contract implemented locally:** figure contract v4 and era contract v5 accept `troops: number | null`, including a documented zero. No force-type map or service-status gate is required; typed maps are held, never relabelled as a land force. A dated garrison also has one total and no type. `troops_note`, source references, methods, territorial scope and source year carry coverage/uncertainty. Numeric era totals work without a separate population observation. Troop-only partial replies preserve existing wealth/population/technology entries and retain their own troop year/source. Figure entries carry receiver provenance `troop_total`; the data reader can fill their existing Troops cells while retaining AI/unverified labels. Untagged infobox/World Bank/legacy military fallbacks remain TBD. Existing UI labels/layout, city work and data have not been changed. The 32 pending figure packets were refreshed without changing their membership or received packets/replies. Rate wording was updated but the rate queue remains paused. No new replies were present, so no historical values were entered.

**Latest bulk pass:** wealth now fills for 134 compatible modern polities from exact MPD2023 2022 annual output anchors (141 source records, seven currently unmappable); bounded to 2016–2026, allocated across tiles by population. No national population is overwritten. Raw input is GDP/person × source population; display is the existing gold-equivalent/year game unit, not physical gold holdings or wealth stocks. Source dates and allocation labels remain explicit. Polity and tile strips, city banners and wealth lenses use only the accepted anchors. 57 additional dated city observations and 175 current capital flags were received; named tile coverage is 24,676. City minimum is **four hex steps**, excluding distances below four. Source/hold/citation details and regeneration method: TILES.md, Bulk source pass and annual output anchors. Older blanket wealth-TBD statements below apply to unvetted values, not these sourced anchors.

**Global nonpopulation audit, later 29 Nov:** all existing game-stat values were reviewed, not only the example card. The 222 legacy AI entries (62 troop, 12 wealth, 148 technology) were preserved in `data/research/nonpopulation-audit-2026-11-29.json` and removed from active polity stats; population entries are unchanged. Date-based technology labels and old gold/revenue/treasury estimates are not vetted era figures. Unreviewed World Bank/infobox military fallback is withheld in the display adapter. Food/production formulas and modern-country wealth allocation remain internal game estimates, but no longer fill research cells, yield plates, city banners or numerical lens ramps. Production and luxuries stay numeric TBD until a defensible method/value exists; resource names alone are not numerical output. Ten documented capital influence flags remain. Physical terrain/climate/elevation and population-derived city information are not fabricated game-stat values and are retained.

GDP/person was removed from the visible rows/strip, Production is named Production, and troops display one total with no type breakdown. Legacy storage keys remain for compatibility. Food yield has its own `food` TBD key. Core/control and happiness stay deferred.

City pass completed later 29 Nov: four dated city observations added (Reykjavík, Kigali, Doha, Port Moresby); Abuja/Suva populations held. Six more current capital influence flags fill those tiles in 2026 only. Original source claims, revisions, scopes and placement checks are preserved in city-expansion-source-audit.json and city-placement-audit.json. No production/wealth/troop/food/tech/tier quantities inferred. Unique tile titles and global city ownership/spacing method: TILES.md.

- Troops are **one total number** for the game. Do not research or classify troops by type or standing/nonstanding status. This supersedes those distinctions in older prompts/docs below. Current replies use one numeric total; old storage key `army` and read-only legacy branch-rate compatibility remain so archived data is not reinterpreted. The update does not turn a source breakdown into a made-up force type.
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
| `population` | Population | **filled by the app, 30 Nov: no research needed.** Polity panel: a recorded figure, else the tile population grid summed over the polity's tiles ("≈", `src/polity-population.ts`, `public/data/hex/polity-pop.json`), else TBD | `public/data/polity-stats.json` or the era packet's `population` | figure packets; era packets |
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
| `happiness` | Happiness | tile (under the population) | `public/data/hex/happiness.json` | **ask the owner first** (below) |

`tile-research.json` is `data/research/tile-research.json`. The receiver and its importers write it,
`polity-stats.json` and the app's `public/data/hex/research.json`: never type research figures into them by hand.

## Proposed production, luxury and food units — awaiting owner approval (30 Nov 2026)
Nothing in this section has been entered into the live data or enabled in the app. HANDOFF.md explicitly requires the owner's yes before writing these numerical values.

| Value | Proposed meaning of one displayed unit | Source calculation |
| --- | --- | --- |
| Production | 10,000 constant 2011 international dollars of ordinary materials/industrial value added per year | Source-backed annual value added from mining, manufacturing, utilities and construction, with luxury-specific value added excluded; divide by 10,000. Keep intermediate goods from being counted twice. |
| Luxuries | 10,000 constant 2011 international dollars of luxury-goods value added per year | Source-backed output or an evidenced share of the same annual output base; divide by 10,000. Use an explicit per-era commodity list so ordinary/luxury output does not overlap. |
| Food | Food energy sufficient for one person for one year | Edible annual food-production kcal ÷ 912,500, using **2,500 kcal/day × 365 as a proposed game calibration**, not a medical claim. State which seed/feed/loss deductions are supported; do not silently equate gross crops with edible food. |

These are three proposed measurement units, not new source observations. If a source uses another currency/base year, conversion needs an explicit, commercially reusable source and arithmetic; no silent price/PPP substitution. Missing sector shares, production amounts, edible fractions or conversions stay TBD. Do not invent a percentage split of GDP to complete a row. Food measures production capacity; imports/consumption need separate accounting if the owner wants them later.

Keep one reference observation/estimate per polity-era and retain its actual date. Use documented production locations/regions to allocate an accepted national total; source a remainder-weight method and label allocations as estimates. Food should follow evidenced cultivated/food-producing area rather than assigning city consumption as local production. All tiles must sum to the accepted polity total. Unallocated values remain explicitly unallocated/TBD rather than forcing a tile number. Zero is used only for a supported absence, not missing research. Uncertainty and commercial-use licence/credit remain with each observation.

**Decision requested:** approve or revise the three units and scope before implementing them or researching/importing numerical production, luxury or food quantities. Control and happiness remain deferred regardless of this decision.

## What stays TBD with today's packets
- Era packets cover great powers only, so places (production, luxuries, influence, food conditions) on other
  polities' tiles stay TBD. A tile reads "None recorded here" once its holder's research lists places of that
  kind but none on that tile.
- `control` stays TBD on every tile until someone writes the step that puts region control on tiles.
- Tier rates are held after review (HANDOFF.md), so tier defaults do not fill anything yet.

## Happiness
Per tile only: no polity shows a figure or a bar, in any view or in Play (owner, 30 Nov).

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
