# Tiles: the hex board

The **Tiles** half of the Map / Tiles switch (top right of the map) shows the slider year as a hex strategy board built from real data, in
the painterly strategy-map style of the owner's reference (Andrej Karpathy's US demo, Nov 2026). All
art is drawn in code (`src/hex/art.ts`); nothing is copied from any game. Built 27 Nov 2026.

## 3D board (owner, 25 Dec 2026, latest)

Owner: "new tile is great implement that but keep current UI. draw on civ 5 (but higher res) and civ 7 and humankind too ... game
mean to be played real zoomed in but like a civ game with a tonnnnnn of tiles", and "diff colors per polity on like the city names".

- **From zoom 4.7 (`RISE`) the tiles are 3D ground** under a low sun, and the map leans as you zoom in, up to 46 degrees. Further out
  the flat board below is unchanged. Opening Tiles from a wide view jumps in to zoom 6.3 the first time.
- **It is one MapLibre layer (`hex-3d`)**, drawn by three.js in the map's own canvas: `src/hex/board3d.ts`. Clicks, lenses, banners,
  Strategy's armies and Edit use the same code as before. Lenses that show figures (Population, Food and so on) stay flat.
- **Geometry** is in `src/hex/board3d-build.ts`, run by one to three workers (`board3d-worker.ts`), in blocks of 8 x 8 tiles at four
  levels of detail. A year or border change rebuilds only the blocks it touches. Until a block is ready the flat board shows there.
- **What it draws from:** the board's own land, vegetation and relief; Natural Earth rivers; the year's owners, city tiles, districts and
  roads; the seven ages and six manners of `sprawl.ts`. Fields follow people per km2 (and rivers). Buildings are game pictures, as before.
- **City names** wear the polity's colour, with a second colour picked for it that reads clearly (`liveryOf` in `art.ts`). The strip
  of figures under a name now appears from zoom 6.9 rather than 5.6, because play is closer in.
- All shapes and textures are made in code; nothing is copied from any game.
- Checked in a hidden browser only (software graphics): 1280, 1100 and 390 wide, 1300 BCE to 2020. 0.3 to 0.7 million triangles in view.
  **Speed on a real computer or phone has not been measured.**

## Districts and sprawl (owner, 24 Dec 2026)

Owner: "make tile more detailed and playable on zoom and more civ 6 like with sprawl around districts in highly populated or
influential places." The ground, colours, relief and woods are the ones the owner kept ("stick w current"); what is new:

- **Cities in seven ages and six manners** (`src/hex/detail.ts`; taken back from the shelved set, slightly greyed). Tier is
  against the towns of the same age.
- **Districts on the tiles round a city** (`src/hex/sprawl.ts`): harbour, market, holy, campus, industry, camp, theatre, homes,
  farms. How many: people, less before trams and cars; a capital or great city of its era one or two more. Never on
  mountains, ice, another city or its districts. **They are pictures drawn by game rules, not findings about real quarters**; the panel
  says so on every one. They give no yields, are not in Learn, and do not lift the rule that inferred historical districts are withheld.
- **Roads** to each district, and between towns of one holder up to four tiles apart (from the classical age). The map's own
  rivers show over the ground.
- **Close up** (zoom 6 on) every picture is redrawn at twice the sharpness (`hd:` keys) with grass, stones, saplings and scree.
- **In play:** armies hold a camp district better (x1.5) and other built districts a little (x1.2). `world.quarters` carries them.
- Check: `node data/test-sprawl.mjs`. Pictures without a browser: `data/tile-picture.mjs` (a place and year, or `districts` / `cities`).

## Top bar (owner's pick, 27 Nov 2026: mockup A, switch at the top right)
One row: brand, the **lens dropdown** (default Polities), then **Play** (Conquest), **Edit** and Help;
**Map / Tiles** floats at the map's top right, below the edit toolbar when that is open. In Tiles the
dropdown lists the tile lenses (Polities, Terrain, Population, Per person, Food, Production, Wealth) and
the yield-numbers box, and opening Tiles returns the map underneath to the Polities lens. The legend card
sits top left; panels start below the switch. Code: `src/topbar.ts`, `topbar.css`.

## The Civ-style tiles are shelved (owner, 24 Dec 2026)

"I don't like the new civ tiles shelve those for now and stick w current". Tile mode uses its earlier tiles, unchanged.
**Do not bring the new ones back unless the owner asks.** They had 22 kinds of land, volcanoes, cities in six styles and seven
ages, and city sprawl. The code was taken out in commit `9430567`; `git revert 9430567` puts it back (then check it against
newer changes in `src/hex/`). Pictures: `docs/mockups/tiles/`. What the owner disliked about them was not said: ask before redrawing.

## Files
| File | What it is |
|---|---|
| `src/hex/grid.ts` | the grid: pointy-top hexes regular on Web Mercator, 640 columns, 75°N to 57°S, odd-r offset, columns wrap. About 63 km across at the equator, 48 km at 40°, 31 km at 60°; `rowKm2` gives each row's real area. Erasable TypeScript (Node imports it) |
| `src/hex/board-data.ts` | data and rules without DOM: board/owner/population decoding, ownership by year, yields, economy |
| `src/hex/art.ts` | procedural images: ground textures (`pat:`), terrain marks (`t:`), skylines (`city:`), medallions (`w:`, `d:`), banners (`cb:`, `cbf:`), yield plates (`y:`) |
| `src/hex/tiles.ts`, `tiles.css` | MapLibre layers, lenses, legend card, city/tile panel. Hooked into `src/main.ts` (`initTiles`, `tiles?.setYear()`, `tiles?.click()`, `tiles=1` in the URL hash) |
| `data/download-hex-sources.mjs` | downloads raw inputs into `data/raw/` (not committed) |
| `data/build-hexes.mjs` | bakes `public/data/hex/` |
| `data/test-tiles.mjs` | headless checks (`npm run test:tiles`) |
| `src/hex/research.ts` | research on tiles: the bake and the sharing rules, without DOM |
| `data/build-research.mjs` | bakes `public/data/hex/research.json` (`npm run data:research`) |

Regenerate: `npm run data:hex:download`, then `npm run data:hex` (Node; on the owner's PC run Node as
GitHub Desktop's Electron, see `docs/THEMATIC-LENSES.md`). Rerun the build after polity shapes change.

## Data and sources
| Output | Built from |
|---|---|
| `hex/board.bin` | land: Natural Earth `land.geojson` (the Köppen grid paints climate over seas, so it is not used for land); climate class: Köppen–Geiger (`koppen.bin`, majority per hex); vegetation: RESOLVE ecoregion biomes; relief and mean elevation: AWS Terrain Tiles zoom 4 (terrarium); rivers and lakes: Natural Earth; modern country (for Maddison) by point in polygon from `world-atlas` |
| `hex/owners.bin` | for every polity record, the hexes whose centre lies in its shape (a polity too small for any centre gets the hex at its label point), varint runs, identical sets shared |
| `hex/pop/<year>.bin` | people per hex: Stadestér 5-arcmin population rasters (MIT), built on HYDE 3.x (Klein Goldewijk et al., CC BY 4.0), 32 years from 4000 BCE to 2025. One u16 per listed hex: `code = round(log2(1 + people) * 2600)`. The HYDE originals at Utrecht sit behind a bot check, so this public copy is used |
| `hex/research.json` | baked from `data/research/tile-research.json` (chat-model replies, unverified); empty until a tile reply is accepted |
| `hex/meta.json` | cities: Reba, Reitsma & Seto 2016 (Chandler + Modelski V2 files, from the Stadestér repository); wonders: Wikidata rule below; country codes; population years |

## Rules
### Fixed geographical tile names (owner, 29 Nov 2026)
Latest owner rule: **no two tile titles may be the same**. Names stay fixed across eras and never change terrain. `python data/name-tiles.py` uses the authoritative JS grid through `data/tile-name-grid.mjs`. It writes `public/data/hex/names.json` and `data/research/tile-names-audit.json`.

**30 Nov update (supersedes the counts below):** a third source now names tiles that have no town: any GeoNames
place or natural feature whose point is inside the hex (`data/raw/geonames-all/allCountries.zip`, downloaded with
the owner's yes; CC BY 4.0). 67,742 tiles are named and 16,809, mostly far north, keep coordinate locators.
`name-tiles.py` finds Node itself (GitHub Desktop's Electron) and checks its hex maths against `grid.ts`.

29 Nov output: **84,551 unique titles**, checked after Unicode normalisation and uppercase display. **24,676 tiles have exact-tile settlement names**: 5,987 from Natural Earth and 18,689 more from GeoNames cities500. Same modern country where known. 2,771 settlement tiles need administrative region/country or coordinate disambiguation. The remaining 59,875 use explicit `Tile · latitude, longitude` locators. Those are honest identifiers, **not researched toponyms**. No Near guesses or broad physical labels remain. A settlement label does not imply it existed in every era or filled the whole tile.

Inputs: `data/raw/low-hanging-fruit/natural-earth-populated-places.geojson` (7,342 points), Natural Earth public domain; `data/raw/geonames/cities500.zip`, countryInfo.txt and admin1CodesASCII.txt from https://download.geonames.org/export/dump/ (CC BY 4.0, commercial use with credit). GeoNames live settlements/administrative seats only: PPL/PPLC/PPLG/PPLA*, not suburb, abandoned or historical-only feature codes. Both point sources must fall inside the exact authoritative JS hex. Natural Earth remains preferred where supported. Undated populations rank names only, never fill numerical population. GeoNames modification dates are not observation dates. Names/source credits and licence links appear in Help and every tile card. Reviewed Wikidata CC0 English labels correct selected aliases, including Nur-Sultan to Astana, via tracked current-city-labels.json. The raw label snapshot hash/revisions are retained; a label does not establish city existence in earlier eras. Source and board/owner SHA256s are in the audit. Generate names alone after a board change; do not rebuild terrain just to rename tiles. The earlier physical/nearest naming method is superseded.

**Owner Channel correction:** `data/hex-sea-overrides.json` marks hex 74562 (1.40625 E, 51.11569 N) sea. The coarse city-forced-land step had included Dover/Folkestone's shared hex in the Channel crossing. `data/remove-channel-bridge.mjs` removes only this board record and its matching population codes, and removes it from compressed owner lists; Dover and Folkestone remain on nearest remaining coastal land hex 74561 with original population series. All other terrain bytes and population codes are preserved. `data/build-hexes.mjs` applies the same explicit overrides after city land placement, so future full builds cannot restore the bridge. Tests assert that exact tile is sea and England cannot reach Paris by land hex adjacency. This is the only authorised terrain correction; do not change other terrain to supply names.

**Global value vetting:** food, production and unsupported wealth are TBD in cards, full banners, yield plates and numeric lens legends. Auto-inferred market/farm districts are withheld. Nonpopulation legacy AI stats are archived; see FILL-VALUES.md. Internal gameplay estimates remain simulation inputs, not researched values. Population, terrain facts and sourced capital flags stay available. No style/layout redesign.

### City tiles (owner, 30 Nov 2026; supersedes the spacing and ownership rules below)
Owner: "demarcate what tiles are city tiles per era", "same cities per era", "2-4 tiles apart ideally unless its
like a major major close to soemthing else", then "we need to place more cities first".

- **One fixed set per history era** (`src/data/history-eras.json`), baked to `public/data/hex/city-tiles.json` by
  `data/build-city-tiles.mjs`. Tiles and Painted read the same file; the regular map draws no cities.
- **Sources:** hand-written lists in `data/cities/*.txt` (about 5,900 places: name, position, years lived, `*`
  great-city years; **approximate, from general knowledge, not cited research**) plus the recorded cities in
  `meta.json`, which keep their population figures.
- **In an era** if lived at the era's middle year, or great at any time during it. A city founded late in a long era
  therefore shows from the era's start (Baghdad in 336 BCE to 842 CE), and one founded just after the middle waits
  for the next era.
- **Spacing:** ordinary city tiles never touch (two steps or more); great cities may sit side by side. A recorded
  figure of a million or more also counts as great. One city per tile. Order: great, great in some era, recorded
  population, population grid on and round the tile, age.
- A coast city on a sea tile moves to the nearest land tile within two steps; 63 small-island places have no
  board tile and are left out (terrain unchanged).
- **Population shown:** the recorded city figure where one covers the year, otherwise the tile's grid estimate
  marked "≈". Painted uses a nominal drawing size for unrecorded places and shows no number.
- **Owner:** a city tile belongs to the polity holding the city's own position (not the tile's centre), smallest
  shape first. A port outside every border takes the polity within 0.25° if its tile would be unowned; with none
  that close it stays unowned. Applied inside `Board.ownersAt` once the tiles load (`applyCityOwners`), so Tiles,
  Conquest and edit agree; edit-painted tiles still win. This is consistency with our approximate borders, not
  verified sovereignty. `data/build-city-ownership.py` and its metadata in meta.json are no longer used.

Rebuild after editing a list: run `data/build-city-tiles.mjs` with Node. `data/test-tiles.mjs` fails if the file is
stale, a city is off land, two ordinary cities touch or the sample cities go missing.

### City additions, ownership and spacing (29 Nov 2026)
**30 Nov correction:** a city whose source point lies in no polygon (ports on the simplified coast, such as New
York, Lisbon and Venice) keeps its own land tile; it is no longer withheld. This overrides any wording below
that requires such a tile to be unowned. **Four-step spacing and ownership are for Tiles only**; the Painted view
shows every city at its source coordinates. One source error is removed at build time: the 1975 figure filed
under Memphis, Egypt. A figure from 1800 on is no longer joined to one 800 or more years older (`CITY_BREAK`):
the older figure holds for 200 years, then the city is unlisted until the newer one.
`src/hex/cities.ts` supplies the same deterministic selection to Tiles and Painted: resolve source-point ownership for the displayed year, then take largest recorded populations first, breaking ties by name/hex. Latest owner correction: **minimum distance four hex steps**. Each accepted marker excludes distances zero through three, including water and date-line wrap. Distance four is allowed; the previous five-step minimum is superseded. Hidden source city records and their population series remain intact. The display subset is not a census or a change to population grids.

`python data/build-city-ownership.py` intersects each original city point with `public/data/polities.geojson`, including wrapped longitudes, and saves sorted record memberships in `hex/meta.json`. Runtime chooses the smallest active polygon (same overlap/tie ordering as Board.ownersAt); a coastal/border marker may move at most one adjacent tile to match that holder. If ownership cannot be reconciled, the marker is withheld; unowned points may show only on unowned land. This is consistency with our approximate map borders, not independent proof of historical sovereignty. Conquest recolours the resulting marker with its current controller. Painted uses the same tile positions.

Four reviewed source additions: Reykjavík (municipality 138,772, 2025), Kigali (administrative city 1,745,555, 2022), Doha (municipality 1,186,023, 2020), Port Moresby (National Capital District 364,125, 2011). These are different administrative scopes, explicitly labelled in cards, and source claims remain marked unverified. Hold the one observation after its date through 2026; never project it backwards to ancient eras. Abuja and Suva populations are held for scope/source review. Six capital influence flags cover retrieval year 2026 only. All are Wikidata structured CC0 data; locations are Natural Earth public domain. Do not import undated POP_MAX or make up ancient city populations.

Method: preserve source snapshot `data/raw/wikidata-city-expansion-2026-11-29.json`; run `python data/research/collect-city-expansion.py` once to stage new source-only replies/manifests; review and dry-run, then receive the explicit `era-012-source-city.json` through `era-017-source-city.json` paths with `data/research/receive.py`. These were already received, not owner paste tasks. `node data/add-research-cities.mjs` converts only accepted `display_city` records to metadata (preserving all original city series); checks each new marker's owner for every supported year. Then run `python data/build-city-ownership.py` and `node data/build-research.mjs`. A full build-hexes invokes both city metadata steps. Never run a full board rebuild just to add cities.

Audits: `city-expansion-source-audit.json` (claim IDs, revisions, dates/scopes), `city-placement-audit.json` (four source-city placements and ownership spans), `city-ownership-audit.json` (polygon fingerprints and missing source-point coverage), all under data/research. `data/check.ps1 -Build` checks unique titles, source fingerprints, spacing/ownership over 42 sampled years, every supported year of the four additions, date bounds and distance-three/four/date-line edges. Unresolved coastline points can reduce the display subset; source observations are retained.

### Bulk source pass and annual output anchors (29 Nov 2026)
57 further city observations were accepted across a geographically screened batch (120 candidates, 71 countries); 63 candidates remain held for date/reference/scope/country checks. All 57 additions appear in 2026. Total source city list is 1,763 (original 1,702 + 61 dated additions); 645 markers show in 2026 under ownership/minimum-four spacing. The original 1,702 city records are unchanged. New city populations are whole Wikidata entity claims, not a standardised metro series; source dates, references, claim IDs, revisions and boundary caveat remain explicit. Current English labels update only sourced added-city names, retaining their original alias; numerical replies are immutable.

175 more current capital flags were accepted (2026 only, no earlier date inferred), with unique Natural Earth city-ID joins and exact source-point holder checks. 47 capital joins were held. Previously accepted current flags are deduplicated.

141 modern annual GDP anchors were received from MPD2023's exact 2022 Full data rows; **134 can be allocated**, seven small states have no usable population tiles and stay flagged/TBD. Do not alter terrain to force these totals onto the board. Modern country identifiers join Natural Earth to map QIDs; realms that merge dependencies and unresolved territorial/economic scope are held (28 country records). No historical empire total is inferred from present-day country GDP.

New optional era-slot fields: `wealth_total_2011usd`, `wealth_from`, `wealth_to`. The total is source GDP/person × source population (thousands × 1000), **annual 2011 international dollars**, not revenue, treasury or a wealth stock. Population enters only this multiplication; existing population totals/grids are not replaced. Receiver validates a finite positive total up to 1e16 and integer bounds containing the reference year inside that era. This pass is bounded **2016–2026**, with **2022 source date**. Bake converts once using the agreed USD_PER_GOLD (1,571.52 × 32.15075 dollars/kg), then `applyResearch` allocates the fixed output total by current tile people. Tile sums conserve the anchor; tile values are explicitly allocated estimates, not measured output. The source anchor stays fixed within the bounded era, not a new annual observation. Wealth fills polity rows/strip, tile strip, banner and numerical wealth lenses only where this researched source is available. Unknown countries/years remain TBD. Food/production/luxuries/troops/tech/tier/core/happiness are not inferred.

Reproduce: run `node data/research/bulk-city-candidates.mjs`; preserve Wikidata API snapshots (`wbgetentities`, claims/labels/info for those QIDs, batches of 20) and a P36 statement/rank/start/end SPARQL snapshot for active country QIDs under data/raw/bulk-2026-11-29. Source acquisition URLs and SHA256s are retained in bulk-source-audit.json. Download the official MPD2023 workbook using data/download-maddison.mjs (Windows trusted TLS curl was used after Python's certificate-store error), then use bundled Python with openpyxl to run `data/build-maddison.py --review-modern`. This reads exact rows and both bibliography worksheets into ignored reviewed-2022.json, without replacing public/maddison.json. The collector `python data/research/collect-bulk-sources.py` stages NEW, one-time source-only replies/manifests. Dry-run and receive the explicit `*-source-bulk.json` paths through receive.py. These 195 receipts (era-018–212) are automatic source records, **not owner paste tasks** or completed full-era research. Then regenerate names, research-city metadata, city ownership (after coordinate/addition changes), and baked research using the existing commands above. Original replies are never edited or overwritten.

Tracked audits: bulk-source-audit.json (inputs, joins, source quantities/rows/claims/revisions), bulk-source-held.json (specific holds), current-city-labels.json (current alias labels), existing placement/ownership/naming audits. Public attribution: data/maddison-sources.html retains the full Sources and Maddison original sources worksheets and dataset/paper/licence citations; project output conversion/allocation is labelled as a modification. GeoNames is credited in Help and tile cards. All sources permit commercial reuse with the required attribution.

- **Owner of a hex** in a year: the active polity records' hex sets painted largest first, so a smaller
  shape (vassal, enclave) shows over the realm around it; the same order as Conquest.
- **Terrain by era:** a hex's base land type comes from today's Köppen class, but in the Tiles view the
  Biomes lens's climate model is run for the **middle of the slider year's history era**
  (`src/history-eras.ts`), and a hex whose centre class differs from today's takes that class's land
  type, texture, marks and yields. Terrain changes only when the era changes (owner request, 27 Nov).
- **Yields** (`landYields`): food from land type (grassland 2, plains 1, tundra 1, desert/snow 0), river
  +1 (desert floodplain +3), coast +1, rainforest −1, marsh +1; production from plains, woods, taiga,
  rainforest, hills; mountains 0 food and 2 production. Wealth: the tile's output itself (below).
- **People:** the population grid for the year, blended geometrically between the two nearest grid
  years; never fewer than the recorded cities on the tile. **GDP** = people × the modern country's GDP
  per person (Maddison 2023, present-day borders; world average where a country has no series). These
  are estimates and the panel says so.
- **Wealth = gold = GDP (owner, 27 Nov):** one currency, called **wealth** and shown with the gold coin icon.
  A tile's wealth is its output counted in gold, 1 wealth = 1 kg of gold a year, so wealth adds up across
  tiles to the polity. It is a game currency for balance, not a claim that wealth is only gold. Maddison's GDP is in constant 2011
  prices, so one rate converts every era: the 2011 LBMA average, US$1,571.52 per troy ounce × 32,150.75 oz
  ≈ US$50.5 million per tonne (Roman Empire c. 150 CE comes out near 1,400 t, close to the ~1,500 t the
  polity sheet derives from sesterces). The Wealth lens is gold per person a year (grams).
- **Tile panel (owner, 27 Nov):** no stats row; the city's population sits under "Citizens", above the person
  icons; a plain tile shows its estimated people under the title.
- **Cities:** original Reba et al. points, interpolated geometrically; a city disappears 200 years after its last
  figure unless it is on Modelski's 2000 list. The four dated CC0 additions hold only through 2026; shared ownership/spacing rules above apply to every displayed marker. Banner tag rule: wonder city (a standing wonder on or next
  to it), great city (top 5), port city, river city. Growth: annual rate over the past 50 years.
- **Districts** (cities ranked in the top 120 or over 100K): market where the tile's GDP per person is at
  least 1.2× the world's; harbour on a coast; farms where the surrounding tiles yield at least 1.3× the
  average land tile's food. Each takes a free neighbouring tile.
- **Wonders:** the 7 Seven Wonders of the Ancient World (dates from Wikidata, two destruction dates added
  from Wikipedia), the top 120 cultural World Heritage properties by Wikipedia language count that have
  an inception date (shown from it to any dissolution date), and the top 40 natural ones (always shown).

## Research on tiles (28 Nov 2026, handoff task 4)

**National resource observations, 30 November.** Source rows in data/research/resource-source-observations.json are baked into hex/research.json by data/build-research.mjs. resourceAt looks up the national reading for the historical holder and slider date. Each resource reading keeps its year, units and source. National readings appear in the existing resource cells and use a polity scope label on tiles. Resource placement and gameplay yields continue to use their own data.

**30 Nov TBD-only troop contract:** numeric totals now use `troopsTotal`/`totalTroopsPerPerson`; no new arm classification is assigned. `troops_year` permits a troop-only reply to keep its own source date while preserving an existing output anchor. Existing typed inputs are read-only compatibility. Untyped located garrison totals remain floors; sums exceeding the national total are flagged. Cities, population records, terrain/borders and drawing/layout are outside this change. See RESEARCH-BATCHES.md, Total-only troop migration, for receipt/prompt rules. Production/luxury/food numerical units are proposed only (FILL-VALUES.md); wait for owner approval.

**TBD display pass, owner 29 Nov (superseded the same day: removed at the owner's request, tile card restored):** shared 23-field era checklist in every tile card, implemented in `src/research-fields.ts`/CSS and `src/hex/tiles.ts`; see [POLITY-STATS.md](POLITY-STATS.md#era-research-tbd-review-owner-29-nov-2026) for the full list and review workflow. All review fields initially say TBD; earlier population/terrain/wealth estimates and controls are retained in a collapsed existing-figures section. Calculation/storage is unchanged. Wait for owner layout/scope review before filling.

**Owner reaffirmed 29 Nov 2026: research by era, not every individual year.** The research unit is one polity × history-era slot, with one representative set of figures and located details. Keep the actual date/period and scope of the evidence as provenance; source dates do not create additional research obligations. The slider can derive intermediate views from that slot and the existing population/border data. Those views are computed estimates, not newly researched annual observations. Do not require annual research or automatic extra slots for events. Add exceptional finer detail only when useful and explicitly justified. This reaffirms the 27 Nov era-slot plan and supersedes the 29 Nov scale-up wording wherever it implies year-by-year research.

Owner, 28 Nov: "Follow population map", picked over splitting the unresearched remainder evenly. This
replaces the even split decided on 27 Nov. Code: `src/hex/research.ts`; checks in `data/test-tiles.mjs`.

**Flow:** accepted replies sit in `data/research/tile-research.json`; `data/build-research.mjs` turns them
into `public/data/hex/research.json`. `receive.py` runs it after accepting a tile reply; run it by hand
after rebuilding polity shapes or population grids. `data\check.ps1` fails when the baked file is stale.

**Which tiles:** a polity's figures go on the land it holds in history that year (same Wikidata id), only
inside the history era researched. Conquest and painted tiles move ownership, never the figures. Puppets
and colonies are their own polities.

**Rules, per statistic** (research first, then the tier default, then the old estimate):
| Statistic | With a researched total | With only a tier tag and rate | Otherwise |
|---|---|---|---|
| People | the total shared in proportion to the population grid; a researched or recorded city tile never below its figure | grid (a tier never sets population) | grid |
| Wealth | people × researched GDP per person | people × the tier's GDP per person | people × Maddison GDP per person |
| Troops | by arm: garrisons stay on their tile, the rest follows the people | people × troops per 1,000, garrisons as floors | researched garrisons only, else none |
| Tech | researched era | the year's era, one back if the tier lags | not shown |

- **Wealth unit (owner, 28 Nov, replacing gold at each period's value):** every researched and tier figure is
  GDP per person in 2011 international dollars (`gdp_per_person_2011usd`), the unit of the Maddison estimate,
  so the one 2011 gold price turns all of them into wealth. The checker holds values outside 200 to 250,000.
- A slot's figures are for one reference year. The bake keeps them as rates (researched people ÷ grid people
  on its tiles that year; output and troops per person), so other years of the era follow the map's growth
  and borders. In the reference year the tiles sum exactly to the population and troop totals.
- Cities or garrisons that exceed a total keep their figures, the other tiles get 0, and the panel says so.
- A researched population above 2× or below half the grid's is applied and flagged: the research may cover
  other land (for example a whole empire when the map shows the home country).
- Places go to the polity's tile at their coordinates, or a neighbouring one (coasts); others are ignored.
- Production, luxuries, influence flags and food notes are listed on their tile. Food and production
  numbers still come from terrain.
- **Shown:** the tile card's stat strip (people, food, production, wealth, resources, luxuries, influence,
  control, tech era, troops by type; TBD until filled, [FILL-VALUES.md](FILL-VALUES.md)), its "Places" list
  when research gives places, its "Research" section (this tile's cities, then the polity's people, wealth,
  troops and tech with where each came from), Food conditions under "The land", and the lenses, happiness weighting and Conquest, which all read the
  same tile figures. Conquest takes troops and tech from the
  polity sheet first, then tile research.

**Not done or open:**
- The polity sheet's wealth row (`batches/`) is still tonnes of gold at each period's value, so it cannot be
  compared with the tiles' wealth.
- Region shares and units, and the tiers' production and luxury indices, are stored but unused.
- City banners and the city card's headline still show the Reba figures, not researched city populations.
- No polity-panel stat strip and no influence score.

## Modes on the board (27 Nov 2026)
Regular view, Tiles view, Conquest and Edit share one tile record (`src/hex/world.ts`): history (the
polity shapes of the slider year) with a mode's override on top. The board, cities and population grids
load once (`src/hex/store.ts`) for every mode.

### Tile mode: moving troops (owner, 24 Dec 2026)
Owner: "can u change tile mode attack to be more like civ moving troops". **Play in Tile mode is now turn-based with
armies on the board.** The spreading fronts below stay for Play in Learn and Painted, and Grand strategy.
Rules `src/hex/march.ts`, screen `src/hex/march-ui.ts`, shared nation setup `src/hex/nations.ts`, checks
`npm run test:march`. Our own rules and numbers.
- **Armies.** A nation's troops take the field as 1 to 10 armies (square root of its tiles ÷ 2.5): one in each big town,
  the rest spread along its frontier. The counter shows its soldier (spear, sword, musket, rifle or tank by tech) and men.
- **Moving.** 4 moves a turn (6 from the Long 19th Century, 8 from the World Wars). Open ground 1, hills, woods or marsh 2,
  mountains 3, a river +1; a fresh army can always take one step. One army a tile; marching onto your own joins them.
  Next to an enemy army you stop. A click out of reach is a standing order that carries on each turn.
- **Taking land.** A tile is yours when your army steps on it. **Taking a town takes the land round it** (each tile
  belongs to the nearest town at the start). Lose the capital and it moves to the biggest town left; lose the last
  town and the whole nation falls.
- **War.** Walking into another nation's land, or attacking, is war; the screen asks for a second click first.
- **Fighting.** Attack an army beside yours. Strength is men × tech; the defender gets the ground (hills 1.4, mountains 2,
  and so on), +25% dug in and +50% in its own town. Attacker loses up to 45%, defender up to 70%; at 2 to 1 or better the
  defenders break and you march in. One attack a turn.
- **Sea.** From a coastal tile click a coast across the water: 8 grid hexes a turn; landing on an enemy is at half strength.
- **Buttons.** Next army, End turn (Enter), Dig in, Split, Stand down, Join, Raise/Reinforce (from the reserve, at a town),
  Hire troops (treasury to reserve), Offer peace.
- **Economy.** A turn pays a quarter of a year's wealth; the reserve grows towards the ceiling; a resting army in its own
  land refills from the reserve.
- **Computer nations** raise armies, march at the nearest enemy army or town, attack at even odds or better, make peace
  when far weaker, walk into empty land, and from turn 8 sometimes attack a much weaker neighbour (the player from 20).
- The numbers are Claude's first tuning, checked headless (about 1,500 CE: 124 nations, 431 armies; 60 computer turns
  take 2 s; 159 towns taken and 26 nations gone). The owner has not played it.

### Conquest (owner design, 27 Nov 2026; attacking redone 23 Dec 2026)
Owner, 23 Dec 2026: "we can make attacking work like terriotrial.io and openfront". Rules in `src/hex/conquest.ts`
(headless checks: `npm run test:conquest-hex`), panel and drawing in `src/hex/conquest-ui.ts`. Our own code and
numbers; nothing is copied from either game. This replaces the instant ratio attacks and declare-war button.
- Any slider year; nations are the polities alive then (grouped by Wikidata id). Real time, in Tile mode.
- **Click land to attack.** The Send slider (default 30%) sets the share of your troops. A front spreads tile by
  tile from the shared border, leaning towards the clicked tile, and stops when its troops run out. No
  declaration: attacking is war. Clicking a name only shows that nation.
- **Tile price** = (your wild price + defender's troops per tile × 2 × their tech / your tech) × ground (hills
  1.4, mountains 2, jungle or marsh 1.3, river 1.2, desert or ice 1.2). Wild price = 0.3 × your starting troops
  per tile (at least 3). The defender loses one tile's share of troops with each tile.
- **Speed:** tiles a second = front length × 0.08 × √(front strength / defender strength), the factor held
  between 0.04 and 0.25, and at least 1.5 tiles a second.
- **Open land** (no owner) is taken the same way at the wild price.
- Opposing fronts cancel each other by strength. "Call back" returns 75% of a front's troops. Offering peace
  returns all of them and turns fleets back.
- **Fleets:** a click on a coast you cannot walk to sends a fleet (0.25 game s per hex, 2 to 14 s; three at
  most). It takes the beach and a front spreads inland. A landing too weak for the beach is driven off.
- A nation is annexed when its last tile falls, so islands and cut-off parts need fleets. Puppets then go free.
- A taken tile starts at 51% core and gains 1 point a second; it counts for people and wealth by its core.
- Troops regrow towards a ceiling (1.5 × the start ratio of troops to people), fastest at about half of it.
  The treasury can still hire troops.
- Computer nations (every 4 to 8 s): answer an enemy when over 55% of their ceiling and at least 1.1 times as
  strong; spread into open land; after 30 s sometimes attack a much weaker neighbour (the player only after
  90 s); offer peace when losing.
- Tech multiplier by era: Copper 1, Bronze 1.35, Iron 1.8, High axial 2.5, Cosmopolitan 3.3, Iron Century 4.5,
  High Middle Ages 6, Renaissance 8, Early modern 11, Revolutionary 15, Long 19th Century 20, Roaring 20s 27,
  Depression/WWII 36, Postwar 50, Optimism 66, Digital 90. Starting troops and tech from the polity sheet's
  curated research where present, else 1% of the people and the era of the year.
- The numbers above are Claude's first tuning, checked only by headless simulation; the owner has not played it.
- The old square-grid simulation (`src/game/sim.ts`, `scenario.ts`, `map-conquest.ts`, `public/data/game/`)
  is no longer used by the map; `starting-stats.ts` still supplies the sheet figures.

### Edit (alt-history) on tiles (27 Nov 2026)
With edit mode on, the Tiles view's tile panel has an "Alt-history edit" section: give the tile to any
polity alive that year, paint many tiles to one polity (click to paint), reset a painted tile, and make a
city the capital of its owner (badge "CAPITAL"). Stored on the current branch (`src/edit.ts`): `tiles`
(hex index → `{ o: polity id, y: year painted }`) and `capitals` (polity id → hex index), where the polity
id is the Wikidata id, else the name, because a polity is stored as many year-by-year records. A painted
tile belongs to that polity from the year painted on, in every year the polity exists. Branch files carry
both fields (`cleanTileEdits` validates them on import). The regular map shows painted tiles as hex patches.

## Occupation on the regular map (owner, 27 Nov 2026: no tiles outside the Tiles view)
Conquest and edit mode count in tiles, but the regular map never draws hexes (`src/hex/occupation.ts`).
Three states per former polity record (owner, 27 Nov 2026), counting land tiles only:
- **Partly taken:** the changed tiles become a smoothed, slightly irregular front line (steady between
  redraws) trimmed to the record's real borders and coast. Leftover scraps holding none of the defender's
  tiles go with the patch. Opacity follows core.
- **Fully occupied** (every tile, core below 100%): its real shape, recoloured; border and name stay.
- **Annexed** (every tile to one owner at 100% core; edit-painted tiles always count as 100%): one merged
  shape with the owner's own land. The old border, name and province lines are removed
  (`setMerged` in `src/main.ts`), and clicking it opens the owner.

Smaller polities lying over a shape and not taken are cut out. Shapes come from
`public/data/polity-shapes/`; clipping uses `polygon-clipping` (MIT).

## Puppets (owner request, 27 Nov 2026)
A realm member (records' `m` field) is a **puppet** of the realm's head (`src/hex/puppets.ts`): the home
state listed in `HEADS` (British, Spanish, Portuguese empires), else the polity carrying the realm's name.
Realms with no head (Taifas, Spring and Autumn states, Five Dynasties) are leagues of equals and stay
independent. Puppets wear the head's colour; in Tiles their edge with the head or a sister puppet is a thin
dashed line, and the tile and polity panels say "puppet of". In Conquest a family declares war and makes
peace together, puppets start no wars, a clicked puppet in the choose step selects its head, and annexing
the head frees its puppets. Admin provinces (docs/SUBDIVISIONS.md) are already part of their polity.

## Happiness (owner, 27 and 29 Nov 2026)
A figure per tile (`src/hex/happiness.ts`; `npm run test:happiness`), **TBD** until it is filled in
`public/data/hex/happiness.json` or set in edit mode ([FILL-VALUES.md](FILL-VALUES.md)). This replaces the
27 Nov rule that every tile starts at 50%; 50% is now only where the edit slider starts.
- Tile card: one bar with the population section.
- **Tiles only** (owner, 30 Nov: "get rid of the happiness bar per polity"). The polity panel and the Conquest
  panel in Play show none, and no polity average is worked out. This replaces the 29 Nov Play average.
- Edit mode sets one tile or all of a polity's tiles, from the shown year on (branch field `happiness`:
  hex index → `{ v, y }`). A set figure beats the filled one, on the card and in Play.
- Nothing in the game changes happiness yet.

## Play shows polities only (owner, 27 Nov 2026)
While Conquest is on, the lens dropdown is disabled, `setLens` refuses other map lenses and the Tiles view
is put back on its Polities lens. This replaces the earlier rule that other lenses paused the campaign.

## Lenses
Owners (light tint + borders), Terrain, Population (people/km², log), Per person (wealth per person,
grams of gold, log), Food, Production, Wealth (the tile's wealth, log). A data lens is a full-hex choropleth
with a legend card; art is hidden.

## Planned (owner decisions, 27 Nov 2026)
- **Research:** one slot per polity per history era; tiles add up to their polity. Manual research for
  great powers; every other polity-era gets a generic tier: great power (placeholder until researched),
  major, minor, undeveloped. Tiers set per-person rates (wealth, troops, production, luxuries), never
  population. Figures reach tiles by "Research on tiles" above. Packets and queue: [HANDOFF.md](HANDOFF.md)
  and [RESEARCH-BATCHES.md](RESEARCH-BATCHES.md), "Tile research packets" (the era-001 pilot is superseded).
- **Stats:** population, troops by type, tech era, wealth in gold, production, luxuries, food, influence
  (flags), core (tiles only). Still to build: the polity panel's strip of symbol + amount under the
  Wikipedia subtitle.
- **City icons by era × influence bracket**, overlaid on the tile's biome art (today: skyline size by
  population, style by era).
- **Influence is a numeric resource per tile; the banner/panel badge names its bracket** (owner, 27 Nov).
  Some names come from criteria rather than the number (a capital is "Capital" whatever its score); the
  rest from the amount: very high = "Wonder city" (Rome), high = "Great city", middling names such as
  "Trade hub" or "Town", low = "Backwater". Today's badge is a stand-in rule (wonder, top 5, port, river).
- **Conquest on hexes** instead of the square grid.

## Known limits
- Opening the view covers the map (`src/view-cover.ts`) until everything on screen has drawn, at most 30 s (owner, 29 Nov 2026: it looked broken while filling in). Year changes redraw in place, uncovered.
- Hexes shrink towards the poles (Mercator); anything counted per hex uses real area.
- Climate through time is the Biomes lens's rough regional model, not a reconstruction.
- GDP per person follows present-day borders; cities after 2000 hold their 2000 figure.
- Phone layout checked at 375 px wide on 27 Nov (panel and legend fit); not tested on a real device.

## City list audit, 30 Nov 2026 (owner: "a decent amount of cities per era, not too many nor too little, none important missing")
- **Spacing is by distance in km, not steps.** The board is Mercator, so a tile is narrower toward the poles. Ordinary
  cities keep 2 steps in the tropics, 3 from about 37 degrees and 4 from about 54 (`minDistanceAt`, src/hex/cities.ts). Europe had
  been getting about twice its share of city tiles; it now sits near its share of people.
- **Large recorded cities** (250,000 or more at the era's middle year, `BIG_FIGURE`) may stand beside another city like a
  great city (Jeddah beside Mecca, Liege beside Cologne).
- **Generated places for Asia.** `data/make-modern-cities.py` writes `data/cities/modern-asia.txt` from GeoNames
  cities500 (CC BY 4.0): towns of 40,000 to 100,000 or more in China, India, Pakistan, Bangladesh, Japan, Korea, Nepal,
  Sri Lanka, Myanmar that no listed place covers within 0.3 degrees. A file named `modern-*.txt` is gated in the
  build: an era shows such a place only where the population grid puts 60,000 or more people on and round it
  (`GATE_PEOPLE`). Dates are therefore a density guess, not a founding date.
- **Fixed:** Athens and Sidon in 1200-601 BCE, Seleucia and Ctesiphon (one tile, now "Seleucia-Ctesiphon"), Tianjin,
  Philadelphia, Dalian, Shenzhen, Dongguan, Foshan, Suzhou in the modern eras.
- **Audits** (rerun after any change to the lists): `python data/audit-cities.py` (named important cities per era),
  `python data/audit-cities-big.py` (recorded cities of 100,000+ with no tile within 0.6 degrees),
  `node data/audit-cities-regions.mjs` (people% / city% per region). Known and accepted: Hong Kong and Shenzhen share a
  tile; places that appear inside an era's span after its middle year (Carthage, Rome, Meroe, Singapore) wait for
  the next era; sub-Saharan Africa and the Americas are thin before 1500 because the lists are.
- Result: 3,075 city tiles in 2026 (was 3,440), 1,310 in 1500 (was 1,494), 526 in 600-337 BCE (was 305).

## City gaps and crowding, 18 Dec 2026 (owner: "an absurd amount of cities but also big gaps")
Measured first, on the population grids, with `node data/audit-cities-gaps.mjs [era ...]` (env `CELL`, `TOP`, `GAP_KM`):
the share of people living more than 250 km from any city tile, the biggest clumps of them, and the "redundant"
ordinary towns whose catchment (the tiles nearer to them than to any other city) holds under 15% of an even share.
Before: from 1918, 23-30% of city tiles were redundant (700-890 towns); 24% of the world's people in 600-337 BCE, 17%
in 336 BCE-842, 12-15% in 843-1572 and 5% in 1573-1775 lived more than 250 km from a city (sub-Saharan Africa, the
Americas, the Great Lakes, Siberia); 68% in 1200-601 BCE and 82% in 3300-1201 BCE (the Ganges plain, the Deccan,
Bengal, central and western Europe, the Yellow and Yangtze basins).
- **Pruning (`pruneByCatchment`, data/build-city-tiles.mjs), eras from 1573.** An ordinary town (not great, not famed,
  no recorded figure of `BIG_FIGURE`) whose catchment holds under `MIN_SHARE` (0.0001 = 1/10,000) of the world's people
  is dropped, lowest first, repeated until none is left, never leaving a place more than 250 km from another city.
  Earlier eras keep every listed city: their lists are short, the places real, their grids too coarse to rank towns.
  `MIN_SHARE` is the dial for "too many": 0.00005 keeps about 2,600 in 2026, 0.00012 about 2,200.
- **Gap fill (`fillGaps`), eras from 336 BCE.** From the pool `data/cities-pool/geonames-pool.tsv`
  (`python data/make-gap-pool.py`: 52,217 GeoNames places of 8,000 or more, CC BY 4.0) the build takes, one at a time,
  the place serving most of the people still more than 250 km from a city, until the best left would serve under
  `GAP_MIN_SHARE` (0.00003) of the era's people. A filled place is a density guess like the gated Asian towns: where
  the grid puts people, the board shows somewhere for them to live; the date is not a founding date.
- **Earlier eras (10,000-337 BCE):** `data/cities/gap-ancient.txt`, about 300 hand-listed archaeological sites and
  centres (Neolithic villages, Harappan and later Gangetic and Deccan sites, Longshan, Liangzhu, Hallstatt and La Tene
  centres, Greek and Etruscan colonies, Olmec to Hopewell). Written from general knowledge, positions good to a tile,
  spans approximate, none cited. A modern town would say nothing about 3000 BCE, so these eras are not generated.
- **Result:** 2,293 city tiles in 2026 (was 3,075), 1,570 in 1500 (was 1,310), 1,122 in 336 BCE-842 (was 824); redundant
  towns 10% (was 23%); people more than 250 km from a city: 0.2% in 2026, 1.6% in 1500, 2.5% in 336 BCE-842.
  Still open: 62% in 3300-1201 BCE (was 82%), 46% in 1200-601 BCE (was 68%), 19% in 600-337 BCE (was 24%), 89-95% before
  3300 BCE. The rest is where the grid puts people but no settlement a map can name is known (north Bengal and Assam,
  the Paris basin and the north European plain, the Guinea coast, the Russian forest zone); filling it would be
  guessing. Rerun both audits after any change to the lists, the pool or either dial.
