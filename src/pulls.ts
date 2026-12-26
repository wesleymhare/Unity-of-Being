/**
 * Moving the borders that are already on the map (owner, 26 Dec 2026: "add the border draw joints to existing borders
 * and be able to move them"): the country picked in the editor shows circles along its border, closer together the
 * nearer you look. Pull one and the land in between changes hands, so the neighbour moves with it and no gap opens.
 *
 * What a world keeps is the land itself (`Branch.pulls`, src/edit.ts): from a year on, what lies inside a ring belongs to
 * somebody. Every year's own shapes are cut and joined by it as they are drawn, since a country has a new record every
 * few years, and the tiles inside go to the same owner, so Tiles, Painted and Strategy agree. The record stays as it is.
 */
import type { GeoJSONSource, Map as MapLibre, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import polygonClipping, { type Geom, type MultiPolygon } from 'polygon-clipping';
import { MAX_LAND_POINTS, MAX_PULLS, NOBODY, polityId, type Branch, type Pull } from './edit.ts';
import type { Board, PolityRecord } from './hex/board-data.ts';
import { fillPolygon, hexAt, neighbours } from './hex/grid.ts';

type Point = [number, number];
const multi = (g: Geom): MultiPolygon => (typeof (g as number[][][])[0]?.[0]?.[0] === 'number' ? [g] : g) as MultiPolygon;
const area = (r: Point[]): number => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
export const inRing = ([x, y]: Point, r: Point[]): boolean => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const within = (p: Point, g: MultiPolygon): boolean => g.some((poly) => inRing(p, poly[0] as Point[]) && !poly.slice(1).some((h) => inRing(p, h as Point[])));

/** A shape after the land that changed hands: what its owner gained joined on, what others gained cut out. */
export function reshape(id: string, shape: MultiPolygon, pulls: Pull[]): MultiPolygon {
  let out = shape;
  for (const p of pulls) {
    const land: MultiPolygon = [[[...p.r, p.r[0]]]];
    // A ring that touches itself can defeat the clipping; that one change is then left out rather than the country.
    try { out = p.o === id ? polygonClipping.union(out, land) : polygonClipping.difference(out, land); } catch { /* left out */ }
  }
  return out;
}

/**
 * A border with the point `at` moved to `to`: the stretch between the joints on both sides follows, less and less the
 * further it is from the hand, so the border keeps its wiggles.
 */
export function stretch(ring: Point[], at: number, before: number, after: number, to: Point): Point[] {
  const n = ring.length, dx = to[0] - ring[at][0], dy = to[1] - ring[at][1], out = ring.map((p): Point => [p[0], p[1]]);
  const walk = (from: number, step: 1 | -1): void => {
    // From the joint that stays put to the hand, by the length of the way.
    const way: number[] = []; let sum = 0;
    for (let i = from; i !== at; i = (i + step + n) % n) { way.push(sum); const p = ring[i], q = ring[(i + step + n) % n]; sum += Math.hypot(p[0] - q[0], p[1] - q[1]); }
    way.forEach((d, k) => { const i = (from + step * k + n * 2) % n, t = sum ? d / sum : 0; out[i] = [ring[i][0] + dx * t, ring[i][1] + dy * t]; });
  };
  walk(before, 1); walk(after, -1);
  out[at] = to;
  return out.map(([x, y]): Point => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
}

/** The points worth a circle: the corners that matter at this size (Douglas and Peucker), not too close together. */
export function corners(points: Point[], keep: number, apart: number): number[] {
  const n = points.length;
  if (n < 4) return points.map((_, i) => i);
  let far = 0, best = -1;
  points.forEach((p, i) => { const d = Math.hypot(p[0] - points[0][0], p[1] - points[0][1]); if (d > best) { best = d; far = i; } });
  const picked = new Set([0, far]);
  const split = (a: number, b: number): void => {
    const p = points[a], q = points[b % n], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
    let worst = keep, at = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((points[i][0] - p[0]) * dy - (points[i][1] - p[1]) * dx) / len; if (d > worst) { worst = d; at = i; } }
    if (at >= 0) { picked.add(at); split(a, at); split(at, b); }
  };
  split(0, far); split(far, n);
  const out: number[] = [];
  for (const i of [...picked].sort((a, b) => a - b)) { const last = out.length ? points[out[out.length - 1]] : null; if (!last || Math.hypot(points[i][0] - last[0], points[i][1] - last[1]) >= apart) out.push(i); }
  return out;
}

export interface PullsHost {
  map: MapLibre; branch(): Branch | null; year(): number;
  /** The records of this world, renamed and recoloured as it has them. */
  records(): PolityRecord[];
  board(): Promise<Board>;
  shapeOf(k: number): Promise<Geom | undefined>;
  /** Records drawn here instead of by the map's own layers, and those with no land left. */
  merged(hidden: number[], gone: number[]): void;
  change(work: (branch: Branch) => void): Promise<void>;
  /** The country whose border is in hand, or null when none is or another tool is out. */
  picked(): number | null;
  /** The part of a ring on land. */
  ashore(ring: Point[]): Promise<MultiPolygon>;
}
export interface PullsUi { show(): void; click(event: MapMouseEvent): boolean }

const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
/** Paint the changed shapes take over from the map's own, whatever style is on. */
const FILL = ['fill-opacity'], LINE = ['line-color', 'line-width', 'line-opacity', 'line-dasharray'];

export function initPulls(host: PullsHost): PullsUi {
  const { map } = host;
  /** This year's changed shapes, by record. */
  let shapes = new Map<number, MultiPolygon>(), ticket = 0, drawn = '';
  let held = -1, ground: MultiPolygon = [], rings: { p: number; r: number; at: Point[]; joints: number[]; hole: boolean }[] = [], own: Point[] = [];
  let drag: { ring: number; at: number; before: number; after: number; from: Point; next: Point[] | null } | null = null, swallow = false, busy = false;

  /** Every tile a ring touches, and those next to them: enough to find who has land there. */
  const tilesAt = (ring: Point[]): Set<number> => {
    const out = new Set<number>(), add = (h: number): void => { if (h >= 0) { out.add(h); neighbours(h, (j) => out.add(j)); } };
    fillPolygon([[...ring, ring[0]]], add);
    for (const p of ring) add(hexAt(p[0], p[1]));
    return out;
  };
  const alive = (): PolityRecord[] => { const y = host.year(); return host.records().filter((p) => !p.g && !p.off && !p.ring && p.s <= y && y <= p.e); };
  const touching = (board: Board, list: PolityRecord[], tiles: Set<number>): PolityRecord[] => list.filter((p) => { for (const h of board.hexesOf(p.k)) if (tiles.has(h)) return true; return false; });

  function layers(): void {
    if (map.getSource('pulls')) return;
    for (const id of ['pulls', 'pull-hand']) map.addSource(id, { type: 'geojson', data: NOTHING });
    map.addLayer({ id: 'pull-fill', type: 'fill', source: 'pulls', paint: { 'fill-color': ['get', 'c'] } }, 'polity-line');
    map.addLayer({ id: 'pull-line', type: 'line', source: 'pulls', layout: { 'line-join': 'round' }, paint: { 'line-color': '#2a2118' } }, 'polity-line');
    map.addLayer({ id: 'pull-edge', type: 'line', source: 'pull-hand', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffdf4d', 'line-width': 2.6 } });
    map.addLayer({ id: 'pull-dot', type: 'circle', source: 'pull-hand', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': ['case', ['get', 'on'], 7.5, 5.2], 'circle-color': ['case', ['get', 'on'], '#ffdf4d', '#ffffff'], 'circle-stroke-color': '#10181e', 'circle-stroke-width': 1.6 } });
    dress();
  }
  function dress(): void {
    if (!map.getLayer('pull-fill') || !map.getLayer('polity-fill')) return;
    const seen = map.getLayoutProperty('polity-fill', 'visibility') ?? 'visible';
    for (const [mine, theirs, props] of [['pull-fill', 'polity-fill', FILL], ['pull-line', 'polity-line', LINE]] as const) {
      if ((map.getLayoutProperty(mine, 'visibility') ?? 'visible') !== seen) map.setLayoutProperty(mine, 'visibility', seen);
      for (const prop of props) { const want = map.getPaintProperty(theirs, prop as never) as unknown; if (JSON.stringify(want) !== JSON.stringify(map.getPaintProperty(mine, prop as never))) map.setPaintProperty(mine, prop as never, want as never); }
    }
  }
  map.on('styledata', dress);

  async function show(): Promise<void> {
    const world = host.branch(), y = host.year(), pulls = world?.blank ? [] : (world?.pulls ?? []).filter((p) => p.y <= y), mine = ++ticket;
    if (!pulls.length) {
      if (shapes.size) { shapes = new Map(); drawn = ''; host.merged([], []); (map.getSource('pulls') as GeoJSONSource).setData(NOTHING); }
      void hold(); return;
    }
    const board = await host.board(), list = alive(), ids = new Set(list.map(polityId)), good = pulls.filter((p) => p.o === NOBODY || ids.has(p.o));
    const tiles = new Set<number>();
    for (const p of good) for (const h of tilesAt(p.r)) tiles.add(h);
    const givers = new Set(good.map((p) => p.o)), who = new Set([...touching(board, list, tiles), ...list.filter((p) => givers.has(polityId(p)))]);
    // Smaller countries lying on a changed one are drawn again too, or it would cover them.
    const under = new Set<number>();
    for (const p of who) for (const h of board.hexesOf(p.k)) under.add(h);
    const all = list.filter((p) => who.has(p) || under.has(hexAt((p as unknown as { lx: number }).lx, (p as unknown as { ly: number }).ly)));
    const key = JSON.stringify([good, all.map((p) => [p.k, p.c])]);
    if (key === drawn) { if (mine === ticket) void hold(); return; }
    const next = new Map<number, MultiPolygon>();
    await Promise.all(all.map(async (p) => {
      const shape = await host.shapeOf(p.k).catch(() => undefined);
      // Where a country has two records at once, the larger one takes the land.
      const main = !list.some((q) => q !== p && polityId(q) === polityId(p) && q.sz > p.sz);
      if (shape) next.set(p.k, reshape(main ? polityId(p) : '', multi(shape), good));
    }));
    if (mine !== ticket) return;
    shapes = next; drawn = key; layers();
    (map.getSource('pulls') as GeoJSONSource).setData({ type: 'FeatureCollection', features: all.filter((p) => next.get(p.k)?.length).sort((a, b) => b.sz - a.sz).map((p) => ({ type: 'Feature', properties: { k: p.k, c: p.c }, geometry: { type: 'MultiPolygon', coordinates: next.get(p.k)! } })) });
    host.merged([...next.keys()], [...next].filter(([, g]) => !g.length).map(([k]) => k));
    void hold();
  }

  // ---- The circles
  const screen = (p: Point): Point => { const q = map.project(p); return [q.x, q.y]; };
  async function hold(): Promise<void> {
    if (drag) return;
    const k = host.picked();
    if (k === null) { if (held >= 0) { held = -1; ground = []; rings = []; own = []; hand(); } return; }
    if (k !== held) own = [];
    held = k;
    const shape = shapes.get(k) ?? await host.shapeOf(k).catch(() => undefined);
    if (held !== k || drag) return;
    ground = shape ? multi(shape) : [];
    place();
  }
  function place(): void {
    const w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight, seen = (p: Point): boolean => p[0] > -80 && p[1] > -80 && p[0] < w + 80 && p[1] < h + 80;
    rings = ground.flatMap((poly, p) => poly.map((raw, r) => {
      let at = raw.slice(0, -1) as Point[];
      // Circles added by hand stay, as points of the border.
      for (const q of own) { const i = near(q, at); if (i.d < 1e-3 && !at.some((x) => x[0] === q[0] && x[1] === q[1])) at = [...at.slice(0, i.i + 1), q, ...at.slice(i.i + 1)]; }
      const px = at.map(screen), size = Math.max(...px.map((q) => q[0])) - Math.min(...px.map((q) => q[0]));
      if (!px.some(seen) || size < 16) return { p, r, at, joints: [], hole: r > 0 };
      const joints = new Set(corners(px, 9, 26));
      own.forEach((q) => { const i = at.findIndex((x) => x[0] === q[0] && x[1] === q[1]); if (i >= 0) joints.add(i); });
      return { p, r, at, joints: [...joints].sort((a, b) => a - b), hole: r > 0 };
    }));
    hand();
  }
  /** The nearest place on a ring, in degrees. */
  function near(q: Point, at: Point[]): { i: number; d: number; p: Point } {
    let best = { i: 0, d: Infinity, p: at[0] };
    at.forEach((a, i) => {
      const b = at[(i + 1) % at.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), p: Point = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < best.d) best = { i, d, p };
    });
    return best;
  }
  function hand(): void {
    if (!rings.length && !map.getSource('pull-hand')) return;
    layers();
    const lines = rings.map((x, i) => (drag?.ring === i && drag.next ? drag.next : x.at));
    (map.getSource('pull-hand') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [
      ...lines.map((at): GeoJSON.Feature => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...at, at[0]] } })),
      ...rings.flatMap((x, i) => x.joints.map((j): GeoJSON.Feature => ({ type: 'Feature', properties: { on: drag?.ring === i && drag.at === j }, geometry: { type: 'Point', coordinates: lines[i][j] } }))),
    ] });
    for (const id of ['pull-edge', 'pull-dot']) map.moveLayer(id);
  }
  map.on('moveend', () => { if (held >= 0 && !drag) place(); });

  function grab(at: Point, reach: number): { ring: number; at: number } | null {
    let best: { ring: number; at: number } | null = null, d = reach;
    rings.forEach((x, ring) => x.joints.forEach((j) => { const q = screen(x.at[j]), e = Math.hypot(q[0] - at[0], q[1] - at[1]); if (e < d) { d = e; best = { ring, at: j }; } }));
    return best;
  }
  /** Puts a circle on the border at a place on it. */
  function split(at: Point, reach: number): { ring: number; at: number } | null {
    const p = map.unproject(at), q: Point = [p.lng, p.lat];
    let best: { ring: number; i: number; p: Point } | null = null, d = reach;
    rings.forEach((x, ring) => { if (!x.joints.length) return; const n = near(q, x.at), s = screen(n.p), e = Math.hypot(s[0] - at[0], s[1] - at[1]); if (e < d) { d = e; best = { ring, i: n.i, p: n.p }; } });
    if (!best) return null;
    const b = best as { ring: number; i: number; p: Point }, x = rings[b.ring], spot: Point = [Math.round(b.p[0] * 1e6) / 1e6, Math.round(b.p[1] * 1e6) / 1e6];
    x.at = [...x.at.slice(0, b.i + 1), spot, ...x.at.slice(b.i + 1)]; x.joints = [...x.joints.map((j) => (j > b.i ? j + 1 : j)), b.i + 1].sort((m, n) => m - n); own.push(spot);
    return { ring: b.ring, at: b.i + 1 };
  }
  const press = (e: MapMouseEvent | MapTouchEvent): void => {
    swallow = false;
    const touch = 'points' in e;
    if (busy || held < 0 || host.picked() !== held || (touch && e.points.length > 1) || ('button' in e.originalEvent && e.originalEvent.button)) return;
    const at: Point = [e.point.x, e.point.y], hit = grab(at, touch ? 22 : 11) ?? split(at, touch ? 12 : 6);
    if (!hit) return;
    const { joints } = rings[hit.ring], i = joints.indexOf(hit.at), n = joints.length;
    // With a single other joint the whole ring follows; with none there is nothing to pull against.
    if (n < 2) return;
    drag = { ...hit, before: joints[(i - 1 + n) % n], after: joints[(i + 1) % n], from: at, next: null };
    e.preventDefault(); map.dragPan.disable(); hand();
  };
  const pull = (e: MapMouseEvent | MapTouchEvent): void => {
    const at: Point = [e.point.x, e.point.y];
    if (!drag) { if (held >= 0 && !('points' in e) && host.picked() === held) map.getCanvas().style.cursor = grab(at, 11) ? 'grab' : ''; return; }
    if (!drag.next && Math.hypot(at[0] - drag.from[0], at[1] - drag.from[1]) < 4) return;
    drag.next = stretch(rings[drag.ring].at, drag.at, drag.before, drag.after, [Math.max(-180, Math.min(180, e.lngLat.lng)), Math.max(-84, Math.min(84, e.lngLat.lat))]);
    hand();
  };
  const release = (): void => {
    if (!drag) return;
    const d = drag, x = rings[d.ring], k = held;
    drag = null; map.dragPan.enable(); swallow = true;
    if (!d.next) { hand(); return; }
    x.at = d.next; hand(); busy = true;
    void settle(k, ground[x.p][x.r] as Point[], d.next, x.hole, d.next[d.at]).catch(() => {}).finally(() => { busy = false; own = own.filter((q) => ground.some((poly) => poly.some((r) => near(q, r as Point[]).d < 1e-3))); void hold(); });
  };
  /** What the pull gave and what it took, each to its new owner. */
  async function settle(k: number, was: Point[], next: Point[], hole: boolean, hot: Point): Promise<void> {
    const board = await host.board(), list = alive(), me = list.find((p) => p.k === k);
    if (!me) return;
    const a: MultiPolygon = [[was.slice(0, -1).concat([was[0]])]], b: MultiPolygon = [[[...next, next[0]]]];
    const more = polygonClipping.difference(b, a), less = polygonClipping.difference(a, b), [won, lost] = hole ? [less, more] : [more, less];
    const out: Pull[] = [], y = host.year(), id = polityId(me);
    const keep = (o: string, g: MultiPolygon): void => { for (const poly of g) { const r = poly[0].slice(0, -1) as Point[]; if (r.length > 2 && r.length <= MAX_LAND_POINTS && area(r) > 1e-4) out.push({ o, y, r }); } };
    for (const poly of won) keep(id, await host.ashore(poly[0].slice(0, -1) as Point[]));
    if (lost.length) {
      const near2 = new Set<number>();
      for (const poly of lost) for (const h of tilesAt(poly[0].slice(0, -1) as Point[])) near2.add(h);
      const around = await Promise.all(touching(board, list, near2).filter((p) => p.k !== k).sort((p, q) => p.sz - q.sz).map(async (p) => ({ id: polityId(p), g: shapes.get(p.k) ?? multi(await host.shapeOf(p.k).catch(() => undefined) ?? []) })));
      for (const poly of lost) {
        // The neighbour just across the old border takes it, and nobody where there is none.
        const votes = new Map<string, number>(), ring = poly[0] as Point[];
        for (const p of ring) for (const r of [0.06, 0.2]) for (let t = 0; t < 8; t++) {
          const q: Point = [p[0] + r * Math.cos(t * 0.785), p[1] + r * Math.sin(t * 0.785)], who = around.find((n) => within(q, n.g));
          if (who) votes.set(who.id, (votes.get(who.id) ?? 0) + 1 / (0.3 + Math.hypot(q[0] - hot[0], q[1] - hot[1])));
        }
        keep([...votes].sort((m, n) => n[1] - m[1])[0]?.[0] ?? NOBODY, [poly]);
      }
    }
    if (!out.length) return;
    await host.change((world) => {
      world.pulls = [...(world.pulls ?? []), ...out].slice(-MAX_PULLS);
      world.tiles ??= {};
      for (const p of out) fillPolygon([[...p.r, p.r[0]]], (h) => { world.tiles![h] = { o: p.o, y }; });
    });
    await show();
  }
  map.on('mousedown', press); map.on('touchstart', press); map.on('mousemove', pull); map.on('touchmove', pull); map.on('mouseup', release); map.on('touchend', release); map.on('touchcancel', release);
  return { show: () => void show(), click: () => { const s = swallow; swallow = false; return s; } };
}
/** The tiles that moved borders already draw, by tile and owner, so they are not drawn a second time as given land. */
export function pulledTiles(pulls: Pull[] | undefined, year: number): Map<number, string> {
  const out = new Map<number, string>();
  for (const p of pulls ?? []) if (p.y <= year) fillPolygon([[...p.r, p.r[0]]], (h) => out.set(h, p.o));
  return out;
}
