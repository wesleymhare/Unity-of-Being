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
| `models.ts` | the 100 models |
| `catalog.ts` | the toolbar groups, costs and figures, and the six sites |
| `town.ts` | land, building rules, growth, undo, saving; no drawing |
| `ground.ts` | paints the ground, zones, streets and the soft shade round each thing's `feet` |
| `look.ts`, `view.ts` | light, camera, shadows, the surface shader, the thumbnails |
| `ui.ts`, `street.css` | toolbar, cards, pointer, touch, keys, clock |

## Rules (all figures invented)

- 64 by 64 tiles. Zones grow within 2 tiles of a street, when people want them and there is power and water (the first 60
  or so people and jobs do without). Shops, offices, apartments and industry can take four lots.
- Mood starts at 50: +12 for each of learning, health, safety and fun in reach; less for smoke, shortages and no work.
- Money comes from homes and jobs. Click it for endless money.
- Undo (60 steps) puts back only the tiles of that action. The town is saved in the browser (`uob-street`) and as a file.

## Checks

`node data/test-street.mjs` (in `data\check.ps1`). Pictures: `node data/street-picture.mjs <out.png> [site|corner|models]`: the same models, ground, light and
surfaces, drawn without a browser, so change the shader in `view.ts` and this script together.

## Next

People: reuse Third Place's 3D models (`vicki3d/vicki.glb`; no rig or animation yet). Not built: moving cars, people,
links to the world's own cities, slopes.
