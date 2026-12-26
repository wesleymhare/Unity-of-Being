/**
 * One world for every mode (owner, 24 Dec 2026: "make sure every mode layers onto another properly and you can switch
 * and pick up and edit any at any time"; docs/MODES.md, "One world"). A world is a branch of src/edit.ts. This file
 * holds what the modes share about it, without a map or a page, so data/test-shared-world.mjs can run it:
 *  - tiles given away in a world, laid over a year's history;
 *  - a Strategy game written into a world's tiles, and a world's tiles taken back into the game;
 *  - the part of the earth and the years a world is kept to.
 */
import type { Board, PolityRecord } from './hex/board-data.ts';
import { centerLngLat } from './hex/grid.ts';
import { NOBODY, polityId, type Bounds, type StreetTown, type TileEdit } from './edit.ts';

/** The largest record of each polity identity alive in a year. */
export function recordsById(year: number, records: PolityRecord[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const p of records) {
    if (p.g || p.s > year || p.e < year) continue;
    const id = polityId(p), best = out.get(id);
    if (best === undefined || records[best].sz < p.sz) out.set(id, p.k);
  }
  return out;
}

/** Lays a world's given-away tiles over a year's owners (record k per tile, -1 nobody), in place. */
export function layTiles(board: Board, year: number, records: PolityRecord[], tiles: Record<string, TileEdit> | undefined, out: Int32Array): Int32Array {
  if (!tiles) return out;
  const byId = recordsById(year, records);
  for (const [hex, e] of Object.entries(tiles)) {
    const s = board.slot[Number(hex)], k = e.o === NOBODY ? -1 : byId.get(e.o);
    if (s >= 0 && board.isLand(s) && year >= e.y && k !== undefined) out[s] = k;
  }
  return out;
}

// ---- Cities built up in Street ----------------------------------------------------------------------

/** How many times its people and wealth each city tile has in a year: the latest town built there by then. */
export function townsAt(towns: Record<string, StreetTown> | undefined, year: number): Map<number, StreetTown> {
  const out = new Map<number, StreetTown>();
  for (const t of Object.values(towns ?? {})) { const last = out.get(t.h); if (t.y <= year && (!last || last.y < t.y)) out.set(t.h, t); }
  return out;
}
/** Lays a world's Street cities over a year's people and wealth per listed hex, in place. `figures` starts with people: a founded city adds its own, and wealth follows. */
export function layTowns(board: Board, year: number, towns: Record<string, StreetTown> | undefined, ...figures: Float64Array[]): void {
  for (const [h, t] of townsAt(towns, year)) { const s = board.slot[h]; if (!(s >= 0)) continue; const by = t.p === undefined ? t.f : 1 + t.p / Math.max(1, figures[0][s]); for (const f of figures) f[s] *= by; }
}
/** A game on hold takes in what was built since. Returns how many cities changed. */
export function takeTowns(game: Playable, written: Record<string, StreetTown> | undefined, now: Record<string, StreetTown> | undefined, year: number): number {
  const was = townsAt(written, year), is = townsAt(now, year);
  let changed = 0;
  for (const h of new Set([...was.keys(), ...is.keys()])) {
    const s = game.board.slot[h], by = (is.get(h)?.f ?? 1) / (was.get(h)?.f ?? 1);
    if (s === undefined || s < 0 || Math.abs(by - 1) < 0.005) continue;
    game.grow(s, by); changed++;
  }
  return changed;
}

// ---- A game and its world --------------------------------------------------------------------------

/** The parts of a Strategy game this file needs (src/hex/conquest.ts). */
export interface Playable {
  board: Board;
  owner: Int32Array;
  start: Int32Array;
  nations: { id: number; key: string }[];
  settle: (t: number, id: number) => void;
  grow: (t: number, by: number) => void;
}
/** The world's tiles once the game's gains are written over the tiles it set out with. */
export function tilesOfGame(game: Playable, before: Record<string, TileEdit> | undefined, year: number): Record<string, TileEdit> {
  const out: Record<string, TileEdit> = structuredClone(before ?? {});
  for (let t = 0; t < game.owner.length; t++) {
    const id = game.owner[t], hex = String(game.board.hexes[t]);
    if (!id) continue;
    const key = game.nations[id - 1].key;
    // Won land, and land won back that the world still gives to someone else.
    if (id !== game.start[t] ? out[hex]?.o !== key : out[hex] && out[hex].o !== key) out[hex] = { o: key, y: year };
  }
  return out;
}
/** Tiles edited in another mode since `written` was saved change hands in the game too. Returns how many did. */
export function takeEdits(game: Playable, written: Record<string, TileEdit>, now: Record<string, TileEdit> | undefined): number {
  const ids = new Map(game.nations.map((n) => [n.key, n.id]));
  let moved = 0;
  for (const hex of new Set([...Object.keys(written), ...Object.keys(now ?? {})])) {
    const was = written[hex]?.o, is = now?.[hex]?.o, t = game.board.slot[Number(hex)];
    if (was === is || t === undefined || t < 0 || !game.board.isLand(t)) continue;
    // A tile set back to history goes to whoever held it when the game began.
    const id = is === undefined ? game.start[t] : ids.get(is);
    if (!id || id === game.owner[t]) continue;
    game.settle(t, id);
    moved++;
  }
  return moved;
}

// ---- A world kept to one place and time ------------------------------------------------------------

export type Ring = [number, number][];
/** Whether a place is inside the drawn area (always, when there is none). */
export function inside(area: Ring | undefined, lng: number, lat: number): boolean {
  if (!area || area.length < 3) return true;
  const x = ((((lng + 180) % 360) + 360) % 360) - 180;
  let hit = false;
  for (let i = 0, j = area.length - 1; i < area.length; j = i++) {
    const [ax, ay] = area[i], [bx, by] = area[j];
    if (ay > lat !== by > lat && x < ((bx - ax) * (lat - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
/** Everything outside the drawn area, as one shape with a hole. */
export function outside(area: Ring): GeoJSON.Feature {
  const turn = area.reduce((a, [x, y], i) => { const [u, v] = area[(i + 1) % area.length]; return a + x * v - u * y; }, 0);
  const hole = turn > 0 ? [...area].reverse() : [...area];
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [
    [[-180, -86], [180, -86], [180, 86], [-180, 86], [-180, -86]], [...hole, hole[0]]] } };
}
/** The same board with only the drawn area as land, so nothing outside it can be held, reached or fought over. */
export function boundedBoard(board: Board, bounds: Bounds | undefined): Board {
  const area = bounds?.area;
  if (!area) return board;
  const open = new Uint8Array(board.size);
  for (let t = 0; t < board.size; t++) { const [x, y] = centerLngLat(board.hexes[t]); open[t] = inside(area, x, y) ? 1 : 0; }
  const kept = Object.create(board) as Board;
  kept.isLand = (t: number): boolean => open[t] === 1 && board.isLand(t);
  return kept;
}
