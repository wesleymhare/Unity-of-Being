# Modes: Learn, Biomes, Tile mode, Painted, Strategy, Street

## Phones: rails fold (25 Dec 2026)

Under 760 pixels the round pictures down the left show only what is lit, with a small arrow. A tap opens the rail; picking something, or touching the
map, shuts it (`src/topbar.ts`, the end of `src/shell.css`). Learn, Tiles and Painted. Desktop is unchanged. The owner had not asked for this:
Tiles' two columns covered a third of a phone's map.

Realm names on the Tiles board step up or down to clear the city banners, or stay away when hemmed in (`LabelLayer.avoid`, `plates` in
`src/hex/tiles.ts`). Painted's realm names count their real, wider letters, so neighbours no longer run through each other.

## Strategy is the game, and one world for every mode (owner, 24 Dec 2026, latest)

Owner: "Get rid of play. Strategy will be the play mode with the Victoria / open front / territorial io discrete easy
conquering. And make sure every mode layers onto another properly and you can switch and pick up and edit any at any time.
Maybe a way to confine the space and time of a world in edit mode to keep things the same but disinclide other things
outside a drawn area?" This supersedes the Play column and "changing mode ends a game" further down.

| Mode | Opens on | Edit changes |
| --- | --- | --- |
| **Learn** | the historical map, all six lenses | polities and provinces; under Ideologies and Worldviews, a polity's class |
| **Biomes** (`biomes-btn`; took Text's place) | climate and wild land, back to the forming of the earth ([BIOMES.md](BIOMES.md)) | the world's climate, warmer or colder |
| **Tile mode** | the tile board | tiles, capitals, happiness |
| **Painted** | the painted world | the same editor, plus the painting tools |
| **Strategy** | the game, ready to pick a nation | pauses the game and edits the world it is played in |
| **Street** | the city builder | on: build. Off: only watch and direct people |

- **No Play button.** Strategy starts its game when it opens. Before a nation is taken the year can still be moved. Two ways
  to play, swapped with a button before the start: fronts on the map, or armies on the tile board (what Tile mode's Play was).
- **One click, one province.** A front is sent for the province clicked and goes home when it falls (`setGoal` in
  `src/grand/grand.ts`; "One province at a time" turns it off). The panel says what the province costs beforehand.
- **One world.** A world is a branch of `src/edit.ts`. The editor stays open from mode to mode on the same world, and every mode
  but Learn shows that world with the editor shut. Shared rules: `src/shared-world.ts` (no page; `data/test-shared-world.mjs`).
- **A game and its world stay in step** (`src/hex/keeper.ts`). Leaving Strategy, or pressing Edit there, puts the game on hold and
  writes the land that changed hands into a world of the game's own ("Kingdom of France, from 1500 CE"). The other modes show
  and edit it. Coming back takes those edits into the game, paused where it was. A game sets out from the world being shown.
  The game itself (armies, treasury, wars) lives until the page is closed; the land it won is saved.
- **Keeping a world small** (`src/bounds.ts`; in the editor under "Place, time and climate"): draw an area corner by corner, or keep
  what the screen shows, and choose the first and last year. Inside, nothing changes. Outside is covered in every view, has no
  names, answers no clicks, counts nobody on the tile board, and is not land in a game. An area cannot cross the 180th meridian.
- **A city is one place in every mode** (owner, 25 Dec: "if u build up paris in street mode u can play the same date in strategy
  instantly and then look at the state of the world in polities"; `src/street/link.ts`). A city's panel in Tiles, a province in
  Strategy and a town in the tile game have "Build Paris in Street". Street says which city and year the town is ("Paris in 1900")
  and has Strategy, Tiles and Polities under it: each opens at that city and that year. "Put this town there" (Menu) gives a
  town made from scratch a city. Leaving Street writes the town into the shown world (`Branch.towns`), or starts one named after
  it; a city only looked at is not written. **Game rule, Claude's first tuning:** the city's tile has its people and wealth times
  the town's people over those of Street's finished town (0.5 to 5 times), from that year on; its mood is the tile's happiness
  where none was set. A game on hold takes it in when it resumes. Learn stays real history: Polities opens the world in the editor.
- Not editable yet: Peoples and Societies (the editor opens over Polities from there). A town built for 1900 changes nothing in an
  earlier year, and conquest does not yet change the town in Street.

## Grand strategy and map styles (owner, 24 Dec 2026)

Owner: "change tile mode attack to be more like civ moving troops, and then maybe we can do a grand strategy mode with a
Hoi-style map and victoria 3 / openfront.io / territorial.io front-style attacking". Also "make room for different styles
per lens u can choose" and "grandstrategy mode can use the command style map, not the Ui".

- **Tile mode's Play is now moving armies, Civ-style, in turns** (`src/hex/march.ts`, `march-ui.ts`; how it plays:
  [TILES.md](TILES.md), "moving troops"). The spreading-front game is not gone: it is what Strategy plays.
- **Strategy** (`grand-btn`, mode id `grand`, `src/grand/`): the map is the painted world with colour over it (the
  "Command style" map, mockup Polities B), not Command's interface. Play is the front game of `src/hex/conquest.ts` with
  the land cut into provinces of about 14 tiles (`src/grand/grand.ts`): a front works through a province before it opens
  the next, and once it holds two thirds the rest gives up at half price a tile. Over the map: thin province borders, a
  heavy dashed line where nations at war face each other, an arrow for every front on the move and an army counter
  (`src/grand/draw.ts`). Edit is the usual editor. These numbers are Claude's first tuning, not played by the owner.
- **Map styles** (`src/skins.ts`, `src/skins.css`): a "Style" chooser under the top bar, per lens in Learn and for
  Strategy, remembered per lens in `localStorage` (`uob-style-<lens>`). A style recolours the map's own layers, adds a
  few of its own and gives every one of them back when another is chosen. Checked once, 24 Dec, with a throwaway page
  test that put each style on a stand-in map and ran MapLibre's own style checker over it (needs jsdom, which the project
  does not carry, so it is not kept); no one has looked at the styles on a real map yet.

| Where | Styles (first = what opens) | Owner's pick |
| --- | --- | --- |
| Strategy | Painted, Classic, Atlas | "command style map"; "polities now and A as alternative map lenses" |
| Polities | Classic, Atlas, Painted | the same three |
| Peoples | Watercolour, Classic | "peoples B" |
| Societies | Transit, Classic | "societies B with smoother curved lines and also faint area-paints like in societies current" |
| Ideologies | Stained glass, Classic | "worldviews A for ideologies" |
| Worldviews | Printed, Classic | "change worldviews to Ideologies A" (24 Dec, later; it was faint washes, "societies now for worldviews", until then). Printed: each class in its own colour with its own repeating mark, so classes read without colour. One layer a class, because a map pattern cannot follow feature state |

  Transit smooths each route with a curve through its stops (`curve`, centripetal Catmull-Rom). A new style = one entry
  in `STYLES` and one function in `dress` in `src/skins.ts`.

## Play and Edit in every mode (owner, 24 Dec 2026)

Owner: "rename worldbuild to painted. make a play/edit toggle for every mode for worldbuilding and easy playing" and "make
sure every UoB mode is editable and playable". This supersedes the Tools column and the separate Conquest and Edit
buttons below. One Play / Edit switch sits in the top bar; pressing the lit side again stops it.

| Mode | Play | Edit |
| --- | --- | --- |
| **Learn** | conquest on the map, from the shown year | alt-history of polities and provinces, on the map |
| **Tile mode** | armies moved tile by tile, in turns ([TILES.md](TILES.md), "moving troops") | give tiles away, move capitals, set happiness |
| **Painted** (was Worldbuild; id still `world`) | conquest over the painted world | the same editor, plus the painting tools |
| **Street** | building tools put away; pick people and send them places | the city builder (how it opens) |

- **Learn stays historical.** It no longer draws a saved alt-history world unless its editor is open; closing the editor or
  the game brings the real record back, and a note says "not history" meanwhile. Editing covers polities and provinces only:
  Peoples, Societies, Ideologies, Worldviews and Biomes cannot be edited yet.
- Changing mode ends a game (it is not saved) and shuts the editor. Pressing Edit during a game ends it too.
- Code: `src/modes.ts`. `conquest-btn` and `edit-btn` stay in the page, hidden; the switch presses them. `body[data-way]` is
  `look`, `play` or `edit`. Tests: `data/test-fill.mjs`.

## The modes (owner, 22 Dec 2026)

Owner: "maybe get rid of play mode and we'll just make tile mode a mode called turn-based we'll make painted a mode
calleed worldbuild, and learn will be the deafult mode with historical data. other modes will have gusteimates for
stuff." Also: "the learn mode stuff still has all the play mode values please remove all those and restore the
originaldata". This supersedes the Learn / Play / Edit sections below.

| Mode | Button | Views | Tools | Figures |
| --- | --- | --- | --- | --- |
| **Learn** (default) | `learn-btn` | Map, Polities only | none | the sources' own |
| **Tile mode** | `turns-btn` | Tiles | Conquest | estimates and game values allowed |
| **Worldbuild** | `world-btn` | opens Painted; Map, Painted, Tiles; every lens | Edit | invented |
| **Street** (23 Dec) | `street-btn` | its own 3D page over the map | city builder ([STREET.md](STREET.md)) | invented streets |
| **Text** (planned) | disabled | Invisible Hand, one pack per era (`data/era-packs/`) | | written per era |

Folding Edit into Worldbuild was Claude's suggestion, built on the owner's "prepare UoB for these new modes".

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

## Added 25 Dec 2026, beside everything that was there

- **Characters and Life** (`src/rooms.ts`, `public/rooms/`): pages of their own inside the site. What was written from memory (the provinces of 1188, tree of life traits) is not source checked and stays out of Learn.
- **Draw countries** (`src/borders.ts`, `src/deal.ts`): in Edit. Drop points, close the loop on the first one, drag points, press one to add another halfway. Blank slate hides real countries in Learn's edited world; the dice fills the screen. Drawn countries belong to the edited world (`Branch.lands`) and show in Learn while an edited world is open. Tiles, Painted and Strategy do not know them as nations: "Give this land's tiles" hands the land to a real country, which every mode shows.
