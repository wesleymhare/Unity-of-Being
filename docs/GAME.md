**Superseded 27 Nov 2026:** Conquest now runs on the Tiles hex board in both views with the owner's
instant-attack rules; see [TILES.md](TILES.md), "Conquest". The square-grid material below is history.

# Conquest on the polity map

## Current (26 November 2026, owner correction)
Conquest belongs on the regular map (`index.html`), at any year on its slider, with each polity's
historical starting figures. The separate preset-year game is superseded. `game.html` now redirects
old links to the regular map; no separate game renderer is launched.

Choose a year and press **Conquest**, click a polity, review its starting figures, then **Play as**.
The existing MapLibre map, historical borders, camera, zoom and polity sheets stay in place.
Conquered cells are painted on this same map. Pause, army share, hire and fort controls are in the
conquest panel. Return to history discards the session's changes and unlocks the year/edit controls.
History is frozen during a campaign; changing the start year means returning to history first.

**Biomes/lens restoration (27 Nov 2026):** all six historical lenses remain available during a
campaign. Viewing Biomes or another lens pauses conquest simulation, hides its ownership overlay
and restores normal lens clicks. Returning to Polities resumes unless the campaign was explicitly
paused. No campaign progress is discarded by switching lenses. The year remains fixed until Return
to history. The toolbar uses visible rows on narrower screens, rather than scrolling Biomes out of view.

### Starting figures
`src/game/starting-stats.ts` calls the regular sheet's `buildSheet`, with the same researched,
World Bank, Wikidata, Maddison and infobox inputs. Structured numbers travel with the selected
rows in `src/profile.ts`; no numbers are extracted from ambiguous prose. The preview and the
Starting stats and sources foldout distinguish recorded values, AI research marked unverified,
and game estimates. Numbers selected from a nearby year retain that year in the displayed note.
Present-day-border Maddison readings and distant readings remain game estimates for this purpose.

Owner approved estimates for gaps on 26 Nov. Local researched figures are read for all polities;
the selected polity's remote sources are requested before its Start button unlocks. On Start, up to
eight concurrent source lookups run, with an overall 20-second budget. Unavailable, unstructured,
or not-yet-loaded values use explicit game estimates. The final starting snapshot is frozen.
DeepSeek returns go through the existing batch validator; they remain marked unverified until reviewed.

The historical simulation path preserves starting population and standing troops exactly (including
zero), preserves the wealth tonnage without revenue/treasury multipliers, and uses the supported tech-era category on the sheet (owner replacement, 27 Nov; see HISTORY-ERAS.md). No minimum-army boost or size damping is applied
to sourced starting values. Population and money are distributed to simulation cells for later
territory transfers; growth, hiring, combat multipliers and one wealth-unit per game minute are
simulation rules, not historical predictions. The wealth basis remains visible in the starting sheet.

### Files and regeneration
- `src/game/map-conquest.ts`, `map-conquest.css`: controls on the regular map, source loading,
  campaign lifecycle and ownership overlay. Hooked into `src/main.ts`.
- `src/game/scenario.ts`: creates a scenario in the browser from the selected year's regular polity
  records and geometries. Uses the existing Equal Earth grid. Each Wikidata polity is independent;
  the old preset's hardcoded empire-merging list is not used.
- `src/game/sim.ts`: shared rules, now with the historical starting-value path.
- `src/game/starting-stats.ts`: same sheet choices to numeric snapshot, with explicit gaps.
- `data/test-map-conquest.mjs`: arbitrary-year generation, coordinate round trips, sheet precedence,
  zero values and no inflation. Run `node data/test-map-conquest.mjs` or `npm run test:conquest`.
- `data/test-game.mjs`: existing combat, fleet, fort and regression tests.
- `data/build-game.mjs`: still supplies `public/data/game/grid.json` (land/climate/projection). Its
  old year files are legacy test fixtures, not the new mode's start-year choices. Rebuild after
  underlying land/climate changes; polity changes are read at runtime without preset rebaking.
- `src/game/main.ts`, `view.ts`, `game.css`: legacy separate page code, no longer used by either entry.

### Validation and limits
Type check, production build, all existing simulation checks and new integration-data checks pass.
New checks generated -3400, -231, 937, 1523, 1837 and 2026 directly from the real map data.
Browser controls, source-request timing and mobile performance have NOT been visually tested.
The lazy 26 MB geometry fetch increases memory while preparing a campaign; very small states and
places beyond the old grid's latitude coverage may not have a playable cell. The preview refuses a
zero-cell selection explicitly. Original polity labels/outlines remain historical; the ownership
change overlay shows the simulated conquests. No diplomacy, saving or multiplayer yet.
No Git commands, commit, push or deployment performed for this change.

## Province question (26 Nov 2026; proposal, not an accepted implementation change)
Owner asked how subdivisions such as Roman Italia would work. Current code creates nations from
polity records only; subdivisions are historical map/detail shapes. The existing simulation distributes
a parent's people/wealth to cells using climate/regional weights, not researched provincial figures.
It has no provincial budgets, local garrisons or province-specific snapshots. Italia records link to
Roman Empire via parent name and pq=Q12544; boundaries are approximate and era-labelled.

Recommended next model: whole-polity research establishes authoritative totals; province research
provides components within those totals, not extra nations/totals. Known provincial population and
wealth plus estimated residual allocations must reconcile to the parent, without double counting.
Military garrisons/field armies need explicit locations instead of population-proportional allocation;
local technology should only differ with evidence. Taking cells transfers their local people/economic
share, not an automatic equal fraction of the empire or all its troops. Exact conquest/capital/revolt
rules, province treatment, time-dependent borders and independent provincial play remain undecided.
No province gameplay was implemented or approved by this question.

## Superseded separate-game design (26 November 2026)
The owner replaced this implementation with conquest on the normal map, above. Preserved below
as the record of the first version; its separate-page and preset-year instructions no longer govern.

# Conquest: the strategy game (`game.html`)

A very simple real-time strategy game on the historical map, in the spirit of OpenFront: grow an
army, send part of it at a neighbour, watch the border move. Single player against computer nations,
all in the browser (no server), so GitHub Pages can host it at `/Unity-of-Being/game.html`.
Written from scratch; no code from OpenFront or other games. Built 26 Nov 2026.

## Files
| File | What it is |
|---|---|
| `game.html` | the page (second Vite input, `vite.config.ts`) |
| `src/game/sim.ts` | all the rules, no DOM; erasable TypeScript only, so Node can run it directly |
| `src/game/view.ts` | canvas drawing and camera |
| `src/game/main.ts`, `game.css` | setup screen, loop, controls |
| `data/build-game.mjs` | bakes `public/data/game/` from the map data (`npm run data:game`) |
| `data/test-game.mjs` | headless checks and a balance report (`npm run test:game`) |

The map page does not link to the game yet; its code is unchanged.

## Map
Square tiles (720 x 308, about 48 km, 57,750 land tiles) on the equal-area Equal Earth projection.
`grid.json` holds land and climate (Köppen class turned into "how well it feeds people"); one file per
start year holds who owns each tile. Start years: 500 BCE, 1, 400, 800, 1200, 1444, 1648, 1815, 1914,
1950, 2000. To add one, add it to `YEARS` in `data/build-game.mjs` and rerun. Realm-group label shapes
are skipped. The British, French, Spanish, Portuguese, Dutch and Russian realms play as one nation;
other realm members (Holy Roman Empire states, Spring and Autumn states) play on their own.

## Figures
`public/data/polity-stats.json` is read when the game loads, so merged research applies without
rebaking. For each map polity the entry nearest the start year (within 150 years) with a number is used.

| Sheet figure | In the game | If missing |
|---|---|---|
| Population | troop room (2% of people) | rough world total spread by climate and region |
| Standing troops | starting army | half the troop room |
| Wealth | gold income (revenue x10, treasury x5 to compare with GDP) | gold per head for the era |
| Military tech | combat multiplier, Stone 0.7 to Nuclear 2.0 | one level per era, same for everyone |

The setup card marks each estimated figure. Troop room and income grow with size to the power 0.75, so
large states are strong without running away with the game. The estimates are game numbers, not history.

## Rules
- Troops grow logistically, fastest around half full. One game year of wealth arrives per minute.
- Clicking land sends the chosen share of the army at its owner: over land if connected, otherwise by
  fleet (three at a time). Attacking unclaimed land is cheap; taking a nation's tile costs 1.8 times
  its troops per tile, adjusted by both sides' tech. Opposite attacks cancel out.
- Gold buys troops (10% of room) or a fort (triples the cost of tiles within 5).
- A nation reduced to 3 tiles surrenders them.
- Win by holding the goal share of the world's land (15, 25 or 50%, raised for very large starters),
  or by being the last nation. Lose when you have no land.
- Difficulty changes computer growth, how much of an edge they want before attacking, how long they
  leave the player alone at the start and how many may attack the player at once.

## Known limits (first version)
- No diplomacy, alliances, naval combat, capitals or saving.
- The map does not wrap at the date line.
- Balance has only been checked by the scripted players in the test, not by a human playing.
- Missing figures make conquest-by-estimate: until research is merged, size and climate decide strength.
- Fleet routes follow tile steps, so they look angular.

## Era UI and technology update (27 Nov 2026)
Timeline carets open the owner's era information imported from Lonesome Road tab 03. Tech categories
use that same scheme, with Roaring 20s (1918-1928) and Era of optimism (1995-2000). Old tags remain
archived; migrated local-era classifications are marked calendar estimates. Era cards suspend the
campaign while open, without resetting its pause state. See docs/HISTORY-ERAS.md for exact methods,
checks, source caveats and remaining browser verification.
