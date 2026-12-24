# Tile mode yields, resources and troops

## Built, 24 Dec 2026 (this section wins over everything below it)
Owner: "start calculating resource and pop and troop valjues for uoB tile mode". Code: `src/hex/yields.ts` (formulas),
`src/hex/deposits.ts` (resources), `src/hex/deposit-art.ts` (their medals), `src/hex/armies.ts` (known armies). Test:
`data/test-yields.mjs`. **All of it is game value or estimate. Learn never shows any of it.**

| Value | How |
| --- | --- |
| Food | (land + resource) × era × (1 + 0.5 influence) |
| Production | (land + resource) × era × (1 + influence) × workers, where workers = √(people ÷ 25K), 0.25 to 2 |
| Luxuries | (half the city tier, + 1 for a luxury resource) × era |
| Influence | nearest own city's strength fading over its reach, + the polity tier's bonus, at most 100% |
| Troops | the known army where the polity sheet or tile research has one; else people × the era's rate × a strategic-resource bonus (5% each, at most 25%). Stationed by people, influence and borders |
| Wealth | unchanged: the kg-of-gold estimate, now also shown where it has no source |
| People | unchanged: the population grid plus recorded cities |

- **Resources:** 48 kinds (food, strategic, luxury), about 800 places written from general knowledge. Places and dates
  are **approximate and uncited**. Each appears from the year it was first worked and goes when it ran out or moved.
  A few common ones (cattle, fish, timber) also fill in by land type; those tiles name no place.
- **Troop rates** per 1,000 people are a table by year (`troopRate`), higher in the World Wars. They are tuned to give
  sensible world totals, not taken from a source.
- **Shown:** lenses for Resources, Luxuries, Influence and Troops beside the older ones, medals on the board, filled
  city banners and yield plates, every cell of the tile card, a totals section for the holder, and the polity
  panel's empty cells (marked ≈). Conquest starts nations with the same troops and lists their yields.
- **Not done:** resources do not yet unlock or cost anything in Conquest, and trade between holders is not modelled.

# Earlier decisions (30 Nov 2026)

**16 Dec owner correction:** none of these formulas, grid-derived totals, economic conversions or influence tiers may fill Learn. Historical-only Learn is gated separately by src/learn.ts; see docs/MODES.md. Missing observed evidence is Unknown, never a game fallback.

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

## Update, 30 Nov (owner: "decide yields across the board as a product of era, influence, terrain, pop", "what tiers of city and polity influence should we do?") — proposed, supersedes the tables above
**City tiers** (recorded figure, else the tile's people; the era's great cities are always tier 5). A capital gets
+1 reach and +0.1 strength.

| Tier | People | Reach (tiles) | Strength |
| --- | --- | --- | --- |
| 1 Town | under 20K | 2 | 0.4 |
| 2 City | 20K–100K | 3 | 0.55 |
| 3 Large city | 100K–500K | 4 | 0.7 |
| 4 Metropolis | 500K–2M | 5 | 0.85 |
| 5 Great city | 2M+, or great in that era | 6 | 1 |

**Polity tiers** (share of the world's people in that year, from the tile sums): Minor under 0.5%, Regional
0.5–2%, Major 2–5%, Great power 5–15%, Hegemon 15%+. Bonus to influence on all its tiles: +0, +0.05, +0.1, +0.15,
+0.2 (capped at 1). Tier changes as a Play game goes on.

**Influence** I = min(1, best city's strength × (1 − distance ÷ (reach + 1)) + polity bonus).
**Workers** W = min(2, √(people ÷ 25,000)): a tile with 25K people works at full rate; an empty tile yields little.

| Yield | Formula |
| --- | --- |
| Food | terrain food × E × (1 + 0.5 I) |
| Production | terrain production × E × (1 + I) × max(0.25, W) |
| Wealth | √(people ÷ 10,000) × E × (1 + I) |
| Luxuries | city tier ÷ 2 × E (city tiles only) |
| Troops | people × 1% × E, collected by control |

E is the era strength; control C (Conquest's core share) scales what the holder collects. Game values, Play only.

## Update, 30 Nov (owner: "make 5 polity tiers of influence now") — built
`POLITY_TIERS` and `polityTierAt` in `src/polity-population.ts`. A polity's tier is its share of all the people the
grid puts under polities that year (blended between grid years); the panel shows it as **Influence tier** under
Government. Thresholds were tuned so every year from 1 CE has a Hegemon or Great power and a Minor tier, and no tier
is empty for long (test-fill.mjs checks this):

| Tier | Share of world people | Influence bonus |
| --- | --- | --- |
| 1 Minor | under 0.4% | +0 |
| 2 Regional | 0.4–1.5% | +0.05 |
| 3 Major | 1.5–4% | +0.1 |
| 4 Great power | 4–12% | +0.15 |
| 5 Hegemon | 12%+ | +0.2 |

Typical counts: 1500 about 79 / 32 / 7 / 4 / 1, 2025 about 135 / 38 / 8 / 1 / 2. Game values, not a ranking; Play
should say so (disclaimer to be added when yields are built). Not yet used by any yield formula.
