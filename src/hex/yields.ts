/**
 * What each tile is worth in Tile mode (docs/YIELDS.md): food, production, luxuries, influence and troops, worked
 * out from era, influence, terrain, people and resources (owner, 30 Nov: "decide yields across the board as a
 * product of era, influence, terrain, pop"; 24 Dec 2026: "start calculating resource and pop and troop values").
 * Game estimates, never shown in Learn. People and wealth keep their own sources (src/hex/research.ts).
 * No DOM; erasable TypeScript, so data/test-yields.mjs runs it under Node.
 */
import { neighbours } from './grid.ts';
import type { Board } from './board-data.ts';
import { DEPOSITS, type Found } from './deposits.ts';
import { POLITY_TIERS } from '../polity-population.ts';

export const CITY_TIERS = [
  { tier: 1, name: 'Town', from: 0, reach: 2, strength: 0.4 },
  { tier: 2, name: 'City', from: 20e3, reach: 3, strength: 0.55 },
  { tier: 3, name: 'Large city', from: 100e3, reach: 4, strength: 0.7 },
  { tier: 4, name: 'Metropolis', from: 500e3, reach: 5, strength: 0.85 },
  { tier: 5, name: 'Great city', from: 2e6, reach: 6, strength: 1 },
] as const;
export const cityTier = (people: number, great: boolean): (typeof CITY_TIERS)[number] =>
  great ? CITY_TIERS[4] : CITY_TIERS.reduce<(typeof CITY_TIERS)[number]>((best, t) => (people >= t.from ? t : best), CITY_TIERS[0]);

/**
 * Soldiers in a thousand people, by history era, where nothing better is known. Rounded so the world's armies come
 * out near the sizes usually given for the time: a few in a thousand for settled kingdoms, many more in the world
 * wars, about 27 million under arms today. First tuning, to be played.
 */
const TROOPS_PER_1000: [until: number, rate: number][] = [[-3300, 4], [-1200, 6], [-600, 8], [600, 9], [1000, 7], [1450, 6], [1650, 6], [1789, 7],
  [1848, 9], [1913, 8], [1918, 24], [1938, 7], [1946, 26], [1970, 8], [1991, 6], [9999, 3.6]];
export function troopRate(year: number): number {
  return TROOPS_PER_1000.find(([until]) => year <= until)![1];
}
/** Each strategic resource a holder has raises its army by this share, up to the cap. */
export const STRATEGIC_BONUS = 0.05, STRATEGIC_CAP = 0.25;
/** Border tiles are garrisoned this many times more thickly than the same people inland. */
export const BORDER_GUARD = 2;

export interface YieldInput {
  year: number;
  /** The era's strength (src/data/history-eras.json); 1 outside any era. */
  strength: number;
  people: ArrayLike<number>;
  /** What the land gives before anything else (landYields). */
  food: ArrayLike<number>;
  production: ArrayLike<number>;
  /** Holder of each listed hex as a small whole number, 0 for nobody. */
  holder: Int32Array;
  cities: { s: number; people: number; great: boolean; capital?: boolean }[];
  deposits: Map<number, Found>;
  /** Army sizes already known for a holder (research or the polity sheet). */
  armies?: Map<number, number>;
  /** Troops already placed tile by tile for a holder (tile research); kept as they are. */
  placed?: { holders: Set<number>; troops: ArrayLike<number> };
}
export interface HolderTotals {
  tiles: number; people: number; food: number; production: number; luxuries: number; troops: number;
  /** True where the army was worked out here and not taken from research. */
  estimated: boolean;
  tier: (typeof POLITY_TIERS)[number]; share: number;
  /** Tiles held of each resource (index into DEPOSITS). */
  resources: Map<number, number>;
}
export interface TileYields {
  food: Float32Array; production: Float32Array; luxuries: Float32Array;
  /** 0..1: how far the holder's nearest strong city reaches here. */
  influence: Float32Array;
  troops: Float64Array;
  holders: Map<number, HolderTotals>;
}

/** Workers: a tile with 25,000 people works at full rate; a crowd at most doubles it. */
export const workers = (people: number): number => Math.min(2, Math.sqrt(Math.max(0, people) / 25e3));

export function tileYields(b: Board, input: YieldInput): TileYields {
  const n = b.size, { holder, people, deposits, strength: E } = input;
  const food = new Float32Array(n), production = new Float32Array(n), luxuries = new Float32Array(n), influence = new Float32Array(n), troops = new Float64Array(n);
  const holders = new Map<number, HolderTotals>();
  let world = 0;
  for (let s = 0; s < n; s++) {
    if (!holder[s] || !b.isLand(s)) continue;
    let h = holders.get(holder[s]);
    if (!h) holders.set(holder[s], (h = { tiles: 0, people: 0, food: 0, production: 0, luxuries: 0, troops: 0, estimated: true, tier: POLITY_TIERS[0], share: 0, resources: new Map() }));
    h.tiles++; h.people += people[s]; world += people[s];
    const found = deposits.get(s);
    if (found) h.resources.set(found.kind, (h.resources.get(found.kind) ?? 0) + 1);
  }
  for (const h of holders.values()) {
    h.share = world > 0 ? h.people / world : 0;
    for (const t of POLITY_TIERS) if (h.share >= t.from) h.tier = t;
  }

  // Influence spreads from each city over its own holder's land, fading with distance; the best city counts.
  const cityAt = new Map<number, number>();
  for (const city of input.cities) {
    if (city.s < 0 || !b.isLand(city.s)) continue;
    const tier = cityTier(city.people, city.great), reach = tier.reach + (city.capital ? 1 : 0), power = tier.strength + (city.capital ? 0.1 : 0);
    cityAt.set(city.s, Math.max(cityAt.get(city.s) ?? 0, tier.tier));
    const mine = holder[city.s], seen = new Set([b.hexes[city.s]]);
    let ring = [b.hexes[city.s]];
    for (let step = 0; step <= reach && ring.length; step++) {
      const value = power * (1 - step / (reach + 1)), next: number[] = [];
      for (const h of ring) {
        const s = b.slot[h];
        if (s >= 0 && b.isLand(s) && holder[s] === mine && value > influence[s]) influence[s] = value;
        neighbours(h, (j) => { if (!seen.has(j)) { seen.add(j); next.push(j); } });
      }
      ring = next;
    }
  }

  const guard = new Float64Array(n), guards = new Map<number, number>();
  for (let s = 0; s < n; s++) {
    if (!b.isLand(s)) { food[s] = input.food[s]; continue; }
    const who = holder[s], h = holders.get(who);
    if (h) influence[s] = Math.min(1, influence[s] + h.tier.bonus);
    const I = influence[s], found = deposits.get(s), d = found && DEPOSITS[found.kind];
    food[s] = (input.food[s] + (d?.food ?? 0)) * E * (1 + 0.5 * I);
    production[s] = (input.production[s] + (d?.production ?? 0)) * E * (1 + I) * Math.max(0.25, workers(people[s]));
    luxuries[s] = ((cityAt.get(s) ?? 0) / 2 + (d?.kind === 'luxury' ? 1 : 0)) * E;
    if (!h) continue;
    h.food += food[s]; h.production += production[s]; h.luxuries += luxuries[s];
    let border = false;
    neighbours(b.hexes[s], (j) => { const u = b.slot[j]; if (u >= 0 && b.isLand(u) && holder[u] !== who && holder[u]) border = true; });
    guard[s] = people[s] * (1 + I) * (border ? BORDER_GUARD : 1);
    guards.set(who, (guards.get(who) ?? 0) + guard[s]);
  }

  // Armies: the known size, else people × the era's rate, raised by strategic resources; stationed by people,
  // thicker near strong cities and along borders.
  const armies = new Map<number, number>();
  for (const [who, h] of holders) {
    if (input.placed?.holders.has(who)) { h.estimated = false; continue; }
    const known = input.armies?.get(who);
    h.estimated = known === undefined;
    const strategic = [...h.resources.keys()].filter((k) => DEPOSITS[k].kind === 'strategic').length;
    armies.set(who, known ?? (h.people * troopRate(input.year) / 1000) * (1 + Math.min(STRATEGIC_CAP, strategic * STRATEGIC_BONUS)));
  }
  for (let s = 0; s < n; s++) {
    const who = holder[s], h = holders.get(who);
    if (!h || !b.isLand(s)) continue;
    troops[s] = armies.has(who) ? (guards.get(who)! > 0 ? armies.get(who)! * guard[s] / guards.get(who)! : armies.get(who)! / h.tiles) : input.placed!.troops[s];
    h.troops += troops[s];
  }
  return { food, production, luxuries, influence, troops, holders };
}

/** 0, 3.4, 12, 1.2K: yields are small, so one decimal under ten. */
export const fmtYield = (v: number): string => (v < 0.05 ? '0' : v < 9.95 ? v.toFixed(1).replace(/\.0$/, '') : v < 999.5 ? String(Math.round(v)) : v < 999.5e3 ? `${(v / 1e3).toFixed(1).replace(/\.0$/, '')}K` : `${(v / 1e6).toFixed(1).replace(/\.0$/, '')}M`);
