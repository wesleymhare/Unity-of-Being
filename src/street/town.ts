/**
 * A town in Street mode: the land, what stands on it, and the rules that make it grow. No drawing and no page, so
 * data/test-street.mjs can run it. Every figure is invented (docs/STREET.md).
 */
import { fbm, hash } from '../painted/noise.ts';
import { Made, STOREYS, ALL, parse, tileOf, type Edit, type Show } from './made.ts';
import { known as knownPiece } from './pieces.ts';
import { AGES, ageOf } from './ages.ts';
import { PACKS } from './packs.ts';
import { ITEMS, SITES, dressed, item, role, zoneItem, type Item, type Need, type Site } from './catalog.ts';

import { Civic } from './civic.ts';

export const SIZE = 64;
/** How far from a street a zone still grows. */
export const REACH = 2;
export const START_MONEY = 60000;
export interface Building { id: number; item: string; model: string; x: number; y: number; size: 1 | 2; turn: number; /** Days until it is finished. */ left: number }
export interface Tile { x: number; y: number }
export interface Before { tiles: [number, number, number, string | undefined, number][]; buildings: Building[]; cost: number; made: [string, string][] }
export interface Totals { people: number; homes: number; jobs: number; power: [number, number]; water: [number, number]; approval: number; want: { homes: number; shops: number; work: number }; /** The share of residents near each thing they need. */ served: Record<Need, number>; income: number }
/** Every style an area can be themed in; a tile keeps its number, 1 for the first, 0 for the town's own. */
export const STYLE_IDS = ['', ...AGES.map((a) => a.id), ...PACKS.map((p) => p.id)];
interface Saved { v: 1; /** Themed areas (`look`), left out when there are none. */ look?: string; name: string; site: Site; seed: number; day: number; money: number; free: boolean; ground: string; zone: string; trees: [number, string][]; buildings: Building[]; next: number; style?: string; made?: [string, string][]; civic?: ReturnType<Civic['save']>; place?: string; world?: number; spot?: { h: number; lng: number; lat: number } }

const at = (x: number, y: number): number => y * SIZE + x;
/** What the coloured views can show. */
export type Survey = 'mood' | 'learning' | 'health' | 'safety' | 'fun' | 'smoke' | 'streets';
export const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
export const GRASS = 0, WATER = 1, SAND = 2, ROAD = 3, BRIDGE = 4;

export class Town {
  name = 'New town'; site: Site; seed: number; day = 0; money = START_MONEY;
  /** Endless money. */
  free = false;
  /** The age (ages.ts) or pack whose buildings the zones grow, '' for today. */
  style = '';
  /** Taxes, by-laws, requests, events and seasons (civic.ts). */
  civic = new Civic();
  /** The city on the world's map this town is set at, '' for none (places.ts). */
  setAt = '';
  /** People the world's map gave that city when it was opened here, 0 when it was not. Only what is built on top of them counts as growth. */
  world = 0;
  /** Where a city founded here stands. */
  spot: { h: number; lng: number; lat: number } | null = null;
  /** Things built by hand. */
  made = new Made();
  ground = new Uint8Array(SIZE * SIZE); zone = new Uint8Array(SIZE * SIZE);
  /** Themed areas: 0 for the town's own style, else one more than its place in STYLE_IDS. */
  look = new Uint8Array(SIZE * SIZE);
  /** Lots a planner has painted and not yet built on (plan.ts). */
  pending = new Set<number>();
  trees = new Map<number, string>();
  buildings = new Map<number, Building>();
  /** Which building covers a tile, 0 for none. */
  cover = new Uint32Array(SIZE * SIZE);
  private next = 1;
  /** Goes up with every visible change; `dirty` lists the tiles since the view last looked. */
  version = 0; dirty = new Set<number>();
  private counted = ''; private last!: Totals;

  constructor(site: Site = 'temperate', seed = 1) { this.site = site; this.seed = seed; }

  private touch(i: number): void { this.dirty.add(i); this.version++; }
  private set(i: number, ground: number): void { if (this.ground[i] !== ground) { this.ground[i] = ground; this.touch(i); } }
  isRoad(x: number, y: number): boolean { return inside(x, y) && this.ground[at(x, y)] >= ROAD; }
  isWater(x: number, y: number): boolean { const g = this.ground[at(Math.max(0, Math.min(SIZE - 1, x)), Math.max(0, Math.min(SIZE - 1, y)))]; return g === WATER || g === BRIDGE; }
  /** The style of a tile: its area's theme, or the town's. */
  styleOn(x: number, y: number): string { const v = inside(x, y) ? this.look[at(x, y)] : 0; return v ? STYLE_IDS[v - 1] : this.style; }
  buildingAt(x: number, y: number): Building | undefined { return inside(x, y) ? this.buildings.get(this.cover[at(x, y)]) : undefined; }

  // ---- New land ------------------------------------------------------------------------------------------
  /** Empty land: a winding river, woods, and the road that leads in. */
  static wild(site: Site, seed: number): Town {
    const t = new Town(site, seed), { woods, cover, water } = SITES[site];
    const bank = (y: number): number => SIZE * 0.76 + Math.sin(y / 9 + seed) * 5 + (fbm(y / 11, seed, 3) - 0.5) * 11;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = at(x, y), river = Math.abs(x - bank(y)), wide = 1.7 * water + fbm(x / 8, y / 8, seed + 5) * 1.3;
      if (river < wide) t.ground[i] = WATER;
      else if (river < wide + 0.8 && hash(x, y, seed) < 0.5) t.ground[i] = SAND;
      const middle = Math.max(0, 1 - Math.hypot(x - SIZE * 0.42, y - SIZE * 0.5) / 21);
      const wood = fbm(x / 9, y / 9, seed + 11) * 0.7 + fbm(x / 3.5, y / 3.5, seed + 12) * 0.3 - middle * 0.42;
      if (t.ground[i] === GRASS && wood > 0.72 - cover * 0.5) {
        const patch = fbm(x / 13, y / 13, seed + 21) + (hash(x, y, seed + 7) - 0.5) * 0.3;
        t.trees.set(i, woods[Math.min(3, Math.max(0, Math.floor((patch - 0.2) * 6.5)))]);
      }
    }
    const row = Math.floor(SIZE / 2);
    for (let x = 0; x < 9; x++) { t.trees.delete(at(x, row)); t.ground[at(x, row)] = ROAD; }
    t.touchAll();
    return t;
  }
  /** A small town to start from, grown by the same rules as any other. */
  static sample(site: Site, seed: number, style = ''): Town {
    const t = Town.wild(site, seed); t.style = style;
    t.free = true;
    const row = Math.floor(SIZE / 2), box = (x0: number, y0: number, x1: number, y1: number): Tile[] => { const out: Tile[] = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ x, y }); return out; };
    const clear = (x0: number, y0: number, x1: number, y1: number): void => { for (const c of box(x0, y0, x1, y1)) t.trees.delete(at(c.x, c.y)); };
    clear(9, 19, 41, 46);
    for (const x of [12, 18, 25, 32, 39]) t.use('road', box(x, 21, x, 44));
    for (const y of [21, 26, 38, 44]) t.use('road', box(12, y, 39, y));
    t.use('road', box(9, row, 58, row));
    const age = ageOf(style), east = style === 'east', japan = style === 'japan', put = (id: string, x: number, y: number): void => { t.use(age?.things[id]?.id ?? id, [{ x, y }]); };
    put('townHall', 26, 30); put('plaza', 28, 30); put(east ? 'mosque' : japan ? 'shrine' : 'church', 30, 30); put('library', 26, 33); put(east ? 'eastCourt' : japan ? 'rakedGarden' : 'statue', 27, 33); put('truck', 28, 33); put(east ? 'hammam' : japan ? 'pagoda' : 'garden', 29, 33);
    put('school', 19, 30); put('playground', 21, 31); put('court', 21, 30); put('clinic', 33, 33); put('fireHouse', 31, 33); put('police', 30, 33); put('ballpark', 13, 39); put('garden', 15, 39);
    for (const [x, y] of [[41, 23], [42, 25], [41, 27], [43, 28], [42, 21]]) put('windmill', x, y); put('waterTower', 40, 29); put('waterTower', 41, 30); put('waterTower', 11, 24); for (const y of [34, 38, 41]) put('powerHouse', 40, y); for (const [x, y] of [[40, 31], [42, 32], [11, 26], [10, 23], [11, 29], [41, 32], [10, 28], [40, 24], [8, 26], [8, 29], [43, 31]]) put('waterTower', x, y);
    const world = !style; // Generic Modern shows all its kinds of neighbourhood.
    t.use('shops', box(19, 33, 24, 34)); t.use('offices', box(26, 34, 31, 37)); t.use('flats', box(26, 27, 31, 29)); t.use(world ? 'highrise' : 'flats', box(33, 27, 38, 28)); t.use(world ? 'shophouses' : 'shops', box(33, 30, 38, 31)); t.use('rows', box(19, 27, 24, 29)); t.use('rows', box(19, 35, 24, 37));
    t.use('houses', box(13, 22, 38, 25)); t.use('houses', box(13, 27, 17, 37)); t.use(world ? 'selfbuilt' : 'houses', box(15, 40, 24, 43)); t.use('offices', box(33, 35, 38, 37)); t.use('industry', box(33, 39, 38, 43)); t.use('flats', box(26, 39, 31, 43));
    put('farm', 9, 40); for (const [id, y] of [['wheat', 34], ['greens', 36], ['vines', 38]] as const) t.use(id, box(8, y, 11, y + 1));
    for (let d = 0; d < 520; d++) t.step(true);
    // Yards in the middle of a block, too far from a street to grow, become greens.
    for (let i = 0; i < SIZE * SIZE; i++) if (t.zone[i] && !t.cover[i]) t.zone[i] = 0;
    for (const [i, b] of t.buildings) if (b.left) t.buildings.set(i, { ...b, left: 0 });
    for (const { x, y } of box(9, 19, 41, 46)) { const i = at(x, y); if (!t.cover[i] && !t.zone[i] && t.ground[i] === GRASS && hash(x, y, seed + 51) < 0.42) t.trees.set(i, SITES[site].woods[Math.floor(hash(x, y, seed + 52) * 4)]); }
    t.name = age?.town ?? (east ? 'Selene' : japan ? 'Hanamori' : 'Marlow'); t.day = 0; t.money = START_MONEY; t.free = false; t.touchAll();
    return t;
  }
  touchAll(): void { for (let i = 0; i < SIZE * SIZE; i++) this.dirty.add(i); this.version++; }

  // ---- Building ------------------------------------------------------------------------------------------
  /** Why something cannot go here, or '' when it can. */
  blocked(id: string, x: number, y: number): string {
    const it = item(id);
    for (let dy = 0; dy < it.size; dy++) for (let dx = 0; dx < it.size; dx++) {
      if (!inside(x + dx, y + dy)) return 'That is past the edge of the map';
      const i = at(x + dx, y + dy), g = this.ground[i];
      if (id === 'bulldoze') continue;
      if (this.cover[i]) return 'Something already stands there';
      if (this.made.has(x + dx, y + dy)) return 'You built there by hand: bulldoze it first';
      if (id === 'road') continue;
      if (g >= ROAD) return 'A street runs there';
      if (g === WATER && it.group !== 'Terrain') return 'That is water';
    }
    return '';
  }
  /** Uses a tool on tiles. Tiles it cannot use are left alone; says why when none could be used. */
  use(id: string, tiles: Tile[]): { done: number; cost: number; why: string } {
    const it = item(id);
    let done = 0, cost = 0, why = '';
    for (const { x, y } of tiles) {
      const no = this.blocked(id, x, y);
      if (no) { why ||= no; continue; }
      const i = at(x, y);
      if (id === 'bulldoze' ? !this.clearable(i) : id === 'road' ? this.ground[i] >= ROAD : it.zone ? this.zone[i] === it.zone : it.group === 'Terrain' ? this.ground[i] === { grass: GRASS, water: WATER, sand: SAND }[id] : false) continue;
      if (!this.free && this.money < it.cost) { why = 'Not enough money'; break; }
      if (!this.free) this.money -= it.cost;
      cost += it.cost; done++;
      if (id === 'bulldoze') { this.clear(i); continue; }
      if (id === 'road') { this.trees.delete(i); this.zone[i] = 0; this.set(i, this.ground[i] === WATER ? BRIDGE : ROAD); continue; }
      if (it.zone) { this.trees.delete(i); this.zone[i] = it.zone; this.touch(i); continue; }
      if (it.group === 'Terrain') { this.trees.delete(i); if (id === 'water') this.zone[i] = 0; this.set(i, { grass: GRASS, water: WATER, sand: SAND }[id]!); continue; }
      if (it.group === 'Nature') { this.zone[i] = 0; this.trees.set(i, id); this.touch(i); continue; }
      const { models } = dressed(it, this.styleOn(x, y)); this.place(it, models[Math.floor(hash(x, y, this.next) * models.length)], x, y, it.size, 0);
    }
    return { done, cost, why: done ? '' : why };
  }
  /** What the tiles a tool may change hold now, for undo. */
  before(id: string, tiles: Tile[]): Before {
    const size = item(id).size, area = new Set<number>(), standing = new Map<number, Building>();
    for (const { x, y } of tiles) for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) if (inside(x + dx, y + dy)) area.add(at(x + dx, y + dy));
    for (const i of [...area]) { const b = this.buildings.get(this.cover[i]); if (b) { standing.set(b.id, { ...b }); for (const j of this.tilesOf(b)) area.add(j); } }
    return { tiles: [...area].map((i) => [i, this.ground[i], this.zone[i], this.trees.get(i), this.look[i]]), buildings: [...standing.values()], cost: 0, made: [...area].flatMap((i) => this.made.on(i % SIZE, Math.floor(i / SIZE))) };
  }
  /** Puts those tiles back; what has grown elsewhere since stays. */
  undo(was: Before): void {
    for (const [i, ground, zone, tree, look] of was.tiles) {
      const b = this.buildings.get(this.cover[i]);
      if (b) { this.buildings.delete(b.id); for (const j of this.tilesOf(b)) { this.cover[j] = 0; this.touch(j); } }
      this.ground[i] = ground; this.zone[i] = zone; this.look[i] = look;
      if (tree) this.trees.set(i, tree); else this.trees.delete(i);
      for (const [key] of this.made.on(i % SIZE, Math.floor(i / SIZE))) this.made.set(key, null);
      this.touch(i);
    }
    for (const [key, value] of was.made) this.made.set(key, value);
    for (const b of was.buildings) { this.buildings.set(b.id, { ...b }); for (const j of this.tilesOf(b)) this.cover[j] = b.id; }
    if (!this.free) this.money += was.cost;
  }
  private clearable(i: number): boolean { return !!this.cover[i] || this.made.has(i % SIZE, Math.floor(i / SIZE)) || !!this.zone[i] || this.trees.has(i) || this.ground[i] >= ROAD; }
  // ---- By hand -------------------------------------------------------------------------------------------
  /** Whether pieces can stand on a tile: open ground, clear of buildings, streets and water. */
  open(x: number, y: number): boolean { return inside(x, y) && !this.cover[at(x, y)] && (this.ground[at(x, y)] === GRASS || this.ground[at(x, y)] === SAND); }
  /** The key a wall takes there: its own square's, or the square over the line when only that one is open. '' when neither is. */
  wallKey(storey: number, x: number, y: number, side: 0 | 1): string {
    const key = `w:${storey}:${x}:${y}:${side}`, old = this.made.wall(key); if (old) return old;
    if (this.open(...tileOf(key))) return key;
    const other = side ? `w:${storey}:${x - 1}:${y}:3` : `w:${storey}:${x}:${y - 1}:2`; return this.open(...tileOf(other)) ? other : '';
  }
  /** Puts up and takes down pieces. Trees and zoning make way. Gives what undo needs, or null when nothing could be done. */
  build(edits: Edit[]): Before | null {
    const good = edits.filter(([key, value]) => key && this.open(...tileOf(key)) && (this.made.all.get(key) ?? null) !== value); if (!good.length) return null;
    const was = this.before('bulldoze', [...new Set(good.map(([key]) => tileOf(key).join()))].map((t) => { const [x, y] = t.split(',').map(Number); return { x, y }; }));
    for (const [key, value] of good) { const [x, y] = tileOf(key), i = at(x, y); if (value !== null) { this.trees.delete(i); this.zone[i] = 0; } this.made.set(key, value); this.touch(i); }
    return was;
  }
  private clear(i: number): void {
    const pieces = this.made.on(i % SIZE, Math.floor(i / SIZE));
    if (pieces.length) { for (const [key] of pieces) this.made.set(key, null); this.touch(i); return; }
    const b = this.buildings.get(this.cover[i]);
    if (b) {
      this.buildings.delete(b.id);
      for (const j of this.tilesOf(b)) { this.cover[j] = 0; this.touch(j); }
      // The first pass takes the building; zoned land stays zoned until it is cleared too.
      if (!item(b.item).zone) return;
    }
    if (this.ground[i] >= ROAD) this.set(i, this.ground[i] === BRIDGE ? WATER : GRASS);
    this.zone[i] = 0; this.trees.delete(i); this.touch(i);
  }
  private tilesOf(b: Pick<Building, 'x' | 'y' | 'size'>): number[] { const out: number[] = []; for (let dy = 0; dy < b.size; dy++) for (let dx = 0; dx < b.size; dx++) out.push(at(b.x + dx, b.y + dy)); return out; }
  private place(it: Item, model: string, x: number, y: number, size: 1 | 2, left: number): void {
    const b: Building = { id: this.next++, item: it.id, model, x, y, size, turn: this.facing(x, y, size), left };
    this.buildings.set(b.id, b);
    for (const i of this.tilesOf(b)) { this.cover[i] = b.id; this.trees.delete(i); if (!it.zone) this.zone[i] = 0; this.touch(i); }
  }
  /** Turns a building to its nearest street: 0 south, 1 east, 2 north, 3 west. */
  facing(x: number, y: number, size: number): number {
    for (let d = 0; d <= REACH + 1; d++) {
      let best = -1, most = 0;
      for (const [turn, dx, dy] of [[0, 0, 1], [1, 1, 0], [2, 0, -1], [3, -1, 0]]) {
        let n = 0;
        for (let k = 0; k < size; k++) if (this.isRoad(dx ? (dx > 0 ? x + size + d : x - 1 - d) : x + k, dy ? (dy > 0 ? y + size + d : y - 1 - d) : y + k)) n++;
        if (n > most) { most = n; best = turn; }
      }
      if (best >= 0) return best;
    }
    return 0;
  }
  nearRoad(x: number, y: number, reach = REACH): boolean {
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.abs(dx) + Math.abs(dy) <= reach && this.isRoad(x + dx, y + dy)) return true;
    return false;
  }

  // ---- Living --------------------------------------------------------------------------------------------
  private scale(b: Building, it: Item): number { return b.size === 2 && it.zone ? 5 : 1; }
  people(): number { return this.totals().people; }
  totals(): Totals {
    const now = `${this.version}|${this.civic.version}`, hall = this.civic;
    if (this.counted === now) return this.last;
    let homes = 0, jobs = 0, shops = 0, work = 0, upkeep = 0;
    const power: [number, number] = [0, 0], water: [number, number] = [0, 0], serving: [Building, Item][] = [], living: [Building, number][] = [], smoky: Building[] = [];
    for (const b of this.buildings.values()) {
      if (b.left > 0) continue;
      const it = item(b.item), k = this.scale(b, it), p = (it.power ?? 0) * k, w = (it.water ?? 0) * k;
      homes += (it.homes ?? 0) * k; jobs += (it.jobs ?? 0) * k; upkeep += it.upkeep ?? 0;
      if (it.id === 'shops' || it.id === 'shophouses') shops += (it.jobs ?? 0) * k; else if (it.zone) work += (it.jobs ?? 0) * k;
      if (p < 0) power[1] -= p; else power[0] += p;
      if (w < 0) water[1] -= w; else water[0] += w;
      if (it.serves) serving.push([b, it]);
      if (it.homes) living.push([b, it.homes * k]);
      if (it.id === 'industry' || role(it) === 'powerHouse') smoky.push(b);
    }
    // Happiness: 50, up to 12 for each need met nearby, less for smoke next door, shortages and no work.
    let sum = 0;
    const served: Record<Need, number> = { learning: 0, health: 0, safety: 0, fun: 0 };
    for (const [b, people] of living) {
      let mood = 50;
      for (const need of ['learning', 'health', 'safety', 'fun'] as Need[]) if (serving.some(([s, it]) => it.serves === need && Math.hypot(s.x - b.x, s.y - b.y) <= it.reach!)) { mood += 12; served[need] += people / homes; }
      if (smoky.some((s) => Math.hypot(s.x - b.x, s.y - b.y) < 4)) mood -= hall.law('smoke') ? 9 : 18;
      sum += mood * people;
    }
    if (hall.law('thrift')) { power[0] = Math.ceil(power[0] * 0.85); water[0] = Math.ceil(water[0] * 0.85); }
    // The first settlers put up with it.
    const short = homes + jobs > 60 ? (power[0] > power[1] ? 22 : 0) + (water[0] > water[1] ? 22 : 0) : 0, idle = homes > 40 ? Math.max(0, 1 - jobs / (homes * 0.55)) * 25 : 0;
    const approval = homes ? Math.round(Math.max(3, Math.min(99, sum / homes - short - idle + hall.mood()))) : 0;
    const want = (v: number): number => Math.max(0, Math.min(1, v));
    // People follow work, shops follow people.
    const pull = { homes: want(0.35 + (hall.law('grants') ? 0.15 : 0) + (jobs - homes * 0.55) / (90 + homes * 0.25) + (approval - 55) / 160), shops: want(0.1 + (hall.law('market') ? 0.2 : 0) + (homes * 0.16 - shops) / (18 + homes * 0.05)), work: want(0.2 + (homes * 0.42 - work) / (45 + homes * 0.12)) };
    this.last = { people: homes, homes, jobs, power, water, approval, served, want: pull, income: Math.round((homes * 1.1 + Math.min(jobs, homes * 0.6) * 1.6) * hall.takings() - upkeep - hall.cost(homes)) };
    this.counted = now;
    return this.last;
  }
  /** One day: finish what is being built, collect taxes, and let a few zoned lots grow. `eager` ignores demand. */
  /** Turns a building into its match in a style. */
  private dress(b: Building, style: string): void {
    const was = item(b.item), today = role(was);
    // What a pack has no look for stays as the town's own age has it: a medieval town keeps its well, whatever stands round it.
    if (style && !ageOf(style) && !item(today).styled?.[style] && ageOf(this.style)) style = this.style;
    const it = item(ageOf(style)?.things[today]?.id ?? today), { models, big } = dressed(it, style), list = b.size === 2 && it.zone ? big ?? [] : models; if (!list.length) return;
    b.item = it.id; b.model = list[Math.floor(hash(b.x, b.y, this.seed + 41) * list.length)];
  }
  /** Themes an area: what stands there becomes its match in the style, and what grows there later follows. Returns how many tiles changed. */
  theme(style: string, tiles: Tile[]): number {
    const v = STYLE_IDS.indexOf(style) + 1, seen = new Set<number>(); let n = 0;
    for (const { x, y } of tiles) {
      if (!v || !inside(x, y)) continue;
      const i = at(x, y), b = this.buildings.get(this.cover[i]);
      if (this.look[i] !== v) { this.look[i] = v; this.touch(i); n++; }
      if (b && !seen.has(b.id)) { seen.add(b.id); this.dress(b, style); for (const j of this.tilesOf(b)) { this.look[j] = v; this.touch(j); } }
    }
    return n;
  }
  /** The style most of what stands here is in. */
  mostly(): string { const n = new Map<string, number>(); for (const b of this.buildings.values()) { const s = this.styleOn(b.x, b.y); n.set(s, (n.get(s) ?? 0) + b.size * b.size); } return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? this.style; }
  /** Power and water once everything going up is finished: used, then made. */
  planned(): { power: [number, number]; water: [number, number] } {
    const power: [number, number] = [0, 0], water: [number, number] = [0, 0];
    for (const b of this.buildings.values()) { const it = item(b.item), k = this.scale(b, it), p = (it.power ?? 0) * k, w = (it.water ?? 0) * k; power[p < 0 ? 1 : 0] += Math.abs(p); water[w < 0 ? 1 : 0] += Math.abs(w); }
    return { power, water };
  }
  /** Does something that may reach anywhere on the land, and gives what undo needs for just the tiles it changed. */
  change(act: () => void): Before {
    const all = this.before('bulldoze', Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) }))), cover = this.cover.slice(), model = (i: number): string => { const b = this.buildings.get(this.cover[i]); return b ? `${b.item}|${b.model}` : ''; }, models = all.tiles.map(([i]) => model(i));
    act();
    const changed = new Set(all.tiles.filter(([i, ground, zone, tree, look], n) => this.ground[i] !== ground || this.zone[i] !== zone || this.trees.get(i) !== tree || this.look[i] !== look || this.cover[i] !== cover[i] || model(i) !== models[n]).map(([i]) => i));
    return { ...all, tiles: all.tiles.filter(([i]) => changed.has(i)), buildings: all.buildings.filter((b) => this.tilesOf(b).some((i) => changed.has(i))), made: [] };
  }
  /** Rebuilds the whole town in another age or style: every home, shop and landmark becomes its match there. */
  retell(style: string): void {
    this.style = style; this.look.fill(0);
    for (const b of this.buildings.values()) this.dress(b, style);
    this.touchAll();
  }
  /** How each tile fares, 0 bad to 1 good (smoke: 1 thickest), and −1 where the question does not arise. For the coloured views. */
  survey(kind: Survey): Float32Array {
    const out = new Float32Array(SIZE * SIZE).fill(-1), all = [...this.buildings.values()].filter((b) => b.left <= 0), smoky = all.filter((b) => b.item === 'industry' || role(item(b.item)) === 'powerHouse'), serving = all.filter((b) => item(b.item).serves);
    const near = (need: string, x: number, y: number): number => { let best = 0; for (const s of serving) { const it = item(s.item), far = Math.hypot(s.x - x, s.y - y); if (it.serves === need && far <= it.reach!) best = Math.max(best, 1 - (far / it.reach!) * 0.55); } return best; };
    const smoke = (x: number, y: number): number => smoky.reduce((m, s) => Math.max(m, 1 - Math.hypot(s.x - x, s.y - y) / 4), 0);
    if (kind === 'mood') { for (const b of all) if (item(b.item).homes) { const v = (50 + (['learning', 'health', 'safety', 'fun'].filter((n) => near(n, b.x, b.y) > 0).length) * 12 - (smoke(b.x, b.y) > 0 ? 18 : 0)) / 98; for (const i of this.tilesOf(b)) out[i] = v; } return out; }
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { if (this.isWater(x, y) && !this.isRoad(x, y)) continue; const i = at(x, y); if (kind === 'streets') out[i] = this.isRoad(x, y) ? -1 : this.nearRoad(x, y) ? 1 : 0; else if (kind === 'smoke') out[i] = smoke(x, y); else out[i] = near(kind, x, y); }
    return out;
  }
  step(eager = false): void {
    this.day++;
    for (const b of this.buildings.values()) if (b.left > 0 && --b.left === 0) for (const i of this.tilesOf(b)) this.touch(i);
    if (!eager && this.civic.step(this)) for (const i of this.trees.keys()) this.touch(i);
    if (!eager && this.civic.hasSeasons(this) && this.day % 30 === 0) this.touchAll();
    const t = this.totals();
    if (!this.free) this.money += t.income;
    const spare = t.power[1] > t.power[0] && t.water[1] > t.water[0], lots: number[] = [];
    for (let i = 0; i < SIZE * SIZE; i++) if (this.zone[i] && !this.cover[i] && this.nearRoad(i % SIZE, Math.floor(i / SIZE))) lots.push(i);
    if (!lots.length) return;
    const tries = Math.min(6, 1 + Math.floor(lots.length / 25));
    for (let n = 0; n < tries; n++) {
      const i = lots[Math.floor(hash(this.day, n, this.seed + 31) * lots.length)], x = i % SIZE, y = Math.floor(i / SIZE), it = zoneItem(this.zone[i]);
      if (this.cover[i]) continue;
      const pull = it.id === 'shophouses' ? Math.max(t.want.shops, t.want.homes) : it.homes ? t.want.homes : it.id === 'shops' ? t.want.shops : t.want.work;
      // The first few settlers manage without power and water.
      if (!eager && !spare && t.people + t.jobs > 60) continue;
      if (!eager && hash(this.day, n, this.seed + 32) > pull * 0.9) continue;
      this.grow(i);
    }
  }
  /** Starts the building a zoned lot has room for. Without `days` it takes three, or five for a large one. */
  grow(i: number, days?: number): void {
    const x = i % SIZE, y = Math.floor(i / SIZE); if (!this.zone[i] || this.cover[i]) return;
    {
      const it = zoneItem(this.zone[i]), roll = hash(x, y, this.seed + this.day), { models, big } = dressed(it, this.styleOn(x, y));
      const roomy = big && [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([bx, by]) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([dx, dy]) => inside(bx + dx, by + dy) && this.zone[at(bx + dx, by + dy)] === it.zone && !this.cover[at(bx + dx, by + dy)]));
      if (roomy && roll < 0.6) this.place(it, big![Math.floor(roll * 1.66 * big!.length) % big!.length], roomy[0], roomy[1], 2, days ?? 5);
      else this.place(it, models[Math.floor(hash(x, y, this.seed + 41) * models.length)], x, y, 1, days ?? 3);
    }
  }
  private short(what: 'power' | 'water'): string { const age = ageOf(this.style), called = (id: string): string => { const it = age?.things[id] ?? item(id); return it.name.toLowerCase(); }; return what === 'power' ? `Not enough ${(age?.power ?? 'power').toLowerCase()}: build a ${called('windmill')} or a ${called('powerHouse')}` : `Not enough water: build a ${called('waterTower')}`; }
  /** What the town needs most, in words; '' when all is well. */
  advice(): string {
    const t = this.totals();
    let zoned = 0, far = 0;
    for (let i = 0; i < SIZE * SIZE; i++) if (this.zone[i] && !this.cover[i]) { zoned++; if (!this.nearRoad(i % SIZE, Math.floor(i / SIZE))) far++; }
    if (far > 3 && far > zoned / 2) return `Nothing grows there: keep zones within ${REACH} tiles of a street`;
    if (t.power[0] >= t.power[1] && t.people + t.jobs > 30) return this.short('power');
    if (t.water[0] >= t.water[1] && t.people + t.jobs > 30) return this.short('water');
    if (!this.free && this.money < 0) return 'The town is in debt: taxes come from homes and jobs';
    if (t.people > 60 && t.want.homes > 0.6 && zoned === 0) return 'People want to move in: zone more homes';
    if (t.people > 30 && t.jobs < t.people * 0.35) return 'People need work: zone shops, offices or industry';
    return '';
  }

  // ---- Saving --------------------------------------------------------------------------------------------
  save(): string {
    const saved: Saved = { v: 1, name: this.name, site: this.site, seed: this.seed, day: this.day, money: this.money, free: this.free, ground: Array.from(this.ground).join(''), zone: Array.from(this.zone).join(''), ...(this.look.some((v) => v) ? { look: Array.from(this.look).join('') } : {}), trees: [...this.trees], buildings: [...this.buildings.values()], next: this.next, style: this.style, made: this.made.save(), civic: this.civic.save(), place: this.setAt, ...(this.world ? { world: this.world } : {}), ...(this.spot ? { spot: this.spot } : {}) };
    return JSON.stringify(saved);
  }
  /** Reads a saved town; throws when the text is not one. */
  static load(text: string): Town {
    const s = JSON.parse(text) as Saved, digits = (v: unknown, max: number): Uint8Array<ArrayBuffer> => {
      if (typeof v !== 'string' || v.length !== SIZE * SIZE || !/^\d+$/.test(v)) throw new Error('This is not a saved town');
      return Uint8Array.from(v, (c) => Math.min(max, Number(c)));
    };
    if (s?.v !== 1 || !(s.site in SITES) || !Array.isArray(s.trees) || !Array.isArray(s.buildings)) throw new Error('This is not a saved town');
    const t = new Town(s.site, Number(s.seed) || 1), known = new Set(ITEMS.map((i) => i.id));
    t.name = String(s.name).slice(0, 40); t.day = Number(s.day) || 0; t.money = Number(s.money) || 0; t.free = !!s.free; t.civic = Civic.load(s.civic); t.setAt = typeof s.place === 'string' ? s.place.slice(0, 60) : '';
    t.world = Math.max(0, Number(s.world) || 0); if (s.spot && [s.spot.h, s.spot.lng, s.spot.lat].every(Number.isFinite)) t.spot = { h: s.spot.h, lng: s.spot.lng, lat: s.spot.lat };
    t.ground = digits(s.ground, BRIDGE); t.zone = digits(s.zone, 9); if (s.look) t.look = digits(s.look, STYLE_IDS.length);
    const wild = new Set<string>([...ITEMS.filter((i) => i.group === 'Nature').map((i) => i.id), 'snowPine']);
    for (const [i, kind] of s.trees) if (Number.isInteger(i) && i >= 0 && i < SIZE * SIZE && wild.has(kind)) t.trees.set(i, kind);
    for (const b of s.buildings) {
      if (!known.has(b.item) || !inside(b.x, b.y) || (b.size === 2 && !inside(b.x + 1, b.y + 1))) continue;
      const it = item(b.item);
      if (![...it.models, ...(it.big ?? []), ...Object.values(it.styled ?? {}).flatMap((l) => [...l.models, ...(l.big ?? [])])].includes(b.model)) continue;
      const copy: Building = { id: t.next++, item: b.item, model: b.model, x: b.x, y: b.y, size: b.size === 2 ? 2 : 1, turn: b.turn & 3, left: Math.max(0, Number(b.left) || 0) };
      t.buildings.set(copy.id, copy);
      for (const i of t.tilesOf(copy)) t.cover[i] = copy.id;
    }
    if (ITEMS.some((i) => s.style && i.styled?.[s.style])) t.style = s.style!;
    for (const [key, value] of Array.isArray(s.made) ? s.made : []) {
      if (typeof key !== 'string' || typeof value !== 'string' || !/^[fi]:[0-2]:\d+:\d+$|^r:[1-3]:\d+:\d+$|^w:[0-2]:\d+:\d+:[0-3]$/.test(key)) continue;
      const p = parse(key), [x, y] = tileOf(key); if (p.storey <= STOREYS && t.open(x, y) && knownPiece(p.kind, value)) t.made.set(key, value);
    }
    t.touchAll();
    return t;
  }
}

/** Every model standing in a town: which, where, how far turned (radians), and how large. */
export interface Standing { model: string; x: number; z: number; turn: number; scale: number; /** Height above the ground, for upper storeys. */ y?: number }
/** What a tree looks like at this time of year; it is saved as it was planted. */
export const inSeason = (kind: string, season: string, i: number): string => (season === 'Autumn' && (kind === 'leaf' || kind === 'birch' || kind === 'blossom') ? 'autumn' : season === 'Spring' && kind === 'leaf' && hash(i, 3, 91) < 0.3 ? 'blossom' : season === 'Winter' && kind === 'pine' ? 'snowPine' : season === 'Winter' && ['leaf', 'birch', 'blossom', 'autumn'].includes(kind) ? 'frosted' : kind);
export function standing(t: Town, show: Show = ALL): Standing[] {
  const out: Standing[] = t.made.standing(show), light = (x: number, y: number): string => ageOf(t.styleOn(x, y))?.lamp ?? 'lamp0';
  for (const b of t.buildings.values()) out.push({ model: b.left > 0 ? `site${b.size}` : b.model, x: b.x + b.size / 2, z: b.y + b.size / 2, turn: (b.turn * Math.PI) / 2, scale: 1 });
  const season = t.civic.season(t);
  for (const [i, planted] of t.trees) {
    const kind = inSeason(planted, season, i);
    const x = i % SIZE, y = Math.floor(i / SIZE), r = (n: number): number => hash(x, y, 60 + n), low = kind === 'rock' || kind === 'bush' || kind === 'cactus';
    const n = low ? 1 + Math.floor(r(0) * 2) : 2 + Math.floor(r(0) * 1.9);
    for (let k = 0; k < n; k++) out.push({ model: `${kind}${Math.floor(r(k * 5 + 1) * 3)}`, x: x + (n === 1 ? 0.5 : (k + 0.5) / n + (r(k * 5 + 2) - 0.5) * 0.2), z: y + 0.18 + r(k * 5 + 3) * 0.64, turn: r(k * 5 + 4) * 6.28, scale: 0.9 + r(k * 5 + 5) * 0.55 });
  }
  // Grass and small scrub on open land.
  if (t.site !== 'northern' && t.site !== 'desert' && season !== 'Winter') for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = at(x, y), r = hash(x, y, 77);
    if (t.ground[i] === GRASS && !t.cover[i] && !t.zone[i] && !t.trees.has(i) && !t.made.has(x, y) && r < 0.4) out.push({ model: `grass${Math.floor(r * 7)}`, x: x + 0.3 + hash(x, y, 78) * 0.4, z: y + 0.3 + hash(x, y, 79) * 0.4, turn: r * 40, scale: 1 });
  }
  // Lamps along the streets, on alternating sides.
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (t.ground[at(x, y)] !== ROAD) continue;
    const ns = t.isRoad(x, y - 1) && t.isRoad(x, y + 1), ew = t.isRoad(x - 1, y) && t.isRoad(x + 1, y);
    if (ns === ew) continue;
    const side = (x + y) % 2 ? 0.07 : 0.93;
    if ((x + y) % 3 === 0) out.push({ model: light(x, y), x: x + (ns ? side : 0.5), z: y + (ns ? 0.5 : side), turn: 0, scale: 1 });
  }
  return out;
}
