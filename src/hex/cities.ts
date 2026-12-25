/**
 * City tiles (owner, 30 Nov 2026: "demarcate what tiles are city tiles per era", "same cities per era",
 * "2-4 tiles apart ideally unless its like a major major close to something else"). One fixed set per history
 * era, baked by data/build-city-tiles.mjs; Tiles and Painted read the same file. No DOM.
 */

import type { StreetTown } from '../edit.ts';
import { centerLngLat, hexDistance, neighbours } from './grid.ts';

/** Steps between two ordinary city tiles on the equator, and between a great city and anything else on the board. */
export const CITY_MIN_DISTANCE = 2;
/** A recorded figure this large may sit next to another city, as a great one does (Jeddah beside Mecca, Liege beside Cologne). */
export const BIG_FIGURE = 250_000;
/**
 * The board is a Mercator grid, so a tile is narrower in km the nearer a pole (a tile at 50 degrees is about two
 * thirds as wide as at the equator). Ordinary cities keep about the same distance in km everywhere (owner, 30 Nov:
 * "not too many nor too little"): 2 steps in the tropics, 3 from about 37 degrees, 4 from about 54.
 */
export function minDistanceAt(h: number): number {
  const lat = Math.abs(centerLngLat(h)[1]);
  return Math.max(CITY_MIN_DISTANCE, Math.round(CITY_MIN_DISTANCE / Math.cos((Math.min(lat, 70) * Math.PI) / 180)));
}
import type { Board, PolityRecord } from './board-data.ts';

export interface Candidate { name: string; h: number; great: boolean; famed?: boolean; pop: number; near: number; founded: number }

/**
 * Great cities first (they may sit next to each other, never on one tile), then places that are great in some
 * era, then recorded population, then the people the population grid puts on and round the tile, then the older place. An ordinary city needs
 * an empty ring around it.
 */
export function cityTiles<T extends Candidate>(candidates: T[]): T[] {
  const ranked = [...candidates].sort((a, b) => Number(b.great) - Number(a.great) || Number(!!b.famed) - Number(!!a.famed) || b.pop - a.pop || b.near - a.near
    || a.founded - b.founded || (a.name < b.name ? -1 : a.name > b.name ? 1 : a.h - b.h));
  const taken = new Set<number>(), closed = new Set<number>(), chosen: T[] = [];
  for (const c of ranked) {
    if (taken.has(c.h) || (!c.great && c.pop < BIG_FIGURE && closed.has(c.h))) continue;
    chosen.push(c);
    taken.add(c.h);
    let edge = [c.h];
    closed.add(c.h);
    const keep = minDistanceAt(c.h);
    for (let step = 1; step < keep; step++) {
      const next: number[] = [];
      for (const h of edge) neighbours(h, (j) => { if (hexDistance(c.h, j) === step) { next.push(j); closed.add(j); } });
      edge = next;
    }
  }
  return chosen;
}

export interface CityTiles {
  /** [name, hex, lng, lat, index into meta.cities (-1: no recorded figures), records holding the position,
   *  records whose edge passes just beside it] */
  cities: [string, number, number, number, number, number[], number[]][];
  eras: { id: string; from: number; to: number; tiles: [number, number][] }[];
}
export interface EraCity { name: string; h: number; lng: number; lat: number; great: boolean; record?: number; /** Its people, for a city founded in Street. */ people?: number }

/** The city tiles of the era holding a year (the nearest era outside the listed range). */
export function citiesAt(data: CityTiles, year: number): EraCity[] {
  const era = data.eras.find((e) => year <= e.to) ?? data.eras[data.eras.length - 1];
  return (era?.tiles ?? []).map(([i, great]) => {
    const [name, h, lng, lat, record] = data.cities[i];
    return { name, h, lng, lat, great: great === 1, record: record < 0 ? undefined : record };
  });
}

/** The same, with the cities a world has founded in Street by that year (docs/STREET.md). */
export function citiesWith(data: CityTiles, year: number, towns: Record<string, StreetTown> | undefined): EraCity[] {
  const real = citiesAt(data, year), taken = new Set(real.map((c) => c.h)), last = new Map<number, StreetTown>();
  for (const t of Object.values(towns ?? {})) if (t.p !== undefined && t.y <= year && !taken.has(t.h) && (last.get(t.h)?.y ?? -1e9) < t.y) last.set(t.h, t);
  return [...real, ...[...last.values()].map((t) => ({ name: t.n, h: t.h, lng: t.lng, lat: t.lat, great: false, people: t.p }))];
}

/**
 * A city tile belongs to the polity at the city's own position, not at the tile's centre (which can be sea or
 * across a border). Where the position is outside every border (a port on the simplified coast) and the tile
 * would be unowned, the polity just beside it takes it. The smallest active shape wins, as for any tile.
 */
export function applyCityOwners(data: CityTiles, board: Board, year: number, records: PolityRecord[], out: Int32Array): Int32Array {
  const era = data.eras.find((e) => year <= e.to) ?? data.eras[data.eras.length - 1];
  const pick = (list: number[]): number => list.reduce((best, k) => {
    const p = records[k];
    if (!p || p.g || p.s > year || p.e < year) return best;
    return best < 0 || p.sz < records[best].sz || (p.sz === records[best].sz && k > best) ? k : best;
  }, -1);
  for (const [i] of era?.tiles ?? []) {
    const [, h, , , , inside, near] = data.cities[i], s = board.slot[h];
    if (s < 0 || !board.isLand(s)) continue;
    let k = pick(inside);
    if (k < 0 && out[s] < 0) k = pick(near);
    if (k >= 0) out[s] = k;
  }
  return out;
}
