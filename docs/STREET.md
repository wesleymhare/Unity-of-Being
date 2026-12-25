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

## Two bars: building and watching (24 Dec 2026)

Owner, on the mockups ([MOCKUPS.md](MOCKUPS.md), "Street mode's bars"): "do the second sims bar, and the cities skyline in white
EXCEPT it has the sims images themselves with the blue i and hovering shows the sims descritpion". **This replaces the round
buttons and the dark blue strip described below.** White and grey only.

- **Building** (top bar's "Edit this world" on, or the hammer): after Cities: Skylines II. A tool row (rank and how far to the
  next, demand, Town / By hand, the categories, Find, undo, redo, map, town hall, packs, menu) over a figures row (speed, day,
  time of day, name, mood, power, water, people, money). Above it the panel of tiles: ages as its tabs, what the tool can do
  in a small box to its left. Tiles carry only the picture and a blue **i**; hovering shows the card (name, price, upkeep,
  note, what it gives). On a touch screen, tapping the **i** shows the card without choosing.
- **Watching** (the eye, or "Edit this world" off): after The Sims 4's live mode. What people ask (town hall requests and any
  event), the town hall's picture in its mood's colour with up to four moodlets, the name and money, the clock, what the town
  has (tap Mood, Learning, Health, Safety or Fun to colour the town) and round buttons for needs, people, town hall, map, menu.
  As before, taxes and by-laws cannot be changed while watching, and packs are hidden.
- One set of controls: `wear()` in `ui.ts` moves them between the two. Icons are ours (`icons.ts`). `totals().served` is the
  share of residents near each need. Item pictures are trimmed to fill their tiles (`filled()` in `view.ts`).
- Wraps to two rows under 1060 to 1180 pixels; on a phone the watching screen stacks up from the bottom.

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
- **People** have four needs (rest, food, fun, company) and go where they are short. They sit on benches, chat, dance, garden, walk
  dogs and use the furniture of hand-built houses, going in by a door. Their card shows the needs, and asks: go home, sit, dance, wave.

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

- The owner looks at the two new bars. Claude has only pictured them with a hidden browser on the local build (below).
- Not built: people upstairs, slopes, ages outside Europe and the Mediterranean, and a town that changes its city on the map.
