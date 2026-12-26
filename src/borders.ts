/**
 * Countries drawn by hand, point by point, the way Google Earth measures land (owner, 26 Dec 2026: "draw the borders like
 * google earth with the circles on the lines and you pull those circles"): click to drop points, click the first one to
 * close the loop, drag a point to move it, press a point to add another halfway to the next. Points stick to each other,
 * to other drawn borders and to the borders on the map, and points that touch move together, so neighbours stay joined.
 *
 * They belong to a world (`Branch.lands`, src/edit.ts) and are drawn over the map up to the coast. A world can also start
 * blank, with every real country put away, and countries can be dealt at random. The random shapes are in
 * src/deal.ts, without a map, so data/test-borders.mjs can run them.
 */
import type { GeoJSONSource, Map as MapLibre, MapMouseEvent, MapTouchEvent } from 'maplibre-gl';
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';
import { LAND_LENSES, MAX_LAND_POINTS, MAX_LANDS, type Branch, type Fact, type Land } from './edit.ts';
import { deal, middle, type DealKind } from './deal.ts';
import './borders.css';

type Point = [number, number];
export interface BordersHost {
  branch(): Branch | null;
  change(work: (branch: Branch) => void): Promise<void>;
  year(): number;
  open(): boolean;
  /** The country picked on the map, and giving it every tile inside a ring from this year on. */
  picked(): string | null;
  give(ring: Point[]): Promise<number>;
  /** What the lens on screen has to choose from, for areas drawn or dealt in it. */
  kinds(): { n: string; c: string }[];
  /** Something in the panel changed. */
  panel?: () => void;
}
export interface BordersUi { show(): void; click(event: MapMouseEvent): boolean; covers(lng: number, lat: number): boolean;
  /** Name and colour for the selected area, or for the next one drawn. */
  dye(kind: { n: string; c: string } | null): void;
  /** The area selected, to write about. */
  chosen(): Land | null; write(text: string): void; facts(next: Fact[]): void;
  /** The part of a ring on land. */
  ashore(r: [number, number][]): Promise<MultiPolygon>;
  /** Which layer the lens on screen draws in: '' for countries. */
  lens(): string; blank(): boolean; deal(): void; setBlank(on: boolean): void;
  /** Drops the point or area in hand. */
  rest(): void;
  /** Selects the drawn area at a place, if there is one. */
  pick(at: { lng: number; lat: number }): boolean;
  /** Selects the nth drawn country, as src/world-records.ts counts them. */
  pickNamed(n: number): void }

const NOTHING: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };
const LAYERS = ['lands-blank', 'lands-fill', 'lands-line', 'lands-sea', 'lands-coast', 'lands-on', 'lands-making', 'lands-dot'];
const COLOURS = ['#c7694f', '#5b8fb5', '#d1a544', '#6f9f63', '#9a6fa8', '#4f9c96', '#b85f7d', '#8d8a4c', '#d5844a', '#6473a8'];
const REACH = 12;

export function initBorders(map: MapLibre, host: BordersHost): BordersUi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const box = $<HTMLDetailsElement>('edit-lands');
  let making: Point[] | null = null, current = -1, point = -1, drag: { at: number; joined: [number, number][]; moved: boolean; from: Point; before: string } | null = null, seaAsked = false, swallow = false, saving = false;
  let lands: Land[] = [], names: HTMLElement[] = [], past: string[] = [], world = '';
  const active = (): boolean => host.open() && box.open;
  const lens = (): string => { const mode = document.body.dataset.mode ?? 'learn', l = mode === 'biomes' ? 'biomes' : mode === 'learn' ? document.body.dataset.lens ?? '' : ''; return LAND_LENSES.includes(l) ? l : ''; };
  const blank = (): boolean => { const b = host.branch(), l = lens(); return l ? !!b?.blanks?.includes(l) : !!b?.blank; };
  let dye: { n: string; c: string } | null = null;
  const now = (l: Land): boolean => (l.l ?? '') === lens() && l.y <= host.year() && (l.e === undefined || l.e >= host.year());
  const round = (p: { lng: number; lat: number }): Point => [Math.round(Math.max(-180, Math.min(180, p.lng)) * 1000) / 1000, Math.round(Math.max(-84, Math.min(84, p.lat)) * 1000) / 1000];
  const screen = (p: Point): Point => { const q = map.project(p); return [q.x, q.y]; };
  const gap = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const foot = (p: Point, a: Point, b: Point): Point => {
    const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
    return [a[0] + x * t, a[1] + y * t];
  };

  // ---- keeping
  const remember = (state = JSON.stringify(lands)): void => { past.push(state); if (past.length > 60) past.shift(); };
  const save = async (wipe?: boolean): Promise<void> => {
    const next = lands;
    saving = true;
    await host.change((b) => {
      if (next.length) b.lands = next; else delete b.lands;
      const l = lens();
      if (wipe === undefined) return;
      if (l) { const list = (b.blanks ?? []).filter((x) => x !== l); if (wipe) list.push(l); if (list.length) b.blanks = list; else delete b.blanks; } else if (wipe) b.blank = true; else delete b.blank;
    }).finally(() => { saving = false; });
    show();
  };

  // ---- drawing
  function layers(): void {
    if (map.getSource('lands')) return;
    for (const id of ['lands', 'lands-making']) map.addSource(id, { type: 'geojson', data: NOTHING });
    map.addSource('lands-sea', { type: 'geojson', data: NOTHING });
    map.addLayer({ id: 'lands-blank', type: 'fill', source: 'land', layout: { visibility: 'none' }, paint: { 'fill-color': '#d8cba7', 'fill-opacity': 1 } });
    map.addLayer({ id: 'lands-fill', type: 'fill', source: 'lands', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': 0.9 } });
    map.addLayer({ id: 'lands-line', type: 'line', source: 'lands', layout: { 'line-join': 'round' }, paint: { 'line-color': '#201a14', 'line-width': 1.6 } });
    map.addLayer({ id: 'lands-sea', type: 'fill', source: 'lands-sea', paint: { 'fill-color': '#2f4756', 'fill-antialias': false } });
    map.addLayer({ id: 'lands-coast', type: 'line', source: 'lands-sea', paint: { 'line-color': '#201a14', 'line-width': 1 } });
    map.addLayer({ id: 'lands-on', type: 'line', source: 'lands', filter: ['get', 'on'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffdf4d', 'line-width': 2.8 } });
    map.addLayer({ id: 'lands-making', type: 'line', source: 'lands-making', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffdf4d', 'line-width': 2.8 } });
    map.addLayer({ id: 'lands-dot', type: 'circle', source: 'lands-making', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-radius': ['case', ['get', 'big'], 7.5, 5.2], 'circle-color': ['case', ['get', 'big'], '#ffdf4d', '#ffffff'], 'circle-stroke-color': '#10181e', 'circle-stroke-width': 1.6 } });
  }
  /** Drawn countries stop at the coast because the sea is laid over them. */
  function sea(): void {
    if (seaAsked || !lands.length) return;
    seaAsked = true;
    void fetch(`${import.meta.env.BASE_URL}data/ocean.geojson`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((data) => (map.getSource('lands-sea') as GeoJSONSource).setData(data as GeoJSON.GeoJSON)).catch(() => { seaAsked = false; });
  }
  function paint(): void {
    const any = lands.length || making || blank();
    if (!any && !map.getSource('lands')) return;
    layers(); sea();
    const live = active() && !making, mode = document.body.dataset.mode ?? 'learn', over = mode === 'learn' || mode === 'biomes' || mode === 'grand', painted = mode === 'world';
    // The tile board draws countries itself, tile by tile (src/world-records.ts); it keeps only the border in hand.
    const drawn = over || painted || (mode === 'turns' && live) ? lands.map((l, i) => ({ l, i })).filter(({ l }) => now(l)) : [];
    const colour = map.getPaintProperty('sea', 'background-color') as string | undefined;
    if (colour) map.setPaintProperty('lands-sea', 'fill-color', colour);
    map.setLayoutProperty('lands-blank', 'visibility', blank() && over ? 'visible' : 'none');
    for (const id of ['lands-sea', 'lands-coast']) map.setLayoutProperty(id, 'visibility', drawn.length && over ? 'visible' : 'none');
    map.setPaintProperty('lands-fill', 'fill-opacity', mode === 'turns' ? 0 : painted ? 0.3 : lens() ? 0.78 : 0.9);
    map.setPaintProperty('lands-line', 'line-opacity', mode === 'turns' ? 0 : 1);
    (map.getSource('lands') as GeoJSONSource).setData({ type: 'FeatureCollection', features: drawn.map(({ l, i }) => ({ type: 'Feature', properties: { c: l.c, i, on: live && i === current }, geometry: painted ? { type: 'MultiPolygon', coordinates: ashore(l.r) } : { type: 'Polygon', coordinates: [[...l.r, l.r[0]]] } })) });
    const line = making ?? (live && current >= 0 && lands[current] ? lands[current].r : []);
    (map.getSource('lands-making') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [
      ...(making && making.length > 1 ? [{ type: 'Feature' as const, properties: { big: false }, geometry: { type: 'LineString' as const, coordinates: making } }] : []),
      ...line.map((p, i) => ({ type: 'Feature' as const, properties: { big: making ? i === 0 && making.length > 2 : i === point }, geometry: { type: 'Point' as const, coordinates: p } })),
    ] });
    lift();
    for (const n of names) n.remove();
    names = (mode === 'turns' ? [] : drawn).map(({ l }) => { const n = document.createElement('span'); n.className = 'land-name'; n.textContent = l.n; map.getCanvasContainer().append(n); return n; });
    letter();
  }
  const lift = (): void => {
    const order = map.getLayersOrder(), game = order.find((id) => /^(gs-|cq-)/.test(id)), patches = order.filter((id) => id.startsWith('ed-patch'));
    // Tiles given away lie over the drawn countries, and a game in progress over both.
    const want = [...LAYERS.slice(0, 3), ...patches, ...LAYERS.slice(3)].filter((id) => map.getLayer(id)), end = game ? order.indexOf(game) : order.length;
    if (map.getLayer('bounds-dot') || !want.length || want.every((id, i) => order[end - want.length + i] === id)) return;
    for (const id of want) map.moveLayer(id, game);
  };
  /** The part of a drawn country on land, for the painted world, whose sea must not be covered. */
  let shores: MultiPolygon | null = null, coming: Promise<void> | null = null;
  const shoresIn = (): Promise<void> => (coming ??= coasts().then((d) => { shores = d.features.flatMap((f): MultiPolygon => (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates as MultiPolygon : f.geometry.type === 'Polygon' ? [f.geometry.coordinates] as MultiPolygon : [])); }).catch((error) => { coming = null; throw error; }));
  const cut0 = new WeakMap<Point[], MultiPolygon>();
  function ashore(r: Point[]): MultiPolygon {
    if (!shores) {
      void shoresIn().then(paint, () => {});
      return [];
    }
    let out = cut0.get(r);
    if (!out) {
      const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      // The Old World is stored a whole turn to the west.
      const near = [0, 360].flatMap((turn) => shores!.map((p) => (turn ? p.map((ring) => ring.map(([x, y]): Point => [x + turn, y])) : p)).filter((p) => p[0].some((q) => q[0] >= box[0] - 1) && p[0].some((q) => q[0] <= box[2] + 1) && p[0].some((q) => q[1] >= box[1] - 1) && p[0].some((q) => q[1] <= box[3] + 1)));
      try { out = near.length ? polygonClipping.intersection([[...r, r[0]]], near) : []; } catch { out = [[[...r, r[0]]]]; }
      cut0.set(r, out);
    }
    return out;
  }
  /** Names are laid out by hand: the largest first, and one that would cover another is left out. */
  function letter(): void {
    const taken: number[][] = [], w = map.getCanvas().clientWidth, h = map.getCanvas().clientHeight;
    if (!names.length) return;
    lands.filter(now).map((l, k) => {
      const at = middle(l.r), q = screen(at), xs = l.r.map((p) => screen(p)), wide = Math.max(...xs.map((p) => p[0])) - Math.min(...xs.map((p) => p[0]));
      return { k, q, wide, t: l.n };
    }).sort((a, b) => b.wide - a.wide).forEach(({ k, q, wide, t }) => {
      const n = names[k], size = Math.max(11, Math.min(25, (wide / Math.max(5, t.length)) * 1.25)), half = t.length * size * 0.27;
      const hit = wide < 34 || q[0] < -40 || q[1] < -20 || q[0] > w + 40 || q[1] > h + 20 || taken.some(([x, y, a, b]) => Math.abs(x - q[0]) < a + half && Math.abs(y - q[1]) < b + size * 0.6);
      n.hidden = hit;
      if (hit) return;
      taken.push([q[0], q[1], half, size * 0.6]);
      n.style.fontSize = `${size.toFixed(1)}px`;
      n.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px) translate(-50%, -50%)`;
    });
  }
  map.on('move', () => { if (names.length) letter(); });
  map.on('styledata', () => { if (map.getSource('lands')) lift(); });

  // ---- where a point lands: on a drawn point, then a drawn border, then a border on the map
  function land(at: Point, skip: [number, number][] = []): Point {
    const p = screen(at);
    let best = at, reach = REACH;
    lands.forEach((l, i) => { if (now(l)) l.r.forEach((q, j) => { if (skip.some(([a, b]) => a === i && b === j)) return; const d = gap(p, screen(q)); if (d < reach) { reach = d; best = q; } }); });
    if (best !== at) return [...best];
    const along = (ring: Point[], closed: boolean): void => {
      for (let j = 0; j < ring.length - (closed ? 0 : 1); j++) {
        const f = foot(p, screen(ring[j]), screen(ring[(j + 1) % ring.length])), d = gap(p, f);
        if (d < reach) { reach = d; best = round(map.unproject(f)); }
      }
    };
    lands.forEach((l, i) => { if (now(l) && !skip.some(([a]) => a === i)) along(l.r, true); });
    if (best !== at || !$<HTMLInputElement>('lands-stick').checked) return best;
    const ids = ['polity-line', 'sub-line', 'river-line', 'land-coast'].filter((id) => map.getLayer(id));
    for (const f of map.queryRenderedFeatures([[p[0] - REACH, p[1] - REACH], [p[0] + REACH, p[1] + REACH]], { layers: ids })) {
      const g = f.geometry, rings = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (const r of rings) along(r as Point[], false);
    }
    return best;
  }
  /** The way along a border on the map between two points that both lie on it, or nothing. */
  function along2(a: Point, b: Point): Point[] {
    if (!$<HTMLInputElement>('lands-follow').checked) return [];
    const p = screen(a), q = screen(b), ids = ['polity-line', 'sub-line', 'river-line', 'land-coast'].filter((id) => map.getLayer(id));
    const on = (ring: Point[], at: Point): number => { for (let i = 0; i + 1 < ring.length; i++) if (gap(at, foot(at, screen(ring[i]), screen(ring[i + 1]))) < 1.5) return i; return -1; };
    let best: Point[] = [];
    for (const f of map.queryRenderedFeatures([[p[0] - 3, p[1] - 3], [p[0] + 3, p[1] + 3]], { layers: ids })) {
      const g = f.geometry, rings = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
      for (const r of rings as Point[][]) {
        const i = on(r, p), j = i < 0 ? -1 : on(r, q);
        if (i < 0 || j < 0 || i === j) continue;
        const straight = i < j ? r.slice(i + 1, j + 1) : r.slice(j + 1, i + 1).reverse(), loop = r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1];
        const round2 = !loop ? null : i < j ? [...r.slice(j + 1, -1), ...r.slice(0, i + 1)].reverse() : [...r.slice(i + 1, -1), ...r.slice(0, j + 1)];
        const long = (way: Point[]): number => [p, ...way.map((x) => screen(x)), q].reduce((sum, x, n, all) => sum + (n ? gap(x, all[n - 1]) : 0), 0);
        const way = round2 && long(round2) < long(straight) ? round2 : straight;
        if (!best.length || long(way) < long(best)) best = way;
      }
    }
    const room = MAX_LAND_POINTS - (making?.length ?? 0) - 2, step = Math.max(1, Math.ceil(best.length / Math.max(1, Math.min(room, 160))));
    return best.filter((_, i) => i % step === 0).map(([x, y]): Point => round({ lng: x, lat: y }));
  }
  const grab = (at: Point, ring: Point[], reach = REACH): number => { let best = -1; ring.forEach((q, i) => { const d = gap(at, screen(q)); if (d < reach) { reach = d; best = i; } }); return best; };
  const inside = ([x, y]: Point, ring: Point[]): boolean => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };

  function close(): void {
    const r = making;
    making = null;
    map.doubleClickZoom.enable();
    if (r && r.length > 2) {
      remember();
      const l = lens(), mine = lands.filter((x) => (x.l ?? '') === l).length;
      lands = [...lands, { n: dye?.n || `${l ? 'New area' : 'New country'} ${mine + 1}`, c: dye?.c ?? COLOURS[mine % COLOURS.length], y: host.year(), r, ...(l ? { l } : {}) }];
      current = lands.length - 1; point = -1;
      void save();
    }
    panel(); paint();
  }
  function cut(): void {
    if (making) { making.pop(); if (!making.length) making = null; } else if (lands[current] && point >= 0) {
      if (lands[current].r.length <= 3) return drop();
      remember(); lands = lands.map((l, i) => (i === current ? { ...l, r: l.r.filter((_, j) => j !== point) } : l)); point = -1; void save();
    }
    panel(); paint();
  }
  function drop(): void {
    if (making) { making = null; map.doubleClickZoom.enable(); } else if (lands[current]) { remember(); lands = lands.filter((_, i) => i !== current); current = -1; point = -1; void save(); }
    panel(); paint();
  }

  const press = (event: MapMouseEvent | MapTouchEvent): void => {
    swallow = false;
    if (!active() || making || !lands[current] || !now(lands[current]) || ('points' in event && event.points.length > 1)) return;
    const at: Point = [event.point.x, event.point.y], reach = 'points' in event ? 22 : REACH;
    let i = grab(at, lands[current].r, reach);
    if (i < 0) return;
    const q = lands[current].r[i], joined: [number, number][] = [];
    lands.forEach((l, a) => l.r.forEach((p, b) => { if (p[0] === q[0] && p[1] === q[1]) joined.push([a, b]); }));
    drag = { at: i, joined, moved: false, from: at, before: JSON.stringify(lands) };
    point = i;
    event.preventDefault(); map.dragPan.disable();
    paint();
  };
  const pull = (event: MapMouseEvent | MapTouchEvent): void => {
    const at: Point = [event.point.x, event.point.y];
    if (!drag) { if (active() && !('points' in event)) map.getCanvas().style.cursor = making ? 'crosshair' : lands[current] && grab(at, lands[current].r) >= 0 ? 'grab' : 'crosshair'; return; }
    if (!drag.moved && gap(at, drag.from) < 4) return;
    drag.moved = true;
    const to = land(round(event.lngLat), drag.joined), mine = drag.joined;
    lands = lands.map((l, i) => (mine.some(([a]) => a === i) ? { ...l, r: l.r.map((p, j): Point => (mine.some(([a, b]) => a === i && b === j) ? to : p)) } : l));
    paint();
  };
  const release = (): void => {
    if (!drag) return;
    const d = drag;
    drag = null; map.dragPan.enable();
    swallow = true;
    // A press without a pull puts a new point halfway to the next one.
    if (!d.moved) {
      const r = lands[current].r, a = r[d.at], b = r[(d.at + 1) % r.length];
      if (r.length >= MAX_LAND_POINTS) return;
      lands = lands.map((l, i) => (i === current ? { ...l, r: [...r.slice(0, d.at + 1), [Math.round((a[0] + b[0]) * 500) / 1000, Math.round((a[1] + b[1]) * 500) / 1000], ...r.slice(d.at + 1)] } : l));
      point = d.at + 1;
    }
    remember(d.before);
    void save();
    panel(); paint();
  };
  map.on('mousedown', press); map.on('touchstart', press); map.on('mousemove', pull); map.on('touchmove', pull);
  map.on('mouseup', release); map.on('touchend', release); map.on('touchcancel', release);
  map.on('contextmenu', (event) => { if (!active()) return; const i = making ? 0 : lands[current] ? grab([event.point.x, event.point.y], lands[current].r) : -1; if (i >= 0) { if (!making) point = i; cut(); } });

  function click(event: MapMouseEvent): boolean {
    if (swallow) { swallow = false; return true; }
    if (!active()) return covers();
    const at: Point = [event.point.x, event.point.y];
    if (making) {
      if (making.length > 2 && grab(at, making.slice(0, 1), 14) === 0) { close(); return true; }
      const p = land(round(event.lngLat)), last = making[making.length - 1];
      if (making.length < MAX_LAND_POINTS && gap(screen(p), screen(last)) > 2) making.push(...along2(last, p), p);
    } else {
      const l = lands[current];
      if (l && now(l)) {
        for (let j = 0; j < l.r.length; j++) {
          const f = foot(at, screen(l.r[j]), screen(l.r[(j + 1) % l.r.length]));
          if (gap(at, f) < 8 && l.r.length < MAX_LAND_POINTS) { remember(); const p = round(map.unproject(f)); lands = lands.map((x, i) => (i === current ? { ...x, r: [...x.r.slice(0, j + 1), p, ...x.r.slice(j + 1)] } : x)); point = j + 1; void save(); panel(); paint(); return true; }
        }
      }
      let hit = -1;
      lands.forEach((x, i) => { if (now(x) && inside(round(event.lngLat), x.r)) hit = i; });
      if (hit >= 0 && hit !== current) { current = hit; point = -1; } else if (hit < 0 || hit === current) {
        if (lands.length >= MAX_LANDS) return true;
        if (hit < 0) { current = -1; point = -1; making = [land(round(event.lngLat))]; map.doubleClickZoom.disable(); }
      }
    }
    panel(); paint();
    return true;
  }
  const covers = (): boolean => blank() && ['learn', 'biomes'].includes(document.body.dataset.mode ?? 'learn');

  // ---- the panel
  function panel(): void {
    const l = lands[current], some = !!l && !making;
    $('lands-hint').textContent = '';
    $('lands-one').hidden = !some;
    if (some) {
      const name = $<HTMLInputElement>('lands-name');
      if (document.activeElement !== name) name.value = l.n;
      $<HTMLInputElement>('lands-colour').value = l.c; $<HTMLInputElement>('lands-from').value = String(l.y); $<HTMLInputElement>('lands-to').value = l.e === undefined ? '' : String(l.e);
      const to = host.picked();
      $<HTMLButtonElement>('lands-give').disabled = !to;
      $('lands-give').textContent = to ? `Give this land's tiles to ${to}` : 'Give this land\'s tiles to a real country';
    }
    $<HTMLButtonElement>('lands-cut').disabled = !(making || (l && point >= 0));
    $('lands-cut').textContent = making ? 'Take back a point' : 'Delete point';
    $<HTMLButtonElement>('lands-new').disabled = !l && !making;
    $<HTMLButtonElement>('lands-drop').disabled = !l && !making;
    $<HTMLButtonElement>('lands-undo').disabled = !past.length;
    $<HTMLInputElement>('lands-blank').checked = blank();
    host.panel?.();
  }
  const set = (key: 'n' | 'c' | 'y' | 'e', v: string): void => {
    const l = lands[current];
    if (!l) return;
    remember();
    const next: Land = { ...l };
    if (key === 'n') next.n = v.trim().slice(0, 60) || l.n;
    else if (key === 'c') next.c = v;
    else if (key === 'y') { if (Number.isFinite(parseInt(v, 10))) next.y = Math.max(-3400, Math.min(2026, parseInt(v, 10))); } else if (v.trim() && Number.isFinite(parseInt(v, 10))) next.e = Math.max(next.y, Math.min(2026, parseInt(v, 10))); else delete next.e;
    lands = lands.map((x, i) => (i === current ? next : x));
    void save(); panel();
  };
  for (const [id, key] of [['lands-name', 'n'], ['lands-colour', 'c'], ['lands-from', 'y'], ['lands-to', 'e']] as const) $(id).addEventListener('change', (event) => set(key, (event.target as HTMLInputElement).value));
  $('lands-cut').addEventListener('click', cut);
  $('lands-drop').addEventListener('click', drop);
  $('lands-new').addEventListener('click', () => { making = null; map.doubleClickZoom.enable(); current = -1; point = -1; panel(); paint(); });
  $('lands-undo').addEventListener('click', () => { const was = past.pop(); if (was) { lands = JSON.parse(was) as Land[]; current = Math.min(current, lands.length - 1); point = -1; making = null; void save(); panel(); } });
  $('lands-blank').addEventListener('change', (event) => { void save((event.target as HTMLInputElement).checked); });
  $('lands-give').addEventListener('click', () => { const l = lands[current]; if (l) void host.give(l.r).then((n) => { $('lands-hint').textContent = n ? `${n} tiles changed hands. See them in Tiles, Painted and Strategy.` : 'No tiles lie inside that border.'; }); });
  const coasts = (): Promise<GeoJSON.FeatureCollection> => fetch(`${import.meta.env.BASE_URL}data/land.geojson`).then((r) => r.json());
  function dealt(): void {
    const b = map.getBounds(), kind = $<HTMLSelectElement>('lands-kind').value as DealKind, button = $<HTMLButtonElement>('lands-deal');
    button.disabled = true;
    void coasts().then(async (data) => {
      remember();
      current = -1; point = -1; making = null;
      const l = lens(), kinds = host.kinds();
      const fresh = deal(l && kind === 'medieval' ? 'tribes' : kind, data, [Math.max(-180, b.getWest()), Math.max(-60, b.getSouth()), Math.min(180, b.getEast()), Math.min(80, b.getNorth())], host.year(), Math.random);
      lands = [...lands.filter((x) => (x.l ?? '') !== l), ...fresh.map((x): Land => (l ? { ...x, l, ...(kinds.length ? kinds[Math.floor(Math.random() * kinds.length)] : {}) } : x))].slice(0, MAX_LANDS);
      await save(true);
    }).catch(() => { $('lands-hint').textContent = 'The coasts did not load. Check the connection and try again.'; }).finally(() => { button.disabled = false; });
  }
  $('lands-deal').addEventListener('click', dealt);
  box.addEventListener('toggle', () => { if (!box.open) { making = null; map.doubleClickZoom.enable(); map.getCanvas().style.cursor = ''; } panel(); paint(); });
  document.addEventListener('keydown', (event) => {
    if (!active() || (event.target as Element).matches('input:not([type=checkbox]), select, textarea')) return;
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); cut(); }
    if (event.key === 'Enter' && making && making.length > 2) { event.preventDefault(); close(); }
    if (event.key === 'Escape' && (making || current >= 0)) { event.stopImmediatePropagation(); making = null; current = -1; point = -1; panel(); paint(); }
  }, true);

  function show(): void {
    const b = host.branch(), id = b?.id ?? '';
    // Drawing before there is a world makes one, which must not put the drawing down.
    if (id !== world) { world = id; if (!saving) { past = []; current = -1; point = -1; } }
    if (!drag && !saving) lands = b?.lands ?? [];
    if (current >= lands.length || (current >= 0 && (lands[current].l ?? '') !== lens())) current = -1;
    paint(); panel();
  }
  return {
    show, click, covers, lens, blank, deal: dealt, setBlank: (on) => { remember(); void save(on); },
    dye: (kind) => {
      dye = kind;
      if (!kind || !lands[current] || !active()) return;
      remember(); lands = lands.map((x, i) => (i === current ? { ...x, n: kind.n || x.n, c: kind.c } : x)); void save();
    },
    chosen: () => (active() && !making ? lands[current] ?? null : null),
    write: (text) => { if (!lands[current]) return; lands = lands.map((x, i) => { if (i !== current) return x; const next = { ...x }; if (text.trim()) next.t = text.trim().slice(0, 4000); else delete next.t; return next; }); void save(); },
    facts: (f) => { if (!lands[current]) return; remember(); lands = lands.map((x, i) => { if (i !== current) return x; const next = { ...x }; if (f.length) next.f = f; else delete next.f; return next; }); void save(); },
    ashore: async (r) => { await shoresIn(); return ashore(r); },
    pick: (at) => {
      let hit = -1;
      lands.forEach((x, i) => { if (now(x) && inside(round(at), x.r)) hit = i; });
      if (hit < 0) return false;
      making = null; box.open = true; current = hit; point = -1; panel(); paint();
      return true;
    },
    pickNamed: (n) => { const l = lands.filter((x) => !x.l)[n]; if (l) { making = null; box.open = true; current = lands.indexOf(l); point = -1; panel(); paint(); } },
    rest: () => { making = null; map.doubleClickZoom.enable(); current = -1; point = -1; panel(); paint(); },
  };
}
