# Painted view

**16 Dec 2026: withheld from Learn.** The owner requires historical material without guesstimates. This view contains invented roads/fields/ships and reconstructed city displays; it remains in Edit. See docs/MODES.md, Historical-only Learn. Do not restore it to Learn until its historical content is audited or its invented/reconstructed layers are removed there.

Owner, 27 Nov 2026: the map should "look like the inkarnate", then "just like the tamriel thing
stylistically" (reference: a painted Inkarnate-style map of Tamriel). Style only: all art is ours, drawn in
code; nothing from Inkarnate or any game.

Status: **built into the app** (not committed on 28 Nov; the owner has not judged it yet).

## Storybook: the first painting, kept (owner, 25 Dec 2026, latest)

Owner: "old painted was nice stylistically just a bit jumbled esp with the text ... save all the tile styles of painted youve made even
if we dont use them on the world map, just so other players can use them. new painted is slightly better. we can sort it out later."
The first painting is a look of its own beside Oil and the seven finishes (`src/painted/storybook.ts`, `firstTreeLook`): its patchwork
ground, golden woods, roads and farms, Almendra town names, wide coloured edges and dotted borders. Which towns show and where names go
is the new painting's, so the lettering no longer piles up. **Rule: a Painted style is never deleted; a rebuilt one joins the list.**

## Rebuilt calm (owner, 25 Dec 2026, latest)

Owner: "painted is a fucking MESS holy shit man lock in". Everything used to be drawn everywhere, each stamp with its own dice. Now:

- **Ground** is one quiet wash per climate, leaning towards the same paper tone; two coast rings instead of four.
- **Mountains** stand only where the land is high and steep (`range` in `render.ts`), and a whole range wears one coat (`region`).
  **Woods** have an edge and one main tree each; plains are open. Grasses and flowers are drawn at `SMALL` of their listed share.
- **Towns**: fewer (`smallest`), further apart, and below `FAR` design pixels a small sign instead of a drawing of streets (`SIGNS`). A far-out
  town whose name does not fit is left out. Roads start at `FAR`, fields at 26,000, wayside buildings at 40,000 pixels of world width.
- **Borders** run over land only. The polity shapes follow the coast to about 25 km, so their outlines cut across bays; `data/inland-borders.mjs`
  keeps the stretches with no sea beyond them and softens the corners (`node data/build-tiles.mjs borders`, 21 MB of tiles). Drawn under the towns:
  a soft edge in the realm's colour and one thin ink line. A shape changed in the editor keeps the editor's own outline.
- **Towns and waters** are both in Fell; only realms are Cinzel. This replaces Almendra and the round ink dots below.

## Lettering and borders (owner, 25 Dec 2026, earlier)

Owner: "make fonts better match painted mode, look up inkarnate and similar sites and see how they handle place names and borders".
Looked at reviews and guides, not the tools themselves: Inkarnate curves its text and draws kingdom borders with a path of dots or dashes; label
guides prefer a soft pale breath behind letters to a hard outline. Built from that, with our own drawing:

- **Realms** are Cinzel capitals in oxblood, each line bowed along an arc (`letter()` in `src/labels.ts`, only while Painted is on).
- **Towns** are Almendra, a calligraphic hand, in upper and lower case. **Seas and oceans** are named for the first time, in wide Fell
  italic that bows and leans (`waters.ts`, names as maps use them now). Names a player writes use the same italic.
- **Borders** are a wide watercolour edge in the polity's colour with a trail of round ink dots along the line (`restyles` in `view.ts`).
- Fonts are free ones (OFL), served from `public/fonts` with their licences. Quiet, Large and None still work.

## Looks and lettering (owner, 24 Dec 2026)

"Expand painted style and options and make the text less noticeable." `src/painted/looks.ts` holds eight looks (Oil, which is the
painting as it was, Parchment, Gouache, Autumn, Midwinter, Night, Ashen, Jade scroll): [picture](mockups/painted-looks.jpg).
A look is worked out pixel by pixel from the finished tile, so tiles meet without a seam and hand-painted marks take it too; it goes on
before the names. Night adds the towns' own light. Names are **Quiet** by default (small brown ink, thin pale edge), or Large (as
before) or None; hovering or choosing a polity brings its name up to full strength. Roads can be left out. All are remembered in the
browser and are part of a tile's address. Learn's and Strategy's painted styles always use Oil. To add a look: one entry in `LOOKS`, one
case in `finishPixel`. Try it: `LOOK=night.quiet.1 node data/painted-picture.mjs ...`.

## Using it

- "Painted" button between Map and Tiles. URL: `&painted=1` with the Polities lens.
- Borders box (left of the screen, under the view switch on phones), remembered in the browser.
- It is a Polities view: choosing another lens or Tiles leaves it. Clicking a polity, edit mode and Play use
  the ordinary map layers on top.

## How it works

| File in `src/painted/` | Does |
| --- | --- |
| `view.ts` | button, MapLibre `painted://` protocol, workers, two raster layers, light border styles |
| `worker.ts` | paints tiles off the page, with a cancellable queue |
| `geography.ts` | loads land, water, height, climate, polity names and cities; volcanoes typed here |
| `tile.ts` | how large things are painted at each zoom |
| `render.ts` | paints the ground, and the year's places (fields, roads, ships, towns, names) |
| `stamps.ts` | all the art; mountains and hills are small lit height models |
| `noise.ts` | seeded noise, so tiles join and repaints match |

- Two layers: **ground** (repainted only when a lake drains) and **places** (repainted by decade, by quarter
  century before 1000, at most every 1.2 s while the timeline plays).
- Everything is seeded in world coordinates, so neighbouring tiles join.
- Zoomed out, tiles are painted larger and shrunk (`stretch`), and town pictures shrink further than names
  (`townScale`, `townIcon`).
- One worker on touch devices, up to three otherwise; sharper screens get tiles up to 1.5 times denser.
- Land, lake and river layers of the flat map are hidden while painted; paint settings are restored on leaving.

**30 Nov:** Painted shows every city with a figure for the year, at its source coordinates; its own label layout thins crowded areas. The rules in the rest of this paragraph now apply to Tiles only. City placement and spacing use `src/hex/cities.ts`. Markers use the selected hex centre; ownership follows source-point polygon membership, with at most one hex of coastal/border correction. Largest active city wins at distances below four steps; distance four is allowed. Unreconciled markers are withheld; source records/population series remain intact. Regeneration and limitations: [TILES.md](TILES.md#city-additions-ownership-and-spacing-29-nov-2026).

## More looks (owner, 23 Dec 2026)

Owner: "dont overrwirite any wordbuild stuff just make more granularity and styles... more looks and variations of the
exisitng ones spread properly. new culutres and sies for the city icons". `src/painted/variety.ts` adds; every stamp in
`stamps.ts` stays in use, and mountains, trees and towns keep their positions.

- **Ground:** a third tone per climate that comes and goes in patches; red deserts.
- **Mountains and hills:** 4 more coats each, table mountains, stone towers (south China), 23 more volcanoes, at rest.
- **Trees and plants:** 14 more trees, cactus, grasses, flowers, reeds, date palms along desert rivers, oases.
- **Sea:** icebergs, floes, reefs, rocks, whales; six more kinds of ship by the look of the port.
- **Farms:** paddies, vines, orchards, terraces, green and gold fields, by climate.
- **Towns:** 19 looks (`STYLES`) in 7 sizes; new sizes are burg (50,000), great (1 million) and mega (5 million).
  `cityStyle(lng, lat, year, pop)` picks the look from broad rules by region and year. **Decoration, not a claim about any
  town.** Correct a wrong region there and add the case to `data/test-painted.mjs`.
- New art is made when first needed, so each painter only makes what its tiles show.

Pictures without a browser: `node data/painted-picture.mjs <out.png> <west> <south> <east> <north> <year>`, or `towns` /
`nature` for sheets of the art. Checked that neighbouring tiles join exactly at zooms 3 to 6. Not seen in the app.

## More peoples, places and grounds, and painting by hand (owner, 24 Dec 2026)

Owner: "flesh out street mode and wordlbuild mode". Nothing drawn before was replaced.

- **Town looks** (`cultures.ts`): 28 more from history and 6 invented (Elven, Dwarven, Orcish, Shadow, Arcane, Ruins). The
  invented ones are only set down by hand. `places.ts` shares the new looks among real towns by region, year and size.
- **Sizes and layouts:** farmstead and giant city are new; towns can be round, a planned grid, a star fort, on a crag or a harbour.
- **Special grounds** (`grounds.ts`, `wild.ts`): marsh, mangrove, salt, badlands, lava, heath, lavender, sand sea, autumn and
  blossom woods, bamboo and others, placed in rough ovals where they are known for; four invented ones by hand only.
- **Landmarks** (`landmarks.ts`): pictures by group, and `WONDERS`, real places with **approximate years**. After its last
  year a wonder is a ruin, or gone.
- **Wayside buildings** when close in: mills, shrines, castles and the like, by the look of the country.

All of this is decoration. Town looks, wayside buildings and ground ovals make no claim about a place.

### Painting by hand

**🖌 Paint the world** in the Painted options opens the panel (`build.ts`). Brushes: country, raise land, dig sea, lake, peaks,
mountains, hills, flatten, woods, clear. Lines: river, road, long wall. Pictures: towns (look, size, layout, name), landmarks,
names. Also shift, remove, undo, redo, and "only from the year shown on". Keys: `[` `]` size, Space moves the map,
Ctrl+Z, Ctrl+Y, Esc.

- Each stroke is a **mark** (`marks.ts`) on the world chosen under Edit; the first stroke starts a world. The real map data is
  never changed. Marks go along in a world's export and are checked on import. Limits: 3,000 marks, 300 points a stroke.
- `view.ts` keeps recent tiles, so a stroke repaints only the ground near it. The panel sketches it until the tiles are ready.
- Tiles mode and the flat map do not show marks yet. Painted land has no owner, tiles or yields.

Pictures with marks: `MARKS=marks.json node data/painted-picture.mjs ...`. Checked by script: `data/test-painted.mjs`, and the
panel's buttons, strokes, pinch, undo and export in a simulated page. **Not seen in a browser.** The time a stroke takes to
appear in the app was not measured.

## Data and what is not historical

| Layer | Source | Note |
| --- | --- | --- |
| Borders, polity names | Cliopatria (Seshat), CC BY 4.0; Natural Earth from 2016 | approximate, often disputed |
| Coast, rivers, lakes | Natural Earth, public domain | rivers are the sparse 50 m set; historic lakes by year |
| Height | AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1 and others) | `public/data/painted/height.png`, about 20 km per pixel |
| Climate | Köppen–Geiger, Rubel et al. (1951–2000) | **present-day** climate in every year |
| Cities, populations | Reba, Reitsma & Seto 2016 plus 61 dated Wikidata CC0 additions, via `hex/meta.json` | every city with a figure (Tiles alone applies ownership and spacing); administrative scopes differ |
| Volcanoes | 12 typed into `geography.ts` | |
| Mountain, hill, tree shapes and placement | generated from height and climate | decoration |
| Woods, fields | invented | no historical land cover |
| Roads, ships | invented | no data source |

Rebuild the height picture: `python data/build-painted.py` (`npm run data:painted`; needs
`npm run data:hex:download` first, plus Pillow and numpy). Font: IM Fell English, SIL OFL, `public/fonts/`.

## Checked, 28 Nov (browser pane)

Desktop 1280 px at map zooms 2.4, 5 and 7.6; 375 px; years 1500–1610; Borders on and off; Map, Painted and
Tiles switching; leaving by lens; polity panel; Play up to choosing a nation. Type check and production build
pass.

## Limits

- Opening the view covers the map (`src/view-cover.ts`) until everything on screen has drawn, at most 30 s (owner, 29 Nov 2026: it looked broken while filling in). Later pans and year changes paint in place, uncovered.
- Not tried: a real phone (speed, memory), a capture or edit patch on top of the painting, the published site.
- First load and each new area take several seconds to paint; timings in the browser pane were unreliable.
- Trees and mountains are scattered anew at each whole zoom level.
- Close zooms look plain and soft: the height data is coarse and there are few towns to show.
- Publishing needs `public/data/painted/height.png` and `public/fonts/` committed.

## Mockup (dev server only)

`painted-mockup.html` (`src/painted/mockup.ts`): Italy and the Alps, 1500, with switches for names, borders and
roads; `?full` shows the painting alone. Saved picture: `docs/mockups/painted-italy-1500.jpg`, taken with
headless Edge (`--headless=new --window-size=2200,2407 --virtual-time-budget=90000 --screenshot=<file.png>`,
a throwaway `--user-data-dir`).

## Swapping in painted art

`makeStamps` in `stamps.ts` is the only place that makes stamps; each is an image plus the point that sits on
the ground. Transparent PNGs of our own can replace them (art brief in [HANDOFF.md](HANDOFF.md); no loader
yet).

**Cities (30 Nov 2026, supersedes earlier notes):** Painted draws the same per-era city tiles as the Tiles view, at each place's own position ([TILES.md](TILES.md), "City tiles").
