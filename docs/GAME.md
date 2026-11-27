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
