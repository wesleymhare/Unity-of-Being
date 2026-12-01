# Play yields (decided by Claude at the owner's request, 30 Nov 2026; not built)

Owner: "make yields in game mode only not tile mode. so tile reg painted will have yields, but only in play
mode. how to calc? maybe era x influence", then "decide how ur gonna calc each yeild".

These are **game values**, not historical figures. They show only in Play, in all three views; browsing shows no
yield cells or plates. Polity figures are the sum over held tiles. Numbers below are starting points to tune.

## Shared parts
- **Era (E):** the era's existing `strength` in `src/data/history-eras.json`: 0.7 prehistory, 0.8 Copper, 0.85
  Bronze, 1 Iron to Cosmopolitan empires, 1.15 medieval, 1.35 Renaissance and early modern, 1.7 from 1848, 2 from
  1947.
- **Influence (I, 0 to 1):** from the holder's own city tiles (`city-tiles.json`). A great city: strength 1,
  reach 6 tiles. Another city: strength 0.6, reach 3. `I = strength × (1 − distance ÷ (reach + 1))`, the best
  single city only; 0 beyond reach. A captured city counts for its new holder.
- **Control (C):** Conquest's existing core share (0 to 100%). Every yield a holder collects is multiplied by it.

## Each yield, per tile
| Yield | Formula | Why |
| --- | --- | --- |
| Food | terrain food × E × (1 + 0.5 × I) | the land matters most; towns help less |
| Production | terrain production × E × (1 + I) | workshops follow cities |
| Wealth | √(people ÷ 10,000) × E × (1 + I) | follows people, without one megacity tile swamping the map |
| Luxuries | city tiles only: 1, great city 2; × E | no vetted resource map, so trade in luxuries sits in cities |
| Troops | unchanged: Play's present people × control rule | already works; not part of this change |

Terrain food and production are `landYields` (docs/TILES.md, "Yields"), with the era's climate. People are the
population grid. Show one decimal.

Not yields: **influence** shows as I (a percentage), **tech** is the era's name, **control** is C. Happiness is
unchanged and does not affect yields.

Example, 1500 (E 1.35), river grassland (food 3, production 0), 40,000 people, one tile from the holder's great
city (I 0.86): food 3 × 1.35 × 1.43 = 5.8; production 0; wealth √4 × 1.35 × 1.86 = 5.0.

## When building
Replace Play's present wealth income (grid GDP) with the wealth above and rebalance Conquest's costs; remove the
browse-mode yield cells, plates and numeric lenses; label the figures as game values; test each formula.
