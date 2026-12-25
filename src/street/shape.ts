/**
 * Street mode's modelling kit: small solids and leaf cards, each face with a colour and a painted surface
 * (surface.ts), gathered into plain arrays. A colour is written '#rrggbb' or '#rrggbb/surface'. No three.js here, so the pictures in data/street-picture.mjs and the tests can use the same models.
 *
 * One unit is one map tile. x is east, y is up, z is south; every model stands on y = 0 and faces +z.
 * `feet` are the spots where a model meets the ground: ground.ts paints soft shade round them.
 */
import { hash, seeded, smooth, type Rand } from '../painted/noise.ts';
import { PANES, SIZES, layerOf } from './surface.ts';

export type Vec = [number, number, number];
export type Side = 's' | 'e' | 'n' | 'w' | 'up';
const TURN: Record<Exclude<Side, 'up'>, number> = { s: 0, e: 1, n: 2, w: 3 };

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Reads a colour, a little richer than written. */
const parse = (c: string): Vec => {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), g = v[0] * 0.3 + v[1] * 0.55 + v[2] * 0.15;
  return v.map((x) => Math.max(0, Math.min(1, g + (x - g) * 1.08))) as Vec;
};
const named = (c: string): string | undefined => (c.length > 7 ? c.slice(8) : undefined);
const bare = (c: string): string => c.slice(0, 7);
const as = (c: string, surface: string): string => (named(c) ? c : `${c}/${surface}`);
/** Large walls without a surface of their own: red ones are brick, the rest plaster. */
const walled = (c: string): string => { if (named(c)) return c; const [r, g, b] = parse(c); return `${c}/${r > g * 1.45 && r > b * 1.5 ? 'brick' : 'plaster'}`; };
const blend = (a: Vec, b: Vec, k: number): Vec => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const TRIM = '#f4ead4';

/** An icosahedron with every face split in four. */
const BALL = ((): { v: Vec[]; f: number[][] } => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as Vec[]).map(unit);
  const f: number[][] = [], mids = new Map<string, number>();
  const mid = (a: number, b: number): number => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    let i = mids.get(key);
    if (i === undefined) { i = v.push(unit([v[a][0] + v[b][0], v[a][1] + v[b][1], v[a][2] + v[b][2]])) - 1; mids.set(key, i); }
    return i;
  };
  for (const [a, b, c] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]) {
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    f.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return { v, f };
})();

export class Shape {
  position: number[] = []; normal: number[] = []; colour: number[] = [];
  /** Where on its surface each corner lies, and which surface. */ tex: number[] = [];
  /** Middle and size of each thing standing on the ground; `soft` for shade from above. */ feet: { x: number; z: number; w: number; d: number; soft: boolean }[] = [];
  /** Places to sit: the middle of each seat's top, and which way its sitter faces. */ seats: { x: number; y: number; z: number; turn: number }[] = [];
  /** Set it to light the next windows at night for sure; otherwise about half shine. */ lit = -1;
  /** A colour of the model's own, and what it is to be painted instead. */ dye: Map<string, string> | null = null;
  private dyed(c: string): string { const to = this.dye?.get(c.slice(0, 7)); return to ? to + c.slice(7) : c; }
  readonly r: Rand;
  private x = 0; private y = 0; private z = 0; private cos = 1; private sin = 0;
  constructor(seed = 1) { this.r = seeded(seed * 7919 + 13); }

  /** Draws something moved, and turned by quarter turns (1 faces it east). */
  at(x: number, y: number, z: number, quarter: number, draw: () => void): void {
    const was = [this.x, this.y, this.z, this.cos, this.sin], [px, py, pz] = this.place([x, y, z]);
    const a = Math.atan2(this.sin, this.cos) + (quarter * Math.PI) / 2;
    this.x = px; this.y = py; this.z = pz; this.cos = Math.cos(a); this.sin = Math.sin(a);
    draw();
    [this.x, this.y, this.z, this.cos, this.sin] = was;
  }
  seat(x: number, y: number, z: number): void { const [px, py, pz] = this.place([x, y, z]); this.seats.push({ x: px, y: py, z: pz, turn: Math.atan2(this.sin, this.cos) }); }
  private turn([x, y, z]: Vec): Vec { return [x * this.cos + z * this.sin, y, z * this.cos - x * this.sin]; }
  private place(p: Vec): Vec { const [x, y, z] = this.turn(p); return [x + this.x, y + this.y, z + this.z]; }

  private corner(p: Vec, n: Vec, c: Vec, u: number, v: number, layer: number): void {
    this.position.push(...this.place(p)); this.normal.push(...this.turn(n)); this.colour.push(...c); this.tex.push(u, v, layer);
  }
  private foot(x: number, z: number, w: number, d: number, soft = false): void {
    const [px, , pz] = this.place([x, 0, z]), across = Math.abs(this.cos) < 0.5;
    this.feet.push({ x: px, z: pz, w: across ? d : w, d: across ? w : d, soft });
  }
  /** A convex solid. Faces may be listed either way round. `shade` darkens corners. */
  solid(points: Vec[], faces: number[][], colour: string | ((face: number, normal: Vec) => string), closed = true, round: (face: number) => boolean = () => false, shade?: (p: Vec) => number): void {
    const mid: Vec = [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length) as Vec;
    const normals = faces.map((f) => {
      const n = unit(cross(sub(points[f[1]], points[f[0]]), sub(points[f[2]], points[f[0]])));
      const c = [0, 1, 2].map((i) => f.reduce((s, k) => s + points[k][i], 0) / f.length) as Vec, away = sub(c, mid);
      return closed && n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0 ? { n: [-n[0], -n[1], -n[2]] as Vec, flip: true } : { n, flip: false };
    });
    const outs = points.map((_, k): Vec => {
      const sum: Vec = [0, 0, 0];
      faces.forEach((f, i) => { if (f.includes(k)) for (const a of [0, 1, 2]) sum[a] += normals[i].n[a]; });
      return unit(sum);
    });
    faces.forEach((f, i) => {
      const { n, flip } = normals[i], said = this.dyed(typeof colour === 'string' ? colour : colour(i, n)), c = parse(said), kind = layerOf(named(said) ?? 'plain'), size = SIZES[kind], layer = PANES.includes(kind) ? kind + (this.lit >= 0 ? this.lit : hash(this.position.length, 17, 5)) * 0.4 : kind;
      // The surface lies level on the face, with its top uphill.
      const t: Vec = Math.abs(n[1]) > 0.99 ? [1, 0, 0] : unit([n[2], 0, -n[0]]), b = cross(n, t);
      let at = f.map((k): [number, number] => { const p = points[k]; return [p[0] * t[0] + p[1] * t[1] + p[2] * t[2], p[0] * b[0] + p[1] * b[1] + p[2] * b[2]]; });
      if (size) at = at.map(([u, v]) => [u / size, v / size]);
      else { const lo = [0, 1].map((a) => Math.min(...at.map((q) => q[a]))), hi = [0, 1].map((a) => Math.max(...at.map((q) => q[a]))); at = at.map((q) => [0, 1].map((a) => (q[a] - lo[a]) / (hi[a] - lo[a] || 1)) as [number, number]); }
      for (let k = 1; k < f.length - 1; k++) for (const v of flip ? [0, k + 1, k] : [0, k, k + 1]) {
        const p = points[f[v]], s = shade?.(p) ?? 1;
        this.corner(p, round(i) ? outs[f[v]] : n, s === 1 ? c : [c[0] * s, c[1] * s, c[2] * s], at[v][0], at[v][1], layer);
      }
    });
  }

  /** x and z are the middle, y the bottom. `top` is another colour for the upper face. Walls darken at the foot and under the eaves. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, top = colour): void {
    const a = w / 2, b = d / 2, wall = h > 0.17 && Math.max(w, d) > 0.17, flat = w * d > 0.12 && !named(top) ? `${top}/gravel` : top;
    if (y < 0.05 && h > 0.05) this.foot(x, z, w, d);
    if (!wall) {
      this.solid([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - a, y + h, z - b], [x + a, y + h, z - b], [x + a, y + h, z + b], [x - a, y + h, z + b]],
        [[7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], (i) => (i ? colour : flat));
      return;
    }
    const paint = walled(colour), band = Math.min(0.07, h * 0.3), levels = [0, band, h - band, h], tone = [0.66, 1, 1, 0.74];
    for (let k = 0; k < 3; k++) {
      const [p, q] = [y + levels[k], y + levels[k + 1]], shade = (v: Vec): number => tone[v[1] < (p + q) / 2 ? k : k + 1];
      this.solid([[x - a, p, z - b], [x + a, p, z - b], [x + a, p, z + b], [x - a, p, z + b], [x - a, q, z - b], [x + a, q, z - b], [x + a, q, z + b], [x - a, q, z + b]],
        [[3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], paint, true, undefined, shade);
    }
    this.solid([[x - a, y + h, z + b], [x + a, y + h, z + b], [x + a, y + h, z - b], [x - a, y + h, z - b]], [[0, 1, 2, 3]], flat, false);
  }
  /**
   * A roof with its ridge running east to west: thick slopes that overhang, a pale board along the eaves and a
   * ridge cap. `inset` above 0 slopes the ends in (a hipped roof). `end` is the wall under the slopes.
   */
  gable(x: number, y: number, z: number, w: number, h: number, d: number, roof: string, end = roof, inset = 0): void {
    const a = w / 2, b = d / 2, tiles = as(roof, 'shingle'), dark = bare(roof), small = w < 0.12 || d < 0.05 || (!!named(roof) && /pane|glass/.test(roof));
    if (inset || small) {
      const lip = small ? 0 : 0.02, y1 = y + lip;
      if (lip) this.box(x, y - 0.004, z, w + 0.02, lip + 0.004, d + 0.02, TRIM);
      this.solid([[x - a, y1, z - b], [x + a, y1, z - b], [x + a, y1, z + b], [x - a, y1, z + b], [x - a + inset, y1 + h, z], [x + a - inset, y1 + h, z]],
        [[3, 2, 5, 4], [1, 0, 4, 5], [2, 1, 5], [0, 3, 4]], (i) => (i < 2 || end === roof ? tiles : walled(end)));
      if (!small && w - inset * 2 > 0.04) this.box(x, y1 + h - 0.008, z, w - inset * 2 + 0.02, 0.018, 0.026, dark);
      return;
    }
    this.solid([[x - a + 0.02, y, z - b], [x + a - 0.02, y, z - b], [x + a - 0.02, y, z + b], [x - a + 0.02, y, z + b], [x - a + 0.02, y + h, z], [x + a - 0.02, y + h, z]],
      [[3, 2, 5, 4], [1, 0, 4, 5], [2, 1, 5], [0, 3, 4]], walled(end === roof ? TRIM : end), true, undefined, (p) => (p[1] > y ? 0.78 : 1));
    const out = 0.018, thick = Math.min(0.03, h * 0.17) * Math.hypot(1, h / b), low = y - (h * out) / b, wide = a + 0.008;
    for (const q of [1, -1]) {
      const e = z + q * (b + out);
      this.solid([[x - wide, low, e], [x + wide, low, e], [x + wide, y + h, z], [x - wide, y + h, z], [x - wide, low + thick, e], [x + wide, low + thick, e], [x + wide, y + h + thick, z], [x - wide, y + h + thick, z]],
        [[4, 5, 6, 7], [0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [0, 3, 7, 4]], (i) => (i ? TRIM : tiles), true);
    }
    this.box(x, y + h + thick - 0.011, z, w + 0.024, 0.02, 0.028, dark);
  }
  /** The same with the ridge running north to south. */
  gableNS(x: number, y: number, z: number, w: number, h: number, d: number, roof: string, end = roof, inset = 0): void {
    this.at(x, y, z, 1, () => this.gable(0, 0, 0, d, h, w, roof, end, inset));
  }
  /** Drum, cone or taper: `r0` at the bottom, `r1` at the top. */
  drum(x: number, y: number, z: number, r0: number, r1: number, h: number, colour: string, top = colour, sides = 10): void {
    if (y < 0.05 && h > 0.05) this.foot(x, z, r0 * 1.8, r0 * 1.8);
    // Wide cones are roofs.
    if (r1 === 0 && r0 > 0.15) colour = as(colour, 'shingle');
    const pts: Vec[] = [];
    for (const [r, up] of [[r0, 0], [Math.max(r1, 0.0004), h]]) for (let i = 0; i < sides; i++) { const a = ((i + 0.5) / sides) * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + up, z + Math.sin(a) * r]); }
    const faces = Array.from({ length: sides }, (_, i) => [i, (i + 1) % sides, ((i + 1) % sides) + sides, i + sides]);
    faces.push(Array.from({ length: sides }, (_, i) => i + sides));
    this.solid(pts, faces, (i) => (i === sides ? top : colour), true, (i) => sides > 6 && i !== sides);
  }
  /** A tapering rod between two points: arms, legs, rails. */
  limb(a: Vec, b: Vec, r0: number, r1: number, colour: string, sides = 6): void {
    const along = unit(sub(b, a)), side = unit(cross(Math.abs(along[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], along)), up = cross(along, side), pts: Vec[] = [];
    for (const [p, r] of [[a, r0], [b, r1]] as const) for (let i = 0; i < sides; i++) { const q = (i / sides) * Math.PI * 2, c = Math.cos(q) * r, s = Math.sin(q) * r; pts.push([p[0] + side[0] * c + up[0] * s, p[1] + side[1] * c + up[1] * s, p[2] + side[2] * c + up[2] * s]); }
    const ring = Array.from({ length: sides }, (_, i) => i);
    this.solid(pts, [...ring.map((i) => [i, (i + 1) % sides, ((i + 1) % sides) + sides, i + sides]), ring, ring.map((i) => i + sides)], colour, true, (i) => i < sides);
  }
  /** Half a ball on a flat bottom. `squash` above 1 makes it taller. */
  dome(x: number, y: number, z: number, r: number, colour: string, squash = 1, sides = 16): void {
    const pts: Vec[] = [], rings = 5, faces: number[][] = [];
    for (let k = 0; k < rings; k++) for (let i = 0; i < sides; i++) { const v = (k / rings) * Math.PI / 2, a = (i / sides) * Math.PI * 2; pts.push([x + Math.cos(a) * Math.cos(v) * r, y + Math.sin(v) * r * squash, z + Math.sin(a) * Math.cos(v) * r]); }
    pts.push([x, y + r * squash, z]);
    for (let k = 0; k < rings; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, a = k * sides; faces.push(k === rings - 1 ? [a + i, a + j, pts.length - 1] : [a + i, a + j, a + j + sides, a + i + sides]); }
    this.solid(pts, faces, colour, true, () => true);
  }
  /** A round-headed opening on the south side of a wall. */
  arch(x: number, y: number, z: number, w: number, h: number, colour: string, lift = 0.004, pointed = 0): void {
    const a = w / 2, spring = Math.max(0, h - a * (1 + pointed)), pts: Vec[] = [[x - a, y, z + lift], [x + a, y, z + lift]];
    for (let i = 0; i <= 8; i++) { const q = (i / 8) * Math.PI; pts.push([x + Math.cos(q) * a, y + spring + Math.sin(q) * a * (1 + pointed), z + lift]); }
    this.solid(pts, [pts.map((_, i) => i)], colour, false);
  }
  /** A lumpy ball: boulders, heads. Lit faces take the second colour. */
  blob(x: number, y: number, z: number, r: number, dark: string, light = dark, squash = 0.92, lumps = 0.1): void {
    const salt = Math.floor(this.r() * 1e6);
    if (y < r) this.foot(x, z, r * 1.6, r * 1.6);
    const pts = BALL.v.map((p, i): Vec => { const k = r * (1 - lumps / 2 + hash(i, 3, salt) * lumps); return [x + p[0] * k, y + p[1] * k * squash, z + p[2] * k]; });
    const low = (f: number[]): boolean => f.every((k) => BALL.v[k][1] < -0.35);
    this.solid(pts, BALL.f.filter((f) => !low(f)), (_, n) => (n[1] > 0.12 ? light : dark), true, () => lumps < 0.3);
  }
  /** A clump of foliage: a dark heart with leaf cards all round it, lit from above like one round thing. */
  clump(x: number, y: number, z: number, r: number, dark: string, light: string, cards = 16, squash = 0.85): void {
    const deep = parse(dark), lit = parse(light), leaf = layerOf('leaves'), heart = `${bare(dark)}/foliage`, turn = this.r() * 6, half = r * 0.66;
    this.foot(x, z, r * 1.5, r * 1.5, true);
    const drum: Vec[] = [[0, r * 0.74 * squash, 0], [0, -r * 0.6 * squash, 0]]; for (let i = 0; i < 6; i++) { const a = turn + (i / 6) * Math.PI * 2; drum.push([Math.cos(a) * r * 0.7, i % 2 ? r * 0.14 : -r * 0.14, Math.sin(a) * r * 0.7]); }
    this.solid(drum.map((p): Vec => [p[0] + x, p[1] + y, p[2] + z]), Array.from({ length: 6 }, (_, i) => [[0, 2 + i, 2 + ((i + 1) % 6)], [1, 2 + i, 2 + ((i + 1) % 6)]]).flat(), heart, true, () => true, () => 0.8);
    for (let i = 0; i < cards; i++) {
      const up = 1 - (1.62 * (i + 0.5)) / cards, a = turn + i * 2.39996, flat = Math.sqrt(1 - up * up), dir: Vec = [Math.cos(a) * flat, up, Math.sin(a) * flat];
      // Facing outwards, but tipped at random so that the outline is leafy.
      const face = unit([dir[0] + (this.r() - 0.5) * 0.9, dir[1] + (this.r() - 0.3) * 0.8, dir[2] + (this.r() - 0.5) * 0.9]), side = unit(cross(Math.abs(face[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], face)), top = cross(face, side);
      const spin = this.r() * 6.28, c = Math.cos(spin), s = Math.sin(spin), tone = (this.r() - 0.5) * 0.35, size = half * (0.85 + this.r() * 0.35);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => {
        const u = (p * c - q * s) * size, v = (p * s + q * c) * size, off = [0, 1, 2].map((k) => dir[k] * r * 0.74 * (k === 1 ? squash : 1) + side[k] * u + top[k] * v) as Vec;
        return { p: [x + off[0], Math.max(-0.02, y + off[1]), z + off[2]] as Vec, n: unit([off[0], off[1] + r * 0.3, off[2]]), c: blend(deep, lit, smooth(-0.55, 0.95, off[1] / r + tone)), u: (p + 1) / 2, v: (q + 1) / 2 };
      });
      for (const k of [0, 1, 2, 0, 2, 3]) { const q = corners[k]; this.corner(q.p, q.n, q.c, q.u, q.v, leaf); }
    }
  }
  /** A cut-out card through four corners (bottom left, bottom right, top right, top left), seen from both sides. */
  card(points: [Vec, Vec, Vec, Vec], normal: Vec, colour: string, tones: [number, number] = [1, 1], uv: number[][] = [[0, 0], [1, 0], [1, 1], [0, 1]], both = true): void {
    const c = parse(this.dyed(colour)), layer = layerOf(named(colour) ?? 'tuft'), n = unit(normal);
    for (const k of both ? [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0] : [0, 1, 2, 0, 2, 3]) { const t = tones[k < 2 ? 0 : 1]; this.corner(points[k], n, [Math.min(1, c[0] * t), Math.min(1, c[1] * t), Math.min(1, c[2] * t)], uv[k][0], uv[k][1], layer); }
  }
  /** Grass or flower stems: crossed cards. */
  tuft(x: number, y: number, z: number, h: number, colour: string): void {
    const a0 = this.r() * 3;
    for (const a of [a0, a0 + 1.57]) { const c = Math.cos(a) * h * 0.6, s = Math.sin(a) * h * 0.6; this.card([[x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s]], [0, 1, 0.2], colour, [0.8, 1.1]); }
  }
  /** A flat patch lying on a side of something. (x, y, z) is its middle; `lift` keeps it clear of the wall. */
  patch(side: Side, x: number, y: number, z: number, w: number, h: number, colour: string, lift = 0.004): void {
    const a = w / 2, b = h / 2;
    if (side === 'up') { this.solid([[x - a, y + lift, z + b], [x + a, y + lift, z + b], [x + a, y + lift, z - b], [x - a, y + lift, z - b]], [[0, 1, 2, 3]], colour, false); return; }
    this.at(x, y, z, TURN[side], () => this.solid([[-a, -b, lift], [a, -b, lift], [a, b, lift], [-a, b, lift]], [[0, 1, 2, 3]], colour, false));
  }
  /** Rows and columns of windows on one side of a box (the box's middle, bottom and size), with frames and sills that stand out. */
  windows(side: Exclude<Side, 'up'>, x: number, y: number, z: number, w: number, h: number, d: number, cols: number, rows: number, o: { glass?: string; frame?: string; wide?: number; tall?: number; shutters?: string; flat?: boolean; skip?: (c: number, r: number) => boolean } = {}): void {
    const across = side === 's' || side === 'n' ? w : d, deep = (side === 's' || side === 'n' ? d : w) / 2;
    const cw = across / cols, ch = h / rows, ww = cw * (o.wide ?? 0.5), wh = ch * (o.tall ?? 0.55), frame = o.frame ?? TRIM, flat = o.flat ?? ((o.wide ?? 0.5) > 0.66 || cw < 0.09);
    this.at(x, y, z, TURN[side], () => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (o.skip?.(c, r)) continue;
        const wx = (c + 0.5) * cw - across / 2, wy = (r + 0.52) * ch, glass = o.glass ?? (this.r() < 0.25 ? '#8cc0d2' : '#4d86a4');
        if (flat) { this.patch('s', wx, wy, deep, ww + 0.018, wh + 0.018, frame, 0.003); this.patch('s', wx, wy, deep, ww, wh, as(glass, 'pane'), 0.006); continue; }
        this.box(wx, wy - wh / 2 - 0.008, deep + 0.005, ww + 0.018, wh + 0.018, 0.012, frame);
        this.box(wx, wy - wh / 2 - 0.016, deep + 0.009, ww + 0.036, 0.012, 0.022, frame);
        this.patch('s', wx, wy, deep + 0.011, ww, wh, as(glass, 'glass'), 0.002);
        if (o.shutters) for (const q of [-1, 1]) this.box(wx + q * (ww / 2 + 0.024), wy - wh / 2 - 0.004, deep + 0.004, 0.028, wh + 0.01, 0.01, `${o.shutters}/plank`);
      }
    });
  }
  /** A low wall round a flat roof, with a coping. */
  rim(x: number, y: number, z: number, w: number, d: number, h = 0.05, colour = TRIM): void {
    const t = 0.026;
    for (const q of [-1, 1]) { this.box(x, y, z + q * (d / 2 - t / 2), w, h, t, colour); this.box(x + q * (w / 2 - t / 2), y, z, t, h, d - t * 2, colour); }
  }
  /** Pale boards or stones up the four corners of a box. */
  corners(x: number, y: number, z: number, w: number, h: number, d: number, colour = TRIM, wide = 0.026): void {
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.box(x + p * (w / 2 - wide / 2 + 0.005), y, z + q * (d / 2 - wide / 2 + 0.005), wide, h, wide, colour);
  }
  around(x: number, y: number, z: number, w: number, h: number, d: number, cols: number, rows: number, o: Parameters<Shape['windows']>[9] = {}): void {
    const deep = Math.max(1, Math.round((cols * d) / w));
    for (const side of ['s', 'e', 'n', 'w'] as const) this.windows(side, x, y, z, w, h, d, side === 's' || side === 'n' ? cols : deep, rows, o);
  }
}
