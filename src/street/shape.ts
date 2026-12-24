/**
 * Street mode's modelling kit: small convex solids with one colour per face, gathered into plain arrays. No
 * three.js here, so the pictures in data/street-picture.mjs and the tests can use the same models.
 *
 * One unit is one map tile. x is east, y is up, z is south; every model stands on y = 0 and faces +z.
 * `out` points away from each solid at its corners: the soft edge line is the model drawn again, pushed that way.
 */
import { hash, seeded, type Rand } from '../painted/noise.ts';

export type Vec = [number, number, number];
export type Side = 's' | 'e' | 'n' | 'w' | 'up';
const TURN: Record<Exclude<Side, 'up'>, number> = { s: 0, e: 1, n: 2, w: 3 };

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Reads a colour and makes it brighter and richer; greys and whites keep their hue. */
const parse = (c: string): Vec => {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), hi = Math.max(...v), lo = Math.min(...v), l = (hi + lo) / 2, s = hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * l - 1));
  const l2 = l + (1 - l) * 0.13 * Math.min(1, l * 2.4), s2 = Math.min(0.92, s * 1.42), k = s ? (s2 * (1 - Math.abs(2 * l2 - 1))) / (hi - lo) : 0;
  return v.map((x) => Math.max(0, Math.min(1, l2 + (x - l) * k))) as Vec;
};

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
  position: number[] = []; normal: number[] = []; colour: number[] = []; out: number[] = [];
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
  private turn([x, y, z]: Vec): Vec { return [x * this.cos + z * this.sin, y, z * this.cos - x * this.sin]; }
  private place(p: Vec): Vec { const [x, y, z] = this.turn(p); return [x + this.x, y + this.y, z + this.z]; }

  /** A convex solid. Faces may be listed either way round. */
  solid(points: Vec[], faces: number[][], colour: string | ((face: number, normal: Vec) => string), ink = true, round: (face: number) => boolean = () => false): void {
    const mid: Vec = [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length) as Vec;
    const normals = faces.map((f) => {
      const n = unit(cross(sub(points[f[1]], points[f[0]]), sub(points[f[2]], points[f[0]])));
      const c = [0, 1, 2].map((i) => f.reduce((s, k) => s + points[k][i], 0) / f.length) as Vec, away = sub(c, mid);
      return ink && n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0 ? { n: [-n[0], -n[1], -n[2]] as Vec, flip: true } : { n, flip: false };
    });
    const outs = points.map((_, k): Vec => {
      const sum: Vec = [0, 0, 0];
      if (ink) faces.forEach((f, i) => { if (f.includes(k)) for (const a of [0, 1, 2]) sum[a] += normals[i].n[a]; });
      return ink ? unit(sum) : sum;
    });
    faces.forEach((f, i) => {
      const { n, flip } = normals[i], c = parse(typeof colour === 'string' ? colour : colour(i, n)), turned = this.turn(n);
      for (let k = 1; k < f.length - 1; k++) for (const v of flip ? [f[0], f[k + 1], f[k]] : [f[0], f[k], f[k + 1]]) {
        this.position.push(...this.place(points[v])); this.normal.push(...(round(i) ? this.turn(outs[v]) : turned)); this.colour.push(...c); this.out.push(...this.turn(outs[v]));
      }
    });
  }

  /** x and z are the middle, y the bottom. `top` is another colour for the upper face. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, colour: string, top = colour): void {
    const a = w / 2, b = d / 2;
    this.solid([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - a, y + h, z - b], [x + a, y + h, z - b], [x + a, y + h, z + b], [x - a, y + h, z + b]],
      [[7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], (i) => (i ? colour : top));
  }
  /** A roof with its ridge running east to west; `inset` above 0 slopes the ends in (a hipped roof). */
  gable(x: number, y: number, z: number, w: number, h: number, d: number, roof: string, end = roof, inset = 0): void {
    const a = w / 2, b = d / 2;
    this.solid([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - a + inset, y + h, z], [x + a - inset, y + h, z]],
      [[3, 2, 5, 4], [1, 0, 4, 5], [2, 1, 5], [0, 3, 4]], (i) => (i < 2 ? roof : end));
  }
  /** The same with the ridge running north to south. */
  gableNS(x: number, y: number, z: number, w: number, h: number, d: number, roof: string, end = roof, inset = 0): void {
    this.at(x, y, z, 1, () => this.gable(0, 0, 0, d, h, w, roof, end, inset));
  }
  /** Drum, cone or taper: `r0` at the bottom, `r1` at the top. */
  drum(x: number, y: number, z: number, r0: number, r1: number, h: number, colour: string, top = colour, sides = 10): void {
    const pts: Vec[] = [];
    for (const [r, up] of [[r0, 0], [Math.max(r1, 0.0004), h]]) for (let i = 0; i < sides; i++) { const a = ((i + 0.5) / sides) * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + up, z + Math.sin(a) * r]); }
    const faces = Array.from({ length: sides }, (_, i) => [i, (i + 1) % sides, ((i + 1) % sides) + sides, i + sides]);
    faces.push(Array.from({ length: sides }, (_, i) => i + sides));
    this.solid(pts, faces, (i) => (i === sides ? top : colour), true, (i) => sides > 6 && i !== sides);
  }
  /** A lumpy ball: leaves, bushes, boulders. Lit faces take the second colour. */
  blob(x: number, y: number, z: number, r: number, dark: string, light = dark, squash = 0.92, lumps = 0.1): void {
    const salt = Math.floor(this.r() * 1e6);
    const pts = BALL.v.map((p, i): Vec => { const k = r * (1 - lumps / 2 + hash(i, 3, salt) * lumps); return [x + p[0] * k, y + p[1] * k * squash, z + p[2] * k]; });
    const low = (f: number[]): boolean => f.every((k) => BALL.v[k][1] < -0.35);
    this.solid(pts, BALL.f.filter((f) => !low(f)), (_, n) => (n[1] > 0.12 ? light : dark), true, () => true);
  }
  /** A flat patch lying on a side of something. (x, y, z) is its middle; `lift` keeps it clear of the wall. */
  patch(side: Side, x: number, y: number, z: number, w: number, h: number, colour: string, lift = 0.004): void {
    const a = w / 2, b = h / 2;
    if (side === 'up') { this.solid([[x - a, y + lift, z + b], [x + a, y + lift, z + b], [x + a, y + lift, z - b], [x - a, y + lift, z - b]], [[0, 1, 2, 3]], colour, false); return; }
    this.at(x, y, z, TURN[side], () => this.solid([[-a, -b, lift], [a, -b, lift], [a, b, lift], [-a, b, lift]], [[0, 1, 2, 3]], colour, false));
  }
  /** Rows and columns of framed windows on one side of a box (the box's middle, bottom and size). */
  windows(side: Exclude<Side, 'up'>, x: number, y: number, z: number, w: number, h: number, d: number, cols: number, rows: number, o: { glass?: string; frame?: string; wide?: number; tall?: number; skip?: (c: number, r: number) => boolean } = {}): void {
    const across = side === 's' || side === 'n' ? w : d, deep = side === 's' || side === 'n' ? d : w;
    const cw = across / cols, ch = h / rows, ww = cw * (o.wide ?? 0.5), wh = ch * (o.tall ?? 0.55);
    this.at(x, y, z, TURN[side], () => {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (o.skip?.(c, r)) continue;
        const wx = (c + 0.5) * cw - across / 2, wy = (r + 0.52) * ch;
        this.patch('s', wx, wy, deep / 2, ww + 0.018, wh + 0.018, o.frame ?? '#fff6e2', 0.003);
        this.patch('s', wx, wy, deep / 2, ww, wh, o.glass ?? (this.r() < 0.22 ? '#9ad6ea' : '#4a96bc'), 0.006);
      }
    });
  }
  around(x: number, y: number, z: number, w: number, h: number, d: number, cols: number, rows: number, o: Parameters<Shape['windows']>[9] = {}): void {
    const deep = Math.max(1, Math.round((cols * d) / w));
    for (const side of ['s', 'e', 'n', 'w'] as const) this.windows(side, x, y, z, w, h, d, side === 's' || side === 'n' ? cols : deep, rows, o);
  }
}
