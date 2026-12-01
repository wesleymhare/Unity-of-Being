/**
 * The hex board's data and rules, without DOM or map code (docs/TILES.md). Erasable TypeScript only, so
 * data/test-tiles.mjs runs it under Node.
 *
 * Inputs (baked by data/build-hexes.mjs): board.bin (terrain of each land and lake hex), owners.bin (which
 * hexes each polity record covers), meta.json (cities, wonders, country codes); and the map's own
 * maddison.json and polity records.
 */
import { CELLS, COLS, neighbours, rowKm2 } from './grid.ts';

// ---- Terrain ---------------------------------------------------------------------------------------
export const BASE = ['', 'Grassland', 'Plains', 'Desert', 'Tundra', 'Snow', 'Lake'] as const;
export const FEATURE = ['', 'Woods', 'Taiga', 'Rainforest', 'Marsh'] as const;
export const RELIEF = ['', 'Hills', 'Mountains'] as const;
export const LAKE = 6;
/** Base land type of each Köppen class (the same table as data/build-hexes.mjs). */
export const BASE_OF: Record<string, number> = { Af: 1, Am: 1, As: 2, Aw: 2, BSh: 2, BSk: 2, BWh: 3, BWk: 3, Cfa: 1, Cfb: 1, Cfc: 1, Csa: 2, Csb: 2, Csc: 2,
  Cwa: 1, Cwb: 1, Cwc: 1, Dfa: 1, Dfb: 2, Dfc: 2, Dfd: 2, Dsa: 2, Dsb: 2, Dsc: 2, Dsd: 2, Dwa: 1, Dwb: 2, Dwc: 2, Dwd: 2, EF: 5, ET: 4 };

export interface City { n: string; o?: string; c?: string; lng: number; lat: number; h: number; p: number[]; q?: string; owner?: string; until?: number; src?: string; scope?: string; polities?: number[] }
export interface Wonder { n: string; q: string; k: 'a' | 'c' | 'n'; lng: number; lat: number; h: number; s?: number; e?: number; l: number; a?: string }
export interface Meta { cols: number; rows: number; popYears?: number[]; koppen: string[]; countries: string[]; cities: City[]; wonders: Wonder[]; sources: Record<string, string> }
export interface MaddisonCountry { n: string; p?: [number, number][]; g?: [number, number][] }
export interface PolityRecord { k: number; n: string; q?: string; c: string; s: number; e: number; sz: number; g?: number; w?: string; m?: string }

export class Board {
  /** Hex index of each listed (land or lake) hex, ascending, and the reverse lookup. */
  readonly hexes: Uint32Array;
  readonly slot = new Int32Array(CELLS).fill(-1);
  readonly terrain: Uint8Array;
  readonly relief: Uint8Array;
  readonly koppen: Uint8Array;
  readonly country: Uint8Array;
  readonly eco: Uint16Array;
  readonly elevation: Int16Array;
  /** Per listed hex: touches sea or lake water. */
  readonly coastal: Uint8Array;
  /** Water hexes next to land (drawn as shallow coast; deep sea is the map's background). */
  readonly shore: number[] = [];
  private readonly ownerLists: (Uint8Array | Int32Array)[];
  private readonly listOfShape: Int32Array;
  readonly meta: Meta;

  constructor(board: ArrayBuffer, owners: ArrayBuffer, meta: Meta) {
    this.meta = meta;
    const view = new DataView(board);
    if (String.fromCharCode(...new Uint8Array(board, 0, 4)) !== 'HEX1') throw new Error('board.bin: bad header');
    if (view.getUint16(4, true) !== COLS) throw new Error('board.bin was built for another grid');
    const n = view.getUint32(8, true);
    this.hexes = new Uint32Array(n);
    let o = 12;
    for (let i = 0; i < n; i++, o += 4) { this.hexes[i] = view.getUint32(o, true); this.slot[this.hexes[i]] = i; }
    this.terrain = new Uint8Array(n); this.relief = new Uint8Array(n); this.koppen = new Uint8Array(n); this.country = new Uint8Array(n);
    this.eco = new Uint16Array(n); this.elevation = new Int16Array(n); this.coastal = new Uint8Array(n);
    this.baseOverride = new Uint8Array(n);
    for (let i = 0; i < n; i++, o += 8) {
      this.terrain[i] = view.getUint8(o); this.relief[i] = view.getUint8(o + 1); this.koppen[i] = view.getUint8(o + 2);
      this.country[i] = view.getUint8(o + 3); this.eco[i] = view.getUint16(o + 4, true); this.elevation[i] = view.getInt16(o + 6, true);
    }
    const shore = new Set<number>();
    for (let i = 0; i < n; i++) {
      if (this.base(i) === LAKE) continue;
      neighbours(this.hexes[i], (j) => {
        const s = this.slot[j];
        if (s < 0 || this.base(s) === LAKE) { this.coastal[i] = 1; if (s < 0) shore.add(j); }
      });
    }
    this.shore = [...shore].sort((a, b) => a - b);

    const ov = new DataView(owners);
    if (String.fromCharCode(...new Uint8Array(owners, 0, 4)) !== 'OWN1') throw new Error('owners.bin: bad header');
    const shapes = ov.getUint32(4, true), lists = ov.getUint32(8, true);
    this.listOfShape = new Int32Array(owners.slice(12, 12 + shapes * 4));
    this.ownerLists = [];
    o = 12 + shapes * 4;
    for (let i = 0; i < lists; i++) {
      const length = ov.getUint32(o, true);
      this.ownerLists.push(new Uint8Array(owners, o + 4, length));
      o += 4 + length;
    }
  }

  /** RESOLVE biome of each listed hex, 1-based (0 = none); filled by src/hex/store.ts from ecoregions.json. */
  biome = new Uint8Array(0);
  get size(): number { return this.hexes.length; }
  /** Base land type the era's climate gives a hex when it differs from today's (0 = none). */
  baseOverride = new Uint8Array(0);
  base(i: number): number { return this.baseOverride[i] || (this.terrain[i] & 7); }
  /** Vegetation; a hex the era's climate turns to desert or ice loses it. */
  feature(i: number): number { const o = this.baseOverride[i]; return o === 3 || o === 5 ? 0 : (this.terrain[i] >> 3) & 7; }
  river(i: number): boolean { return (this.terrain[i] & 64) !== 0; }
  isLand(i: number): boolean { return this.base(i) !== LAKE; }

  /** Hexes covered by a polity record (decoded once, then kept). */
  hexesOf(k: number): Int32Array {
    const id = this.listOfShape[k] ?? -1;
    if (id < 0) return new Int32Array(0);
    const list = this.ownerLists[id];
    if (list instanceof Int32Array) return list;
    const out: number[] = [];
    let at = 0, prev = 0;
    const next = (): number => { let v = 0, shift = 0, b = 0; do { b = list[at++]; v += (b & 127) * 2 ** shift; shift += 7; } while (b & 128); return v; };
    while (at < list.length) { const start = prev + next(), length = next(); for (let h = start; h < start + length; h++) out.push(h); prev = start + length; }
    const decoded = Int32Array.from(out);
    this.ownerLists[id] = decoded;
    return decoded;
  }

  /** Set once the city tiles are loaded (src/hex/store.ts): gives each city tile its proper owner. */
  cityOwners?: (year: number, records: PolityRecord[], out: Int32Array) => Int32Array;

  /** Owner (polity record k, or -1) of every listed hex at a year. Smaller shapes are painted last,
   *  the same order Conquest uses, so a vassal or enclave shows over the realm around it. */
  ownersAt(year: number, records: PolityRecord[], out: Int32Array = new Int32Array(this.size)): Int32Array {
    out.fill(-1);
    const active = records.filter((p) => !p.g && p.s <= year && year <= p.e).sort((a, b) => b.sz - a.sz);
    for (const p of active) for (const h of this.hexesOf(p.k)) { const s = this.slot[h]; if (s >= 0 && this.isLand(s)) out[s] = p.k; }
    return this.cityOwners?.(year, records, out) ?? out;
  }
}

// ---- Terrain types (owner, 30 Nov 2026: "more diverse terrain types", a grid of climate x form) ----------
/** Climate rows and form columns; every land tile is one of each (docs/TILES.md, "Terrain types"). */
export const CLIMATE = ['Grass', 'Plains', 'Tropical', 'Desert', 'Tundra', 'Snow'] as const;
export const FORM = ['Flat', 'Vegetated', 'Wet', 'Rough', 'Mountain'] as const;
/** Our names for the 30 types, [climate][form]. */
export const TERRAIN_NAME: string[][] = [
  ['Grassland', 'Woodland', 'Marsh', 'Grassy hills', 'Green mountains'],
  ['Plains', 'Bushland', 'Water meadow', 'Dry hills', 'Highland mountains'],
  ['Tropical grassland', 'Rainforest', 'Mangrove swamp', 'Jungle hills', 'Jungle mountains'],
  ['Desert', 'Desert scrub', 'Oasis', 'Badlands', 'Desert mountains'],
  ['Tundra', 'Boreal forest', 'Bog', 'Rocky tundra', 'Tundra mountains'],
  ['Ice field', 'Snowy forest', 'Frozen marsh', 'Snowy rocks', 'Snow peaks'],
];
export interface Terrain { climate: number; form: number; /** trees or brush grow here (also on rough ground) */ trees: boolean; name: string }

/** RESOLVE biome numbers (1-based, as Board.biome). */
const BIOME = { tropicalMoist: 1, tropicalDry: 2, savanna: 3, flooded: 5, montaneGrass: 6, mediterranean: 7, mangrove: 9, rockIce: 15 };

/**
 * A land tile's type, from data the board already has: base land (Köppen class, shifted by the era's climate),
 * vegetation, relief, rivers and the RESOLVE biome. Tropical = today's Köppen Af/Am, or Aw/As under tropical
 * moist forest or mangrove; never where the era's climate has changed the tile.
 */
export function terrainOf(b: Board, i: number): Terrain {
  const base = b.base(i), feature = b.feature(i), relief = b.relief[i], biome = b.biome[i] ?? 0;
  const code = b.meta.koppen?.[b.koppen[i]] ?? '';
  const tropical = !b.baseOverride[i] && (base === 1 || base === 2)
    && (code === 'Af' || code === 'Am' || (code.startsWith('A') && (biome === BIOME.tropicalMoist || biome === BIOME.mangrove || feature === 3)));
  const climate = base === 5 ? 5 : base === 4 ? 4 : base === 3 ? 3 : tropical ? 2 : base === 2 ? 1 : 0;
  const brush = feature === 0 && (biome === BIOME.mediterranean || biome === BIOME.tropicalDry || (climate === 3 && biome === BIOME.savanna));
  const trees = (feature >= 1 && feature <= 3) || brush;
  const wet = feature === 4 || biome === BIOME.flooded || biome === BIOME.mangrove || (climate === 3 && b.river(i));
  const rough = relief === 1 || biome === BIOME.montaneGrass || (biome === BIOME.rockIce && climate >= 4);
  const form = relief === 2 ? 4 : wet ? 2 : rough ? 3 : trees ? 1 : 0;
  const name = climate === 3 && form === 2 && b.river(i) ? 'River floodplain' : TERRAIN_NAME[climate][form];
  return { climate, form, trees, name };
}

// ---- Yields ---------------------------------------------------------------------------------------
export interface Yields { food: number; production: number; /** wealth from the land itself (desert scrub) */ wealth: number; why: string[] }

/** Food and production of a climate on flat open ground. */
const CLIMATE_YIELD: [number, number][] = [[2, 0], [1, 1], [2, 0], [0, 1], [1, 0], [0, 0]];

/** Food, production and land wealth of a hex from its terrain type (docs/TILES.md, "Terrain types"). */
export function landYields(b: Board, i: number): Yields {
  if (b.base(i) === LAKE) return { food: 2, production: 0, wealth: 0, why: ['Lake: 2 food (fish)'] };
  const t = terrainOf(b, i), why: string[] = [];
  let [food, production] = CLIMATE_YIELD[t.climate], wealth = 0;
  why.push(`${CLIMATE[t.climate]}: ${food} food, ${production} production`);
  if (t.form === 4) { food = 0; production = 2; why.push('Mountains: no food, 2 production'); }
  else {
    if (t.form === 2) {
      if (t.climate === 3) { food = 3; production = 0; why.push(`${t.name}: 3 food`); }
      else { food += 1; production = 0; why.push(`${t.name}: +1 food, no production`); }
    }
    if (t.form === 3) { production += 1; why.push(`${t.name}: +1 production`); }
    if (t.trees && t.form !== 2) {
      if (t.climate === 3) { production = Math.max(0, production - 1); wealth += 1; why.push('Desert scrub: +1 wealth instead of production'); }
      else if (t.climate === 2) { production += 1; food = Math.max(0, food - 1); why.push('Rainforest: +1 production, −1 food'); }
      else { production += 1; why.push(`${t.climate === 1 ? 'Brush' : 'Forest'}: +1 production`); }
    }
    if (b.river(i) && !(t.climate === 3 && t.form === 2)) { food += 1; why.push('River: +1 food'); }
  }
  if (b.coastal[i] && t.form !== 4) { food += 1; why.push('Coast or lake shore: +1 food'); }
  return { food, production, wealth, why };
}

// ---- Population and GDP (gold) ----------------------------------------------------------------------
/** Wealth, the game's one currency, is a tile's output counted in gold: 1 wealth = 1 kg of gold a year.
 *  Maddison's GDP is in constant 2011 prices, so one rate converts every era: the 2011 LBMA average,
 *  US$1,571.52 per troy ounce × 32.15075 oz per kg. A polity's wealth is the sum of its tiles'.
 *  (Field and lens names keep "gold" internally; everything shown says wealth, with the gold coin icon.) */
export const USD_PER_GOLD = 1571.52 * 32.15075;
/** Rough world population totals (millions) before country series begin: HYDE 3.x / McEvedy & Jones
 *  style round figures, used only to scale a country's earliest Maddison population back in time. */
const WORLD_POP: [number, number][] = [[-5000, 5], [-4000, 7], [-3000, 14], [-2000, 27], [-1000, 50], [-500, 100], [1, 190],
  [1000, 295], [1500, 460], [1600, 555], [1700, 603], [1820, 1040], [1900, 1650], [1950, 2525], [2000, 6145], [2026, 8200]];

export function interp(series: [number, number][], year: number): number {
  if (!series.length) return NaN;
  if (year <= series[0][0]) return series[0][1];
  for (let i = 1; i < series.length; i++) {
    const [y1, v1] = series[i];
    if (year <= y1) {
      const [y0, v0] = series[i - 1];
      const t = (year - y0) / (y1 - y0);
      return v0 > 0 && v1 > 0 ? v0 * (v1 / v0) ** t : v0 + (v1 - v0) * t;
    }
  }
  return series[series.length - 1][1];
}
export const worldPopulation = (year: number): number => interp(WORLD_POP, year) * 1e6;

export interface Economy {
  /** People and GDP (international dollars, Maddison 2011 prices) per listed hex. */
  people: Float64Array;
  gdp: Float64Array;
  /** Gold per listed hex: its output as kilograms of gold a year (gdp / USD_PER_GOLD). */
  gold: Float64Array;
  median: number;
  estimated: Set<string>;
  /** GDP per person used on each hex (grid economy only); research reuses it where it sets no wealth. */
  perHead?: Float64Array;
}

/** Population of a Maddison country at a year: its own series, scaled back by world population
 *  before the series starts, held at the last value after it ends. */
export function countryPopulation(c: MaddisonCountry | undefined, year: number): { value: number; estimated: boolean } {
  const p = c?.p;
  if (!p?.length) return { value: NaN, estimated: true };
  if (year >= p[0][0]) return { value: interp(p, year), estimated: false };
  return { value: p[0][1] * (worldPopulation(year) / worldPopulation(p[0][0])), estimated: true };
}
export function countryGdpPerHead(c: MaddisonCountry | undefined, year: number): { value: number; estimated: boolean } {
  const g = c?.g;
  if (!g?.length) return { value: NaN, estimated: true };
  return { value: interp(g, year), estimated: year < g[0][0] };
}

/** Urban population of a city at a year (Reba et al. points, interpolated geometrically), or null when
 *  it is not listed: before its first figure or more than CITY_HOLD years after its last. */
export const CITY_HOLD = 200;
/** A figure from 1800 on is not joined to one this many years older: nothing records a city in between. */
export const CITY_BREAK = 800;
export function cityPopulation(city: City, year: number): { value: number; held: boolean; at: number } | null {
  const p = city.p;
  if (!p.length || (city.until !== undefined && year > city.until)) return null;
  const first = p[0], last = p[p.length - 2];
  if (year < first) return null;
  // Modelski's modern list ends at 2000; a city on it is still there now.
  if (year > last && (last < 2000 ? year > last + CITY_HOLD : false)) return null;
  const series: [number, number][] = [];
  for (let i = 0; i < p.length; i += 2) series.push([p[i], p[i + 1] * 1000]);
  if (year > last) return { value: series[series.length - 1][1], held: true, at: last };
  // Across such a break (Ao: 1360 BCE, then 1975) the old figure holds as above, then the city is unlisted.
  for (let i = 1; i < series.length; i++) {
    const [from, value] = series[i - 1], to = series[i][0];
    if (to >= 1800 && to - from >= CITY_BREAK && year > from && year < to) return year > from + CITY_HOLD ? null : { value, held: true, at: from };
  }
  return { value: interp(series, year), held: false, at: year };
}

/**
 * Spreads each modern country's population (Maddison) over its hexes: cities take their own recorded
 * people, the rest goes to hexes in proportion to food^2 x ground area. GDP = people x GDP per head.
 * Hexes outside any Maddison country use the world's median density and GDP per head. All of this is
 * a game estimate on present-day borders, which the tile card says.
 */
export function economyAt(b: Board, year: number, maddison: Record<string, MaddisonCountry>, food: Uint8Array, grid?: Float64Array | null): Economy {
  if (grid) return economyFromGrid(b, year, maddison, grid);
  const n = b.size, people = new Float64Array(n), gdp = new Float64Array(n), gold = new Float64Array(n);
  const estimated = new Set<string>();
  const codes = b.meta.countries;
  const weight = new Float64Array(n), weightSum = new Float64Array(codes.length), urbanSum = new Float64Array(codes.length);
  for (let i = 0; i < n; i++) {
    if (!b.isLand(i)) continue;
    weight[i] = (food[i] + 0.25) ** 2 * rowKm2[Math.floor(b.hexes[i] / COLS)];
    weightSum[b.country[i]] += weight[i];
  }
  for (const city of b.meta.cities) {
    const s = b.slot[city.h];
    const pop = s >= 0 ? cityPopulation(city, year) : null;
    if (!pop) continue;
    people[s] += pop.value;
    urbanSum[b.country[s]] += pop.value;
  }
  const density = new Float64Array(codes.length), perHead = new Float64Array(codes.length);
  const densities: number[] = [], heads: [number, number][] = [];
  for (let c = 1; c < codes.length; c++) {
    const country = maddison[codes[c]];
    const pop = countryPopulation(country, year), g = countryGdpPerHead(country, year);
    if (pop.estimated) estimated.add('population');
    if (g.estimated) estimated.add('gdp');
    const rural = Math.max(pop.value * 0.25, pop.value - urbanSum[c]);
    density[c] = weightSum[c] > 0 && Number.isFinite(rural) ? rural / weightSum[c] : NaN;
    perHead[c] = g.value;
    if (Number.isFinite(density[c])) densities.push(density[c]);
    if (Number.isFinite(g.value) && Number.isFinite(pop.value)) heads.push([g.value, pop.value]);
  }
  densities.sort((a, x) => a - x);
  const medianDensity = densities[Math.floor(densities.length / 2)] ?? 0;
  const worldPerHead = heads.reduce((s, [g, p]) => s + g * p, 0) / Math.max(1, heads.reduce((s, [, p]) => s + p, 0));
  const land: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!b.isLand(i)) continue;
    const c = b.country[i];
    const d = Number.isFinite(density[c]) && c ? density[c] : medianDensity;
    const g = Number.isFinite(perHead[c]) && c ? perHead[c] : worldPerHead;
    people[i] += weight[i] * d;
    gdp[i] = people[i] * g;
    land.push(gdp[i]);
  }
  land.sort((a, x) => a - x);
  const median = land[Math.floor(land.length / 2)] || 1;
  for (let i = 0; i < n; i++) if (b.isLand(i)) gold[i] = gdp[i] / USD_PER_GOLD;
  return { people, gdp, gold, median, estimated };
}

// ---- Population grids (Stadestér, built on HYDE) -------------------------------------------------------
/** People per listed hex from a public/data/hex/pop/<year>.bin file (format in data/build-hexes.mjs). */
export function decodePopulation(buffer: ArrayBuffer, size: number): Float64Array {
  const view = new DataView(buffer);
  if (String.fromCharCode(...new Uint8Array(buffer, 0, 4)) !== 'POP1') throw new Error('population file: bad header');
  if (view.getUint32(8, true) !== size) throw new Error('population file was built for another board');
  const out = new Float64Array(size);
  for (let i = 0; i < size; i++) { const code = view.getUint16(12 + i * 2, true); out[i] = code ? 2 ** (code / 2600) - 1 : 0; }
  return out;
}
/** The two grid years around a year (the same year twice outside the range) and the weight of the later. */
export function bracket(years: number[], year: number): [number, number, number] {
  if (year <= years[0]) return [years[0], years[0], 0];
  for (let i = 1; i < years.length; i++) if (year <= years[i]) return [years[i - 1], years[i], (year - years[i - 1]) / (years[i] - years[i - 1])];
  const last = years[years.length - 1];
  return [last, last, 0];
}
/** Geometric blend of two population grids (growth between grid years is roughly exponential). */
export function blendPopulation(a: Float64Array, c: Float64Array, t: number): Float64Array {
  if (t <= 0 || a === c) return a;
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] > 0 && c[i] > 0 ? a[i] * (c[i] / a[i]) ** t : a[i] + (c[i] - a[i]) * t;
  return out;
}

/**
 * Economy from the population grid: people are the grid's (never fewer than the recorded cities on the
 * tile), GDP = people x the modern country's GDP per person (Maddison, present-day borders; world
 * average where the country has no series). Gold as in economyAt.
 */
function economyFromGrid(b: Board, year: number, maddison: Record<string, MaddisonCountry>, grid: Float64Array): Economy {
  const n = b.size, people = Float64Array.from(grid), gdp = new Float64Array(n), gold = new Float64Array(n);
  const estimated = new Set<string>(['population-grid']);
  const urban = new Float64Array(n);
  for (const city of b.meta.cities) {
    const s = b.slot[city.h], pop = s >= 0 ? cityPopulation(city, year) : null;
    if (pop) urban[s] += pop.value;
  }
  for (let i = 0; i < n; i++) if (urban[i] > people[i]) people[i] = urban[i];
  const codes = b.meta.countries, perHead = new Float64Array(codes.length).fill(NaN);
  let weighted = 0, weight = 0;
  for (let c = 1; c < codes.length; c++) {
    const g = countryGdpPerHead(maddison[codes[c]], year);
    if (g.estimated) estimated.add('gdp');
    perHead[c] = g.value;
  }
  for (let i = 0; i < n; i++) { const g = perHead[b.country[i]]; if (Number.isFinite(g)) { weighted += g * people[i]; weight += people[i]; } }
  const world = weight > 0 ? weighted / weight : 1000;
  const land: number[] = [], heads = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    if (!b.isLand(i)) continue;
    const g = perHead[b.country[i]];
    heads[i] = Number.isFinite(g) ? g : world;
    gdp[i] = people[i] * heads[i];
    if (gdp[i] > 0) land.push(gdp[i]);
  }
  land.sort((a, x) => a - x);
  const median = land[Math.floor(land.length / 2)] || 1;
  for (let i = 0; i < n; i++) if (b.isLand(i)) gold[i] = gdp[i] / USD_PER_GOLD;
  return { people, gdp, gold, median, estimated, perHead: heads };
}

/** Wonders standing at a year: ancient and cultural ones between their dates, natural ones always. */
export const wonderStands = (w: Wonder, year: number): boolean =>
  w.k === 'n' || ((w.s === undefined || w.s <= year) && (w.e === undefined || year <= w.e));
