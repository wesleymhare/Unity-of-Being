/**
 * What the peds do: out of their doors, along the pavements, into shops, work and parks, and home at night. They
 * go where they are missing something (rest, food, fun or company), sit on benches, stop to talk, walk their dogs,
 * and use what stands in hand-built houses. They can be sent somewhere by hand. No drawing, so
 * data/test-street.mjs can run it.
 */
import { hash } from '../painted/noise.ts';
import { ageOf } from './ages.ts';
import { dressed, item, role } from './catalog.ts';
import { CELL, GRID, parse } from './made.ts';
import { model } from './models.ts';
import { STRIDE, WALK, type PedMeta } from './peds.ts';
import { spanOf } from './pieces.ts';
import type { Mover } from './traffic.ts';
import { SIZE, WATER, inside, type Building, type Town } from './town.ts';

export const NEEDS = ['rest', 'food', 'fun', 'company', 'wash'] as const;
export type PedNeed = (typeof NEEDS)[number];
type Act = 'stand' | 'wave' | 'sit' | 'talk' | 'phone' | 'dance' | 'work' | 'kneel' | 'sleep' | 'run';
/** What one person can be asked to do with another: what each then does and says, and what it does to them both. */
export const SOCIALS = {
  chat: { name: 'Chat', acts: ['talk', 'talk'], says: ['Chatting with', 'Chatting with'], bond: 0.15, need: 'company', fill: 0.35, secs: 14 },
  joke: { name: 'Tell a joke', acts: ['wave', 'talk'], says: ['Telling a joke to', 'Laughing with'], bond: 0.22, need: 'fun', fill: 0.3, secs: 9 },
  dance: { name: 'Dance', acts: ['dance', 'dance'], says: ['Dancing with', 'Dancing with'], bond: 0.22, need: 'fun', fill: 0.4, secs: 16 },
  wave: { name: 'Wave', acts: ['wave', 'wave'], says: ['Waving to', 'Waving to'], bond: 0.06, need: 'company', fill: 0.1, secs: 5 },
  argue: { name: 'Argue', acts: ['work', 'work'], says: ['Arguing with', 'Arguing with'], bond: -0.35, need: 'company', fill: 0.05, secs: 10 },
} as const;
export type Social = keyof typeof SOCIALS;
/** How two people stand with each other, from -1 to 1. */
export const bondName = (b: number): string => (b >= 0.6 ? 'Good friend' : b >= 0.25 ? 'Friend' : b > -0.1 ? 'Acquaintance' : 'Rival');

export interface Ped {
  id: number; look: number; name: string; x: number; z: number; /** Height of what it sits or lies on. */ y: number; turn: number; path: [number, number][];
  /** Seconds left standing or indoors. */ wait: number; indoors: boolean; walked: number; home: number; goal: string;
  /** Building it is heading for or in. */ to: number; /** Told where to go by the player. */ sent: boolean;
  /** What it does on arriving, facing where, and at what height; `then` is how that reads on its card. */ act: Act; face: number | null; rise: number; then: string; /** It has arrived, and has nothing further to do but wait. */ there: boolean;
  /** The seat or hand-built thing it has taken, so that nobody else does. */ place: string;
  /** What it is walking over to do, and with whom. */ with: { id: number; what: Social } | null; /** How it stands with others it has met, by their number. */ bonds: Map<number, number>;
  /** 0 to 1 each, 1 when it wants for nothing. */ needs: Record<PedNeed, number>; pace: number; dog: { kind: number; x: number; z: number; turn: number; gone: number } | null;
}
const SPEED = 0.15, SIDE = 0.41;
const FRONT: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
/** Places people walk into and stay in sight, by what they are for (catalog.ts, `role`), and what is done there. */
const OPEN: Record<string, Act[]> = { garden: ['stand', 'kneel', 'phone'], playground: ['work', 'dance', 'work'], court: ['dance', 'stand', 'talk'], plaza: ['stand', 'phone', 'talk'], truck: ['stand', 'talk'], statue: ['stand', 'phone'], bed: ['kneel'], ballpark: ['stand', 'dance'], eastCourt: ['stand', 'talk'], ruins: ['stand', 'phone'], wheat: ['work', 'kneel'], greens: ['kneel', 'work'], vines: ['work', 'kneel'] };
const FIELDS = new Set(['wheat', 'greens', 'vines']);
/** Older places of those kinds that are buildings all the same. */
const SHUT = new Set(['arena', 'castle', 'playhouse', 'station', 'ironMarket', 'palmHouse', 'bandstand']);
/** What peds do with hand-built things: on it or in front of it, how high, and which need it fills. */
const USE: Record<string, [act: Act, on: boolean, high: number, need: PedNeed, says: string, at?: [across: number, ahead: number], inward?: boolean]> = {
  bed: ['sleep', true, 0.054, 'rest', 'Asleep'], strawbed: ['sleep', true, 0.05, 'rest', 'Asleep'], fourposter: ['sleep', true, 0.054, 'rest', 'Asleep'],
  sofa: ['sit', true, 0.014, 'rest', 'Resting on the sofa'], corner: ['sit', true, 0.014, 'rest', 'Lounging on the corner sofa', [0.025, -0.062]], armchair: ['sit', true, 0.012, 'rest', 'Resting in the armchair'], beanbag: ['sit', true, 0.002, 'rest', 'Sunk into the bean bag'],
  chair: ['sit', true, 0.004, 'company', 'Sitting at the table'], cushions: ['sit', true, -0.008, 'company', 'Sitting on the cushions'], bench: ['sit', true, 0.004, 'company', 'Sitting on the bench'], couch: ['sit', true, 0.008, 'food', 'Lying at dinner'], stool: ['sit', true, 0.026, 'food', 'Having a coffee'],
  table: ['work', false, 0, 'food', 'Laying the table'], dining: ['work', false, 0, 'food', 'Laying the table'], coffeetable: ['kneel', false, 0, 'company', 'Setting out the cups'],
  stove: ['work', false, 0, 'food', 'Cooking'], range: ['work', false, 0, 'food', 'Cooking'], hearth: ['work', false, 0, 'food', 'Stirring the pot'], fridge: ['work', false, 0, 'food', 'Looking for a snack'], counter: ['work', false, 0, 'food', 'Making lunch'], island: ['work', false, 0, 'food', 'Chopping something'], grill: ['work', false, 0, 'food', 'At the barbecue'], sink: ['work', false, 0, 'wash', 'Washing up'],
  shower: ['stand', true, 0.008, 'wash', 'In the shower'], bath: ['sit', true, 0.002, 'wash', 'Having a soak'], toilet: ['sit', true, 0.004, 'wash', 'In the loo'], washer: ['kneel', false, 0, 'wash', 'Doing the washing'], mirror: ['stand', false, 0, 'wash', 'Checking the mirror'], wardrobe: ['work', false, 0, 'wash', 'Choosing what to wear'], drawers: ['work', false, 0, 'wash', 'Looking for a sock'],
  tv: ['stand', false, 0, 'fun', 'Watching television'], aquarium: ['stand', false, 0, 'fun', 'Watching the fish'], rug: ['dance', true, 0.01, 'fun', 'Dancing'], gramophone: ['dance', false, 0, 'fun', 'Dancing to a record'],
  piano: ['sit', true, 0.008, 'fun', 'Playing the piano', [0, 0.042], true], harpsichord: ['work', false, 0, 'fun', 'Playing the harpsichord'], guitar: ['work', false, 0, 'fun', 'Strumming the guitar'], easel: ['work', false, 0, 'fun', 'Painting'], pooltable: ['work', false, 0, 'fun', 'Playing pool'], arcade: ['work', false, 0, 'fun', 'Playing the arcade machine'], treadmill: ['run', true, 0.024, 'fun', 'Getting some exercise'],
  desk: ['work', false, 0, 'fun', 'At the desk'], bureau: ['work', false, 0, 'fun', 'Writing a letter'], loom: ['work', false, 0, 'fun', 'Weaving'], shelf: ['work', false, 0, 'fun', 'Choosing a book'], pot: ['work', false, 0, 'fun', 'Watering the plant'], chest: ['kneel', false, 0, 'fun', 'Rummaging in the chest'],
  seat: ['sit', true, 0, 'fun', 'Sitting in the garden'], tub: ['sit', true, 0.004, 'fun', 'In the hot tub'], blooms: ['kneel', false, 0, 'fun', 'Seeing to the flowers'], draw: ['work', false, 0, 'food', 'Drawing water'], sundial: ['stand', false, 0, 'fun', 'Reading the sundial'], bust: ['stand', false, 0, 'fun', 'Admiring the bust'], car: ['kneel', false, 0, 'wash', 'Washing the car'],
};
/** Things that do not stand in the way. */
const UNDERFOOT = new Set(['rug', 'lantern', 'standlamp', 'oillamp', 'candles', 'pergola']);
const PASSABLE = /\|(door|glassdoor|gap|arch|planked|roundtop)$/, WIDE = new Set(['sofa', 'couch', 'bench', 'corner', 'pooltable', 'dining', 'table']);
/** Which of the cast belong in a town of this style: its own age's people, or today's, with a pack's guests. */
export const looksFor = (cast: PedMeta[], style: string): number[] => { const age = ageOf(style)?.id ?? null; return cast.map((_, i) => i).filter((i) => cast[i].era === age && (!cast[i].pack || cast[i].pack === style)); };
export const isOpen = (id: string): boolean => role(item(id)) in OPEN && !SHUT.has(id);

export class Crowd {
  peds: Ped[] = []; private next = 1; private roll = 1; private spare = 0; private seen = 0;
  private readonly town: Town; private readonly cast: PedMeta[]; most: number;
  constructor(town: Town, cast: PedMeta[], most = 90) { this.town = town; this.cast = cast; this.most = most; }
  private r(): number { return hash(this.roll++, 5, this.town.seed + 900); }
  private called(b: Building): string { return dressed(item(b.item), this.town.style).name.toLowerCase(); }

  /** The road tile a building opens on, and the spot at its door. */
  private front(b: Building): { road: [number, number]; door: [number, number]; edge: [number, number] } | null {
    const [dx, dy] = FRONT[b.turn];
    for (let k = 0; k < b.size; k++) {
      const x = dx ? (dx > 0 ? b.x + b.size : b.x - 1) : b.x + k, y = dy ? (dy > 0 ? b.y + b.size : b.y - 1) : b.y + k;
      if (!this.town.isRoad(x, y)) continue;
      const open = isOpen(b.item), wide = open ? (this.r() - 0.5) * 0.6 : 0, deep = open ? 0.12 + this.r() * 0.3 : 0.2;
      const cx = b.size === 1 ? b.x + 0.5 + (dy ? wide : 0) : dy ? x + 0.5 + wide : b.x + b.size / 2, cz = b.size === 1 ? b.y + 0.5 + (dx ? wide : 0) : dx ? y + 0.5 + wide : b.y + b.size / 2;
      const at = (off: number): [number, number] => [dx ? (dx > 0 ? b.x + b.size : b.x) + dx * off : cx, dy ? (dy > 0 ? b.y + b.size : b.y) + dy * off : cz];
      return { road: [x, y], door: at(-deep), edge: at(0.5 - SIDE) };
    }
    return null;
  }
  /** Tiles from one road tile to another along the streets. */
  private route(from: [number, number], to: [number, number]): [number, number][] | null {
    const key = (x: number, y: number): number => y * SIZE + x, start = key(...from), goal = key(...to), came = new Int32Array(SIZE * SIZE).fill(-1), queue = [start];
    came[start] = start;
    for (let n = 0; n < queue.length && came[goal] < 0; n++) { const x = queue[n] % SIZE, y = Math.floor(queue[n] / SIZE); for (const [dx, dy] of FRONT) if (this.town.isRoad(x + dx, y + dy) && came[key(x + dx, y + dy)] < 0) { came[key(x + dx, y + dy)] = queue[n]; queue.push(key(x + dx, y + dy)); } }
    if (came[goal] < 0) return null;
    const out: [number, number][] = [];
    for (let i = goal; ; i = came[i]) { out.unshift([i % SIZE, Math.floor(i / SIZE)]); if (i === start) return out; }
  }
  /** Points along the pavement on one side of the street, bending round corners and over crossings. */
  private pavement(tiles: [number, number][], from: [number, number]): [number, number][] {
    if (tiles.length < 2) return [];
    const step = (i: number): [number, number] => [tiles[i + 1][0] - tiles[i][0], tiles[i + 1][1] - tiles[i][1]], right = ([dx, dy]: [number, number]): [number, number] => [-dy, dx];
    const first = right(step(0)), side = (from[0] - tiles[0][0] - 0.5) * first[0] + (from[1] - tiles[0][1] - 0.5) * first[1] >= 0 ? SIDE : -SIDE, out: [number, number][] = [];
    for (let i = 1; i < tiles.length - 1; i++) {
      const a = step(i - 1), b = step(i);
      if (a[0] === b[0] && a[1] === b[1]) continue;
      const p = right(a), q = right(b); out.push([tiles[i][0] + 0.5 + (p[0] + q[0]) * side, tiles[i][1] + 0.5 + (p[1] + q[1]) * side]);
    }
    // On the last tile: level with the way in, still on this side.
    const last = tiles[tiles.length - 1], d = step(tiles.length - 2), n = right(d); out.push([last[0] + 0.5 + n[0] * side, last[1] + 0.5 + n[1] * side]);
    return out;
  }
  private nearRoad(x: number, z: number): [number, number] | null {
    let best: [number, number] | null = null, least = 9;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const tx = Math.floor(x) + dx, ty = Math.floor(z) + dy, d = Math.hypot(tx + 0.5 - x, ty + 0.5 - z); if (d < least && this.town.isRoad(tx, ty)) { least = d; best = [tx, ty]; } }
    return best;
  }
  // ---- Inside hand-built houses --------------------------------------------------------------------------
  /** A way between two spots on foot, square by square: round walls and furniture, through doors. `allow` are squares that may be stepped on all the same. */
  private inside(from: [number, number], to: [number, number], allow: Set<string> = new Set()): [number, number][] | null {
    const made = this.town.made, sq = (v: number): number => Math.floor(v * GRID), a = [sq(from[0]), sq(from[1])], z = [sq(to[0]), sq(to[1])], x0 = Math.max(0, Math.min(a[0], z[0]) - 20), y0 = Math.max(0, Math.min(a[1], z[1]) - 20), w = Math.min(SIZE * GRID, Math.max(a[0], z[0]) + 21) - x0, h = Math.min(SIZE * GRID, Math.max(a[1], z[1]) + 21) - y0;
    if (w * h > 60000) return null;
    const shut = new Uint8Array(w * h), came = new Int32Array(w * h).fill(-1);
    for (let ty = Math.floor(y0 / GRID); ty * GRID < y0 + h; ty++) for (let tx = Math.floor(x0 / GRID); tx * GRID < x0 + w; tx++) {
      const bad = !inside(tx, ty) || !!this.town.cover[ty * SIZE + tx] || this.town.ground[ty * SIZE + tx] === WATER;
      if (bad) for (let y = Math.max(y0, ty * GRID); y < Math.min(y0 + h, (ty + 1) * GRID); y++) for (let x = Math.max(x0, tx * GRID); x < Math.min(x0 + w, (tx + 1) * GRID); x++) shut[(y - y0) * w + x - x0] = 1;
      if (inside(tx, ty)) for (const [key, value] of made.on(tx, ty)) { const p = parse(key); if (p.kind !== 'i' || p.storey) continue; const [id, turn] = value.split('|'); if (UNDERFOOT.has(id)) continue; const [sw, sd] = spanOf(id, Number(turn)); for (let y = p.y; y < p.y + sd; y++) for (let x = p.x; x < p.x + sw; x++) if (x >= x0 && y >= y0 && x < x0 + w && y < y0 + h && !allow.has(`${x},${y}`)) shut[(y - y0) * w + x - x0] = 1; }
    }
    const at = (x: number, y: number): number => (y - y0) * w + x - x0, start = at(a[0], a[1]), goal = at(z[0], z[1]), queue = [start]; came[start] = start; shut[goal] = shut[goal] && !allow.has(`${z[0]},${z[1]}`) ? 1 : 0;
    const crossing = (x: number, y: number, side: number): boolean => { const key = made.wall(`w:0:${x}:${y}:${side}`); return !key || PASSABLE.test(made.all.get(key)!); };
    for (let n = 0; n < queue.length && came[goal] < 0; n++) { const i = queue[n], x = (i % w) + x0, y = Math.floor(i / w) + y0; for (const [dx, dy, side] of [[0, -1, 0], [-1, 0, 1], [0, 1, 2], [1, 0, 3]]) { const nx = x + dx, ny = y + dy; if (nx < x0 || ny < y0 || nx >= x0 + w || ny >= y0 + h) continue; const j = at(nx, ny); if (came[j] < 0 && !shut[j] && crossing(x, y, side)) { came[j] = i; queue.push(j); } } }
    if (came[goal] < 0) return null;
    const cells: [number, number][] = []; for (let i = goal; i !== start; i = came[i]) cells.unshift([(i % w) + x0, Math.floor(i / w) + y0]);
    // Only the corners are kept.
    const out = cells.filter(([x, y], i) => { const p = cells[i - 1] ?? a, q = cells[i + 1]; return q && (q[0] - x !== x - p[0] || q[1] - y !== y - p[1]); }).map(([x, y]): [number, number] => [(x + 0.5) * CELL, (y + 0.5) * CELL]);
    return [...out, to];
  }
  /** Sets a ped walking to a building's door, or to a spot. */
  private go(p: Ped, end: { road: [number, number]; points: [number, number][]; allow?: Set<string>; rooms?: boolean }): boolean {
    const own = new Set<string>(), sx = Math.floor(p.x * GRID), sy = Math.floor(p.z * GRID); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) own.add(`${sx + x},${sy + y}`);
    const start = this.town.made.has(Math.floor(p.x), Math.floor(p.z)), goal = end.points[end.points.length - 1];
    if (start && end.rooms) { const way = this.inside([p.x, p.z], goal, new Set([...own, ...(end.allow ?? [])])); if (way && way.length < 14) { p.path = way; this.set(p); return true; } }
    const here = this.nearRoad(p.x, p.z), tiles = here && this.route(here, end.road);
    if (!here || !tiles) return false;
    const path: [number, number][] = [];
    // Off a lot and on to the pavement first.
    if (!this.town.isRoad(Math.floor(p.x), Math.floor(p.z))) { const clamp = (v: number, t: number): number => Math.max(t + 0.5 - SIDE, Math.min(t + 0.5 + SIDE, v)), out: [number, number] = [clamp(p.x, here[0]), clamp(p.z, here[1])]; path.push(...((start && this.inside([p.x, p.z], out, own)) || [out])); }
    path.push(...this.pavement(tiles, path[path.length - 1] ?? [p.x, p.z]));
    // Turn in level with the door instead of overshooting it.
    if (tiles.length > 1 && end.points.length) { const last = path[path.length - 1], d = [tiles[tiles.length - 1][0] - tiles[tiles.length - 2][0], tiles[tiles.length - 1][1] - tiles[tiles.length - 2][1]], [ex, ey] = end.road; if (d[0]) last[0] = Math.max(ex + 0.02, Math.min(ex + 0.98, end.points[0][0])); else last[1] = Math.max(ey + 0.02, Math.min(ey + 0.98, end.points[0][1])); }
    if (end.rooms) { const from = path[path.length - 1] ?? [p.x, p.z], way = this.inside(from, goal, end.allow); if (!way) return false; path.push(...way); } else path.push(...end.points);
    p.path = path; this.set(p);
    return true;
  }
  private set(p: Ped): void { p.with = null; p.indoors = false; p.wait = 0; p.act = 'stand'; p.face = null; p.y = 0; p.rise = 0; p.place = ''; p.then = ''; p.there = false; }
  private taken(place: string): boolean { return this.peds.some((q) => q.place === place); }
  private enter(p: Ped, b: Building): boolean {
    const f = this.front(b); if (!f) return false;
    const rolls = this.cast[p.look].rolls;
    if (!isOpen(b.item)) { if (!this.go(p, { road: f.road, points: [f.edge, f.door] })) return false; p.to = b.id; return true; }
    // A free seat, or a spot to stand and do something.
    const seats = rolls ? [] : model(b.model).seats, acts = OPEN[role(item(b.item))].filter((a) => !(rolls && (a === 'kneel' || a === 'dance')) && (a !== 'phone' || !ageOf(this.town.style)));
    if (seats.length && this.r() < 0.72 && this.seat(p, b)) return true;
    if (!this.go(p, { road: f.road, points: [f.edge, f.door] })) return false;
    p.to = b.id; p.act = acts[Math.floor(this.r() * acts.length)] ?? 'stand'; if (p.act === 'talk') p.act = 'stand'; return true;
  }
  /** Takes a free seat of an open place. */
  private seat(p: Ped, b: Building): boolean {
    const f = this.front(b), seats = model(b.model).seats, first = Math.floor(this.r() * seats.length); if (!f) return false;
    for (let k = 0; k < seats.length; k++) {
      const n = (first + k) % seats.length, place = `${b.id}:${n}`; if (this.taken(place)) continue;
      const s = seats[n], a = (b.turn * Math.PI) / 2, c = Math.cos(a), q = Math.sin(a), mid = b.size / 2, x = b.x + mid + s.x * c + s.z * q, z = b.y + mid + s.z * c - s.x * q, turn = s.turn + a;
      if (!this.go(p, { road: f.road, points: [f.edge, [x + Math.sin(turn) * 0.05, z + Math.cos(turn) * 0.05], [x, z]] })) return false;
      Object.assign(p, { to: b.id, act: 'sit', face: turn, rise: s.y - 0.04, place, then: this.r() < 0.5 ? 'Taking a seat' : 'Watching the world go by' }); return true;
    }
    return false;
  }
  /** What stands in a hand-built house for someone to use. */
  private things(): { key: string; use: (typeof USE)[string] }[] { const out: { key: string; use: (typeof USE)[string] }[] = []; for (const [key, value] of this.town.made.all) if (key.startsWith('i:0:')) { const id = value.split('|')[0]; if (Object.prototype.hasOwnProperty.call(USE, id)) out.push({ key, use: USE[id] }); } return out; }
  private useThing(p: Ped, key: string): boolean {
    const value = this.town.made.all.get(key); if (!value) return false;
    const { x, y } = parse(key), [id, q] = value.split('|'), use = USE[id]; if (!use || (this.cast[p.look].rolls && use[1] && id !== 'rug')) return false;
    const turn = (Number(q) * Math.PI) / 2, [w, d] = spanOf(id, Number(q)), cx = (x + w / 2) * CELL, cz = (y + d / 2) * CELL, fx = Math.sin(turn), fz = Math.cos(turn), allow = new Set<string>(); let gx = cx, gz = cz, place = key;
    if (this.taken(key)) { if (!WIDE.has(id) || this.taken(`${key}#`)) return false; place = `${key}#`; }
    // Where to be: on it (at its own spot, or side by side on a wide one), or in front of it (the second behind).
    const second = place !== key, [across, ahead] = use[5] ?? [0, 0];
    if (use[1]) {
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) allow.add(`${x + i},${y + j}`);
      const o = across + (WIDE.has(id) ? (second ? 0.045 : -0.045) : 0); gx += Math.cos(turn) * o + fx * ahead; gz += fz * ahead - Math.sin(turn) * o;
    } else { const off = ((Number(q) % 2 ? w : d) * CELL) / 2 + (id === 'tv' ? 0.16 : 0.03); gx += fx * (second ? -off : off); gz += fz * (second ? -off : off); }
    const road = this.nearRoad(gx, gz); if (!road || !this.go(p, { road, points: [[gx, gz]], allow, rooms: true })) return false;
    Object.assign(p, { to: 0, act: this.cast[p.look].rolls && (use[0] === 'dance' || use[0] === 'kneel' || use[0] === 'run') ? 'stand' : use[0], face: use[1] ? turn + (use[6] ? Math.PI : 0) : turn + (second ? 0 : Math.PI), rise: use[2], place, then: use[4] }); return true;
  }
  /** Where to next: wherever a ped is shortest of something, and home at night. */
  private plan(p: Ped, hour: number, places: Building[]): void {
    p.sent = false;
    const home = this.town.buildings.get(p.home), late = hour > 21 || hour < 6, short = NEEDS.reduce((a, b) => (p.needs[a] <= p.needs[b] ? a : b));
    if (home && (late || (short === 'rest' && p.needs.rest < 0.5) || (short === 'wash' && p.needs.wash < 0.3) || this.r() < 0.08) && p.to !== home.id && this.enter(p, home)) { p.goal = 'Going home'; return; }
    const things = this.things(); if (things.length && this.r() < 0.35) for (let k = 0; k < 4; k++) { const t = things[Math.floor(this.r() * things.length)]; if ((t.use[3] === short || k > 1) && this.useThing(p, t.key)) { p.goal = 'Dropping in at the new house'; return; } }
    const fits = (b: Building): boolean => { const it = item(b.item), r = role(it); return short === 'food' ? it.id === 'shops' || it.id === 'shophouses' || r === 'truck' : short === 'fun' ? it.serves === 'fun' : short === 'company' ? isOpen(b.item) || !!it.homes : true; };
    for (let k = 0; k < 18; k++) {
      const b = places[Math.floor(this.r() * places.length)];
      if (!b || b.id === p.to || (k < 14 && !fits(b)) || Math.abs(b.x - p.x) + Math.abs(b.y - p.z) > (k < 11 ? 9 : 26) || !this.enter(p, b)) continue;
      const it = item(b.item); p.goal = it.homes ? 'Visiting friends' : it.id === 'shops' ? 'Going shopping' : it.zone ? 'Off to work' : FIELDS.has(it.id) ? 'Off to the fields' : `Heading to the ${this.called(b)}`;
      return;
    }
    p.wait = 4 + this.r() * 5; p.goal = 'Taking a break'; p.act = 'stand';
  }
  private fill(p: Ped, need: PedNeed, by: number): void { p.needs[need] = Math.min(1, p.needs[need] + by); }
  private bond(a: Ped, b: Ped, by: number): void { const v = Math.max(-1, Math.min(1, (a.bonds.get(b.id) ?? 0) + by)); a.bonds.set(b.id, v); b.bonds.set(a.id, v); }
  // ---- With each other -----------------------------------------------------------------------------------
  /** Sends one person over to another to do something together; false when it cannot be done. */
  together(id: number, other: number, what: Social): boolean {
    const a = this.peds.find((q) => q.id === id), b = this.peds.find((q) => q.id === other); if (!a || !b || a === b || b.indoors) return false;
    // The other waits where they are, and the first stops a step short of them.
    if (b.path.length) Object.assign(b, { path: [], act: 'stand', y: 0, rise: 0, place: '', face: null });
    b.with = null; b.there = true; b.wait = Math.max(b.wait, 45); b.goal = `Waiting for ${a.name}`;
    const far = Math.hypot(a.x - b.x, a.z - b.z), k = far > 0.001 ? 0.085 / far : 0, spot: [number, number] = [b.x + (far > 0.001 ? (a.x - b.x) * k : 0.085), b.z + (a.z - b.z) * k];
    const housed = this.town.made.has(Math.floor(a.x), Math.floor(a.z)) || this.town.made.has(Math.floor(b.x), Math.floor(b.z)), way = housed ? this.inside([a.x, a.z], spot, new Set([`${Math.floor(spot[0] * GRID)},${Math.floor(spot[1] * GRID)}`])) : null;
    if (far < 0.1) { this.set(a); a.path = []; } else if (way) { this.set(a); a.path = way; } else if (far < 0.7) { this.set(a); a.path = [spot]; }
    else { const road = this.nearRoad(spot[0], spot[1]); if (!road || !this.go(a, { road, points: [spot], rooms: true })) { b.wait = 2; return false; } }
    a.with = { id: b.id, what }; a.to = 0; a.sent = true; a.goal = `Going over to ${b.name}`;
    return true;
  }
  /** The two are face to face: do it. */
  private share(a: Ped, b: Ped, what: Social): void {
    const s = SOCIALS[what];
    [a, b].forEach((p, i) => {
      const o = i ? a : b, rolls = this.cast[p.look].rolls;
      if (p.act !== 'sit' || what === 'dance') { p.act = rolls && s.acts[i] === 'dance' ? 'wave' : s.acts[i]; p.y = 0; p.rise = 0; p.place = ''; p.face = Math.atan2(o.x - p.x, o.z - p.z); }
      p.with = null; p.path = []; p.there = true; p.wait = s.secs; p.goal = `${s.says[i]} ${o.name}`; this.fill(p, s.need, s.fill);
    });
    this.bond(a, b, s.bond);
  }
  /** Someone nearby comes to try a thing that has just been put down. */
  notice(key: string): boolean {
    const value = this.town.made.all.get(key); if (!value || !key.startsWith('i:0:') || !Object.prototype.hasOwnProperty.call(USE, value.split('|')[0])) return false;
    const { x, y } = parse(key), tx = x * CELL, tz = y * CELL;
    const near = this.peds.filter((p) => !p.indoors && !p.sent && !p.with && !p.place.startsWith('i:')).map((p) => [p, Math.hypot(p.x - tx, p.z - tz)] as const).filter(([, far]) => far < 8).sort((a, b) => a[1] - b[1]).slice(0, 5);
    for (const [p] of near) if (this.useThing(p, key)) { p.sent = true; p.goal = 'Coming to try it out'; return true; }
    return false;
  }
  /** How many are out at an hour. */
  size(hour: number): number {
    const busy = hour < 5 ? 0.12 : hour < 8 ? 0.12 + ((hour - 5) / 3) * 0.88 : hour < 19 ? 1 : hour < 23 ? 1 - ((hour - 19) / 4) * 0.7 : 0.3 - (hour - 23) * 0.18;
    const people = this.town.totals().people;
    return people ? Math.round(Math.min(this.most, 3 + people / 14) * busy) : 0;
  }
  step(seconds: number, hour: number): void {
    const out = this.peds.filter((p) => !p.indoors).length, want = this.size(hour);
    this.spare -= seconds;
    if (this.spare <= 0) {
      this.spare = 0.4;
      const all = [...this.town.buildings.values()].filter((b) => b.left <= 0), places = all.filter((b) => { const it = item(b.item); return it.jobs || it.homes || it.serves; });
      const homes = all.filter((b) => item(b.item).homes);
      for (let k = 0; k < 4 && homes.length && this.peds.length < want; k++) {
        const b = homes[Math.floor(this.r() * homes.length)], f = this.front(b); if (!f) continue;
        const looks = looksFor(this.cast, this.town.style); if (!looks.length) break; const look = looks[Math.floor(this.r() * looks.length)], { names, old, rolls } = this.cast[look];
        const p: Ped = { id: this.next++, look, name: names[Math.floor(this.r() * names.length)], x: f.door[0], z: f.door[1], y: 0, turn: 0, path: [], wait: 0, indoors: false, walked: this.r(), home: b.id, goal: '', to: b.id, sent: false, act: 'stand', face: null, rise: 0, then: '', place: '', there: true,
          needs: { rest: 0.6 + this.r() * 0.4, food: 0.3 + this.r() * 0.7, fun: 0.3 + this.r() * 0.7, company: 0.3 + this.r() * 0.7, wash: 0.4 + this.r() * 0.6 }, with: null, bonds: new Map(), pace: rolls ? 0.95 : old ? 0.72 : 0.9 + this.r() * 0.22, dog: !rolls && this.r() < 0.12 ? { kind: Math.floor(this.r() * 4), x: f.door[0], z: f.door[1], turn: 0, gone: 0 } : null };
        this.peds.push(p); this.plan(p, hour, places);
      }
      for (const p of this.peds) if (!p.path.length && p.wait <= 0) this.plan(p, hour, places);
      // Those indoors at home stay in when fewer should be about.
      if (this.peds.length > want) { const i = this.peds.findIndex((p) => p.indoors && !p.sent); if (i >= 0) this.peds.splice(i, 1); else if (out > want + 6) { const q = this.peds.find((p) => !p.path.length && !p.sent); const home = q && this.town.buildings.get(q.home); if (q && home && this.enter(q, home)) q.goal = 'Going home'; } }
    }
    // Two people with time to spare near each other fall to talking.
    this.seen -= seconds; if (this.seen <= 0) {
      this.seen = 0.7; const idle = this.peds.filter((p) => !p.indoors && !p.path.length && p.wait > 2.5 && p.act !== 'sleep' && p.act !== 'work');
      for (const p of idle) { if (p.act === 'talk' || p.act === 'dance') continue; const q = idle.find((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < 0.3 && Math.hypot(o.x - p.x, o.z - p.z) > 0.03 && (p.act !== 'sit' || o.act === 'sit')); if (!q) continue;
        for (const [a, o] of [[p, q], [q, p]]) { if (a.act !== 'sit') { a.act = 'talk'; a.face = Math.atan2(o.x - a.x, o.z - a.z); } a.goal = `Chatting with ${o.name}`; this.fill(a, 'company', 0.25); }
        this.bond(p, q, 0.06); }
    }
    for (const p of this.peds) {
      for (const n of NEEDS) p.needs[n] = Math.max(0, p.needs[n] - seconds * { rest: 0.0022, food: 0.004, fun: 0.0045, company: 0.004, wash: 0.003 }[n]);
      if (p.dog && !p.indoors) { const d = p.dog, bx = p.x - Math.sin(p.turn) * 0.05 + Math.cos(p.turn) * 0.06, bz = p.z - Math.cos(p.turn) * 0.05 - Math.sin(p.turn) * 0.06, gx = bx - d.x, gz = bz - d.z, far = Math.hypot(gx, gz); if (far > 1) { d.x = bx; d.z = bz; } else if (far > 0.018) { const move = Math.min(far, seconds * Math.max(0.1, far * 3.4)); d.x += (gx / far) * move; d.z += (gz / far) * move; d.gone += move; const aim = p.path.length ? p.turn : Math.atan2(gx, gz); let by = aim - d.turn; by -= Math.round(by / (Math.PI * 2)) * Math.PI * 2; d.turn += by * Math.min(1, seconds * 7); } }
      if (!p.path.length && p.face !== null) { let by = p.face - p.turn; by -= Math.round(by / (Math.PI * 2)) * Math.PI * 2; p.turn += by * Math.min(1, seconds * 8); }
      if (p.wait > 0) { p.wait -= seconds; if (p.wait <= 0 && p.indoors) p.indoors = false; continue; }
      if (p.there) continue;
      let left = SPEED * p.pace * seconds;
      while (left > 0 && p.path.length) {
        const [x, z] = p.path[0], dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz);
        if (far > 0.001) { const aim = Math.atan2(dx, dz); let by = aim - p.turn; by -= Math.round(by / (Math.PI * 2)) * Math.PI * 2; p.turn += by * Math.min(1, seconds * 9); }
        const move = Math.min(left, far); if (far) { p.x += (dx / far) * move; p.z += (dz / far) * move; } p.walked += move; left -= move;
        if (far <= move + 1e-6) p.path.shift(); else break;
      }
      if (p.path.length) continue;
      p.there = true;
      if (p.with) { const o = this.peds.find((q) => q.id === p.with!.id); if (o && !o.indoors && Math.hypot(o.x - p.x, o.z - p.z) < 0.35) this.share(p, o, p.with.what); else { p.with = null; p.sent = false; p.wait = 1; } continue; }
      const b = this.town.buildings.get(p.to), it = b && item(b.item), open = b && isOpen(b.item); p.y = p.rise;
      if (p.place.startsWith('i:')) { const use = USE[this.town.made.all.get(p.place.replace('#', ''))?.split('|')[0] ?? '']; p.wait = p.sent ? 30 : 18 + this.r() * 20; p.goal = p.then; if (use) this.fill(p, use[3], 0.5); }
      else if (p.sent) { p.wait = 25; p.goal = 'Waiting here'; }
      else if (b && !open) { p.indoors = true; p.wait = 8 + this.r() * 22; p.goal = b.id === p.home ? 'At home' : it!.homes ? 'With friends' : it!.id === 'shops' ? 'In the shops' : it!.zone ? 'At work' : `In the ${this.called(b)}`; this.fill(p, b.id === p.home ? 'rest' : it!.id === 'shops' ? 'food' : it!.homes ? 'company' : 'fun', b.id === p.home ? 0.8 : 0.5); if (b.id === p.home) this.fill(p, 'wash', 0.7); }
      else { p.wait = (p.act === 'sit' ? 28 : 16) + this.r() * 26; p.goal = p.then || (b && FIELDS.has(b.item) ? 'Working in the fields' : b ? `Enjoying the ${this.called(b)}` : 'Looking around'); if (b) { this.fill(p, 'fun', 0.35); if (role(it!) === 'truck') this.fill(p, 'food', 0.6); } }
    }
  }
  /** Sends a ped to a spot on the map, or to use a hand-built thing there; false when there is no way. */
  send(id: number, x: number, z: number): boolean {
    const p = this.peds.find((q) => q.id === id), tx = Math.floor(x), ty = Math.floor(z); if (!p || !inside(tx, ty) || (this.town.isWater(tx, ty) && !this.town.isRoad(tx, ty))) return false;
    const b = this.town.buildingAt(tx, ty);
    if (b && !isOpen(b.item)) { if (!this.enter(p, b)) return false; p.sent = false; p.goal = `Going to the ${this.called(b)}`; return true; }
    if (this.town.made.has(tx, ty)) {
      const sx = x * GRID, sy = z * GRID, hit = this.things().find(({ key }) => { const q = parse(key), [v, t] = this.town.made.all.get(key)!.split('|'), [w, d] = spanOf(v, Number(t)); return sx >= q.x && sy >= q.y && sx < q.x + w && sy < q.y + d; });
      if (hit && this.useThing(p, hit.key)) { p.sent = true; p.goal = 'On the way'; return true; }
      const road = this.nearRoad(x, z); if (!road || !this.go(p, { road, points: [[x, z]], rooms: true })) return false; p.to = 0; p.sent = true; p.goal = 'On the way'; return true;
    }
    const road = this.nearRoad(x, z); if (!road || !this.go(p, { road, points: [[x, z]] })) return false;
    p.to = b?.id ?? 0; p.sent = true; p.goal = 'On the way'; return true;
  }
  /** What the player asks of a ped there and then: go home, find a seat, dance or wave. */
  tell(id: number, what: 'home' | 'sit' | 'dance' | 'wave' | 'use'): boolean {
    const p = this.peds.find((q) => q.id === id); if (!p) return false;
    p.with = null;
    if (what === 'dance' || what === 'wave') { if (p.indoors) return false; if (p.act !== 'sit' || p.path.length) this.set(p); else p.y = 0; Object.assign(p, { path: [], act: this.cast[p.look].rolls ? 'wave' : what, wait: what === 'wave' ? 5 : 16, there: true, goal: what === 'wave' ? 'Waving' : 'Dancing', place: '' }); this.fill(p, 'fun', 0.3); return true; }
    // The nearest hand-built thing that answers what they are short of.
    if (what === 'use') {
      const short = NEEDS.reduce((a, b) => (p.needs[a] <= p.needs[b] ? a : b)), far = (key: string): number => { const q = parse(key); return Math.hypot(q.x * CELL - p.x, q.y * CELL - p.z); };
      const near = this.things().filter((t) => far(t.key) < 12).sort((a, b) => Number(b.use[3] === short) - Number(a.use[3] === short) || far(a.key) - far(b.key)).slice(0, 8);
      for (const t of near) if (this.useThing(p, t.key)) { p.sent = true; p.goal = 'On the way'; return true; }
      return false;
    }
    if (what === 'home') { const home = this.town.buildings.get(p.home); if (!home || !this.enter(p, home)) return false; p.sent = false; p.goal = 'Going home'; return true; }
    if (this.cast[p.look].rolls) return false;
    const near = [...this.town.buildings.values()].filter((b) => b.left <= 0 && isOpen(b.item) && model(b.model).seats.length).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.z) - Math.hypot(b.x - p.x, b.y - p.z)).slice(0, 6);
    for (const b of near) if (this.seat(p, b)) { p.goal = 'Looking for a seat'; return true; }
    return false;
  }
  private pose(p: Ped): string {
    if (p.path.length && p.wait <= 0) return String(Math.floor((p.walked / STRIDE) * WALK) % WALK);
    const beat = (seconds: number): number => Math.floor(p.wait / seconds) + p.id;
    switch (p.act) {
      case 'sit': return 'c'; case 'sleep': return 'l'; case 'kneel': return 'k'; case 'phone': return 'p';
      case 'wave': return beat(0.5) % 2 ? 'v' : 's'; case 'run': return String(Math.floor(p.wait * 14) % WALK); case 'work': return beat(0.9) % 2 ? 'u' : 's'; case 'dance': return beat(0.42) % 2 ? 'd' : 'e'; case 'talk': return ['s', 't', 's', 'v'][beat(1.3) % 4];
      default: return beat(2.5) % 3 === 0 ? 't' : 's';
    }
  }
  /** Those in sight, each with its pose. */
  figures(): { id: number; look: number; pose: string; x: number; y: number; z: number; turn: number }[] {
    return this.peds.filter((p) => !p.indoors).map((p) => ({ id: p.id, look: p.look, x: p.x, y: p.path.length ? 0 : p.y, z: p.z, turn: p.turn, pose: this.pose(p) }));
  }
  dogs(): Mover[] { return this.peds.filter((p) => p.dog && !p.indoors).map((p) => { const d = p.dog!; return { model: `dog${d.kind}${p.path.length ? 'abcb'[Math.floor(d.gone / 0.012) % 4] : 'b'}`, x: d.x, y: 0.004, z: d.z, turn: d.turn, scale: 1, long: 0.075, wide: 0.035 }; }); }
}
