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

export interface City { n: string; o?: string; c?: string; lng: number; lat: number; h: number; p: number[] }
export interface Wonder { n: string; q: string; k: 'a' | 'c' | 'n'; lng: number; lat: number; h: number; s?: number; e?: number; l: number; a?: string }
export interface Meta { cols: number; rows: number; koppen: string[]; countries: string[]; cities: City[]; wonders: Wonder[]; sources: Record<string, string> }
export interface MaddisonCountry { n: string; p?: [number, number][]; g?: [number, number][] }
export interface PolityRecord { k: number; n: string; q?: string; c: string; s: number; e: number; sz: number; g?: number; w?: string }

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

  get size(): number { return this.hexes.length; }
  base(i: number): number { return this.terrain[i] & 7; }
  feature(i: number): number { return (this.terrain[i] >> 3) & 7; }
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

  /** Owner (polity record k, or -1) of every listed hex at a year. Smaller shapes are painted last,
   *  the same order Conquest uses, so a vassal or enclave shows over the realm around it. */
  ownersAt(year: number, records: PolityRecord[], out: Int32Array = new Int32Array(this.size)): Int32Array {
    out.fill(-1);
    const active = records.filter((p) => !p.g && p.s <= year && year <= p.e).sort((a, b) => b.sz - a.sz);
    for (const p of active) for (const h of this.hexesOf(p.k)) { const s = this.slot[h]; if (s >= 0 && this.isLand(s)) out[s] = p.k; }
    return out;
  }
}

// ---- Yields ---------------------------------------------------------------------------------------
export interface Yields { food: number; production: number; why: string[] }

/** Food and production of a hex from its land (docs/TILES.md, "Yields"). Modern climate and terrain. */
export function landYields(b: Board, i: number): Yields {
  const base = b.base(i), feature = b.feature(i), relief = b.relief[i], why: string[] = [];
  if (base === LAKE) return { food: 2, production: 0, why: ['Lake: 2 food (fish)'] };
  let food = [0, 2, 1, 0, 1, 0][base], production = base === 2 ? 1 : 0;
  why.push(`${BASE[base]}: ${food} food${production ? `, ${production} production` : ''}`);
  if (b.river(i)) {
    const plus = base === 3 ? 3 : 1;
    food += plus;
    why.push(base === 3 ? 'River through desert (floodplain): +3 food' : 'River: +1 food');
  }
  if (b.coastal[i]) { food += 1; why.push('Coast or lake shore: +1 food'); }
  if (feature === 1 || feature === 2) { production += 1; why.push(`${FEATURE[feature]}: +1 production`); }
  if (feature === 3) { production += 1; food = Math.max(0, food - 1); why.push('Rainforest: +1 production, −1 food'); }
  if (feature === 4) { food += 1; production = 0; why.push('Marsh: +1 food, no production'); }
  if (relief === 1) { production += 1; why.push('Hills: +1 production'); }
  if (relief === 2) { food = 0; production = Math.max(production, 2); why.push('Mountains: no food, 2 production'); }
  return { food, production, why };
}

// ---- Population and GDP (gold) ----------------------------------------------------------------------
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
  /** Gold yield 0..8: hex GDP relative to the median land hex that year (doubling = +1). */
  gold: Uint8Array;
  median: number;
  estimated: Set<string>;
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
export function cityPopulation(city: City, year: number): { value: number; held: boolean; at: number } | null {
  const p = city.p;
  const first = p[0], last = p[p.length - 2];
  if (year < first) return null;
  // Modelski's modern list ends at 2000; a city on it is still there now.
  if (year > last && (last < 2000 ? year > last + CITY_HOLD : false)) return null;
  const series: [number, number][] = [];
  for (let i = 0; i < p.length; i += 2) series.push([p[i], p[i + 1] * 1000]);
  if (year > last) return { value: series[series.length - 1][1], held: true, at: last };
  return { value: interp(series, year), held: false, at: year };
}

/**
 * Spreads each modern country's population (Maddison) over its hexes: cities take their own recorded
 * people, the rest goes to hexes in proportion to food^2 x ground area. GDP = people x GDP per head.
 * Hexes outside any Maddison country use the world's median density and GDP per head. All of this is
 * a game estimate on present-day borders, which the tile card says.
 */
export function economyAt(b: Board, year: number, maddison: Record<string, MaddisonCountry>, food: Uint8Array): Economy {
  const n = b.size, people = new Float64Array(n), gdp = new Float64Array(n), gold = new Uint8Array(n);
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
  for (let i = 0; i < n; i++) if (b.isLand(i) && gdp[i] > 0) gold[i] = Math.max(0, Math.min(8, Math.round(1 + Math.log2(gdp[i] / median))));
  return { people, gdp, gold, median, estimated };
}

/** Wonders standing at a year: ancient and cultural ones between their dates, natural ones always. */
export const wonderStands = (w: Wonder, year: number): boolean =>
  w.k === 'n' || ((w.s === undefined || w.s <= year) && (w.e === undefined || year <= w.e));
