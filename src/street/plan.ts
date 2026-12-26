/**
 * Land that builds itself (docs/STREET.md, "Zoning and themes"). Paint an area for something the town needs and its streets, homes,
 * services, power and water are laid out there and start going up. The same planner lays out a whole city for one on the world's
 * map, as large as the map says it was. No page here, so data/test-street.mjs can run it. Every layout is invented.
 */
import { fbm, hash } from '../painted/noise.ts';
import { ageOf } from './ages.ts';
import { SITES, item, offered, type Site } from './catalog.ts';
import { BRIDGE, GRASS, SAND, SIZE, START_MONEY, Town, WATER, inside, type Tile } from './town.ts';

export const STATS = ['mixed', 'homes', 'shops', 'offices', 'industry', 'learning', 'health', 'safety', 'fun', 'food'] as const;
export type Stat = (typeof STATS)[number];

/** What stands in an area for each stat: one of these for so many lots, then what the rest is zoned as. */
const SERVICES: Record<Stat, [id: string, lots: number][]> = {
  mixed: [['garden', 70], ['school', 170], ['clinic', 220], ['plaza', 200], ['police', 190], ['fireHouse', 210], ['library', 150]],
  homes: [['garden', 60], ['playground', 90], ['school', 200], ['clinic', 260]],
  shops: [['plaza', 90], ['truck', 55], ['openMarket', 150]], offices: [['plaza', 110], ['truck', 70], ['statue', 90]], industry: [['recycling', 90], ['fuel', 110]],
  learning: [['school', 60], ['library', 34], ['garden', 40]], health: [['clinic', 70], ['garden', 34]], safety: [['police', 45], ['fireHouse', 50], ['garden', 70]],
  fun: [['ballpark', 60], ['plaza', 45], ['court', 28], ['playground', 26], ['statue', 30], ['garden', 14], ['truck', 24]], food: [['farm', 46]],
};
/** `far` runs from 0 in the middle of the area to 1 at its edge; `roll` is the block's own dice and `lot` the lot's. */
function zoneFor(stat: Stat, far: number, roll: number, lot: number, corner: boolean, today: boolean): string {
  const shops = today && lot < 0.55 ? 'shophouses' : 'shops';
  if (stat === 'shops') return lot < 0.14 && far < 0.5 ? 'offices' : shops;
  if (stat === 'offices') return lot < 0.12 ? 'shops' : 'offices';
  if (stat === 'industry') return 'industry';
  if (stat === 'fun') return corner ? 'shops' : 'garden';
  if (stat === 'learning' || stat === 'health' || stat === 'safety') return corner ? 'shops' : roll < 0.4 ? 'flats' : 'rows';
  if (corner && lot < 0.6) return shops;
  if (stat === 'mixed') { if (far < 0.28) return roll < 0.4 ? 'offices' : roll < 0.7 ? shops : 'flats'; if (far > 0.72 && roll < 0.2) return 'industry'; }
  if (far < 0.4) return today && roll < 0.25 ? 'highrise' : 'flats';
  return far < 0.72 ? (roll < 0.6 ? 'rows' : 'houses') : today && roll > 0.9 ? 'selfbuilt' : 'houses';
}

const at = (x: number, y: number): number => y * SIZE + x;
const xy = (i: number): Tile => ({ x: i % SIZE, y: Math.floor(i / SIZE) });
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** A street every so many tiles: four lots deep, so that every lot is near one. */
const DEEP = 5, WIDE = 9;

/** Whether a street can cross a tile: clear ground, or water for a bridge. */
const passable = (t: Town, i: number): boolean => !t.cover[i] && !t.made.has(i % SIZE, Math.floor(i / SIZE));

/** Lays the area's streets on a grid that carries on from any already there, then joins them to the rest of the town. */
function layStreets(t: Town, area: Set<number>, deep: number, crooked: boolean, bridges: boolean): string {
  const tiles = [...area].map(xy), x0 = Math.min(...tiles.map((p) => p.x)), y0 = Math.min(...tiles.map((p) => p.y)), w = Math.max(...tiles.map((p) => p.x)) - x0 + 1, h = Math.max(...tiles.map((p) => p.y)) - y0 + 1;
  if (tiles.filter((p) => t.nearRoad(p.x, p.y)).length > tiles.length * 0.85) return '';
  const old = new Set<number>(); for (let i = 0; i < SIZE * SIZE; i++) if (t.isRoad(i % SIZE, Math.floor(i / SIZE))) old.add(i);
  // The grid's rows fall on the streets that already run through or beside the area, if any do.
  const phase = (every: number, first: number, count: (k: number) => number): number => { let best = first, most = 2; for (let k = 0; k < every; k++) { const n = count(k); if (n > most) { most = n; best = k; } } return best; };
  const near = [...old].map(xy).filter((p) => p.x >= x0 - 3 && p.x < x0 + w + 3 && p.y >= y0 - 3 && p.y < y0 + h + 3);
  const row = phase(deep, (y0 + Math.min(2, h >> 1)) % deep, (k) => near.filter((p) => p.y % deep === k && t.isRoad(p.x + 1, p.y) && t.isRoad(p.x - 1, p.y)).length);
  const column = phase(WIDE, (x0 + Math.min(4, w >> 1)) % WIDE, (k) => near.filter((p) => p.x % WIDE === k && t.isRoad(p.x, p.y + 1) && t.isRoad(p.x, p.y - 1)).length);
  const laid: number[] = [];
  for (const i of area) {
    const { x, y } = xy(i), shift = crooked ? Math.floor(hash(Math.floor((y - row + deep * 9) / deep), 3, t.seed + 61) * WIDE) : 0;
    const across = y % deep === row, down = w > 6 && (x + shift) % WIDE === column;
    if ((!across && !down) || !passable(t, i) || t.isRoad(x, y) || (t.ground[i] === WATER && !(bridges && across && Math.floor(y / deep) % 2 === 0))) continue;
    // Never two streets side by side.
    if (across && ((t.isRoad(x, y - 1) && old.has(at(x, y - 1)) && t.isRoad(x + 1, y - 1)) || (t.isRoad(x, y + 1) && old.has(at(x, y + 1)) && t.isRoad(x + 1, y + 1)))) continue;
    laid.push(i);
  }
  const { why } = t.use('road', laid.map(xy)); if (why) return why;
  // Each loose piece of street is joined to the town by the cheapest way over open ground, and over water where it must.
  const seen = new Set<number>();
  for (const start of laid) {
    if (seen.has(start) || !t.isRoad(start % SIZE, Math.floor(start / SIZE))) continue;
    const piece = [start], own = new Set(piece); let joined = false;
    for (let n = 0; n < piece.length; n++) { const p = xy(piece[n]); if (old.has(piece[n])) joined = true; for (const [dx, dy] of SIDES) { const j = at(p.x + dx, p.y + dy); if (t.isRoad(p.x + dx, p.y + dy) && !own.has(j)) { own.add(j); piece.push(j); } } }
    for (const i of own) seen.add(i);
    if (joined || (!old.size && own.size > 3)) continue;
    const cost = new Map<number, number>(piece.map((i) => [i, 0])), from = new Map<number, number>(), rings: number[][] = [piece]; let end = -1;
    for (let c = 0; c < rings.length && c < 160 && end < 0; c++) for (const i of rings[c] ?? []) {
      if (cost.get(i) !== c) continue;
      const p = xy(i); if (c && t.isRoad(p.x, p.y)) { end = i; break; }
      for (const [dx, dy] of SIDES) { const x = p.x + dx, y = p.y + dy, j = at(x, y); if (!inside(x, y) || !passable(t, j)) continue; const next = c + (t.isRoad(x, y) ? 1 : t.ground[j] === WATER ? 5 : 1); if (next < (cost.get(j) ?? 1e9)) { cost.set(j, next); from.set(j, i); (rings[next] ??= []).push(j); } }
    }
    const way: Tile[] = []; for (let i = end; i >= 0 && !own.has(i); i = from.get(i) ?? -1) way.push(xy(i));
    const no = t.use('road', way).why; if (no) return no;
  }
  return '';
}

/** Wind, wells and power stations until everything standing or going up is served, with a share to spare for a city that goes on growing. They stand beside the area, on open ground. */
function supply(t: Town, area: Set<number>, spare = 0): string {
  const age = ageOf(t.style), called = (id: string): string => age?.things[id]?.id ?? id, tiles = [...area].map(xy), cx = tiles.reduce((a, p) => a + p.x, 0) / tiles.length, cy = tiles.reduce((a, p) => a + p.y, 0) / tiles.length;
  const free = (x: number, y: number): boolean => inside(x, y) && !t.cover[at(x, y)] && !t.zone[at(x, y)] && !t.made.has(x, y) && (t.ground[at(x, y)] === GRASS || t.ground[at(x, y)] === SAND);
  // Out of the area first; inside it only when there is no room left outside.
  const spots = Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => free(i % SIZE, Math.floor(i / SIZE))).map((i) => { const p = xy(i); return { ...p, i, d: Math.hypot(p.x - cx, p.y - cy) + (area.has(i) ? 40 : 0) + hash(p.x, p.y, t.seed + 71) * 3 }; }).sort((a, b) => a.d - b.d);
  for (let n = 0; n < 260; n++) {
    const need = t.planned(), power = need.power[0] * (1 + spare) - need.power[1], water = need.water[0] * (1 + spare) - need.water[1];
    if (power < 0 && water < 0) return '';
    const big = power > 120, id = called(water >= 0 && (power < 0 || n % 2) ? 'waterTower' : big ? 'powerHouse' : 'windmill'), two = item(id).size === 2;
    const spot = spots.find((s) => (two ? [[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => free(s.x + dx, s.y + dy)) && !area.has(s.i) && ![...t.buildings.values()].some((b) => item(b.item).homes && Math.hypot(b.x - s.x, b.y - s.y) < 4.2) : free(s.x, s.y) && !t.isRoad(s.x, s.y)));
    if (!spot) { if (two) { const small = spots.find((s) => free(s.x, s.y)); if (small && !t.use(called('windmill'), [small]).why) continue; } return ''; }
    const { why } = t.use(id, [spot]); if (why) return why;
  }
  return '';
}

/** Builds an area up for a stat. `why` is set when it had to stop, or could do nothing. */
export function develop(t: Town, stat: Stat, tiles: Tile[], city = false, quarter: (i: number) => Stat | undefined = () => undefined): { done: number; cost: number; why: string } {
  const money = t.money, version = t.version, age = ageOf(t.style), today = !age && !t.style, called = (id: string): string => age?.things[id]?.id ?? id;
  const clear = (i: number): boolean => passable(t, i) && !t.isRoad(i % SIZE, Math.floor(i / SIZE)) && t.ground[i] !== WATER;
  const area = new Set(tiles.filter((p) => inside(p.x, p.y)).map((p) => at(p.x, p.y)).filter((i) => clear(i) || t.isRoad(i % SIZE, Math.floor(i / SIZE)) || (city && t.ground[i] === WATER)));
  if (![...area].some(clear)) return { done: 0, cost: 0, why: 'There is no open ground there' };
  const crooked = t.style === 'medieval' || t.style === 'early' || t.style === 'east' || t.style === 'japan';
  let why = layStreets(t, area, stat === 'food' ? 8 : DEEP, crooked, city);
  const middle = [...area].reduce((a, i) => ({ x: a.x + (i % SIZE) / area.size, y: a.y + Math.floor(i / SIZE) / area.size }), { x: 0, y: 0 }), reach = Math.max(1, ...[...area].map((i) => Math.hypot((i % SIZE) - middle.x, Math.floor(i / SIZE) - middle.y)));
  const lots = [...area].filter((i) => clear(i)), off = (i: number): number => Math.hypot((i % SIZE) - middle.x, Math.floor(i / SIZE) - middle.y);
  // Services first, spread out, on lots along a street.
  const put: Tile[] = [], room = (i: number, size: number): boolean => { const p = xy(i); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) if (!area.has(at(p.x + dx, p.y + dy)) || !inside(p.x + dx, p.y + dy) || !clear(at(p.x + dx, p.y + dy))) return false; return t.nearRoad(p.x, p.y); };
  const place = (id: string, apart: number, inner = false, within: (i: number) => boolean = () => true): void => {
    if (why || !offered(item(id), t.style)) return;
    const size = item(id).size, spot = lots.filter((i) => within(i) && room(i, size) && put.every((q) => Math.hypot(q.x - (i % SIZE), q.y - Math.floor(i / SIZE)) >= apart)).sort((a, b) => (inner ? off(a) - off(b) : hash(a, put.length, t.seed + 81) - hash(b, put.length, t.seed + 81)))[0];
    if (spot === undefined) return; put.push(xy(spot)); why = t.use(id, [xy(spot)]).why;
  };
  if (city) for (const id of ['townHall', 'plaza', t.style === 'east' ? 'mosque' : t.style === 'japan' ? 'shrine' : 'church', 'statue']) place(called(id), 0, true);
  // What stands nearby already counts. Even a small area gets the first thing on its list.
  for (const [n, [id, each]] of SERVICES[stat].entries()) { const wanted = Math.max(n === 0 && lots.length >= 12 ? 1 : 0, Math.round(lots.length / each + (stat === 'mixed' || stat === 'homes' ? 0 : 0.49))), have = [...t.buildings.values()].filter((b) => b.item === called(id) && area.has(at(b.x, b.y))).length; for (let k = have; k < wanted; k++) place(called(id), Math.min(5, reach / 2)); }
  // A city's own districts bring what they are known for.
  for (const kind of new Set(lots.map(quarter))) if (kind) for (const [id] of SERVICES[kind].slice(0, 2)) place(called(id), 2, false, (i) => quarter(i) === kind);
  for (const i of lots) {
    if (why) break;
    const { x, y } = xy(i); if (!clear(i)) continue;
    if (stat === 'food') { const crop = ['wheat', 'greens', 'vines'][Math.floor(hash(Math.floor(x / 4), Math.floor(y / 4), t.seed + 91) * 3)]; why = t.use(crop, [{ x, y }]).why; continue; }
    if (!t.nearRoad(x, y)) { if (!t.zone[i]) t.use(SITES[t.site].woods[Math.floor(hash(x, y, 92) * 4)] === 'snowPine' ? 'pine' : SITES[t.site].woods[Math.floor(hash(x, y, 92) * 4)], [{ x, y }]); continue; }
    if (t.zone[i]) { t.grow(i, 1 + Math.floor(hash(x, y, 93) * 5)); continue; }
    const beside = SIDES.map(([dx, dy]) => t.isRoad(x + dx, y + dy)), corner = (beside[0] || beside[1]) && (beside[2] || beside[3]), far = Math.min(1, off(i) / reach + (fbm(x / 7, y / 7, t.seed + 95) - 0.5) * 0.3);
    const zone = zoneFor(quarter(i) ?? stat, far, hash(Math.floor(x / 5), Math.floor(y / 5), t.seed + 94), hash(x, y, t.seed + 96), corner, today);
    // Some ground stays open, more of it towards the edge.
    if (hash(x, y, t.seed + 97) < (stat === 'fun' ? 0.45 : city ? 0.03 + far * 0.13 : 0.05)) { const wood = SITES[t.site].woods[Math.floor(hash(x, y, 98) * 4)]; why = t.use(wood === 'snowPine' ? 'pine' : wood, [{ x, y }]).why; continue; }
    if (item(zone).zone) { why = t.use(zone, [{ x, y }]).why; if (!why) t.pending.add(i); } else why = t.use(called(zone), [{ x, y }]).why;
  }
  // Every lot is painted by now, so the larger buildings find their four tiles.
  for (const i of [...t.pending].sort((a, b) => hash(a, 1, t.seed) - hash(b, 1, t.seed))) t.grow(i, 1 + Math.floor(hash(i, 2, 93) * 6));
  t.pending.clear();
  if (!why && stat !== 'food') why = supply(t, area, city ? 0.2 : 0);
  return { done: t.version === version ? 0 : 1, cost: t.free ? 0 : money - t.money, why };
}

/** What stands in each kind of district the tile board gives a city (hex/sprawl.ts). Holy ground, streets of houses and farms are there anyway. */
const DISTRICT: Record<string, Stat | undefined> = { harbour: 'industry', market: 'shops', campus: 'learning', industry: 'industry', camp: 'safety', theatre: 'fun', homes: 'homes' };
/** How far out a city of so many people reaches on Street's 64 by 64 tiles: 1,000 is a hamlet, ten million fills the land. */
export const reachOf = (people: number): number => Math.max(6, Math.min(29, 6 + 5.3 * (Math.log10(Math.max(1000, people)) - 3)));
/** A city from the world's map, standing: its size, age, climate and name are the map's, its layout is invented. */
export function cityTown(site: Site, seed: number, style: string, people: number, name: string, districts: readonly string[] = []): Town {
  const t = Town.wild(site, seed), r = reachOf(people), cx = Math.round(Math.max(r * 0.92, SIZE * 0.42)), cy = SIZE / 2, inTown: Tile[] = [];
  t.style = style; t.free = true;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const d = Math.hypot(x - cx, y - cy), edge = r * (0.78 + fbm((x - cx) / (d || 1) * 1.7 + 9, (y - cy) / (d || 1) * 1.7 + 9, seed + 3) * 0.44);
    if (d < edge && x > 0 && y > 0 && x < SIZE - 1 && y < SIZE - 1) { inTown.push({ x, y }); if (t.ground[at(x, y)] !== WATER) t.trees.delete(at(x, y)); }
  }
  // The road in runs on to the town, so that the grid carries on from it.
  t.use('road', Array.from({ length: cx }, (_, x) => ({ x, y: cy })));
  // Each district the map gives the city has a sector of its own, between the middle and the edge.
  const kinds = districts.map((d) => DISTRICT[d]).filter((k) => k !== undefined), turn = hash(seed, 4, 9) * 6.28;
  develop(t, 'mixed', inTown, true, (i) => {
    const dx = (i % SIZE) - cx, dy = Math.floor(i / SIZE) - cy, far = Math.hypot(dx, dy) / r, sector = Math.floor((((Math.atan2(dy, dx) + turn + 12.57) % 6.283) / 6.283) * Math.max(4, kinds.length));
    return far > 0.34 && far < 0.8 ? kinds[sector] : undefined;
  });
  // Fields round every town but the largest.
  if (r < 25) for (let n = 0, made = 0; n < 40 && made < 3 + Math.floor(r / 6); n++) {
    const a = hash(n, 1, seed + 9) * 6.28, d = r + 4 + hash(n, 2, seed + 9) * 4, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d), farm = ageOf(style)?.things.farm?.id ?? 'farm';
    if (!inside(x - 3, y - 3) || !inside(x + 4, y + 4) || t.blocked(farm, x, y)) continue;
    t.use(farm, [{ x, y }]); made++; const crop = ['wheat', 'greens', 'vines'][n % 3], field: Tile[] = [];
    for (let dy = -2; dy <= 3; dy++) for (let dx = -3; dx <= 4; dx++) if (t.ground[at(x + dx, y + dy)] !== WATER && t.ground[at(x + dx, y + dy)] !== BRIDGE && !t.zone[at(x + dx, y + dy)]) field.push({ x: x + dx, y: y + dy });
    t.use(crop, field);
  }
  for (const [id, b] of t.buildings) if (b.left) t.buildings.set(id, { ...b, left: 0 });
  t.world = people; t.name = name.slice(0, 40); t.day = 0; t.money = START_MONEY; t.free = false; t.touchAll();
  return t;
}
