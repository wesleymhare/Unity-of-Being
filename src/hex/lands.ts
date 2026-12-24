/**
 * What each tile looks like (docs/TILES.md, "The look of the land"): over twenty kinds of land from the board's climate,
 * plants, height and ecoregion, real volcanoes, ice and reefs at sea, and how far a city spreads over the tiles round it.
 * Looks only: no yields, names or owners come from here. No DOM.
 */
import { CLASSES } from '../biomes.ts';
import { LAKE, type Board } from './board-data.ts';
import { centerLngLat, COLS, hexAt, neighbours, ROWS } from './grid.ts';

export const LANDS = ['grass', 'lush', 'plains', 'savanna', 'steppe', 'scrub', 'moor', 'alpine', 'desert', 'dunes', 'stony', 'redland', 'oasis', 'flood',
  'tundra', 'snow', 'woods', 'taiga', 'jungle', 'marsh', 'mangrove', 'lake'] as const;
export type Land = typeof LANDS[number];
export const LAND_NAMES: Record<Land, string> = { grass: 'Grassland', lush: 'Lush grassland', plains: 'Plains', savanna: 'Savanna', steppe: 'Steppe', scrub: 'Dry scrub', moor: 'Moor', alpine: 'High meadow',
  desert: 'Desert', dunes: 'Dunes', stony: 'Stony desert', redland: 'Red desert', oasis: 'Oasis', flood: 'Floodplain', tundra: 'Tundra', snow: 'Snow', woods: 'Woods', taiga: 'Taiga', jungle: 'Rainforest',
  marsh: 'Marsh', mangrove: 'Mangrove', lake: 'Lake' };

export const hash = (n: number): number => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
/** Slow waves over the map, so neighbouring desert tiles agree on being sand or stone. */
const drift = (lng: number, lat: number): number => (Math.sin(lng * 0.61 + lat * 0.35) + Math.sin(lat * 0.83 - lng * 0.27 + 2) + Math.sin(lng * 0.23 + lat * 0.19 + 5)) / 3;

/** `biome` is the ecoregion's biome number (public/data/ecoregions.json), or -1. */
export function landOf(b: Board, s: number, biome = -1): Land {
  const base = b.base(s), feature = b.feature(s), flat = b.relief[s] === 0;
  if (base === LAKE) return 'lake';
  if (base === 5) return 'snow';
  if (feature) return feature === 1 ? 'woods' : feature === 2 ? 'taiga' : feature === 3 ? 'jungle' : biome === 8 ? 'mangrove' : 'marsh';
  if (base === 4) return 'tundra';
  const [lng, lat] = centerLngLat(b.hexes[s]), k = CLASSES[b.koppen[s]]?.code ?? '';
  if (base === 3) {
    if (flat && b.river(s)) return 'flood';
    if (flat && hash(b.hexes[s] * 11) < 0.035) return 'oasis';
    if (lng > 112 && lng < 154 && lat < -16) return 'redland';
    const d = drift(lng, lat);
    return flat && d > 0.2 ? 'dunes' : d < -0.25 ? 'stony' : 'desert';
  }
  if (b.elevation[s] > 3200) return 'alpine';
  if (base === 1) return k === 'Cfc' || (k === 'Cfb' && lat > 55.5) ? 'moor' : k.startsWith('A') || k === 'Cfa' || k === 'Cwa' ? 'lush' : 'grass';
  return k.startsWith('A') || k === 'BSh' ? 'savanna' : k === 'BSk' ? 'steppe' : k.startsWith('Cs') ? 'scrub' : 'plains';
}

/** Well-known volcanoes [name, longitude, latitude]; their tile shows a smoking cone. Places rounded to a tenth of a degree. */
export const VOLCANOES: [string, number, number][] = [
  ['Vesuvius', 14.4, 40.8], ['Etna', 15, 37.7], ['Santorini', 25.4, 36.4], ['Teide', -16.6, 28.3], ['Hekla', -19.7, 64], ['Katla', -19.1, 63.6], ['Fuji', 138.7, 35.4], ['Aso', 131.1, 32.9],
  ['Paektu', 128.1, 42], ['Klyuchevskaya', 160.6, 56.1], ['Pinatubo', 120.4, 15.1], ['Mayon', 123.7, 13.3], ['Taal', 121, 14], ['Krakatoa', 105.4, -6.1], ['Tambora', 118, -8.2], ['Merapi', 110.4, -7.5],
  ['Toba', 98.8, 2.6], ['Rabaul', 152.2, -4.3], ['Ruapehu', 175.6, -39.3], ['Taupo', 176, -38.8], ['Mauna Loa', -155.6, 19.5], ['Haleakala', -156.2, 20.7], ['St Helens', -122.2, 46.2], ['Rainier', -121.8, 46.9],
  ['Shasta', -122.2, 41.4], ['Yellowstone', -110.7, 44.4], ['Katmai', -155, 58.3], ['Popocatépetl', -98.6, 19], ['Colima', -103.6, 19.5], ['Santa María', -91.6, 14.8], ['Arenal', -84.7, 10.5],
  ['Cotopaxi', -78.4, -0.7], ['Chimborazo', -78.8, -1.5], ['Nevado del Ruiz', -75.3, 4.9], ['Misti', -71.4, -16.3], ['Villarrica', -71.9, -39.4], ['Ojos del Salado', -68.5, -27.1], ['Pelée', -61.2, 14.8],
  ['Kilimanjaro', 37.4, -3.1], ['Nyiragongo', 29.3, -1.5], ['Erta Ale', 40.7, 13.6], ['Cameroon', 9.2, 4.2], ['Piton de la Fournaise', 55.7, -21.2], ['Ararat', 44.3, 39.7], ['Damavand', 52.1, 36]];
let volcanoes: Map<number, string> | null = null;
export function volcanoAt(h: number): string | undefined {
  volcanoes ??= new Map(VOLCANOES.map(([name, lng, lat]) => [hexAt(lng, lat), name]));
  return volcanoes.get(h);
}

/** What floats in a water tile `d` steps off the coast, if anything. */
export function seaOf(h: number, d: number): 'reef' | 'ice' | 'kelp' | null {
  const lat = centerLngLat(h)[1], r = hash(h * 13);
  if (Math.abs(lat) < 26 && d === 1) return r < 0.2 ? 'reef' : null;
  if (lat > 68 || lat < -56) return r < 0.6 ? 'ice' : null;
  return d === 1 && Math.abs(lat) < 58 && r < 0.07 ? 'kelp' : null;
}

/** Sea colours by steps from the coast (1 to 4). */
export const OCEAN = ['', '#46adc4', '#2f8db0', '#257a9f', '#1f6a90'];
export const groundKey = (b: Board, s: number, biome = -1): string => `g:${landOf(b, s, biome)}:${Math.floor(hash(b.hexes[s] * 19) * 3)}`;
/** Beach picture for a coastal tile, or null inland. */
export function beachKey(b: Board, s: number): string | null {
  if (!b.coastal[s] || b.base(s) === LAKE) return null;
  const h = b.hexes[s]; let bits = 0, d = 0;
  const row = Math.floor(h / COLS);
  if (row < 1 || row >= ROWS - 1) return null; // the board's edge rows lack neighbours, so their order differs
  neighbours(h, (j) => { const t = b.slot[j]; if (t < 0 || !b.isLand(t)) bits |= 1 << d; d++; });
  return bits ? `b:${bits}:${b.base(s) === 5 ? 'ice' : b.relief[s] === 2 || b.base(s) === 4 ? 'rock' : 'sand'}` : null;
}
/** What stands on a tile without a town, or null for bare ground. */
export function landArt(b: Board, s: number, food: number, biome = -1): string | null {
  const land = landOf(b, s, biome);
  if (land === 'lake') return null;
  const h = b.hexes[s], relief = volcanoAt(h) ? 3 : b.relief[s], open = !relief && ['grass', 'lush', 'plains', 'flood', 'scrub'].includes(land);
  const farm = open && food >= 2 && hash(h * 5) < 0.4;
  const snow = land === 'snow' || b.elevation[s] > 2800 || (relief === 2 && Math.abs(centerLngLat(h)[1]) > 52) ? 1 : 0;
  return `t:${land}:${relief}:${Math.floor(hash(h * 7) * 4)}:${snow}${farm ? ':farm' : ''}`;
}

// ---- Cities -----------------------------------------------------------------------------------------------
export const AGES = ['ancient', 'classical', 'medieval', 'early modern', 'industrial', 'modern', 'today'] as const;
export const ageOf = (year: number): number => (year < -500 ? 0 : year < 600 ? 1 : year < 1450 ? 2 : year < 1800 ? 3 : year < 1930 ? 4 : year < 1990 ? 5 : 6);
/** Ways of building, coarse on purpose: towns of a broad region share one (docs/TILES.md). */
export type Manner = 'west' | 'dry' | 'india' | 'east' | 'africa' | 'america';
export function mannerAt(lng: number, lat: number, year: number): Manner {
  if (lng < -30) return year < 1550 && lat < 50 ? 'america' : 'west';
  if (lng > 110 && lat < -10) return year < 1800 ? 'africa' : 'west';
  if (lng > 95) return lat > 50 && year > 1700 ? 'west' : 'east';
  if (lng > 66 && lat < 34) return 'india';
  if (lat < 13 || (lat < 17 && lng < 30)) return year < 1900 ? 'africa' : 'west';
  if (lng > 44 && lat < 47 && lat > 12) return 'dry';
  if (lat < 36.2 && !(lng > 22 && lng < 27.5 && lat > 34.5)) return 'dry';
  return lng > 27.5 && lat < 41.5 && year >= 1450 ? 'dry' : 'west';
}

/** A town's size for its picture, 0 to 4, against the towns of its own age: 100,000 people was a great city in 1200 and is a small one now. */
export function cityTierOf(pop: number, age: number): number { const p = pop * [7, 4, 5, 4, 2, 1, 1][age]; return p < 60e3 ? 0 : p < 200e3 ? 1 : p < 700e3 ? 2 : p < 3e6 ? 3 : 4; }
/** How many tiles beyond its own a city covers: by people, less before trams and cars, one more for a city whose influence is strong. */
export function sprawlTiles(pop: number, age: number, influence: number): number {
  const by = pop < 60e3 ? 0 : pop < 200e3 ? 1 : pop < 500e3 ? 2 : pop < 1.5e6 ? 3 : pop < 4e6 ? 5 : pop < 10e6 ? 7 : pop < 20e6 ? 10 : 13;
  return Math.round(by * [0.5, 0.6, 0.6, 0.7, 0.85, 1, 1.1][age]) + (pop >= 60e3 && influence >= 0.75 ? 1 : 0);
}
export interface Sprawl { h: number; /** 2 packed streets, 1 suburbs, 0 the last houses among fields */ thick: number }
/** The land a city spreads over: next-door tiles first, then the ring beyond; easy ground, water and its own country's land before others. */
export function sprawlOf(b: Board, h: number, count: number, taken: (h: number) => boolean, mine: (s: number) => boolean): Sprawl[] {
  if (!count) return [];
  const ring1: number[] = [], ring2 = new Set<number>();
  neighbours(h, (j) => ring1.push(j));
  for (const j of ring1) neighbours(j, (k) => { if (k !== h && !ring1.includes(k)) ring2.add(k); });
  const score = (j: number): number => { const s = b.slot[j]; return (b.relief[s] ? 1.2 : 0) + (b.river(s) || b.coastal[s] ? -0.5 : 0) + (mine(s) ? 0 : 1.5) + (b.feature(s) >= 3 ? 0.5 : 0) + hash(j * 17) * 0.4; };
  const good = (j: number): boolean => { const s = b.slot[j]; return s >= 0 && b.isLand(s) && b.relief[s] < 2 && b.base(s) !== 5 && !taken(j); };
  const near = ring1.filter(good).sort((x, y) => score(x) - score(y)), far = [...ring2].filter(good).sort((x, y) => score(x) - score(y));
  const all = [...near, ...far].slice(0, count);
  return all.map((j, i) => ({ h: j, thick: i < Math.min(near.length, count * 0.45) && count > 2 ? 2 : i < count * 0.8 ? 1 : 0 }));
}

/** Townspeople on a tile whose city has no recorded figure: a small share of the tile's people, larger in later ages (for the picture only). */
export const guessedTown = (people: number, age: number): number => people * [0.04, 0.07, 0.07, 0.1, 0.22, 0.4, 0.5][age];
export const cityKey = (at: { h: number; lng: number; lat: number }, pop: number, year: number): string => `city:${cityTierOf(pop, ageOf(year))}:${ageOf(year)}:${mannerAt(at.lng, at.lat, year)}:${at.h % 2}`;
export const sprawlKey = (s: Sprawl & { manner: Manner }, age: number): string => `sprawl:${s.thick}:${age}:${s.manner}:${s.h % 3}`;
