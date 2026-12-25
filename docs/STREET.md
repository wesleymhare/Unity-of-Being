# Street mode

Owner, 23 Dec 2026: "a cute cartoon-realsitic city builder with pedestrians u can control sims style... for now no peds
just a lightwieght city builder"; then "dont copy cityrt exactly make it lean towards civ and sims 4 and city skylines
more birght and cartoony too". Status: **built, not seen in a browser by Claude** (AGENTS.md: the owner does visual
checks). The page logic was run in a simulated page; the 3D drawing was checked through offline pictures of the same models.

**The look (24 Dec 2026):** [street-look.png](mockups/street-look.png). The owner turned down four flat-coloured styles
("these dont really look great") and asked for "how civ 6 looks up close in the cam + the cartoonyness of city skylines and
sims 4 overlaid on it". What that means here, from studying the four games:

- Every surface is painted: thick rows of roof tiles, siding, brick, stone, planks, grass. No plain coloured blocks.
- Chunky detail: deep eaves with a pale board, cornices, corner boards, sills, porches, chimneys, rims round flat roofs.
- Trees are clumps of leaves, lit from above as one round thing. Pines are tiers of boughs.
- Low warm sun, blue shade, soft dark shade where things meet the ground. No outlines.
- Quiet walls and ground; the strong colours go on roofs, awnings, doors and flowers.

Look references, for style only (nothing taken from them): The Sims 4, Civilization VI, Cities: Skylines, CityRT (owner's
screenshots). All models are ours, made in code. three.js (MIT) draws them; it loads only when Street is first opened.

| File in `src/street/` | Does |
| --- | --- |
| `surface.ts` | the 21 painted surfaces, made in code; no three.js |
| `shape.ts` | solids, roofs, windows and leaf cards. A colour is `'#rrggbb'` or `'#rrggbb/surface'`; large walls and roofs pick a surface themselves; no three.js |
| `models.ts`, `kit.ts`, `east.ts` | the models (398 with every age); `east.ts` holds the Eastern Mediterranean pack's |
| `ages.ts`, `ancient.ts`, `medieval.ts`, `early.ts`, `industrial.ts` | the ages: names and matches, then each one's buildings |
| `moving.ts`, `traffic.ts` | vehicles, animals and street lamps; how traffic drives, no drawing |
| `rooms.ts` | ready-made rooms and houses, and copies of the player's own |
| `made.ts`, `pieces.ts` | building by hand: what stands where, and the 103 pieces |
| `peds.ts`, `crowd.ts` | the peds' bodies, and where they walk ([PEDS.md](PEDS.md)); no three.js |
| `packs.ts` | supporter packs ([PACKS.md](PACKS.md)) |
| `catalog.ts` | the toolbar groups, costs and figures, and the six sites |
| `town.ts` | land, building rules, growth, undo, saving; no drawing |
| `civic.ts`, `places.ts` | the town hall and seasons; towns set at the map's cities |
| `ground.ts` | paints the ground, zones, streets and the soft shade round each thing's `feet` |
| `look.ts`, `view.ts` | light, camera, shadows, the surface shader, the thumbnails |
| `ui.ts`, `street.css` | the bottom bar, cards, pointer, touch, keys, clock |

## Zoning, themes, and a city Street has no map of (owner, 25 Dec 2026, latest)

Owner: "can we add a zoning paint too that like autobuilds stuff of that stat for you in that area and a theming thing too that
autobulds stuff of that theme pack in that area ... street mode make a pop up that says we dont have this city data but according to
the world state it has (info by lens ...) and then you can make new cities too. and resoucres and such track across all modes. except
learn ... should only be historical factual stuff." No street places are built beforehand; packs only add things to build with.

- **Zoning** (`src/street/plan.ts`, `develop`): paint an area for a bit of everything, homes, shops, offices, industry, learning, health,
  safety, fun or food. Streets are laid on a grid that carries on from any already there and joined to the town; services, zones, power
  and water follow. You pay for what it builds; one undo takes all of it back (`Town.change`).
- **Themes** (`Town.theme`): paint an area in an age or a pack. What stands there turns into its match and what grows there later follows.
  Each tile keeps its own style (`look`), saved with the town. What a pack has no look for stays as the town's own age has it.
- **The pop-up** (`src/world-brief.ts`, `ask` in `ui.ts`): a city's button opens Street with what every mode knows: people, holder, land,
  climate, ecoregion, yields, districts, resources, troops. Recorded figures are sourced; yields, districts and troops are Tile mode's
  estimates and labelled so. **Build it from this** lays out a city as large as the map says, in that year's buildings, with those districts
  (`cityTown`; the layout is invented), or start on empty land.
- **New cities**: an empty land tile in Tiles has "Found a city here". Name it, and it stands in Tiles, Painted and Strategy from that year
  (`StreetTown.p`, its people). Learn never shows it.

## Generic Modern (owner, 25 Dec 2026, latest)

Owner: "we shouldnt build any street places bc thats a LOT of cities, we can just do the packs. at launch we should just have a generic theme ...
call that theme generic modern make some more, especially for like poorer parts of world and nst just american suburbs and also generic city
towers". So: **no place packs and no hand-built real cities**; the launch theme is Generic Modern (style '', once called Today).

New in `src/street/modern.ts`, all free, no country meant:
- **Self-built homes** (zone 7, 8 looks): concrete frames with the next floor's bars showing, brick and block, tin and boards, walled compounds, stacked rooms.
- **High-rise homes** (zone 8, 3 point blocks and 4 estates) and **Shops with homes above** (zone 9, 6 shuttered shophouses).
- **Five city towers** in Offices: glass box, concrete fins, twin towers on a mall, round hotel, set-back spire.
- **Things:** minibus stand, open-air market, petrol station, dirt pitch, water point, phone mast; a brick kiln among the workshops.
In an older age or a pack's style the three zones take the look of Houses, Apartments and Shops. The town Street opens with shows all of them.

## One bar, the town card and the phone (24 Dec 2026)

Owner, on the two bars as built: "also two bars is a bit much any way to ocnsende them into one? like maybe move the city stats
top left, time and speed and weather top right, city values like money and happiness spread under each building icon it
manages", then "replace asked of the town with the level and demands and hovering will give prompts of whats asked of the town
to grow for each demand bar and make u progress sort of like a cheat sheet". **This replaces the two-row bar and the needs and
asked-of-the-town panels.** White and grey only.

- **One bar** (building): Town / By hand, the categories, Find, undo, redo. Each category has the figures it looks after under
  it: Homes people, Commercial money, Industry jobs, Services care, Utilities power and water, Parks mood, City art fun. The
  old Zones group is now three: Homes, Commercial, Industry.
- **Top right:** speed, day, time of day; under them the eye and hammer, turn and zoom, map, town hall, packs, menu.
- **Top left, the town card:** name, level and how far to the next, what is wanted (Homes, Shops, Work), how it is doing
  (power, water, mood, learning, health, safety, fun) and anything that has happened. Hovering a bar opens its sheet: how the
  town stands, who is asking and how far along, what raises it, why it matters, and buttons to open the category or colour the
  map. Hovering the level shows the ladder and the one thing to do now. On a touch screen a tap opens the sheet. The words
  are in `cheat.ts` (no drawing; tested in `data/test-street.mjs`), repeating the rules in `town.ts` and `civic.ts`.
- **Watching** (the eye): the town card stays; the corners keep the town hall's picture and moodlets, name and money, the
  clock and round buttons for town hall, map and menu. As before, taxes and by-laws cannot be changed while watching.
- **Phone** (760 pixels and under), owner: "the phone UI is fucked at the bottom and way overcluttered at top". At the top: the
  folded town card, a time button (opens speed and time of day) and a three-dot button (eye and hammer, turn, map, town hall,
  packs, menu, Find). At the bottom: every category on two rows of seven with Town / By hand and undo and redo, nothing
  sliding or floating. Figures are shortened (2.9k). Zoom is two fingers. The advice toast is replaced by the card's "Do now".
- One set of controls: `wear()` in `ui.ts` moves them between the four layouts (`SEATS`, `PHONE`). Icons are ours
  (`icons.ts`). `totals().served` is the share of residents near each need. Item pictures are trimmed to fill their tiles
  (`filled()` in `view.ts`).

## The bar, building by hand, and the time of day

Owner, 24 Dec 2026: "UI based on cityrt / cims build mode / city skylines buildmode? basically just a bunch of sleek cute
stuff at the bottom. hell let them build shit wall by wall item by item like the sims if they want", and "a time of day
slider".

- Everything sits at the bottom: picture cards, then round buttons, then a strip with the town's figures and the clock.
  Three modes: **Town** (zones, services, parks), **By hand**, **People** (press a face to find them).
- By hand, a tile is 8 by 8 squares and there are three storeys. Drag a box for a room; doors and windows go into the wall
  nearest the press. Walls up or down, roofs on or off, storey up or down. It is free, and it cannot stand on a street or a lot.
- The time slider runs the whole day: sun, sky, lamps and windows. It is separate from the town's days and money, and is not
  saved with the simulation. `look.ts` holds the curve (sunset about 18:20).

## The house maker (25 Dec 2026)

Owner: "great if we could have a sims style building maker and furtniture thatd be dope too". **By hand** is now **House**
and works more like The Sims 4's build and buy modes (credited under Sources):

- Choosing House steps to the nearest two-by-two of open ground and rules the squares on everything open or already built.
- Furniture is sorted by room (tabs over the tiles): Bedroom, Living, Kitchen, Dining, Bathroom, Study, Fun, Lights.
- 19 more pieces: wardrobe, chest of drawers, bedside table, mirror, corner sofa, coffee table, bean bag, aquarium, kitchen
  island, bar stool, dining table, shower, washing machine, easel, piano, guitar, pool table, arcade machine, treadmill.
- Eleven paint colours. A painted piece saves as `thing|turns|colour`; the colours each drawing gives up are in `MAIN`
  (`pieces.ts`), so a new piece needs a line there to take paint. Old saves are unchanged.
- A hand: drag a thing to move it, or click to pick it up and again to put it down; Copy leaves the first where it is;
  R turns, the colours repaint what is held, Esc lets go. One undo step.
- Ready-made rooms and houses, walls, doors, floors, roofs, storeys and copying a room are as before. Building is free.

## Ages

Owner, 24 Dec 2026: "add maybe some peds and builds and props and stuff for different eras". Today, Classical, Medieval, Early
modern and Industrial, all free. An age is chosen for a new town or under Zones. It sets what the zones grow, the landmarks on the
bar, how streets are laid (asphalt, great flags, earth, cobbles, setts), the lamps, who walks about, and what they drive.
**Rebuild all** turns every building into its match in the chosen age; undo brings the old town back. A landmark keeps the figures
of today's thing it stands in for (`of` in `catalog.ts`, `role()`), so balance is the same in every age.

The ages are a toy: rough dates, invented towns, a European mix. Nothing here is a historical claim, and none of it reaches Learn.
Other parts of the world are the obvious next step, one file each like `medieval.ts`.

## Life in the streets

- **Traffic** (`traffic.ts`): keeps right, follows, gives way at junctions and to people, thins out at night. Cars, vans, a bus and
  bicycles; carts, riders, coaches, cabs and an omnibus in the older ages. Pigeons on the squares.
- **People** have five needs (rest, food, fun, company, freshness) and go where they are short. They sit on benches, chat, dance,
  garden, walk dogs and use the furniture of hand-built houses, going in by a door. Their card shows the needs, and asks: go home,
  use something (when anything is hand-built), sit, dance, wave.
- **With each other** (25 Dec 2026, owner: "character interaction wtih each other and builds and furniture"): pick someone, then
  click another person or one of the names under Nearby: chat, tell a joke, dance, wave, argue. The first walks over and both do it.
  Each meeting moves how they stand (rival, acquaintance, friend, good friend), shown on the card. Idle people who fall to talking
  grow friendlier too. Bonds last only while those two are about: they are not saved.
- **With what is built:** every piece of indoor furniture that can be used has a use (`USE` in `crowd.ts`), and when something is
  put down up to three people nearby come to try it. Ground floor only: nobody climbs the stairs yet.
- On a phone the card is a low sheet at the bottom, so the person stays in sight.

## The rest of the interface

- **Map and coloured views** (the folded-map button, or M): mood, the four services, smoke, and where zones can grow.
- **Rooms** under By hand: 13 ready-made rooms, houses and gardens, and **Copy a room** for the player's own (kept in this browser).
- **Find** searches everything to build. Keys: 1 to 9 pick a group, R turns, Page Up and Down change storey, H hides the buttons.
- Menu: **Take a picture** saves a PNG.

## Springy hair and clothes (24 Dec 2026)

Owner: "jiggle physics for UoB and TP peds". Kept small and cartoony. Every point of a ped has a looseness (0 to 1, set in
`Third-Place/peds3d/pack.py` and `extras.py`): long hair, hems, cloaks and bags most, a soft belly a little, never the chest.
Two things move them, both in `src/street/peds.ts`: `bounce` is built into the walking poses (so Third Place's pictures have it
too), and `swing` is a spring for each person that drags on setting off, swings on when they stop and goes out in turns.
The shader in `view.ts` (`dress`) applies the spring. After changing looseness or `bounce`, run `pack.py`, then `sprites.mjs`.

## The town hall, seasons, and towns from the map (24 Dec 2026)

Owner: "some more meat on the bones of street mode."

- **Town hall** (`civic.ts`, button in the bottom strip): the town's rank from hamlet to great city, with a gift at each step; three
  rates of tax; six by-laws; up to three requests from townspeople, with a reward and a time limit; events with two answers, some
  only in certain ages or seasons; and a diary. A finished town that is opened for the first time gets no gifts for its size.
- **Seasons** change every 30 days on all land but tropical and desert: blossom, red leaves, frost, and the light with them. A tree is
  saved as it was planted and only drawn differently (`inSeason`). The garden trees built into house models stay green. Can be turned off.
- **Towns from the map** (`places.ts`, under Menu): type a city that is on the map in the year it stands at. The town takes its name, its
  age from the year (Bronze Age and older cities get the Classical buildings), and its land from today's climate there. **The town is
  invented**, and the menu says so. Up to 12 towns are kept in the browser, one for each city and year; going to another puts this one away.
- Picture: [street-seasons.jpg](mockups/street-seasons.jpg), from `SEASON=Winter node data/street-picture.mjs <out.png> corner`.

## Rules (all figures invented)

- 64 by 64 tiles. Zones grow within 2 tiles of a street, when people want them and there is power and water (the first 60
  or so people and jobs do without). Shops, offices, apartments and industry can take four lots.
- Mood starts at 50: +12 for each of learning, health, safety and fun in reach; less for smoke, shortages and no work.
- Money comes from homes and jobs. Click it for endless money.
- Undo (60 steps) puts back only the tiles of that action. The town is saved in the browser (`uob-street`) and as a file.

## Checks

`node data/test-street.mjs` (in `data\check.ps1`). Pictures: `node data/street-picture.mjs <out.png> [site|corner|hand|models]` (settings at the top of the script): the same models, ground, light and
surfaces, drawn without a browser, so change the shader in `view.ts` and this script together.

The interface itself can only be seen in a browser. 24 Dec 2026: built the site, served `dist` from a short Node script and
pictured it with a hidden Edge on a throwaway profile (`--headless=new`, driven over its debugging port) at 1280, 900 and 390
pixels wide. It touches none of the owner's browsers. Serve `.mjs` as JavaScript or the map's worker fails.

## Next

- The owner looks at the one bar, the town card and the phone layout. Claude has only pictured them with a hidden browser.
- Not built: people climbing to upper floors, slopes, ages outside Europe and the Mediterranean, and a town that changes its city on the map.
