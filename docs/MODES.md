# Modes: Learn, Turn-based, Worldbuild (owner, 22 Dec 2026)

Owner: "maybe get rid of play mode and we'll just make tile mode a mode called turn-based we'll make painted a mode
calleed worldbuild, and learn will be the deafult mode with historical data. other modes will have gusteimates for
stuff." Also: "the learn mode stuff still has all the play mode values please remove all those and restore the
originaldata". This supersedes the Learn / Play / Edit sections below.

| Mode | Button | Views | Tools | Figures |
| --- | --- | --- | --- | --- |
| **Learn** (default) | `learn-btn` | Map, Polities only | none | the sources' own |
| **Tile mode** | `turns-btn` | Tiles | Conquest | estimates and game values allowed |
| **Worldbuild** | `world-btn` | opens Painted; Map, Painted, Tiles; every lens | Edit | invented |
| **Street** (planned) | disabled | isometric sims and city builder | | invented streets |
| **Text** (planned) | disabled | Invisible Hand, one pack per era (`data/era-packs/`) | | written per era |

Folding Edit into Worldbuild was Claude's suggestion, built on the owner's "prepare UoB for these new modes".

## Layer test (owner, 23 Dec 2026)

Owner: "can we do a layer test - one place in every mode? with third place / invis as its own mode ... JUST FOR NOW AS A
TEST. and we can also limit the 'scope' of each mode... lets make biome mode its own full mode... learn will be confined
to human history. street to just 2026 for now. maybe invisible hand could be a diff mode called text". Then: "do it on
moorpark, CA". This supersedes the table above where they differ.

| Mode | Shows | Years now | Later |
| --- | --- | --- | --- |
| Learn | historical map and lenses (Biomes no longer among them) | the timeline | human history only |
| Biomes | the map with the biome lens | the timeline | prehistory could come here |
| Tile mode | tiles, Conquest | the timeline | not prehistory |
| Worldbuild | painted, map, tiles, Edit | the timeline | |
| Street | Third Place | 2026 | |
| Text | Invisible Hand | 2026 | era packs |

- Street as Third Place and Text as Invisible Hand is Claude's recommendation on "idk what to do", for the test only.
- The timeline does not reach prehistory in any mode yet.
**Moorpark across every layer** (owner: "moorpark as the street area, the text city, everything"; "get rid of the
suboptions for worldbuild mode"):

- The site opens on Moorpark in 2026 unless the link gives a place or year. The map zooms to 15 (was 9).
- Map modes draw Moorpark's streets, parks and buildings when zoomed in, with a name marker (`src/town.ts`,
  `public/data/moorpark.geojson` from `data/build-moorpark.mjs`, OpenStreetMap ODbL, credited on the map).
  Tile mode's hexes are far larger than a town, so it shows the marker only.
- Street and Text are one game in one frame: the `moorpark-test` branch of Third-Place, in the worktree
  `../Third-Place-moorpark` (`start.ps1`, port 4238). Text is its Invisible Hand side, whose city is Moorpark.
  Local only; the published site says so.
- Worldbuild has no Map / Painted / Tiles switch; it is the painted world with Edit. Editing single tiles was only
  reachable through that switch, so it is not available for now.
- **Before the merge:** git tag `pre-moorpark-2026-12-23` in all three repositories, and runnable copies in
  `Documents\Backups\pre-moorpark-2026-12-23` (its README.txt says how).

**Renamed 23 Dec 2026** (owner: "rename it to tile mode maybe and we can make attacking work like terriotrial.io
and openfront"): Turn-based is now **Tile mode**, with real-time attacks ([TILES.md](TILES.md), "Conquest").
Older entries below say Turn-based; the button id is still `turns-btn`.

## Learn and the lens menus (owner, 22 Dec 2026, later the same day)

Owner: "get rid of pop and troops in learn mode. also learn mode doesnt have societies biomes etc restore that. make
all those like a subset or dropdown of learn only. turnbased should have its own subset moslty based on yields and
stuff. worldbuild shouldnt have any rn." This supersedes the lens column in the table above.

- Learn has no population or troops, no stat strip, and no game rows or AI fills (`src/learn.ts`).
- Learn has every map lens again: Polities, Peoples, Societies, Ideologies, Worldviews, Biomes. Some are schematic
  or unaudited (see the 16 Dec entry below); the owner asked for them back. Painted and provinces stay out of Learn.
- The lens list drops down under the active mode's button (click it to open or close). Learn lists the map lenses, Turn-based the tile lenses
  (Polities, Terrain, Population, Per person, Food, Production, Wealth), Worldbuild has none.
- Not built: a shared world across modes. Today a saved Edit world also shows on the map in Learn and in
  Turn-based tiles, and a Conquest is discarded when it ends.

## Earlier: Learn, Play and Edit (owner, 30 Nov 2026)

## Historical-only Learn (owner, 16 Dec 2026)

Owner: "learn we cant calculate stuff like that, gotta be historical. make sure theres no guesstimates in learn or anything like that". This supersedes the Learn population permission and all-lenses/Painted availability recorded below.

- Learn now offers the source political Map only. Painted has invented fields/roads/ships and interpolated cities; Peoples has unaudited footprints/lineage tags; Societies, Ideologies and Worldviews use schematic networks or regional/era classification rules; Biomes uses a schematic climate model. Those views are withheld from Learn pending source audits, preserved in Edit. Direct old view/lens links cannot bypass Learn. Approximate generated provincial borders and inferred puppet labels are also withheld.
- src/learn.ts filters the historical sheet independently of fillPolityRows. No tile-grid population sums, gold-equivalent game wealth, influence/tier scores, era-derived tech, control, happiness, research rates or unverified/AI fallbacks. The stat strip reads only this filtered sheet. Alternative figures are withheld rather than bypassing the filter.
- A quantity needs an explicit `ProfileRow.historicalObservation` source audit and `figureYear` equal to the displayed year. Its source/date remain visible. A source name or `unverified: false` alone does not prove an observation. Current adapters do not set this new flag, so numerical rows remain Unknown until individually audited; no existing research is silently certified. National resource observations also need observed-versus-estimated provenance before Learn may use them.
- **No Play resources in Learn (owner, 18 Dec 2026).** Food, Production, Luxuries, Wealth, Happiness, Tier, Influence, Control, Tech era and GDP per person are dropped from the Learn sheet entirely, not shown as Unknown, and the Learn stat strip is Population and Troops only. Play and Edit still read the unfiltered sheet and strip. Add a new game-only row label to `gameRows` in src/learn.ts.
- Source-backed descriptive facts and the source political boundaries remain. This is not a historical certification of every Wikipedia sentence or boundary. Their original provenance/limitations remain; source audit is still needed before expanding Learn.
- Next: audit existing source records for observed/estimated status, dates and territorial scope; extend the existing receiver/adapters to carry that evidence before enabling individual quantities or restoring a lens. Do not manufacture historical numbers to populate the UI.

Checks: data/check.ps1 -Build; Learn regressions in data/test-fill.mjs cover audited observations, wrong years, models, grids, AI, game values, alternate readings and immutable inputs. Owner performs visual review.

## Previous mode specification (superseded for Learn above)

Owner: "we can keep pops outside of play too because they are historically accurate. play mode can just be for
fun. maybe default mode is 'learn' mode? and then tile mode is only available in play. so polity, society, etc are
in learn mode, tile and polity are in play. painted can be in edit and learn, but not play." Agreed split ("eh sure
that works for now"):

| Mode | Map lenses | Painted | Tiles | Shows |
| --- | --- | --- | --- | --- |
| **Learn** (default) | all | yes | no | historical figures, including population |
| **Play** | Polities only | no | yes | the conquest game; game yields when built ([YIELDS.md](YIELDS.md)) |
| **Edit** | Polities | yes | yes | alt-history edits (tile edits need Tiles) |

`src/modes.ts`: the top bar has Learn, Play and Edit. The mode follows the existing buttons: Edit while the edit
panel is open, Play while a conquest runs, otherwise Learn. The view switch hides the views a mode does not offer,
and a hidden view goes back to the map. Learn ends Play or closes Edit; Play from Edit closes the editor first.
Edit stays disabled during Play (as before), so leave Play through Learn or "Return to history". A `tiles=1` link
opens on the map in Learn.

Not done yet: yields in Play only (YIELDS.md); Tiles' browse-mode yield cells and plates still show in Edit.
