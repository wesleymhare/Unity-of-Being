/**
 * Land that changed hands, drawn on the regular (non-tile) map as territory, never as hexes (owner,
 * 27 Nov 2026; docs/TILES.md, "Occupation on the regular map"). Conquest and edit mode still count in
 * tiles; this turns the changed tiles of each former owner into territory:
 *  - part of a polity: a smoothed, slightly irregular front line, trimmed to its real borders and coast;
 *  - all of it, not yet fully cored (full occupation): its real shape, recoloured, borders kept;
 *  - all of it to one owner at 100% core (annexed): one shape with the owner's own land, and the old
 *    polity's borders and name go (`hidden` / `gone` tell the map which records to stop drawing).
 * Smaller polities lying over a shape and not taken are cut out. No DOM, so it runs under Node.
 */
import polygonClipping, { type Geom, type MultiPolygon, type Ring } from 'polygon-clipping';
import { COLS, HEX_R, HEX_W, Y0, centerLngLat, hexAtXY, latOf, lngOf, mercX, mercY } from './grid.ts';
import type { Board, PolityRecord } from './board-data.ts';
import type { Map as MapLibre } from 'maplibre-gl';

export interface Change { key: string; colour: string; core: number }
/** `k` is set on a merged (annexing) shape: the owner's own record, so a click can open it. */
export interface Patch { type: 'Feature'; properties: { c: string; a: number; k?: number }; geometry: { type: 'MultiPolygon'; coordinates: MultiPolygon } }
export interface Occupation { patches: Patch[]; hidden: number[]; gone: number[] }
export type ShapeOf = (k: number) => Promise<Geom | undefined>;

const CHUNK = 150;
/** The same, for a list that also holds drawn countries. */
export const withDrawn = (shapeOf: ShapeOf, records: () => PolityRecord[]): ShapeOf => (k) => { const r = records()[k]?.ring; return r ? Promise.resolve([[...r, r[0]]] as unknown as Geom) : shapeOf(k); };

/** Real polity shapes by record index, from the small chunk files edit mode also uses. */
export function shapeLoader(base: string): ShapeOf {
  const chunks = new Map<number, Promise<{ coordinates: Geom }[]>>();
  return (k) => {
    const n = Math.floor(k / CHUNK);
    let list = chunks.get(n);
    if (!list) {
      list = fetch(`${base}data/polity-shapes/${n}.json`).then((r) => { if (!r.ok) throw new Error(`shapes ${n}: HTTP ${r.status}`); return r.json(); });
      chunks.set(n, list);
      list.catch(() => chunks.delete(n));
    }
    return list.then((all) => all[k - n * CHUNK]?.coordinates);
  };
}

/** A steady pseudo-random number in -0.5..0.5 for a point, so a front keeps its shape between redraws. */
function noise(x: number, y: number, salt: number): number {
  let h = Math.imul(Math.round(x * 1e6) ^ salt, 0x85ebca6b) ^ Math.imul(Math.round(y * 1e6), 0xc2b2ae35);
  h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 16;
  return (h >>> 0) / 4294967296 - 0.5;
}

/** Closed outline (Mercator points, last not repeated) to a natural-looking border. */
function soften(points: [number, number][]): Ring {
  // Edge midpoints take out the hex zigzag.
  let ring = points.map(([x, y], i): [number, number] => { const [u, v] = points[(i + 1) % points.length]; return [(x + u) / 2, (y + v) / 2]; });
  // One wiggle per segment, from its midpoint, so two patches meeting along it wiggle alike.
  ring = ring.flatMap((p, i): [number, number][] => {
    const q = ring[(i + 1) % ring.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    return [p, [mx + noise(mx, my, 1) * HEX_R * 0.35, my + noise(mx, my, 2) * HEX_R * 0.35]];
  });
  // Chaikin corner cutting.
  for (let pass = 0; pass < 3; pass++) {
    ring = ring.flatMap((p, i): [number, number][] => {
      const q = ring[(i + 1) % ring.length];
      return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
    });
  }
  const out: Ring = ring.map(([x, y]) => [Math.round(lngOf(x) * 1e4) / 1e4, Math.round(latOf(y) * 1e4) / 1e4]);
  out.push(out[0]);
  return out;
}

/** The softened outline(s) of a set of grid hexes, as an even-odd multipolygon. */
export function blob(hexes: Set<number>): MultiPolygon {
  const next = new Map<string, { to: string; at: [number, number] }>();
  const key = (x: number, y: number): string => `${Math.round(x / (HEX_W / 2))},${Math.round((y - Y0) / (HEX_R / 2))}`;
  for (const h of hexes) {
    const [lng, lat] = centerLngLat(h), cx = mercX(lng), cy = mercY(lat);
    for (let k = 0; k < 6; k++) {
      const out = (60 * k * Math.PI) / 180, nx = cx + HEX_W * Math.cos(out), ny = cy + HEX_W * Math.sin(out);
      // Across the date line counts as outside, so the rings on each side close by themselves.
      if (nx >= 0 && nx <= 1 && hexes.has(hexAtXY(nx, ny))) continue;
      const a = ((60 * k - 30) * Math.PI) / 180, b = ((60 * k + 30) * Math.PI) / 180;
      const ax = cx + HEX_R * Math.cos(a), ay = cy + HEX_R * Math.sin(a), bx = cx + HEX_R * Math.cos(b), by = cy + HEX_R * Math.sin(b);
      next.set(key(ax, ay), { to: key(bx, by), at: [ax, ay] });
    }
  }
  const rings: Ring[] = [];
  while (next.size) {
    let at = next.keys().next().value as string;
    const points: [number, number][] = [];
    for (let step = next.get(at); step; step = next.get(at)) { next.delete(at); points.push(step.at); at = step.to; }
    if (points.length >= 3) rings.push(soften(points));
  }
  if (!rings.length) return [];
  const [first, ...rest] = rings.map((r) => [r]);
  return rest.length ? polygonClipping.xor(first, ...rest) : [first];
}

const asMulti = (g: Geom): MultiPolygon => (typeof (g as number[][][])[0]?.[0]?.[0] === 'number' ? [g] : g) as MultiPolygon;

type Cache = Map<string, MultiPolygon[]>;
/** Square degrees under which a hole in a merged shape is only a gap between two drawn borders. */
const GAP = 0.25;

function ringArea(ring: Ring): number {
  let a = 0;
  for (let i = 0; i + 1 < ring.length; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(a) / 2;
}
function inside(ring: Ring, x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
function bounds(multi: MultiPolygon): [number, number, number, number] {
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const polygon of multi) for (const [x, y] of polygon[0]) {
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
  }
  return box;
}

/** Smaller records lying over any of `shapes` that are not among `own` themselves. */
function overlying(board: Board, start: Int32Array, records: PolityRecord[], shapes: number[], own: Set<number>, skip: Set<number>): number[] {
  const out = new Set<number>();
  for (const k of shapes) for (const h of board.hexesOf(k)) {
    const s = board.slot[h];
    if (s >= 0 && !skip.has(s) && start[s] >= 0 && !own.has(start[s]) && records[start[s]].sz < records[k].sz) out.add(start[s]);
  }
  return [...out];
}

/**
 * Territory for the changed tiles. `start` is the polity record of each listed hex before the changes
 * (-1 none); `changes` maps a listed hex to its new owner; `home` gives a new owner's own records.
 * `cache` keeps finished geometry between redraws.
 */
export async function occupationPatches(board: Board, start: Int32Array, changes: Map<number, Change>, records: PolityRecord[],
  shapeOf: ShapeOf, home: (key: string) => number[] = () => [], cache: Cache = new Map()): Promise<Occupation> {
  const held = new Map<number, number[]>();
  // Only land can change hands, so only land counts towards a polity's tiles (lakes never fall).
  for (let s = 0; s < start.length; s++) if (start[s] >= 0 && board.isLand(s)) { const list = held.get(start[s]); if (list) list.push(s); else held.set(start[s], [s]); }
  const touched = new Map<number, number[]>();
  for (const s of changes.keys()) { const list = touched.get(start[s]); if (list) list.push(s); else touched.set(start[s], [s]); }

  // Annexed records: every tile to one owner, all at full core.
  const annexed = new Map<string, number[]>();
  for (const [k, slots] of touched) {
    if (k < 0 || slots.length !== held.get(k)!.length) continue;
    const key = changes.get(slots[0])!.key;
    if (!home(key).length || !slots.every((s) => { const c = changes.get(s)!; return c.key === key && c.core >= 0.999; })) continue;
    const list = annexed.get(key); if (list) list.push(k); else annexed.set(key, [k]);
  }
  const gone = new Set([...annexed.values()].flat());

  const out: Occupation = { patches: [], hidden: [], gone: [] };
  for (const [key, taken] of annexed) {
    const own = home(key).filter((k) => !gone.has(k));
    if (!own.length) { for (const k of taken) gone.delete(k); continue; }
    const parts = [...own, ...taken], all = new Set(parts);
    const over = overlying(board, start, records, parts, all, new Set());
    const main = own.reduce((a, b) => (records[b].sz > records[a].sz ? b : a));
    const signature = `merge|${[...parts].sort()}|${over.sort()}`;
    let geometry = cache.get(signature)?.[0];
    if (!geometry) {
      try {
        const shapes = await Promise.all(parts.map(shapeOf));
        if (shapes.some((g) => !g)) throw new Error('missing shape');
        const [first, ...rest] = shapes.map((g) => asMulti(g!));
        geometry = polygonClipping.union(first, ...rest).map((polygon) => polygon.filter((ring, i) => !i || ringArea(ring) > GAP));
        for (const j of over) { const cut = await shapeOf(j); if (cut) geometry = polygonClipping.difference(geometry, asMulti(cut)); }
        cache.set(signature, [geometry]);
      } catch (error) {
        console.error('Annexed shape failed; drawing it as occupied', error);
        for (const k of taken) gone.delete(k);
        continue;
      }
    }
    out.patches.push({ type: 'Feature', properties: { c: records[main].c, a: 0.84, k: main }, geometry: { type: 'MultiPolygon', coordinates: geometry } });
    out.hidden.push(...parts);
    out.gone.push(...taken);
  }

  // Everything else: occupied land, former owner by former owner.
  for (const [k, slots] of touched) {
    if (gone.has(k)) continue;
    const groups = new Map<string, { change: Change; slots: number[]; core: number }>();
    for (const s of slots) {
      const change = changes.get(s)!;
      let g = groups.get(change.key);
      if (!g) groups.set(change.key, (g = { change, slots: [], core: 0 }));
      g.slots.push(s); g.core += change.core;
    }
    const list = [...groups.values()].sort((a, b) => b.slots.length - a.slots.length);
    const own = k >= 0 ? new Set(board.hexesOf(k)) : new Set<number>();
    const everything = k >= 0 && slots.length === held.get(k)!.length;
    const over = k >= 0 ? overlying(board, start, records, [k], new Set([k]), new Set(slots)) : [];
    const signature = `${k}|${list.map((g) => `${g.change.key}:${g.slots.length}:${g.slots.reduce((a, s) => (Math.imul(a, 31) + s) | 0, 7)}`).join()}|${over.join()}`;
    let shapes = cache.get(signature);
    if (!shapes) {
      let shape: Geom | undefined;
      try { shape = k >= 0 ? await shapeOf(k) : undefined; } catch (error) { console.error(error); }
      const whole = everything && list.length === 1;
      const tiles = list.map((g) => new Set(g.slots.map((s) => board.hexes[s])));
      if (shape && !whole) {
        // Reach one hex past the old polity's own hexes (sea, neighbours); the real shape trims it.
        for (const hexes of tiles) for (const h of [...hexes]) {
          const [lng, lat] = centerLngLat(h), cx = mercX(lng), cy = mercY(lat);
          for (let d = 0; d < 6; d++) {
            const a = (60 * d * Math.PI) / 180, j = hexAtXY(cx + HEX_W * Math.cos(a), cy + HEX_W * Math.sin(a));
            if (j >= 0 && Math.abs((j % COLS) - (h % COLS)) <= 1 && !own.has(j)) hexes.add(j);
          }
        }
      }
      try {
        const cuts: MultiPolygon[] = [];
        for (const j of over) { const cut = await shapeOf(j); if (cut) cuts.push(asMulti(cut)); }
        shapes = tiles.map((hexes) => {
          let g = !shape ? blob(hexes) : whole ? asMulti(shape) : polygonClipping.intersection(asMulti(shape), blob(hexes));
          // A polity too small to hold a hex centre of its own: show the whole of it.
          if (shape && !g.length) g = asMulti(shape);
          return cuts.length ? polygonClipping.difference(g, ...cuts) : g;
        });
        if (shape && !whole) {
          // Clean fronts: a leftover scrap beside the patch with none of the defender's tiles goes too.
          const kept = held.get(k)!.filter((s) => !changes.has(s)).map((s) => centerLngLat(board.hexes[s]));
          const box = bounds(shapes[0]);
          const scraps = polygonClipping.difference(asMulti(shape), ...shapes, ...cuts).filter((polygon) => {
            if (kept.some(([x, y]) => inside(polygon[0], x, y))) return false;
            const b = bounds([polygon]);
            return b[0] <= box[2] + 0.05 && b[2] >= box[0] - 0.05 && b[1] <= box[3] + 0.05 && b[3] >= box[1] - 0.05;
          });
          if (scraps.length) shapes[0] = polygonClipping.union(shapes[0], ...scraps.map((polygon) => [polygon]));
        }
      } catch (error) {
        console.error('Occupation shape failed; drawing the softened tiles', error);
        shapes = tiles.map(blob);
      }
      if (shape || k < 0) cache.set(signature, shapes);
    }
    list.forEach((g, i) => {
      if (shapes![i].length) out.patches.push({ type: 'Feature', properties: { c: g.change.colour, a: 0.55 + 0.4 * (g.core / g.slots.length) }, geometry: { type: 'MultiPolygon', coordinates: shapes![i] } });
    });
  }
  return out;
}

/** Add the patch source and layers: above the polity fills, under lakes, rivers and borders. */
export function addOccupationLayers(map: MapLibre, id: string, visible: boolean): void {
  if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  const before = ['lake-fill', 'river-line', 'polity-line', 'hex-sea'].find((layer) => map.getLayer(layer));
  const layout = { visibility: visible ? 'visible' : 'none' } as const;
  if (!map.getLayer(`${id}-fill`)) map.addLayer({ id: `${id}-fill`, type: 'fill', source: id, layout, paint: { 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'a'] } }, before);
  if (!map.getLayer(`${id}-line`)) map.addLayer({ id: `${id}-line`, type: 'line', source: id, layout, paint: { 'line-color': 'rgba(24,18,12,.75)', 'line-width': 1.1 } }, before);
}
