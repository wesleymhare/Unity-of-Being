# Street mode

Owner, 23 Dec 2026: "a cute cartoon-realsitic city builder with pedestrians u can control sims style... for now no peds
just a lightwieght city builder"; then "dont copy cityrt exactly make it lean towards civ and sims 4 and city skylines
more birght and cartoony too". Status: **built, not seen in a browser by Claude** (AGENTS.md: the owner does visual
checks). The page logic was run in a simulated page; the 3D drawing was checked through offline pictures of the same models.

**Waiting for the owner:** which look. Four styles of one street corner: [street-styles.png](mockups/street-styles.png)
(1 Toy town, 2 Golden hour, 3 Natural, 4 Candy). The app uses 1. The settings of the others are `LOOKS` in
`data/street-picture.mjs`; port the chosen one to `src/street/look.ts` (and its colour grade to `shape.ts` and `ground.ts`).

Look references, for style only (nothing taken from them): The Sims 4, Civilization VI, Cities: Skylines, CityRT (owner's
screenshots). All models are ours, made in code. three.js (MIT) draws them; it loads only when Street is first opened.

| File in `src/street/` | Does |
| --- | --- |
| `shape.ts` | solids with one colour per face; brightens every colour; no three.js |
| `models.ts` | the 97 models |
| `catalog.ts` | the toolbar groups, costs and figures, and the six sites |
| `town.ts` | land, building rules, growth, undo, saving; no drawing |
| `ground.ts` | paints the ground, zones and streets |
| `look.ts`, `view.ts` | light, camera, shadows, edge lines, the thumbnails |
| `ui.ts`, `street.css` | toolbar, cards, pointer, touch, keys, clock |

## Rules (all figures invented)

- 64 by 64 tiles. Zones grow within 2 tiles of a street, when people want them and there is power and water (the first 60
  or so people and jobs do without). Shops, offices, apartments and industry can take four lots.
- Mood starts at 50: +12 for each of learning, health, safety and fun in reach; less for smoke, shortages and no work.
- Money comes from homes and jobs. Click it for endless money.
- Undo (60 steps) puts back only the tiles of that action. The town is saved in the browser (`uob-street`) and as a file.

## Checks

`node data/test-street.mjs` (in `data\check.ps1`). Pictures: `node data/street-picture.mjs <out.png> [site|corner|models]`.

## Next

People: reuse Third Place's 3D models (`vicki3d/vicki.glb`; no rig or animation yet). Not built: moving cars, people,
links to the world's own cities, slopes.
