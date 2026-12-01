/**
 * Loads the hex board once for everything that uses it (the Tiles view, Conquest, edit tools):
 * board, owners, meta, Maddison, ecoregion names, base yields, and the population grids by year.
 */
import { Board, blendPopulation, bracket, decodePopulation, landYields, type MaddisonCountry, type Meta } from './board-data.ts';
import type { Research } from './research.ts';
import { indexHappiness, type HappinessIndex } from './happiness.ts';
import { applyCityOwners, type CityTiles } from './cities.ts';

export interface HexData {
  board: Board;
  maddison: Record<string, MaddisonCountry>;
  eco: { eco: [string, number, number][]; biomes: string[] } | null;
  /** Base yields per listed hex (the Tiles view rewrites them when an era's climate changes the land). */
  food: Uint8Array;
  production: Uint8Array;
  /** Baked tile research (public/data/hex/research.json); null when it cannot be read. */
  research: Research | null;
  /** Filled tile happiness (public/data/hex/happiness.json); empty until filled. */
  happiness: HappinessIndex;
  /** Fixed geographical name per hex, shared by all eras. */
  names: Record<string, string>;
  /** Which tiles are city tiles in each era (public/data/hex/city-tiles.json). */
  cityTiles: CityTiles;
}

let loading: Promise<HexData> | null = null;
let base = '';
export function loadHex(siteBase: string, maddison: () => Promise<Record<string, MaddisonCountry>>): Promise<HexData> {
  base = siteBase;
  loading ??= (async () => {
    const get = async (file: string): Promise<Response> => {
      const r = await fetch(`${siteBase}data/${file}`);
      if (!r.ok) throw new Error(`${file}: HTTP ${r.status}`);
      return r;
    };
    const [b, o, m, mad, eco, research, happiness, names, cityTiles] = await Promise.all([
      get('hex/board.bin').then((r) => r.arrayBuffer()), get('hex/owners.bin').then((r) => r.arrayBuffer()),
      get('hex/meta.json').then((r) => r.json() as Promise<Meta>), maddison(),
      get('ecoregions.json').then((r) => r.json()).catch(() => null),
      get('hex/research.json').then((r) => r.json() as Promise<Research>).catch(() => null),
      get('hex/happiness.json').then((r) => r.json()).catch(() => []),
      get('hex/names.json').then((r) => r.json()).then((v) => v.names as Record<string, string>).catch(() => ({})),
      get('hex/city-tiles.json').then((r) => r.json() as Promise<CityTiles>),
    ]);
    const board = new Board(b, o, m);
    // Biome of each tile, for the terrain types (src/hex/board-data.ts, terrainOf).
    board.biome = new Uint8Array(board.size);
    if (eco) for (let s = 0; s < board.size; s++) { const e = eco.eco[board.eco[s] - 1]; if (e) board.biome[s] = e[1] + 1; }
    board.cityOwners = (year, records, out) => applyCityOwners(cityTiles, board, year, records, out);
    const food = new Uint8Array(board.size), production = new Uint8Array(board.size);
    for (let s = 0; s < board.size; s++) { const y = landYields(board, s); food[s] = y.food; production[s] = y.production; }
    return { board, maddison: mad, eco, food, production, research, happiness: indexHappiness(happiness), names, cityTiles };
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

// ---- Population grids ---------------------------------------------------------------------------------
const cache = new Map<number, Float64Array>();
const pending = new Map<number, Promise<void>>();
function fetchYear(board: Board, year: number): Promise<void> {
  if (cache.has(year)) return Promise.resolve();
  let job = pending.get(year);
  if (!job) {
    job = fetch(`${base}data/hex/pop/${year}.bin`)
      .then((r) => { if (!r.ok) throw new Error(`population ${year}: HTTP ${r.status}`); return r.arrayBuffer(); })
      .then((buf) => { cache.set(year, decodePopulation(buf, board.size)); })
      .finally(() => pending.delete(year));
    pending.set(year, job);
  }
  return job;
}
/** People per hex for a year if both bracketing grids are loaded, else null (and starts loading them). */
export function populationNow(board: Board, year: number, ready?: () => void): Float64Array | null {
  const years = board.meta.popYears;
  if (!years?.length) return null;
  const [y0, y1, t] = bracket(years, year);
  if (cache.has(y0) && cache.has(y1)) return blendPopulation(cache.get(y0)!, cache.get(y1)!, t);
  Promise.all([fetchYear(board, y0), fetchYear(board, y1)]).then(() => ready?.()).catch((e) => console.error(e));
  return null;
}
/** People per hex for a year, waiting for the grids. */
export async function populationFor(board: Board, year: number): Promise<Float64Array | null> {
  const years = board.meta.popYears;
  if (!years?.length) return null;
  const [y0, y1, t] = bracket(years, year);
  await Promise.all([fetchYear(board, y0), fetchYear(board, y1)]);
  return blendPopulation(cache.get(y0)!, cache.get(y1)!, t);
}
