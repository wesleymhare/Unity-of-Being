/**
 * The 3D board's geometry (docs/TILES.md, "3D board"), worked out off the main thread by board3d-worker.ts.
 * Lengths are in hexes: x runs east from the date line (0..COLS), z south from the board's first row, y up.
 * The board is cut into blocks of 8 x 8 tiles. A block's ground is one smooth surface, so neighbouring tiles
 * blend and coasts wander; its "dressing" (borders, roads, rivers, trees, buildings) lies on that surface.
 */
import { COLS, ROWS } from './grid.ts';

export const BLOCK = 8;
export const STEP = Math.sqrt(3) / 2;
export const BLOCKS_X = COLS / BLOCK;
/** Ground samples per hex for each level of detail: far, middle, near, closest. */
export const SAMPLES = [4, 8, 14, 22];

/** What stands on a tile, packed into one number by packTown(). 0 is open country. */
export const TOWN = ['', 'city', 'harbour', 'market', 'holy', 'campus', 'industry', 'camp', 'theatre', 'homes', 'farms'] as const;
export const MANNERS = ['west', 'dry', 'india', 'east', 'africa', 'america'] as const;
export const packTown = (kind: number, size: number, age: number, manner: number, dir: number, lead: boolean): number =>
  kind | (size << 4) | (age << 7) | (manner << 10) | (dir << 13) | (lead ? 1 << 16 : 0);

export interface World {
  /** By hex: 0 sea, 1..5 land (board.ts BASE), 6 lake. */
  base: Uint8Array; feature: Uint8Array; relief: Uint8Array;
  /** Steps offshore, 1..4; 0 elsewhere. */
  depth: Uint8Array;
  rivers: { w: number; p: Float32Array }[];
}
/** What changes with the year, for one block's 64 tiles (row by row). */
export interface Dress {
  /** Border colour, -1 for none, and the edges it runs along (bit e: between corners e and e + 1). */
  colour: Int32Array; edges: Uint8Array; inner: Uint8Array;
  /** A colour laid over the whole tile (Resources lens), -1 for none. */
  wash: Int32Array;
  /** How thickly the land is farmed, 0..3. */
  farmed: Uint8Array;
  town: Int32Array;
  roads: Float32Array[]; roadAge: number;
}
export interface Ground { pos: Float32Array; nor: Float32Array; col: Uint8Array; idx: Uint32Array; seaPos: Float32Array; seaCol: Uint8Array; seaIdx: Uint32Array }
export interface Things { ribPos: Float32Array; ribCol: Uint8Array; ribIdx: Uint32Array; mats: Float32Array[]; cols: Float32Array[] }
/** Shapes the instances use, in the order of Things.mats. */
export const SHAPES = ['cone', 'blob', 'spire', 'box', 'gable', 'dome', 'drum'] as const;
const CONE = 0, BLOB = 1, SPIRE = 2, BOX = 3, GABLE = 4, DOME = 5, DRUM = 6;

// ---- Noise ------------------------------------------------------------------------------------------
const h2 = (x: number, y: number): number => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function vn(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b;
}
function fb(x: number, y: number, octaves = 3): number {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < octaves; i++) { s += a * vn(x, y); t += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; }
  return s / t;
}
function ridge(x: number, y: number): number {
  let s = 0, a = 0.55, t = 0;
  for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(2 * vn(x, y) - 1)); t += a; a *= 0.5; x = x * 2.1 + 5; y = y * 2.1 + 9; }
  return s / t;
}
const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);

// ---- The surface --------------------------------------------------------------------------------------
type RGB = [number, number, number];
const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [lin((n >> 16) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)]; };
const ofInt = (n: number): RGB => [lin((n >> 16) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GROUND: [RGB, RGB][] = [
  [rgb('#b3a55a'), rgb('#8f9148')], [rgb('#7d9a45'), rgb('#5f8238')], [rgb('#b3a55a'), rgb('#8f9148')],
  [rgb('#dcc08a'), rgb('#cba76c')], [rgb('#9a9a78'), rgb('#7f866a')], [rgb('#eef2f4'), rgb('#dde6ea')], [rgb('#7d9a45'), rgb('#5f8238')],
];
const FLOOR: RGB[] = [[0, 0, 0], rgb('#4d6b30'), rgb('#5b6b46'), rgb('#33552a'), rgb('#56683a')];
const ROCK = rgb('#7c7266'), ROCK2 = rgb('#a0917c'), SNOW = rgb('#f4f6f7'), SAND = rgb('#dcc896'), BED = rgb('#3f6d6b');
const SEA = [rgb('#58aeb0'), rgb('#3f93a3'), rgb('#2b7391'), rgb('#225f80'), rgb('#1d5273')];

// The tiles nearest a point: distance and hex, kept in place because this runs millions of times.
const nd = new Float64Array(9), nh = new Int32Array(9);
let nn = 0;
function near(x: number, z: number, reach: number): void {
  nn = 0;
  const R = Math.round(z / STEP);
  for (let r = R - 1; r <= R + 1; r++) {
    const off = 0.5 + 0.5 * (r & 1), c0 = Math.round(x - off), dz = z - r * STEP;
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      const dx = x - off - c, d = Math.sqrt(dx * dx + dz * dz);
      if (d >= reach) continue;
      nd[nn] = d; nh[nn++] = r < 0 || r >= ROWS ? -1 : r * COLS + (((c % COLS) + COLS) % COLS);
    }
  }
}
const isLand = (w: World, h: number): boolean => h >= 0 && w.base[h] > 0 && w.base[h] < 6;

/** How much of the land around a point is dry, 0..1; the shore runs where it is one half. */
function land(w: World, x: number, z: number): number {
  near(x, z, 1.45);
  let any = false, all = true;
  for (let i = 0; i < nn; i++) if (isLand(w, nh[i])) any = true; else all = false;
  if (all) return 1;
  if (!any) return 0;
  const wx = x + (fb(x * 2.3 + 9, z * 2.3) - 0.5) * 0.42 + (fb(x * 7, z * 7 + 4) - 0.5) * 0.13;
  const wz = z + (fb(x * 2.3, z * 2.3 + 31) - 0.5) * 0.42 + (fb(x * 7 + 8, z * 7) - 0.5) * 0.13;
  near(wx, wz, 0.98);
  let a = 0, b = 0;
  for (let i = 0; i < nn; i++) { const v = (1 - nd[i] / 0.98) ** 2; b += v; if (isLand(w, nh[i])) a += v; }
  return b ? a / b : 0;
}
export function height(w: World, x: number, z: number): number {
  const l = land(w, x, z);
  if (l < 0.5) return -0.16 * Math.min(1, (0.5 - l) * 5);
  near(x, z, 0.95);
  let m = 0, hill = 0, t = 0;
  for (let i = 0; i < nn; i++) {
    const v = (1 - nd[i] / 0.95) ** 1.6; t += v;
    if (!isLand(w, nh[i])) continue;
    if (w.relief[nh[i]] === 2) m += v; else if (w.relief[nh[i]] === 1) hill += v;
  }
  if (t) { m /= t; hill /= t; }
  let y = 0.05 + 0.025 * fb(x * 3, z * 3);
  if (hill > 0) y += hill * (0.03 + 0.27 * fb(x * 2.6 + 4, z * 2.6, 4) ** 1.5);
  if (m > 0) y += m ** 1.25 * (0.12 + 1.15 * ridge(x * 1.25, z * 1.25) ** 2.4);
  return Math.min(1, (l - 0.5) * 6) * y;
}

/** A block's heights on its sampling grid with one sample to spare all round, used for slopes and by the dressing. */
export interface Heights { n: number; m: number; x0: number; z0: number; h: Float32Array }
export const blockOrigin = (bx: number, bz: number): [number, number] => [bx * BLOCK, (bz * BLOCK - 0.5) * STEP];
export function heights(w: World, bx: number, bz: number, detail: number): Heights {
  const s = SAMPLES[detail], n = BLOCK * s, m = BLOCK * Math.max(2, Math.round(s * STEP)), [x0, z0] = blockOrigin(bx, bz);
  const h = new Float32Array((n + 3) * (m + 3));
  for (let j = -1; j <= m + 1; j++) for (let i = -1; i <= n + 1; i++) h[(j + 1) * (n + 3) + i + 1] = height(w, x0 + (i / n) * BLOCK, z0 + (j / m) * BLOCK * STEP);
  return { n, m, x0, z0, h };
}
/** Height of the drawn surface: between its samples inside the block, worked out afresh just outside. */
function surface(w: World, g: Heights): (x: number, z: number) => number {
  return (x, z) => {
    const u = ((x - g.x0) / BLOCK) * g.n + 1, v = ((z - g.z0) / (BLOCK * STEP)) * g.m + 1, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i > g.n + 1 || j > g.m + 1) return height(w, x, z);
    const k = j * (g.n + 3) + i, a = u - i, b = v - j, H = g.h;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + g.n + 3] * (1 - a) + H[k + g.n + 4] * a) * b;
  };
}

export function ground(w: World, g: Heights): Ground {
  const { n, m, x0, z0, h } = g, W = n + 3, count = (n + 1) * (m + 1), dx = BLOCK / n, dz = (BLOCK * STEP) / m;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Uint8Array(count * 4), idx: number[] = [];
  // Open sea has no bed worth drawing; anywhere near land the bed shows through the shallows.
  let coast = false;
  for (let i = 0; i < h.length && !coast; i++) coast = h[i] > -0.16;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const k = j * (n + 1) + i, a = (j + 1) * W + i + 1, y = h[a], x = x0 + i * dx, z = z0 + j * dz;
    pos[k * 3] = i * dx; pos[k * 3 + 1] = y; pos[k * 3 + 2] = j * dz;
    const gx = (h[a + 1] - h[a - 1]) / (2 * dx), gz = (h[a + W] - h[a - W]) / (2 * dz), len = Math.sqrt(gx * gx + gz * gz + 1);
    nor[k * 3] = -gx / len; nor[k * 3 + 1] = 1 / len; nor[k * 3 + 2] = -gz / len;
    const c = y < 0 ? mix(SAND, BED, Math.min(1, -y * 9)) : paint(w, x, z, y, Math.sqrt(gx * gx + gz * gz));
    // Stored as square roots: eight bits hold dark colours better that way, and the shader squares them again.
    for (let q = 0; q < 3; q++) col[k * 4 + q] = Math.round(Math.sqrt(clamp(c[q])) * 255);
    col[k * 4 + 3] = 255;
    if (coast && i < n && j < m) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
  }
  // The water's surface, coarser, clear over the shallows and deep blue out at sea.
  const s = 3, sn = BLOCK * s, sm = BLOCK * s, seaPos = new Float32Array((sn + 1) * (sm + 1) * 3), seaCol = new Uint8Array((sn + 1) * (sm + 1) * 4), dry = new Uint8Array((sn + 1) * (sm + 1)), seaIdx: number[] = [];
  for (let j = 0; j <= sm; j++) for (let i = 0; i <= sn; i++) {
    const k = j * (sn + 1) + i, x = x0 + i / s, z = z0 + (j / sm) * BLOCK * STEP;
    seaPos[k * 3] = i / s; seaPos[k * 3 + 1] = -0.012; seaPos[k * 3 + 2] = (j / sm) * BLOCK * STEP;
    near(x, z, 1.2);
    let d = 0, t = 0, wet = false;
    for (let q = 0; q < nn; q++) { const v = (1 - nd[q] / 1.2) ** 2; t += v; const hx = nh[q]; if (isLand(w, hx)) continue; wet = true; d += v * (hx >= 0 && w.base[hx] === 6 ? 1 : hx >= 0 && w.depth[hx] ? w.depth[hx] : 5); }
    d = t ? d / t : 5;
    dry[k] = wet ? 0 : 1;
    const f = clamp(d - 0.4, 0, 4), lo = Math.min(3, Math.floor(f)), c = mix(SEA[lo], SEA[lo + 1], f - lo), shade = 0.94 + 0.12 * fb(x * 0.8, z * 0.8);
    for (let q = 0; q < 3; q++) seaCol[k * 4 + q] = Math.round(Math.sqrt(clamp(c[q] * shade)) * 255);
    seaCol[k * 4 + 3] = Math.round(255 * clamp(0.5 + d * 0.32));
  }
  for (let j = 0; j < sm; j++) for (let i = 0; i < sn; i++) { const k = j * (sn + 1) + i; if (!(dry[k] && dry[k + 1] && dry[k + sn + 1] && dry[k + sn + 2])) seaIdx.push(k, k + sn + 1, k + 1, k + 1, k + sn + 1, k + sn + 2); }
  return { pos, nor, col, idx: new Uint32Array(idx), seaPos, seaCol, seaIdx: new Uint32Array(seaIdx) };
}
function paint(w: World, x: number, z: number, y: number, slope: number): RGB {
  near(x + (fb(x * 3, z * 3) - 0.5) * 0.5, z + (fb(x * 3 + 5, z * 3 + 8) - 0.5) * 0.5, 1.2);
  let R = 0, G = 0, B = 0, t = 0, mt = 0, cold = 0;
  const patch = fb(x * 5, z * 5);
  for (let i = 0; i < nn; i++) {
    const h = nh[i];
    if (!isLand(w, h)) continue;
    const v = Math.max(0, 1 - nd[i] / 0.8) ** 2 + 1e-5, pair = GROUND[w.base[h]], f = w.feature[h];
    let c = mix(pair[0], pair[1], patch);
    if (f) c = mix(c, FLOOR[f], 0.62);
    if (w.relief[h] === 2) mt += v;
    if (w.base[h] >= 4) cold += v;
    R += c[0] * v; G += c[1] * v; B += c[2] * v; t += v;
  }
  let c: RGB = t ? [R / t, G / t, B / t] : SAND;
  mt = t ? mt / t : 0; cold = t ? cold / t : 0;
  c = mix(c, mix(ROCK, ROCK2, fb(x * 9, z * 9)), clamp((slope - 0.42) * 2.4) * (0.35 + 0.65 * Math.min(1, mt * 1.6)));
  const line = 0.7 - 0.38 * cold, high = y + 0.16 * (fb(x * 8, z * 8) - 0.5);
  if (high > line) c = mix(c, SNOW, clamp((high - line) * 6) * (slope < 1.9 ? 1 : 0.45));
  if (y < 0.035) c = mix(c, SAND, clamp((0.035 - y) * 24));
  const k = 0.86 + 0.28 * fb(x * 22, z * 22, 2);
  return [c[0] * k, c[1] * k, c[2] * k];
}

// ---- Dressing -------------------------------------------------------------------------------------------
const CX: number[] = [], CZ: number[] = [];
for (let k = 0; k < 7; k++) { const a = ((60 * k - 30) * Math.PI) / 180; CX.push(Math.cos(a) / Math.sqrt(3)); CZ.push(Math.sin(a) / Math.sqrt(3)); }

export function dress(w: World, g: Heights, bx: number, bz: number, detail: number, d: Dress): Things {
  const at = surface(w, g), pos: number[] = [], col: number[] = [], idx: number[] = [];
  const point = (x: number, z: number, lift: number, c: RGB, a: number): number => {
    pos.push(x - g.x0, Math.max(0, at(x, z)) + lift, z - g.z0);
    col.push(Math.sqrt(c[0]) * 255, Math.sqrt(c[1]) * 255, Math.sqrt(c[2]) * 255, a * 255);
    return pos.length / 3 - 1;
  };
  /** A strip between two lines of the same length, laid on the ground. */
  const strip = (a: number[], b: number[], lift: number, c: RGB, alphaA: number, alphaB: number, parts: number): void => {
    let p = -1, q = -1;
    for (let i = 0; i <= parts; i++) {
      const t = i / parts, u = point(a[0] + (a[2] - a[0]) * t, a[1] + (a[3] - a[1]) * t, lift, c, alphaA), v = point(b[0] + (b[2] - b[0]) * t, b[1] + (b[3] - b[1]) * t, lift, c, alphaB);
      if (i) idx.push(p, q, u, u, q, v);
      p = u; q = v;
    }
  };
  /** A line of even width through many points; only the pieces centred in this block are drawn here. */
  const line = (p: ArrayLike<number>, width: number, lift: number, c: RGB, a: number, dryOnly: boolean): void => {
    const pts: number[] = [], most = detail > 1 ? 0.1 : 0.25;
    const x1 = g.x0 + BLOCK, z1 = g.z0 + BLOCK * STEP;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const n = Math.max(1, Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / most));
      for (let k = 0; k < n; k++) pts.push(p[i] + ((p[i + 2] - p[i]) * k) / n, p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n);
    }
    pts.push(p[p.length - 2], p[p.length - 1]);
    if (dryOnly) for (let i = 0; i < pts.length; i += 2) { const x = pts[i], z = pts[i + 1]; pts[i] += (vn(x * 5, z * 5) - 0.5) * 0.12; pts[i + 1] += (vn(x * 5 + 40, z * 5) - 0.5) * 0.12; }
    const inside = (x: number, z: number): boolean => x >= g.x0 && x < x1 && z >= g.z0 && z < z1;
    let last = -1, lu = 0, lv = 0;
    const side = (i: number): [number, number] => {
      const s = Math.max(0, i - 2), e = Math.min(pts.length - 2, i + 2), dx = pts[e] - pts[s], dz = pts[e + 1] - pts[s + 1], L = Math.hypot(dx, dz) || 1, x = pts[i], z = pts[i + 1], o = width / 2;
      return [point(x - (dz / L) * o, z + (dx / L) * o, lift, c, a), point(x + (dz / L) * o, z - (dx / L) * o, lift, c, a)];
    };
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const mx = (pts[i] + pts[i + 2]) / 2, mz = (pts[i + 1] + pts[i + 3]) / 2;
      if (!inside(mx, mz) || (dryOnly && at(mx, mz) < 0.004)) continue;
      if (last !== i) [lu, lv] = side(i);
      const [u, v] = side(i + 2);
      idx.push(lu, lv, u, u, lv, v);
      lu = u; lv = v; last = i + 2;
    }
  };

  const mats: number[][] = SHAPES.map(() => []), cols: number[][] = SHAPES.map(() => []);
  const put = (shape: number, x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, c: RGB, k = 1): void => {
    const s = Math.sin(r), o = Math.cos(r);
    mats[shape].push(o * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, o * sz, 0, x - g.x0, y, z - g.z0, 1);
    cols[shape].push(c[0] * k, c[1] * k, c[2] * k);
  };

  const parts = detail > 1 ? 6 : detail === 1 ? 3 : 2, gridInk = rgb('#1f1d12'), pale = rgb('#faf4de');
  for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
    const row = bz * BLOCK + j, c = bx * BLOCK + i;
    if (row >= ROWS) continue;
    const h = row * COLS + c, k = j * BLOCK + i;
    if (!isLand(w, h)) continue;
    const x = c + 0.5 + 0.5 * (row & 1), z = row * STEP;
    if (d.wash[k] >= 0) {
      const tint = ofInt(d.wash[k]);
      for (let e = 0; e < 6; e++) strip([x + CX[e] * 0.9, z + CZ[e] * 0.9, x + CX[e + 1] * 0.9, z + CZ[e + 1] * 0.9], [x + CX[e] * 0.3, z + CZ[e] * 0.3, x + CX[e + 1] * 0.3, z + CZ[e + 1] * 0.3], 0.012, tint, 0.85, 0.12, parts);
    }
    // Trodden earth, then paving, under a town.
    const town = d.town[k], kindHere = town & 15;
    if (town && kindHere !== 10 && kindHere !== 5) {
      const modern = ((town >> 7) & 7) >= 4, full = kindHere === 1 ? 0.5 + 0.08 * ((town >> 4) & 7) : kindHere === 9 ? [0.25, 0.5, 0.75][Math.min(2, (town >> 4) & 7)] : 0.7;
      for (let e = 0; e < 6; e++) strip([x + CX[e] * 0.98, z + CZ[e] * 0.98, x + CX[e + 1] * 0.98, z + CZ[e + 1] * 0.98], [x + CX[e] * 0.62, z + CZ[e] * 0.62, x + CX[e + 1] * 0.62, z + CZ[e + 1] * 0.62], 0.005, modern ? PAVED : TROD, 0, full, parts);
      for (let e = 0; e < 6; e++) strip([x + CX[e] * 0.62, z + CZ[e] * 0.62, x + CX[e + 1] * 0.62, z + CZ[e + 1] * 0.62], [x, z, x, z], 0.005, modern ? PAVED : TROD, full, full, parts);
    }
    // Grid: each edge once, by the tile west or north of it, and always along a shore.
    for (let e = 0; e < 6; e++) {
      if (e > 2 && isLand(w, beside(h, e))) continue;
      const o = 0.007 + (2 - Math.min(2, detail)) * 0.004;
      strip([x + CX[e] * (1 + o), z + CZ[e] * (1 + o), x + CX[e + 1] * (1 + o), z + CZ[e + 1] * (1 + o)], [x + CX[e] * (1 - o), z + CZ[e] * (1 - o), x + CX[e + 1] * (1 - o), z + CZ[e + 1] * (1 - o)], 0.01, gridInk, 0.36, 0.36, parts);
    }
    for (let e = 0; e < 6; e++) if (d.inner[k] & (1 << e)) for (let q = 0; q < 4; q++) {
      const a = (q + 0.2) / 4, b = (q + 0.75) / 4, X = (t: number, s: number): number => x + (CX[e] + (CX[e + 1] - CX[e]) * t) * s, Z = (t: number, s: number): number => z + (CZ[e] + (CZ[e + 1] - CZ[e]) * t) * s;
      strip([X(a, 1.02), Z(a, 1.02), X(b, 1.02), Z(b, 1.02)], [X(a, 0.98), Z(a, 0.98), X(b, 0.98), Z(b, 0.98)], 0.02, pale, 0.85, 0.85, 2);
    }
    if (d.edges[k] && d.colour[k] >= 0) {
      const own = ofInt(d.colour[k]), mask = d.edges[k];
      // A point `inset` inside the border at corner q of edge e; it meets the next tile's along the shared edge.
      const inner = (e: number, first: boolean, inset: number): [number, number] => {
        const q = first ? e : e + 1, other = first ? (e + 5) % 6 : (e + 1) % 6;
        if (mask & (1 << other)) return [x + CX[q] * (1 - inset * 2), z + CZ[q] * (1 - inset * 2)];
        const far = first ? (e + 5) % 6 : (e + 2) % 6, near6 = q % 6, L = inset / STEP, side = 1 / Math.sqrt(3);
        return [x + CX[near6] + (CX[far] - CX[near6]) * (L / side), z + CZ[near6] + (CZ[far] - CZ[near6]) * (L / side)];
      };
      const band = (e: number, a: number, b: number, lift: number, tone: RGB, alphaA: number, alphaB: number): void => {
        const p = inner(e, true, a), q = inner(e, false, a), r = inner(e, true, b), s = inner(e, false, b);
        strip([p[0], p[1], q[0], q[1]], [r[0], r[1], s[0], s[1]], lift, tone, alphaA, alphaB, parts);
      };
      const line2 = detail === 0 ? 0.11 : 0.075;
      for (let e = 0; e < 6; e++) if (mask & (1 << e)) { band(e, line2, 0.32, 0.016, own, 0.5, 0); band(e, 0.012, line2, 0.024, own, 1, 1); band(e, line2, line2 + 0.014, 0.026, mix(own, [1, 1, 1], 0.6), 0.75, 0.75); }
    }
  }
  const water = rgb('#3f8c9c'), bank = rgb('#5f6b3c');
  for (const r of riversOf(w, bx, bz)) { line(r.p, r.w * 1.7, 0.006, bank, 0.4, true); line(r.p, r.w, 0.011, water, 1, true); }
  const track = d.roadAge >= 4 ? rgb('#8d8a84') : rgb('#cdb588'), verge = rgb('#5b4a2a');
  for (const p of d.roads) { line(p, 0.062, 0.013, verge, 0.35, false); line(p, 0.036, 0.018, track, 1, false); }

  for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
    const row = bz * BLOCK + j, c = bx * BLOCK + i;
    if (row >= ROWS) continue;
    const h = row * COLS + c, k = j * BLOCK + i;
    if (!isLand(w, h)) continue;
    const x = c + 0.5 + 0.5 * (row & 1), z = row * STEP, town = d.town[k];
    if (town) build(town, h, x, z, detail, at, put);
    const kind = town & 15;
    if (!town || kind === 10) plant(w, h, x, z, detail, kind === 10 ? 3 : d.farmed[k], (town >> 10) & 7, at, put);
  }
  return { ribPos: new Float32Array(pos), ribCol: new Uint8Array(col), ribIdx: new Uint32Array(idx), mats: mats.map((m) => new Float32Array(m)), cols: cols.map((m) => new Float32Array(m)) };
}
/** The neighbour across edge e (0 east, then clockwise on screen), or -1. */
export function beside(h: number, e: number): number {
  const row = Math.floor(h / COLS), col = h % COLS, odd = row & 1, r = row + (e === 1 || e === 2 ? 1 : e === 4 || e === 5 ? -1 : 0);
  const c = e === 0 ? col + 1 : e === 3 ? col - 1 : e === 1 || e === 5 ? col + odd : col + odd - 1;
  return r < 0 || r >= ROWS ? -1 : r * COLS + ((c + COLS) % COLS);
}
let bucketed: World['rivers'] | null = null;
const buckets = new Map<number, World['rivers']>();
function riversOf(w: World, bx: number, bz: number): World['rivers'] {
  if (bucketed !== w.rivers) {
    bucketed = w.rivers; buckets.clear();
    for (const r of w.rivers) {
      const seen = new Set<number>();
      for (let i = 0; i < r.p.length; i += 2) for (const [ox, oz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) seen.add(Math.floor((r.p[i + 1] + oz) / STEP / BLOCK + 0.5 / BLOCK) * BLOCKS_X + Math.floor((r.p[i] + ox) / BLOCK));
      for (const key of seen) { const l = buckets.get(key) ?? []; l.push(r); buckets.set(key, l); }
    }
  }
  return buckets.get(bz * BLOCKS_X + bx) ?? [];
}

type Put = (shape: number, x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, c: RGB, k?: number) => void;
type At = (x: number, z: number) => number;
const PINE = rgb('#4c7042'), LEAF = rgb('#668c44'), DRYLEAF = rgb('#849248'), JUNGLE = rgb('#3a7539'), REED = rgb('#7b8a4a'), CYPRESS = rgb('#41603a'), PALM = rgb('#5f8a3e'), SCRUB = rgb('#8a8450'), STONE = rgb('#8f8272');
const CROPS = ['#c9ae55', '#a9a24c', '#8b9a47', '#b98f4b', '#d3be72'].map(rgb), PADDY = ['#7ea65a', '#5f9a62', '#8fb56a', '#6f9f7c', '#a9b862'].map(rgb);

/** Trees, scrub, stones and fields on open country. */
function plant(w: World, h: number, x: number, z: number, detail: number, farmed: number, manner: number, at: At, put: Put): void {
  const base = w.base[h], f = w.feature[h], relief = w.relief[h], R = (n: number): number => h2(h * 31 + n * 977, n * 13 + h);
  if (base === 5) return;
  const dense = f === 1 || f === 2 || f === 3, full = f === 3 ? 74 : dense ? 60 : f === 4 ? 30 : relief === 2 ? 22 : base === 3 ? 6 : relief === 1 ? 13 : 8;
  const share = [0.2, 0.45, 1, 1][detail], n = Math.ceil((farmed > 1 && dense ? full * 0.62 : full) * share), big = [1.75, 1.35, 1, 1][detail];
  for (let i = 0; i < n; i++) {
    const a = R(i * 4 + 1) * 6.283, r = Math.sqrt(R(i * 4 + 2)) * 0.52, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = at(px, pz);
    if (y < 0.03 || y > (f === 2 ? 0.42 : 0.52)) continue;
    const s = big * (0.72 + 0.6 * R(i * 4 + 3)), k = 0.78 + 0.44 * R(i * 4 + 4);
    if (base === 3 && !dense) { if (i % 3 === 0) put(BLOB, px, y - 0.012, pz, a, s * 0.45, s * 0.3, s * 0.45, STONE, k); else put(BLOB, px, y - 0.01, pz, a, s * 0.32, s * 0.32, s * 0.32, SCRUB, k); }
    else if (f === 4) put(BLOB, px, y - 0.008, pz, a, s * 0.36, s * 0.55, s * 0.36, REED, k);
    else if (f === 3) { put(BLOB, px, y, pz, a, s * 1.15, s * (0.95 + 0.5 * R(i + 900)), s * 1.15, i % 6 === 0 ? PALM : JUNGLE, k); }
    else if (f === 2 || base === 4 || relief === 2 || y > 0.24) put(CONE, px, y - 0.005, pz, a, s, s * (0.9 + 0.4 * R(i + 900)), s, PINE, k);
    else if (base === 2 && !dense && i % 3 === 0) put(SPIRE, px, y - 0.005, pz, a, s, s, s, CYPRESS, k);
    else put(BLOB, px, y - 0.005, pz, a, s * (dense ? 1 : 0.85), s * (dense ? 1.05 : 0.85), s * (dense ? 1 : 0.85), base === 2 ? DRYLEAF : LEAF, k);
  }
  if (!farmed || f === 3 || f === 4 || relief === 2 || base >= 4 || (f && farmed < 3) || (base === 3 && farmed < 2)) return;
  const sets = detail === 0 ? 1 : farmed, wet = manner === 3 || manner === 2, crops = wet ? PADDY : CROPS;
  for (let q = 0; q < sets; q++) {
    const turn = R(700 + q) * 3, off = q * 2.1 + R(710) * 6.283, cx = x + (sets > 1 ? 0.24 * Math.cos(off) : 0), cz = z + (sets > 1 ? 0.24 * Math.sin(off) : 0), C = Math.cos(turn), S = Math.sin(turn);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      if (R(720 + q * 9 + i * 3 + j) < 0.15) continue;
      const u = i * 0.12, v = j * 0.15, px = cx + u * C - v * S, pz = cz + u * S + v * C, y = at(px, pz);
      if (y < 0.04 || y > 0.2) continue;
      put(BOX, px, y + 0.001, pz, -turn, 0.108, 0.02, 0.135, crops[Math.floor(R(740 + q * 9 + i * 3 + j) * 5)]);
    }
  }
}

// ---- Towns ------------------------------------------------------------------------------------------------
interface Style { walls: RGB[]; roofs: RGB[]; flat: boolean; round: boolean }
const set = (...c: string[]): RGB[] => c.map(rgb);
const STYLES: Style[] = [
  { walls: set('#e6d8b8', '#d9c39a', '#cbb089', '#efe5cd'), roofs: set('#cc7450', '#c2673f', '#d68a62', '#b05a3c'), flat: false, round: false },
  { walls: set('#e2cda0', '#d6bb88', '#efe0bf', '#c9a974'), roofs: set('#d9c191', '#cdb07c', '#e6d3a8', '#bf9f6b'), flat: true, round: false },
  { walls: set('#e5c795', '#d9a877', '#efdcb8', '#c98d63'), roofs: set('#c07a52', '#a9613f', '#d5a878', '#8f5638'), flat: true, round: false },
  { walls: set('#ece4d2', '#d8c8a8', '#b98d68', '#e8dcc2'), roofs: set('#4d5458', '#5d6466', '#3f474c', '#6b5a4a'), flat: false, round: false },
  { walls: set('#c79a68', '#b5824f', '#d8b07c', '#a87546'), roofs: set('#b99a55', '#a5884a', '#c9ab66', '#8f7540'), flat: false, round: true },
  { walls: set('#e4dcc6', '#d2c4a4', '#c9b48c', '#efe8d6'), roofs: set('#d8cba8', '#c4b288', '#b69f74', '#a5583c'), flat: true, round: false },
];
const FLATS = set('#b9b4a9', '#a49f96', '#c9c3b6', '#938f88');
const BRICK = set('#a8674c', '#96583f', '#b98a68', '#8d6a58'), SLATE = set('#5d5f63', '#6d6660', '#7a5145', '#50555a');
const BLOCKS = set('#d6d1c6', '#c2bfb8', '#b7a99a', '#dcd8d0'), GLASS = set('#7f9db0', '#93aebc', '#6b8798', '#a9b9c0', '#c9cdca');
const PAVED = rgb('#a09e98'), TROD = rgb('#b59f78');
const WHITE = rgb('#f2ece0'), GOLD = rgb('#c9a24a'), WOOD = rgb('#7a5637'), QUAY = rgb('#a89a80'), WALL = rgb('#c4b08a'), GRASS = rgb('#7f9c55'), TENT = rgb('#e8dcc0'), SAIL = rgb('#f1ead9'), SMOKE = rgb('#6a5a50');

function build(town: number, h: number, x: number, z: number, detail: number, at: At, put: Put): void {
  const kind = town & 15, size = (town >> 4) & 7, age = (town >> 7) & 7, manner = (town >> 10) & 7, dir = (town >> 13) & 7, lead = !!(town & (1 << 16));
  const st = STYLES[manner], R = (n: number): number => h2(h * 131 + n * 577, n * 29 + h), share = [0.3, 0.6, 1, 1][detail], big = [1.6, 1.2, 1, 1][detail];
  const taken: number[] = [], turn = R(1) * 1.57;
  const free = (px: number, pz: number, gap: number): boolean => { for (let i = 0; i < taken.length; i += 3) if (Math.hypot(taken[i] - px, taken[i + 1] - pz) < (taken[i + 2] + gap) / 2) return false; return true; };
  const hold = (px: number, pz: number, gap: number): void => { taken.push(px, pz, gap); };
  /** One building: walls and the roof its people build; tall blocks from the 20th century on. */
  const house = (px: number, pz: number, wide: number, deep: number, tall: number, r: number, n: number): void => {
    const y = at(px, pz);
    if (y < 0.03) return;
    const pick = Math.floor(R(n + 5000) * 4);
    if (st.round && age < 5) { put(DRUM, px, y - 0.01, pz, r, wide * 0.5, tall * 0.6 + 0.01, wide * 0.5, st.walls[pick]); put(CONE, px, y + tall * 0.6 - 0.008, pz, r, wide * 17, tall * 5, wide * 17, st.roofs[pick]); return; }
    const flat = st.flat || (age >= 5 && tall > 0.075), walls = age === 4 && manner !== 3 && manner !== 1 ? BRICK : age >= 5 ? BLOCKS : st.walls, roofs = age >= 5 && flat ? FLATS : age === 4 && manner !== 1 ? SLATE : st.roofs;
    put(BOX, px, y + tall / 2 - 0.01, pz, r, wide, tall + 0.02, deep, walls[pick], 0.92 + 0.16 * R(n + 5100));
    if (flat) { if (detail > 1) put(BOX, px, y + tall + 0.002, pz, r, wide * 0.72, 0.008, deep * 0.72, roofs[pick]); }
    else put(GABLE, px, y + tall, pz, r, wide * 1.14, manner === 3 ? 0.03 : 0.028, deep * (manner === 3 ? 1.2 : 1.1), roofs[pick]);
  };
  const tower = (px: number, pz: number, tall: number, n: number): void => {
    const y = at(px, pz);
    if (y < 0.03) return;
    const c = GLASS[Math.floor(R(n + 6000) * 5)], wide = 0.034 + 0.018 * R(n + 6100);
    put(BOX, px, y + tall / 2 - 0.01, pz, turn, wide, tall, wide * (0.8 + 0.5 * R(n + 6200)), c);
    if (R(n + 6300) > 0.45) put(BOX, px, y + tall, pz, turn, wide * 0.6, tall * 0.18, wide * 0.6, c, 1.12);
    if (tall > 0.34) put(SPIRE, px, y + tall * 1.06, pz, 0, 0.25, 0.7, 0.25, WHITE);
  };
  const scatter = (count: number, spread: number, tall: number, seed: number, gap = 0.046): void => {
    const want = Math.max(3, Math.round(count * share)), g = gap * big;
    for (let i = 0, made = 0; i < want * 4 && made < want; i++) {
      const a = R(seed + i * 5) * 6.283, d = Math.sqrt(R(seed + i * 5 + 1)) * spread;
      // Streets: houses keep to a turned grid, loosely.
      let u = Math.cos(a) * d, v = Math.sin(a) * d;
      const grid = g * 1.12; u = (Math.round(u / grid) + (R(seed + i * 5 + 2) - 0.5) * 0.3) * grid; v = (Math.round(v / grid) + (R(seed + i * 5 + 3) - 0.5) * 0.3) * grid;
      const px = x + u * Math.cos(turn) - v * Math.sin(turn), pz = z + u * Math.sin(turn) + v * Math.cos(turn);
      if (Math.hypot(u, v) > 0.47 || !free(px, pz, g)) continue;
      hold(px, pz, g); made++;
      house(px, pz, big * (0.034 + 0.016 * R(seed + i + 300)), big * (0.04 + 0.018 * R(seed + i + 400)), big * tall * (0.7 + 0.7 * R(seed + i + 500)) * (1.25 - d), -turn + (R(seed + i + 600) > 0.5 ? 1.5708 : 0), seed + i);
    }
  };
  const temple = (px: number, pz: number, s: number): void => {
    const y = at(px, pz);
    if (y < 0.03) return;
    if (manner === 1) { put(BOX, px, y + 0.05 * s, pz, turn, 0.12 * s, 0.1 * s, 0.12 * s, st.walls[2]); put(DOME, px, y + 0.095 * s, pz, 0, 0.055 * s, 0.065 * s, 0.055 * s, age > 1 ? rgb('#5fa3a0') : st.walls[0]); for (const q of [-1, 1]) if (age > 1) { put(DRUM, px + q * 0.085 * s, y, pz + 0.05 * s, 0, 0.012 * s, 0.24 * s, 0.012 * s, WHITE); put(CONE, px + q * 0.085 * s, y + 0.24 * s, pz + 0.05 * s, 0, 0.4 * s, 0.3 * s, 0.4 * s, GOLD); } }
    else if (manner === 2) { put(BOX, px, y + 0.03 * s, pz, turn, 0.17 * s, 0.06 * s, 0.13 * s, st.walls[0]); for (let q = 0; q < 4; q++) put(BOX, px, y + (0.08 + q * 0.045) * s, pz, turn, (0.095 - q * 0.02) * s, 0.05 * s, (0.095 - q * 0.02) * s, st.walls[(q + 1) % 4]); put(DOME, px, y + 0.235 * s, pz, 0, 0.02 * s, 0.03 * s, 0.02 * s, GOLD); }
    else if (manner === 3) for (let q = 0; q < 4; q++) { put(BOX, px, y + (0.03 + q * 0.062) * s, pz, turn, (0.095 - q * 0.015) * s, 0.055 * s, (0.095 - q * 0.015) * s, rgb('#a8503a')); put(GABLE, px, y + (0.055 + q * 0.062) * s, pz, turn, (0.15 - q * 0.02) * s, 0.022 * s, (0.15 - q * 0.02) * s, st.roofs[0]); }
    else if (manner === 5) for (let q = 0; q < 5; q++) put(BOX, px, y + (0.02 + q * 0.036) * s, pz, turn, (0.2 - q * 0.036) * s, 0.04 * s, (0.2 - q * 0.036) * s, st.walls[q % 4]);
    else if (manner === 4) { put(DRUM, px, y, pz, 0, 0.06 * s, 0.1 * s, 0.06 * s, st.walls[1]); put(CONE, px, y + 0.09 * s, pz, 0, 2 * s, 0.8 * s, 2 * s, st.roofs[1]); }
    else if (age < 2) { put(BOX, px, y + 0.012, pz, turn, 0.2 * s, 0.03, 0.13 * s, WHITE); put(BOX, px, y + 0.055 * s, pz, turn, 0.15 * s, 0.07 * s, 0.085 * s, WHITE, 0.96); put(GABLE, px, y + 0.09 * s, pz, turn + 1.5708, 0.1 * s, 0.035 * s, 0.17 * s, st.roofs[0]); }
    else { put(BOX, px, y + 0.045 * s, pz, turn, 0.07 * s, 0.1 * s, 0.17 * s, st.walls[3]); put(GABLE, px, y + 0.095 * s, pz, turn, 0.08 * s, 0.05 * s, 0.175 * s, st.roofs[1]); const tx = px - Math.sin(turn) * 0.1 * s, tz = pz - Math.cos(turn) * 0.1 * s; put(BOX, tx, y + 0.09 * s, tz, turn, 0.042 * s, 0.2 * s, 0.042 * s, st.walls[0]); put(CONE, tx, y + 0.185 * s, tz, turn, 0.75 * s, 0.75 * s, 0.75 * s, SLATE[0]); }
  };
  const wallRing = (radius: number): void => {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, px = x + Math.cos(a) * radius, pz = z + Math.sin(a) * radius, y = at(px, pz);
      if (y < 0.03) continue;
      if (i % 11 !== 3) put(BOX, px, y + 0.02, pz, -a, 0.018, 0.055, (6.4 * radius) / n, manner === 3 ? QUAY : WALL);
      if (i % 4 === 0) put(BOX, px, y + 0.032, pz, -a, 0.036, 0.085, 0.036, manner === 3 ? QUAY : WALL, 1.05);
    }
  };

  if (kind === 1) {
    const spread = 0.2 + size * 0.062;
    if (age >= 5 && size >= 2) for (let i = 0; i < Math.round((size - 1) * 9 * share); i++) { const a = R(i + 40) * 6.283, r = Math.sqrt(R(i + 80)) * 0.2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz, 0.055)) { hold(px, pz, 0.055); tower(px, pz, (0.14 + 0.1 * size * R(i + 120)) * (1.35 - r * 3) * (age === 6 ? 1.15 : 0.85), i); } }
    if ((lead || size >= 2) && age < 5) { temple(x, z, lead ? 1.15 : 0.9); hold(x, z, 0.3); }
    if (age > 0 && age < 4 && (size >= 2 || lead) && manner !== 4 && manner !== 5) wallRing(Math.min(0.45, spread + 0.035));
    scatter(20 + size * 24, spread, age >= 5 ? 0.075 : age === 4 ? 0.066 : 0.05, 1000);
  } else if (kind === 10) return;
  else if (kind === 9) scatter(age >= 5 ? [18, 44, 74][Math.min(2, size)] : [12, 26, 46][Math.min(2, size)], 0.46, age >= 5 && size > 1 ? 0.085 : 0.045, 1000, size > 1 ? 0.05 : 0.066);
  else if (kind === 2) {
    // A harbour: quays and ships on the side the sea is on (edge order: grid.ts neighbours()).
    const a = [0, 180, -60, -120, 60, 120][dir] * (Math.PI / 180), C = Math.cos(a), S = Math.sin(a);
    for (const q of [-0.2, 0, 0.2]) { const px = x + C * 0.44 - S * q, pz = z + S * 0.44 + C * q; put(BOX, px, 0.012, pz, -a, 0.24, 0.05, 0.03, QUAY); const sx = x + C * 0.56 - S * (q + 0.08), sz = z + S * 0.56 + C * (q + 0.08), steel = age >= 4;
      put(BOX, sx, 0.012, sz, -a, 0.12, 0.034, 0.036, steel ? SLATE[0] : WOOD); if (steel) put(BOX, sx - C * 0.03, 0.045, sz - S * 0.03, -a, 0.035, 0.04, 0.028, WHITE); else put(SPIRE, sx, 0.02, sz, 0, 2.2, 1.1, 0.5, SAIL); }
    hold(x + C * 0.3, z + S * 0.3, 0.3); scatter(24, 0.36, age >= 4 ? 0.07 : 0.045, 1000);
  } else if (kind === 3) { const y = at(x, z); if (y > 0.03) { put(BOX, x, y + 0.004, z, turn, 0.24, 0.014, 0.24, QUAY, 1.15); for (let i = 0; i < 9; i++) put(BOX, x + (i % 3 - 1) * 0.06, y + 0.022, z + (Math.floor(i / 3) - 1) * 0.06, turn, 0.034, 0.026, 0.034, set('#b5463c', '#d8a441', '#4f7f8f')[i % 3]); } hold(x, z, 0.32); scatter(age >= 5 ? 54 : 34, 0.45, age >= 5 ? 0.12 : 0.055, 1000); }
  else if (kind === 4) { temple(x, z, 1.5); hold(x, z, 0.4); scatter(20, 0.45, 0.045, 1000); }
  else if (kind === 5) { const y = at(x, z); if (y > 0.03) { put(BOX, x, y + 0.002, z, turn, 0.26, 0.014, 0.26, GRASS); for (const q of [0, 1, 2, 3]) { const a = turn + q * 1.5708, px = x + Math.cos(a) * 0.12, pz = z - Math.sin(a) * 0.12; put(BOX, px, y + 0.035, pz, a, 0.05, 0.08, 0.26, st.walls[3]); put(GABLE, px, y + 0.075, pz, a, 0.056, 0.03, 0.27, age >= 5 ? BLOCKS[1] : st.roofs[2]); } } hold(x, z, 0.4); scatter(16, 0.45, 0.045, 1000); }
  else if (kind === 6) {
    for (let i = 0; i < 5; i++) { const a = R(i + 10) * 6.283, px = x + Math.cos(a) * 0.24, pz = z + Math.sin(a) * 0.24, y = at(px, pz); if (y < 0.03 || !free(px, pz, 0.15)) continue; hold(px, pz, 0.15); put(BOX, px, y + 0.03, pz, turn, 0.1, 0.075, 0.15, age >= 4 ? BRICK[i % 4] : WOOD); put(GABLE, px, y + 0.067, pz, turn, 0.105, 0.03, 0.155, SLATE[i % 4]); if (age >= 4) put(DRUM, px + 0.04, y, pz + 0.06, 0, 0.012, 0.24, 0.012, SMOKE); }
    scatter(18, 0.45, 0.045, 1000);
  } else if (kind === 7) { const n = Math.round(16 * share); for (let i = 0; i < n; i++) { const px = x + ((i % 4) - 1.5) * 0.13, pz = z + (Math.floor(i / 4) - 1.5) * 0.13, y = at(px, pz); if (y > 0.03) { if (age >= 4) { put(BOX, px, y + 0.02, pz, turn, 0.05, 0.05, 0.1, BRICK[2]); put(GABLE, px, y + 0.045, pz, turn, 0.055, 0.022, 0.105, SLATE[1]); } else put(CONE, px, y - 0.002, pz, turn, 1, 0.5, 1, TENT); } } }
  else if (kind === 8) { const y = at(x, z); if (y > 0.03) { for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; put(BOX, x + Math.cos(a) * 0.14, y + 0.035, z + Math.sin(a) * 0.11, -a, 0.035, 0.09, 0.05, age >= 5 ? BLOCKS[i % 4] : st.walls[i % 4]); } put(DRUM, x, y, z, 0, 0.1, 0.012, 0.08, age >= 4 ? GRASS : SAND); } hold(x, z, 0.4); scatter(18, 0.45, 0.045, 1000); }
}
