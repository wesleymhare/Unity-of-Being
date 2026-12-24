/**
 * What drives through a town: cars, buses and bicycles today, carts, riders and carriages in the older ages.
 * They keep to the right, follow each other, take turns at junctions and stop for people. Also the pigeons.
 * No drawing, so data/test-street.mjs can run it.
 */
import { hash } from '../painted/noise.ts';
import { ageOf } from './ages.ts';
import { role, item } from './catalog.ts';
import { SIZE, type Town } from './town.ts';

/** Something to draw that moves: a model, where it is, and how large while it comes or goes. */
export interface Mover { model: string; x: number; y: number; z: number; turn: number; scale: number; /** Length and width of its shade. */ long: number; wide: number; /** Headlights. */ lit?: boolean }
interface Kind { models: string[]; share: number; speed: number; long: number; wide?: number; /** Has legs: models end in a, b and c. */ walks?: boolean; /** Height of the rider's seat, when one shows. */ rider?: number; back?: number; lit?: boolean }
const list = (name: string, n: number): string[] => Array.from({ length: n }, (_, i) => name + i);
const KINDS: Record<string, Kind[]> = {
  '': [{ models: list('hatch', 6), share: 6, speed: 0.5, long: 0.27, lit: true }, { models: list('saloon', 4), share: 4, speed: 0.52, long: 0.32, lit: true }, { models: ['taxi0'], share: 1, speed: 0.55, long: 0.32, lit: true }, { models: ['van0', 'van1'], share: 1.5, speed: 0.46, long: 0.33, lit: true }, { models: ['pickup0'], share: 1, speed: 0.5, long: 0.33, lit: true }, { models: ['bus0'], share: 1, speed: 0.4, long: 0.56, lit: true }, { models: list('bike', 3), share: 3, speed: 0.3, long: 0.12, wide: 0.05, rider: 0.03, back: 0.022 }],
  east: [{ models: list('beetle', 4), share: 6, speed: 0.45, long: 0.21, lit: true }, { models: list('scooter', 2), share: 4, speed: 0.42, long: 0.13, wide: 0.05, rider: 0.022, back: 0.034 }, { models: ['mule0', 'mule1'], share: 1, speed: 0.14, long: 0.16, walks: true }, { models: ['van1'], share: 1, speed: 0.42, long: 0.33, lit: true }, { models: list('bike', 3), share: 1, speed: 0.28, long: 0.12, wide: 0.05, rider: 0.03, back: 0.022 }],
  ancient: [{ models: ['oxcart0', 'oxcart1'], share: 4, speed: 0.12, long: 0.46, walks: true }, { models: ['mule0', 'mule1'], share: 4, speed: 0.15, long: 0.16, walks: true }, { models: ['chariot0'], share: 1.5, speed: 0.36, long: 0.36, walks: true }, { models: list('horse', 3), share: 2, speed: 0.28, long: 0.22, wide: 0.06, walks: true, rider: 0.094, back: 0.004 }],
  medieval: [{ models: ['oxcart0', 'oxcart1'], share: 4, speed: 0.12, long: 0.46, walks: true }, { models: ['mule0', 'mule1'], share: 3, speed: 0.15, long: 0.16, walks: true }, { models: list('horse', 3), share: 4, speed: 0.3, long: 0.22, wide: 0.06, walks: true, rider: 0.094, back: 0.004 }],
  early: [{ models: ['coach0', 'coach1'], share: 4, speed: 0.32, long: 0.5, walks: true }, { models: ['gig0'], share: 2, speed: 0.34, long: 0.48, walks: true }, { models: list('horse', 3), share: 3, speed: 0.3, long: 0.22, wide: 0.06, walks: true, rider: 0.094, back: 0.004 }, { models: ['oxcart0', 'oxcart1'], share: 1.5, speed: 0.12, long: 0.46, walks: true }, { models: ['mule0'], share: 1, speed: 0.15, long: 0.16, walks: true }],
  industrial: [{ models: ['cab0'], share: 4, speed: 0.36, long: 0.48, walks: true }, { models: ['omnibus0'], share: 2, speed: 0.28, long: 0.62, walks: true }, { models: ['dray0'], share: 3, speed: 0.2, long: 0.5, walks: true }, { models: ['coach1'], share: 1, speed: 0.34, long: 0.5, walks: true }, { models: list('horse', 3), share: 1, speed: 0.3, long: 0.22, wide: 0.06, walks: true, rider: 0.094, back: 0.004 }, { models: list('bike', 3), share: 2, speed: 0.28, long: 0.12, wide: 0.05, rider: 0.03, back: 0.022 }],
};
/** Quarter ways: north, east, south, west. */
const WAY: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** How far right of the middle a lane runs. */
const LANE = 0.155;
export interface Ride { id: number; kind: Kind; model: string; tx: number; ty: number; from: number; to: number; /** How far across its tile, 0 to 1. */ t: number; x: number; z: number; turn: number; speed: number; gone: number; scale: number; leaving: boolean; held: number; /** Which ped rides, by look. */ look: number }

/** Where a ride is on its way across a tile that it enters heading `a` and leaves heading `b`. */
function along(tx: number, ty: number, a: number, b: number, t: number): [x: number, z: number, turn: number] {
  const [ax, ay] = WAY[a], [bx, by] = WAY[b], ra = [-ay * LANE, ax * LANE], rb = [-by * LANE, bx * LANE], cx = tx + 0.5, cy = ty + 0.5;
  const p0 = [cx - ax * 0.5 + ra[0], cy - ay * 0.5 + ra[1]], p3 = [cx + bx * 0.5 + rb[0], cy + by * 0.5 + rb[1]];
  let p1: number[], p2: number[];
  if ((a + 2) % 4 === b) { p1 = [cx + ax * 0.42 + ra[0] * 1.1, cy + ay * 0.42 + ra[1] * 1.1]; p2 = [cx + ax * 0.42 + rb[0] * 1.1, cy + ay * 0.42 + rb[1] * 1.1]; }
  else if (a === b) { p1 = [p0[0] + (p3[0] - p0[0]) / 3, p0[1] + (p3[1] - p0[1]) / 3]; p2 = [p0[0] + ((p3[0] - p0[0]) * 2) / 3, p0[1] + ((p3[1] - p0[1]) * 2) / 3]; }
  else { const m = [cx + ra[0] + rb[0], cy + ra[1] + rb[1]]; p1 = [p0[0] + (m[0] - p0[0]) * 0.7, p0[1] + (m[1] - p0[1]) * 0.7]; p2 = [p3[0] + (m[0] - p3[0]) * 0.7, p3[1] + (m[1] - p3[1]) * 0.7]; }
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t], P = [p0, p1, p2, p3], at = (w: number[], i: number): number => P.reduce((s, p, n) => s + p[i] * w[n], 0);
  return [at(k, 0), at(k, 1), Math.atan2(at(d, 0), at(d, 1))];
}
const length = (a: number, b: number): number => (a === b ? 1 : (a + 1) % 4 === b ? 0.62 : (a + 2) % 4 === b ? 1.25 : 1.08);

export class Traffic {
  rides: Ride[] = []; private next = 1; private roll = 1; private spare = 0; private clock = 0;
  private readonly town: Town; /** Looks that may ride, for the town's age. */ riders: number[]; most: number;
  constructor(town: Town, riders: number[] = [], most = 44) { this.town = town; this.riders = riders; this.most = most; }
  private r(): number { return hash(this.roll++, 9, this.town.seed + 1700); }
  private links(x: number, y: number): number[] { return [0, 1, 2, 3].filter((k) => this.town.isRoad(x + WAY[k][0], y + WAY[k][1])); }
  /** How many are on the road at an hour. */
  size(hour: number, roads: number): number {
    const people = this.town.totals().people; if (!people) return 0;
    const busy = hour < 5 ? 0.12 : hour < 8 ? 0.12 + ((hour - 5) / 3) * 0.88 : hour < 10 ? 1 : hour < 16 ? 0.75 : hour < 19 ? 1 : hour < 24 ? 1 - ((hour - 19) / 5) * 0.85 : 0.15;
    return Math.round(Math.min(this.most, 2 + people / 60, roads / 6) * busy);
  }
  private pick(x: number, y: number, a: number): number {
    const ways = this.links(x, y).filter((k) => k !== (a + 2) % 4);
    if (!ways.length) return (a + 2) % 4;
    return ways.includes(a) && this.r() < 0.55 ? a : ways[Math.floor(this.r() * ways.length)];
  }
  private arrive(roads: number[]): void {
    const kinds = KINDS[ageOf(this.town.style)?.id ?? (this.town.style === 'east' ? 'east' : '')] ?? KINDS[''], i = roads[Math.floor(this.r() * roads.length)], tx = i % SIZE, ty = Math.floor(i / SIZE), ways = this.links(tx, ty);
    if (!ways.length || ways.length > 2 || this.rides.some((v) => Math.abs(v.tx - tx) + Math.abs(v.ty - ty) < 2)) return;
    let share = this.r() * kinds.reduce((s, k) => s + k.share, 0); const kind = kinds.find((k) => (share -= k.share) <= 0) ?? kinds[0]; if (kind.rider !== undefined && !this.riders.length) return;
    const from = ways[Math.floor(this.r() * ways.length)], to = this.pick(tx, ty, from), [x, z, turn] = along(tx, ty, from, to, 0.5);
    this.rides.push({ id: this.next++, kind, model: kind.models[Math.floor(this.r() * kind.models.length)], tx, ty, from, to, t: 0.5, x, z, turn, speed: 0, gone: 0, scale: 0, leaving: false, held: 0, look: kind.rider === undefined ? -1 : this.riders[Math.floor(this.r() * this.riders.length)] });
  }
  /** Whether the way ahead is clear, and how fast it may go: 0 stops it. */
  private ahead(v: Ride, people: { x: number; z: number }[]): number {
    const sx = Math.sin(v.turn), sz = Math.cos(v.turn), nose = v.kind.long / 2; let go = 1;
    const near = (x: number, z: number, gap: number, wide: number, room: number): void => { const dx = x - v.x, dz = z - v.z, f = dx * sx + dz * sz - nose - gap, l = Math.abs(dx * sz - dz * sx); if (f > -gap && f < room && l < wide) go = Math.min(go, f < 0.05 ? 0 : (f - 0.05) / (room - 0.05)); };
    for (const o of this.rides) if (o !== v && Math.abs(o.x - v.x) < 1.2 && Math.abs(o.z - v.z) < 1.2 && Math.cos(o.turn - v.turn) > -0.2) near(o.x, o.z, o.kind.long / 2, 0.1, 0.3);
    if (v.held < 5) for (const p of people) if (Math.abs(p.x - v.x) < 0.8 && Math.abs(p.z - v.z) < 0.8) near(p.x, p.z, 0.02, 0.085, 0.24);
    return go;
  }
  /** Whether a ride may drive on to a junction: nobody on it whose way it would cross. */
  private free(v: Ride, x: number, y: number, to: number): boolean {
    return this.rides.every((o) => o === v || o.tx !== x || o.ty !== y || o.from === v.to || ((o.from + 2) % 4 === v.to && o.from === o.to && v.to === to));
  }
  step(seconds: number, hour: number, people: { x: number; z: number }[] = []): void {
    this.clock += seconds; this.spare -= seconds;
    if (this.spare <= 0) {
      this.spare = 0.5; const roads: number[] = []; for (let i = 0; i < SIZE * SIZE; i++) if (this.town.ground[i] >= 3) roads.push(i);
      const want = this.size(hour, roads.length), here = this.rides.filter((v) => !v.leaving);
      for (let k = here.length; k < want && k < here.length + 4; k++) this.arrive(roads);
      if (here.length > want) here[0].leaving = true;
    }
    for (const v of this.rides) {
      if (!this.town.isRoad(v.tx, v.ty)) { v.leaving = true; v.scale = 0; continue; }
      v.scale = v.leaving ? Math.max(0, v.scale - seconds * 1.6) : Math.min(1, v.scale + seconds * 1.6);
      let go = this.ahead(v, people); const [dx, dy] = WAY[v.to], nx = v.tx + dx, ny = v.ty + dy, on = this.town.isRoad(nx, ny);
      // Give way before a junction.
      if (on && v.t > 0.42 && this.links(nx, ny).length > 2 && !this.free(v, nx, ny, v.to)) { const stop = 0.9 - v.kind.long / 2; if (v.t < stop + 0.12) go = Math.min(go, Math.max(0, (stop - v.t) * 4)); }
      v.held = go < 0.02 ? v.held + seconds : 0; if (v.held > 9) go = 0.5;
      const bend = v.from === v.to ? 1 : 0.6, aim = v.kind.speed * go * bend; v.speed += Math.max(-seconds * 1.8, Math.min(seconds * 0.5, aim - v.speed));
      v.t += (v.speed * seconds) / length(v.from, v.to); v.gone += v.speed * seconds;
      if (v.t >= 1) {
        if (!on) { v.leaving = true; v.t = 1; }
        else { v.t -= 1; v.tx = nx; v.ty = ny; v.from = v.to; v.to = this.pick(nx, ny, v.from); }
      }
      [v.x, v.z, v.turn] = along(v.tx, v.ty, v.from, v.to, Math.min(1, v.t));
    }
    this.rides = this.rides.filter((v) => !(v.leaving && v.scale <= 0));
  }
  movers(): Mover[] {
    const out = this.rides.map((v): Mover => ({ model: v.kind.walks ? `${v.model}${v.speed < 0.02 ? 'b' : 'abcb'[Math.floor(v.gone / 0.035) % 4]}` : v.model, x: v.x, y: 0.004, z: v.z, turn: v.turn, scale: v.scale, long: v.kind.long, wide: v.kind.wide ?? 0.15, lit: v.kind.lit }));
    // Pigeons potter about the squares, a hop every second or two.
    for (const b of this.town.buildings.values()) { if (b.left > 0 || !BIRDS.has(role(item(b.item)))) continue; for (let k = 0; k < (b.size === 2 ? 7 : 4); k++) { const when = this.clock / 1.7 + k * 0.37 + b.id * 0.21, n = Math.floor(when), f = Math.min(1, (when - n) * 6), spot = (m: number): [number, number] => { const slow = Math.floor((m + k * 3) / 9); return [b.x + b.size * (0.2 + hash(b.id * 9 + k, slow, 610) * 0.6) + (hash(k, m, 611) - 0.5) * 0.09, b.y + b.size * (0.72 + hash(b.id * 9 + k, slow, 612) * 0.2) + (hash(k, m, 613) - 0.5) * 0.09]; }, p = spot(n - 1), q = spot(n); out.push({ model: f >= 1 && hash(k, n, 614) < 0.6 ? 'pigeon1' : 'pigeon0', x: p[0] + (q[0] - p[0]) * f, y: 0.016 + Math.sin(f * Math.PI) * Math.min(0.16, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.35), z: p[1] + (q[1] - p[1]) * f, turn: Math.atan2(q[0] - p[0], q[1] - p[1]), scale: 1, long: 0.03, wide: 0.02 }); } }
    return out;
  }
  /** Those who sit on something, as figures for the view. Their ids are below nought, so that nobody can pick them. */
  figures(): { id: number; look: number; pose: string; x: number; y: number; z: number; turn: number; scale: number }[] {
    return this.rides.filter((v) => v.kind.rider !== undefined).map((v) => { const back = v.kind.back ?? 0; return { id: -v.id, look: v.look, pose: 'c', x: v.x - Math.sin(v.turn) * back, y: v.kind.rider!, z: v.z - Math.cos(v.turn) * back, turn: v.turn, scale: v.scale }; });
  }
}
const BIRDS = new Set(['plaza', 'truck', 'statue']);
