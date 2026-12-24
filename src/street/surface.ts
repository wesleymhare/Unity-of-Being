/**
 * The painted surfaces of Street mode: roof tiles, siding, brick, leaves and so on, each a small square picture
 * made in code. No browser needed, so the offline pictures use the same ones as the page (view.ts).
 *
 * A pixel is red, green, blue, alpha, in linear light with 128 as "unchanged". On solid surfaces alpha says how much
 * of the thing's own colour shows (0 is the picture's own colour). On cut-out surfaces (from `CUT` on) it is the shape.
 */
import { clamp, hash, smooth } from '../painted/noise.ts';

/** Pixels along a side. */
export const GRAIN = 256;
type Paint = (u: number, v: number) => [number, number, number, number];
const TAU = Math.PI * 2;
const mod = (a: number, n: number): number => ((a % n) + n) % n;
const fr = (v: number): number => v - Math.floor(v);
/** Noise that meets itself at the edges: `fx` by `fy` lumps. */
function lumps(u: number, v: number, fx: number, fy: number, salt: number): number {
  const x = u * fx, y = v * fy, ix = Math.floor(x), iy = Math.floor(y), a = smooth(0, 1, x - ix), b = smooth(0, 1, y - iy);
  const h = (i: number, j: number): number => hash(mod(i, fx), mod(j, fy), salt);
  return (h(ix, iy) * (1 - a) + h(ix + 1, iy) * a) * (1 - b) + (h(ix, iy + 1) * (1 - a) + h(ix + 1, iy + 1) * a) * b;
}
/** Nearest and second nearest scattered points, and which one: petals of foliage, pebbles. */
function cells(u: number, v: number, n: number, salt: number): { near: number; next: number; id: number; dy: number } {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
  let near = 9, next = 9, id = 0, dy = 0;
  for (let j = iy - 1; j <= iy + 1; j++) for (let i = ix - 1; i <= ix + 1; i++) {
    const a = mod(i, n), b = mod(j, n), px = i + hash(a, b, salt), py = j + hash(a, b, salt + 1), d = Math.hypot(px - x, py - y);
    if (d < near) { next = near; near = d; id = b * n + a; dy = y - py; } else if (d < next) next = d;
  }
  return { near, next, id, dy };
}
const own = (k: number, a = 1): [number, number, number, number] => [k, k, k, a];

/** Leaves of a clump, outermost first drawn. */
const LEAVES = Array.from({ length: 46 }, (_, i) => {
  const a = hash(i, 1, 5) * TAU, r = 0.38 * Math.sqrt(1 - i / 52) * (0.72 + hash(i, 2, 5) * 0.34);
  return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, a: a + (hash(i, 3, 5) - 0.5) * 1.5, l: 0.115 + hash(i, 4, 5) * 0.035, w: 0.055 + hash(i, 5, 5) * 0.018, k: 0.62 + hash(i, 6, 5) * 0.75 };
});
const BLADES = Array.from({ length: 13 }, (_, i) => ({ x: 0.2 + hash(i, 1, 8) * 0.6, lean: (hash(i, 2, 8) - 0.5) * 0.7, h: 0.5 + hash(i, 3, 8) * 0.48, k: 0.8 + hash(i, 4, 8) * 0.5 }));

/** `size` is how many tiles across one picture covers; 0 stretches it once over the whole face. */
const SURFACES: Record<string, { size: number; paint: Paint }> = {
  plain: { size: 0.9, paint: (u, v) => own(0.93 + lumps(u, v, 6, 6, 1) * 0.1 + lumps(u, v, 22, 22, 2) * 0.05) },
  shingle: { size: 0.3, paint: (u, v) => {
    const row = Math.floor(v * 7), t = fr(v * 7), x = u * 5 + (row % 2) * 0.5 + hash(row, 0, 11) * 0.16, col = mod(Math.floor(x), 5), f = fr(x), side = Math.abs(f - 0.5) * 2;
    const cut = t - 0.13 * side ** 4, tone = 0.8 + hash(col, row, 12) * 0.42;
    if (cut < 0.02 || side > 0.93) return own(0.42);
    return own(tone * (cut < 0.17 ? 1.42 : 1.06 - 0.52 * smooth(0.5, 1, t)) * (0.95 + lumps(u, v, 40, 40, 13) * 0.12));
  } },
  tile: { size: 0.34, paint: (u, v) => {
    const f = fr(u * 7), t = fr(v * 5), row = Math.floor(v * 5), col = Math.floor(u * 7), bulge = Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
    return own((0.36 + 0.86 * bulge * (0.8 + 0.4 * (1 - f))) * (0.86 + hash(col, row, 21) * 0.3) * (t < 0.12 ? 1.28 : 1.04 - 0.5 * smooth(0.72, 1, t)));
  } },
  siding: { size: 0.3, paint: (u, v) => {
    const t = fr(v * 7), row = Math.floor(v * 7), joint = Math.abs(fr(u + hash(row, 1, 31)) - 0.5) < 0.004;
    return own((t < 0.13 ? 0.6 : t < 0.24 ? 1.15 : 1.03 - t * 0.08) * (joint ? 0.8 : 1) * (0.97 + hash(row, 2, 31) * 0.06) * (0.97 + lumps(u, v, 5, 60, 32) * 0.06));
  } },
  brick: { size: 0.36, paint: (u, v) => {
    const row = Math.floor(v * 10), x = u * 5 + (row % 2) * 0.5, col = mod(Math.floor(x), 5), f = fr(x), t = fr(v * 10);
    if (f < 0.07 || t < 0.16) return own(0.72, 0.86);
    return own((0.8 + hash(col, row, 41) * 0.42) * (t > 0.82 ? 1.22 : t < 0.3 ? 0.82 : 1) * (0.94 + lumps(u, v, 50, 50, 42) * 0.12));
  } },
  plaster: { size: 0.8, paint: (u, v) => own(0.9 + lumps(u, v, 4, 5, 51) * 0.13 + lumps(u, v, 13, 9, 52) * 0.08 - 0.1 * smooth(0.72, 0.95, lumps(u, v, 7, 3, 53))) },
  plank: { size: 0.3, paint: (u, v) => { const f = fr(u * 5), c = Math.floor(u * 5); return own((f < 0.08 ? 0.5 : f < 0.2 ? 1.18 : 1) * (0.84 + hash(c, 0, 61) * 0.3) * (0.9 + lumps(u, v, 60, 5, 62) * 0.2)); } },
  stone: { size: 0.42, paint: (u, v) => {
    const row = Math.floor(v * 5), x = u * 3 + hash(row, 0, 71), col = mod(Math.floor(x), 3), f = fr(x), t = fr(v * 5);
    if (f < 0.035 || t < 0.08) return own(0.6);
    return own((0.86 + hash(col, row, 72) * 0.26) * (t > 0.88 || f < 0.08 ? 1.2 : t < 0.17 || f > 0.96 ? 0.84 : 1) * (0.93 + lumps(u, v, 18, 18, 73) * 0.14));
  } },
  metal: { size: 0.4, paint: (u, v) => { const f = fr(u * 6); return own((f < 0.07 ? 1.5 : f < 0.16 ? 0.6 : 1) * (0.94 + lumps(u, v, 5, 3, 81) * 0.14)); } },
  gravel: { size: 0.7, paint: (u, v) => own(0.74 + lumps(u, v, 5, 5, 91) * 0.3 + hash(Math.floor(u * 128), Math.floor(v * 128), 92) * 0.16) },
  paving: { size: 0.4, paint: (u, v) => { const c = Math.floor(u * 4), r = Math.floor(v * 4), f = fr(u * 4), t = fr(v * 4); return own((f < 0.06 || t < 0.06 ? 0.66 : f < 0.12 || t > 0.94 ? 1.12 : 1) * (0.88 + hash(c, r, 101) * 0.22) * (0.95 + lumps(u, v, 30, 30, 102) * 0.1)); } },
  foliage: { size: 0.24, paint: (u, v) => { const c = cells(u, v, 9, 111); return own((0.55 + hash(c.id, 0, 112) * 0.55) * (1 + clamp(c.dy, -0.6, 0.6) * 0.6) * (0.6 + 0.6 * smooth(0.02, 0.3, c.next - c.near))); } },
  /** A window with glazing bars and curtains. */
  glass: { size: 0, paint: (u, v) => {
    const bar = Math.abs(u - 0.5) < 0.045 || Math.abs(v - 0.5) < 0.03 || u < 0.06 || u > 0.94 || v < 0.05 || v > 0.95;
    if (bar) return [0.86, 0.82, 0.71, 0];
    const shade = v > 0.86 || u < 0.13 ? 0.62 : 1, edge = Math.min(u, 1 - u) - 0.06, drape = 0.1 + 0.13 * smooth(0.25, 1, v);
    if (edge < drape) { const k = (0.6 + 0.25 * Math.sin(edge * 90)) * shade; return [0.95 * k, 0.86 * k, 0.68 * k, 0.1]; }
    return own((0.72 + v * 0.5 + (fr(u * 0.7 + v * 0.8 + 0.1) < 0.22 ? 0.42 : 0)) * shade);
  } },
  /** Plain glass of offices and halls. */
  pane: { size: 0, paint: (u, v) => own((u < 0.07 || v > 0.92 ? 0.55 : 1) * (0.66 + v * 0.62 + (Math.abs(fr(u * 0.8 + v * 0.7) - 0.4) < 0.1 ? 0.45 : 0))) },
  /** A shop window with goods in it. */
  display: { size: 0, paint: (u, v) => {
    if (u < 0.03 || u > 0.97 || v < 0.05 || v > 0.95 || Math.abs(u - 0.5) < 0.02) return [0.8, 0.74, 0.6, 0];
    const c = Math.floor(u * 9), f = fr(u * 9), tall = 0.18 + hash(c, 0, 121) * 0.3;
    if (v < tall && f > 0.14 && f < 0.86) { const k = 0.75 + 0.5 * f, h = Math.floor(hash(c, 1, 121) * 4); return [[0.75, 0.75, 0.2, 0.85][h] * k, [0.2, 0.5, 0.45, 0.72][h] * k, [0.12, 0.14, 0.4, 0.5][h] * k, 0]; }
    return own(0.62 + v * 0.66 + (Math.abs(fr(u * 1.2 + v * 0.6) - 0.5) < 0.08 ? 0.5 : 0));
  } },
  /** Lamps: plain by day, alight at night. */
  glow: { size: 0, paint: () => own(1) },
  /** Ground: grass strokes, and the grain of streets and sand. */
  turf: { size: 1.7, paint: (u, v) => own(0.8 + lumps(u, v, 90, 34, 131) * 0.24 + lumps(u, v, 40, 90, 132) * 0.12 + lumps(u, v, 9, 9, 133) * 0.1) },
  grit: { size: 1.3, paint: (u, v) => own(0.9 + hash(Math.floor(u * 128), Math.floor(v * 128), 141) * 0.1 + lumps(u, v, 7, 7, 142) * 0.1) },
  // ---- Cut-outs ----
  leaves: { size: 0, paint: (u, v) => {
    for (let i = LEAVES.length - 1; i >= 0; i--) {
      const l = LEAVES[i], c = Math.cos(l.a), s = Math.sin(l.a), dx = u - l.x, dy = v - l.y, p = (dx * c + dy * s) / l.l, q = (dy * c - dx * s) / l.w, d = p * p + q * q * (1 + 0.6 * p);
      if (Math.abs(p) < 1 && d < 1) return own(l.k * (Math.abs(q) < 0.16 ? 1.25 : q > 0 ? 1.1 : 0.88) * (d > 0.72 ? 0.8 : 1) * (0.85 + 0.2 * p));
    }
    return own(0.7, 0);
  } },
  needle: { size: 0, paint: (u, v) => { const f = Math.abs(fr(u * 4) - 0.5) * 2, g = Math.abs(fr(u * 13 + 0.3) - 0.5) * 2, edge = 0.24 * (1 - f) + 0.07 * g; return own((v < edge + 0.16 ? 1.5 : 1.1 - 0.62 * smooth(0.3, 1, v)) * (0.8 + 0.35 * g), v > edge ? 1 : 0); } },
  frond: { size: 0, paint: (u, v) => { const x = Math.abs(u - 0.5), wide = 0.48 * Math.sin(Math.PI * clamp(v * 0.86 + 0.13)) ** 0.7, comb = fr(v * 11 - x * 2.2); return x < 0.035 ? own(1.35, v < 0.97 ? 1 : 0) : own((u > 0.5 ? 1.12 : 0.82) * (0.8 + comb * 0.4), x < wide && comb < 0.74 ? 1 : 0); } },
  tuft: { size: 0, paint: (u, v) => { for (const b of BLADES) { const t = v / b.h; if (t < 1 && Math.abs(u - b.x - b.lean * t * t * 0.4) < 0.045 * (1 - t * 0.85)) return own(b.k * (0.55 + 0.75 * t)); } return own(0.9, 0); } },
};
export const NAMES = Object.keys(SURFACES);
export const layerOf = (name: string): number => { const i = NAMES.indexOf(name); if (i < 0) throw new Error(`No surface called ${name}`); return i; };
export const SIZES = NAMES.map((n) => SURFACES[n].size);
/** Surfaces from here on are cut to shape. */
export const CUT = layerOf('leaves');
/** Panes that light up at night, some of them; how bright each is hides in the fraction of its layer number (shape.ts). */
export const PANES = ['glass', 'pane', 'display'].map(layerOf), GLOW = layerOf('glow');
/** Ground pictures the page and the offline renderer lay over the painted ground. */
export const TURF = layerOf('turf'), GRIT = layerOf('grit');

let made: Uint8Array<ArrayBuffer> | null = null;
/** Every surface, one after another, `GRAIN` by `GRAIN` pixels each, bottom row first. */
export function surfaces(): Uint8Array<ArrayBuffer> {
  if (made) return made;
  const out = new Uint8Array(NAMES.length * GRAIN * GRAIN * 4);
  let at = 0;
  for (const name of NAMES) {
    const { paint } = SURFACES[name];
    for (let j = 0; j < GRAIN; j++) for (let i = 0; i < GRAIN; i++) { const p = paint((i + 0.5) / GRAIN, (j + 0.5) / GRAIN); for (let k = 0; k < 3; k++) out[at++] = clamp(p[k] * 128, 0, 255); out[at++] = p[3] * 255; }
  }
  return (made = out);
}
