/**
 * Where the peds go: out of their doors, along the pavements, into shops, work and parks, and home at night.
 * They can be sent somewhere by hand. No drawing, so data/test-street.mjs can run it.
 */
import { hash } from '../painted/noise.ts';
import { item } from './catalog.ts';
import { STRIDE, WALK, type PedMeta } from './peds.ts';
import { SIZE, inside, type Building, type Town } from './town.ts';

export interface Ped { id: number; look: number; name: string; x: number; z: number; turn: number; path: [number, number][]; /** Seconds left standing or indoors. */ wait: number; indoors: boolean; walked: number; home: number; goal: string; /** Building it is heading for or in. */ to: number; /** Told where to go by the player. */ sent: boolean }
const SPEED = 0.15, SIDE = 0.41;
const FRONT: [number, number][] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const OPEN = new Set(['garden', 'playground', 'court', 'plaza', 'truck', 'statue', 'bed', 'ballpark', 'eastCourt', 'ruins']);

export class Crowd {
  peds: Ped[] = []; private next = 1; private roll = 1; private spare = 0;
  private readonly town: Town; private readonly cast: PedMeta[]; most: number;
  constructor(town: Town, cast: PedMeta[], most = 90) { this.town = town; this.cast = cast; this.most = most; }
  private r(): number { return hash(this.roll++, 5, this.town.seed + 900); }

  /** The road tile a building opens on, and the spot at its door. */
  private front(b: Building): { road: [number, number]; door: [number, number]; edge: [number, number] } | null {
    const [dx, dy] = FRONT[b.turn];
    for (let k = 0; k < b.size; k++) {
      const x = dx ? (dx > 0 ? b.x + b.size : b.x - 1) : b.x + k, y = dy ? (dy > 0 ? b.y + b.size : b.y - 1) : b.y + k;
      if (!this.town.isRoad(x, y)) continue;
      const open = OPEN.has(b.item), wide = open ? (this.r() - 0.5) * 0.6 : 0, deep = open ? 0.12 + this.r() * 0.3 : 0.2;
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
  /** Sets a ped walking to a building's door, or to a spot. */
  private go(p: Ped, end: { road: [number, number]; points: [number, number][] }): boolean {
    const here = this.nearRoad(p.x, p.z), tiles = here && this.route(here, end.road);
    if (!here || !tiles) return false;
    const path: [number, number][] = [];
    // Off a lot and on to the pavement first.
    if (!this.town.isRoad(Math.floor(p.x), Math.floor(p.z))) { const clamp = (v: number, t: number): number => Math.max(t + 0.5 - SIDE, Math.min(t + 0.5 + SIDE, v)); path.push([clamp(p.x, here[0]), clamp(p.z, here[1])]); }
    path.push(...this.pavement(tiles, path[0] ?? [p.x, p.z]));
    // Turn in level with the door instead of overshooting it.
    if (tiles.length > 1 && end.points.length) { const last = path[path.length - 1], d = [tiles[tiles.length - 1][0] - tiles[tiles.length - 2][0], tiles[tiles.length - 1][1] - tiles[tiles.length - 2][1]]; if (d[0]) last[0] = end.points[0][0]; else last[1] = end.points[0][1]; }
    p.path = [...path, ...end.points]; p.indoors = false; p.wait = 0;
    return true;
  }
  private enter(p: Ped, b: Building): boolean { const f = this.front(b); if (!f || !this.go(p, { road: f.road, points: [f.edge, f.door] })) return false; p.to = b.id; return true; }
  private plan(p: Ped, hour: number, places: Building[]): void {
    p.sent = false;
    const home = this.town.buildings.get(p.home), late = hour > 21 || hour < 6;
    if (home && (late || this.r() < 0.2) && p.to !== home.id && this.enter(p, home)) { p.goal = 'Going home'; return; }
    for (let k = 0; k < 6; k++) {
      const b = places[Math.floor(this.r() * places.length)];
      if (!b || b.id === p.to || Math.abs(b.x - p.x) + Math.abs(b.y - p.z) > 26 || !this.enter(p, b)) continue;
      const it = item(b.item); p.goal = it.homes ? 'Visiting friends' : it.zone && it.id !== 'shops' ? 'Off to work' : it.id === 'shops' ? 'Going shopping' : `Heading to the ${it.name.toLowerCase()}`;
      return;
    }
    p.wait = 4 + this.r() * 5; p.goal = 'Taking a break';
  }
  /** How many are out at an hour. */
  size(hour: number): number {
    const busy = hour < 5 ? 0.12 : hour < 8 ? 0.12 + ((hour - 5) / 3) * 0.88 : hour < 19 ? 1 : hour < 23 ? 1 - ((hour - 19) / 4) * 0.7 : 0.3 - (hour - 23) * 0.18;
    const people = this.town.totals().people;
    return people ? Math.round(Math.min(this.most, 3 + people / 14) * busy) : 0;
  }
  step(seconds: number, hour: number, guests = true): void {
    const out = this.peds.filter((p) => !p.indoors).length, want = this.size(hour);
    this.spare -= seconds;
    if (this.spare <= 0) {
      this.spare = 0.4;
      const all = [...this.town.buildings.values()].filter((b) => b.left <= 0), places = all.filter((b) => { const it = item(b.item); return it.jobs || it.homes || it.serves; });
      const homes = all.filter((b) => item(b.item).homes);
      for (let k = 0; k < 4 && homes.length && this.peds.length < want; k++) {
        const b = homes[Math.floor(this.r() * homes.length)], f = this.front(b); if (!f) continue;
        const looks = this.cast.map((_, i) => i).filter((i) => guests || !this.cast[i].pack), look = looks[Math.floor(this.r() * looks.length)], names = this.cast[look].names;
        const p: Ped = { id: this.next++, look, name: names[Math.floor(this.r() * names.length)], x: f.door[0], z: f.door[1], turn: 0, path: [], wait: 0, indoors: false, walked: this.r(), home: b.id, goal: '', to: b.id, sent: false };
        this.peds.push(p); this.plan(p, hour, places);
      }
      for (const p of this.peds) if (!p.path.length && p.wait <= 0) this.plan(p, hour, places);
      // Those indoors at home stay in when fewer should be about.
      if (this.peds.length > want) { const i = this.peds.findIndex((p) => p.indoors && !p.sent); if (i >= 0) this.peds.splice(i, 1); else if (out > want + 6) { const q = this.peds.find((p) => !p.path.length && !p.sent); const home = q && this.town.buildings.get(q.home); if (q && home && this.enter(q, home)) q.goal = 'Going home'; } }
    }
    for (const p of this.peds) {
      if (p.wait > 0) { p.wait -= seconds; if (p.wait <= 0 && p.indoors) p.indoors = false; continue; }
      let left = SPEED * seconds;
      while (left > 0 && p.path.length) {
        const [x, z] = p.path[0], dx = x - p.x, dz = z - p.z, far = Math.hypot(dx, dz);
        if (far > 0.001) { const aim = Math.atan2(dx, dz); let by = aim - p.turn; by -= Math.round(by / (Math.PI * 2)) * Math.PI * 2; p.turn += by * Math.min(1, seconds * 9); }
        const move = Math.min(left, far); if (far) { p.x += (dx / far) * move; p.z += (dz / far) * move; } p.walked += move; left -= move;
        if (far <= move + 1e-6) p.path.shift(); else break;
      }
      if (p.path.length || left <= 0) continue;
      const b = this.town.buildings.get(p.to), it = b && item(b.item);
      if (p.sent) { p.wait = 25; p.goal = 'Waiting here'; }
      else if (b && !OPEN.has(b.item)) { p.indoors = true; p.wait = 5 + this.r() * 14; p.goal = b.id === p.home ? 'At home' : `In the ${it!.name.toLowerCase()}`; }
      else { p.wait = 5 + this.r() * 10; p.goal = b ? `Enjoying the ${it!.name.toLowerCase()}` : 'Looking around'; }
    }
  }
  /** Sends a ped to a spot on the map; false when there is no way there. */
  send(id: number, x: number, z: number): boolean {
    const p = this.peds.find((q) => q.id === id); if (!p || !inside(Math.floor(x), Math.floor(z)) || this.town.isWater(Math.floor(x), Math.floor(z)) && !this.town.isRoad(Math.floor(x), Math.floor(z))) return false;
    const b = this.town.buildingAt(Math.floor(x), Math.floor(z));
    if (b && !OPEN.has(b.item)) { if (!this.enter(p, b)) return false; p.sent = false; p.goal = `Going to the ${item(b.item).name.toLowerCase()}`; return true; }
    const road = this.nearRoad(x, z); if (!road || !this.go(p, { road, points: [[x, z]] })) return false;
    p.to = b?.id ?? 0; p.sent = true; p.goal = 'On the way'; return true;
  }
  /** Those in sight, each with its pose. */
  figures(): { id: number; look: number; pose: string; x: number; z: number; turn: number }[] {
    return this.peds.filter((p) => !p.indoors).map((p) => ({ id: p.id, look: p.look, x: p.x, z: p.z, turn: p.turn, pose: p.path.length && p.wait <= 0 ? String(Math.floor((p.walked / STRIDE) * WALK) % WALK) : (Math.floor(p.wait / 2.5) + p.id) % 3 === 0 ? 't' : 's' }));
  }
}
