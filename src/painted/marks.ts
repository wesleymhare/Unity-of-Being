/**
 * What people paint on their own worlds in Worldbuild: brush strokes, lines, towns, landmarks and names, kept in the
 * world (branch) they belong to. A brush does not draw over the map. It changes what the painter is told about that
 * ground (its climate, height, coast or woods), so the new country comes out in the same hand as the rest, trees,
 * hills and shore included. The real data is never changed.
 */
import polygonClipping, { type MultiPolygon, type Pair } from 'polygon-clipping';
import type { Geography, Line, Town } from './render.ts';
import { fbm, clamp, smooth } from './noise.ts';
import { GROUNDS } from './grounds.ts';
import { LANDMARKS } from './landmarks.ts';
import { LOOKS, type ShapeName, type SizeName, type StyleName } from './variety.ts';

export type Relief = 'peaks' | 'mountains' | 'hills' | 'flat';
interface Shared { /** Longitude, latitude pairs. */ p: number[]; /** The year it appears; always there when missing. */ y?: number }
interface Brushed extends Shared { /** Half width, as a share of the world's width. */ r: number }
export type Mark =
  | (Brushed & { k: 'ground'; g: string })
  | (Brushed & { k: 'relief'; g: Relief })
  | (Brushed & { k: 'wood'; g: 'more' | 'less' })
  | (Brushed & { k: 'land' | 'sea' | 'lake' | 'clear' })
  | (Shared & { k: 'river' | 'road' | 'wall' })
  | (Shared & { k: 'stamp'; g: string; s: number; f?: 1 })
  | (Shared & { k: 'town'; g: StyleName; z: SizeName; h?: ShapeName; t?: string; /** People, for a city built in Street (view.ts). */ n?: number; /** Takes the place of the map's own town there. */ over?: true })
  | (Shared & { k: 'name'; t: string; s: number; a?: number });

export const MAX_MARKS = 3000;
export const MAX_POINTS = 300;
/** Climates a brush can paint, besides the special grounds of grounds.ts. */
export const CLIMATES: Record<string, string> = { Cfb: 'Green country', Dfb: 'Mixed woods', Dfc: 'Cold pine woods', ET: 'Tundra', EF: 'Snow', BSk: 'Grassland', BWh: 'Desert', Aw: 'Savanna', Af: 'Jungle', Csa: 'Dry summer hills' };
export const SIZES: SizeName[] = ['post', 'hamlet', 'village', 'town', 'burg', 'city', 'great', 'mega', 'giga'];
export const SHAPES: ShapeName[] = ['round', 'square', 'star', 'hill', 'port'];
const RELIEF: Relief[] = ['peaks', 'mountains', 'hills', 'flat'];
const BRUSHES = new Set(['ground', 'relief', 'wood', 'land', 'sea', 'lake', 'clear']), LINES = new Set(['river', 'road', 'wall']);
export const isBrush = (m: Mark): m is Extract<Mark, Brushed> => BRUSHES.has(m.k);

const mercX = (lng: number): number => (lng + 180) / 360;
const mercY = (lat: number): number => (1 - Math.log(Math.tan(Math.PI / 4 + (clamp(lat, -85.05, 85.05) * Math.PI) / 360)) / Math.PI) / 2;

/** Marks from a file or an old save: only what is whole and known is kept. */
export function cleanMarks(input: unknown): Mark[] {
  if (!Array.isArray(input)) return [];
  const out: Mark[] = [];
  for (const raw of input.slice(0, MAX_MARKS) as Record<string, unknown>[]) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.p)) continue;
    const p = (raw.p as unknown[]).slice(0, MAX_POINTS * 2), k = raw.k as string;
    if (p.length < 2 || p.length % 2 || !p.every((v) => typeof v === 'number' && Number.isFinite(v))) continue;
    const at = (p as number[]).map((v, i) => (i % 2 ? clamp(v, -85, 85) : clamp(v, -200, 200)));
    const base = { p: at, ...(typeof raw.y === 'number' && Number.isFinite(raw.y) ? { y: Math.round(raw.y) } : {}) };
    const text = typeof raw.t === 'string' ? raw.t.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    const g = raw.g as string, num = (v: unknown, lo: number, hi: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : or);
    if (BRUSHES.has(k)) {
      const r = num(raw.r, 1e-6, 0.06, 0);
      if (!r) continue;
      if (k === 'ground' ? !(Object.hasOwnProperty.call(GROUNDS, g) || Object.hasOwnProperty.call(CLIMATES, g)) : k === 'relief' ? !RELIEF.includes(g as Relief) : k === 'wood' ? g !== 'more' && g !== 'less' : false) continue;
      out.push({ ...base, k, r, ...(k === 'ground' || k === 'relief' || k === 'wood' ? { g } : {}) } as Mark);
    } else if (LINES.has(k)) { if (p.length >= 4) out.push({ ...base, k } as Mark); } else if (k === 'stamp') {
      if (Object.hasOwnProperty.call(LANDMARKS, g)) out.push({ ...base, p: at.slice(0, 2), k, g, s: num(raw.s, 0.3, 5, 1), ...(raw.f ? { f: 1 as const } : {}) });
    } else if (k === 'town') {
      if (Object.hasOwnProperty.call(LOOKS, g) && SIZES.includes(raw.z as SizeName)) out.push({ ...base, p: at.slice(0, 2), k, g: g as StyleName, z: raw.z as SizeName, ...(SHAPES.includes(raw.h as ShapeName) ? { h: raw.h as ShapeName } : {}), ...(text ? { t: text } : {}) });
    } else if (k === 'name' && text) out.push({ ...base, p: at.slice(0, 2), k, t: text, s: num(raw.s, 0.4, 6, 1), a: num(raw.a, -1.5, 1.5, 0) });
  }
  return out;
}

/** Fewer points along a stroke, without moving it by more than `slack` degrees. */
export function thin(p: number[], slack: number): number[] {
  const n = p.length / 2;
  if (n < 3) return p;
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const todo: [number, number][] = [[0, n - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!, ax = p[a * 2], ay = p[a * 2 + 1], dx = p[b * 2] - ax, dy = p[b * 2 + 1] - ay, l = dx * dx + dy * dy || 1e-12;
    let worst = slack, at = -1;
    for (let i = a + 1; i < b; i++) { const t = clamp(((p[i * 2] - ax) * dx + (p[i * 2 + 1] - ay) * dy) / l), d = Math.hypot(p[i * 2] - ax - dx * t, p[i * 2 + 1] - ay - dy * t); if (d > worst) { worst = d; at = i; } }
    if (at > 0) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  let out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(Math.round(p[i * 2] * 1e4) / 1e4, Math.round(p[i * 2 + 1] * 1e4) / 1e4);
  while (out.length > MAX_POINTS * 2) out = out.filter((_, i) => (i >> 1) % 2 === 0 || i >= out.length - 2);
  return out;
}

interface Stroke { mark: Extract<Mark, Brushed>; pts: Float64Array; r: number; x0: number; y0: number; x1: number; y1: number }
const strokeOf = (mark: Extract<Mark, Brushed>): Stroke => {
  const pts = new Float64Array(mark.p.length); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) { const x = pts[i] = mercX(mark.p[i]), y = pts[i + 1] = mercY(mark.p[i + 1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { mark, pts, r: mark.r, x0: x0 - mark.r, y0: y0 - mark.r, x1: x1 + mark.r, y1: y1 + mark.r };
};
/** Distance from a point to a stroke's middle line, as a share of its half width. */
function reach(s: Stroke, x: number, y: number): number {
  if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) return 9;
  const p = s.pts; let best = Infinity;
  if (p.length === 2) best = (x - p[0]) ** 2 + (y - p[1]) ** 2;
  for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], l = dx * dx + dy * dy, t = l ? clamp(((x - p[i]) * dx + (y - p[i + 1]) * dy) / l) : 0, d = (x - p[i] - dx * t) ** 2 + (y - p[i + 1] - dy * t) ** 2; if (d < best) best = d; }
  return Math.sqrt(best) / s.r;
}

/** The area a stroke covers, with an uneven edge so that a new shore looks like a shore. */
function outline(s: Stroke): MultiPolygon {
  const p = s.pts, parts: Pair[][][] = [], n = 28;
  // A blob at every step along the stroke, and a plain band between them.
  const spots: [number, number][] = [];
  for (let i = 0; i < p.length; i += 2) {
    spots.push([p[i], p[i + 1]]);
    if (i + 3 >= p.length) break;
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], l = Math.hypot(dx, dy), steps = Math.min(40, Math.floor(l / (s.r * 0.9)));
    for (let k = 1; k <= steps; k++) spots.push([p[i] + (dx * k) / (steps + 1), p[i + 1] + (dy * k) / (steps + 1)]);
    if (l) { const nx = (-dy / l) * s.r * 0.74, ny = (dx / l) * s.r * 0.74, a: Pair = [p[i] + nx, p[i + 1] + ny]; parts.push([[a, [p[i + 2] + nx, p[i + 3] + ny], [p[i + 2] - nx, p[i + 3] - ny], [p[i] - nx, p[i + 1] - ny], a]]); }
  }
  for (const [x, y] of spots) {
    const ring: Pair[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = s.r * (0.72 + 0.5 * fbm(40 + (x / s.r) * 0.6 + c * 1.5, 40 + (y / s.r) * 0.6 + q * 1.5, 811)); ring.push([x + c * k, y + q * k]); }
    ring.push(ring[0]); parts.push([ring]);
  }
  if (!parts.length) return [];
  // Bays and points: every edge is cut into short pieces and each corner moved by noise fixed to the world.
  const bit = s.r * 0.11, push = (x: number, y: number, salt: number): number => ((fbm(200 + x / (s.r * 0.5), 200 + y / (s.r * 0.5), salt) - 0.5) * 0.62 + (fbm(300 + x / (s.r * 0.13), 300 + y / (s.r * 0.13), salt + 3) - 0.5) * 0.2) * s.r;
  const rough = polygonClipping.union(parts[0], ...parts.slice(1)).map((poly) => poly.map((ring) => {
    const out: Pair[] = [];
    for (let i = 0; i + 1 < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[i + 1], c = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / bit)); for (let k = 0; k < c; k++) { const x = ax + ((bx - ax) * k) / c, y = ay + ((by - ay) * k) / c; out.push([x + push(x, y, 831), y + push(x, y, 841)]); } }
    out.push(out[0]); return out;
  }));
  return polygonClipping.union(rough[0], ...rough.slice(1));
}
const lineOf = (ring: Pair[]): Line => {
  const pts = new Float64Array((ring.length - 1) * 2); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < ring.length - 1; i++) { const [x, y] = ring[i]; pts[i * 2] = x; pts[i * 2 + 1] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { pts, x0, y0, x1, y1 };
};
const ringOf = (l: Line): Pair[] => { const out: Pair[] = []; for (let i = 0; i < l.pts.length; i += 2) out.push([l.pts[i], l.pts[i + 1]]); if (out.length) out.push(out[0]); return out; };

/** Rings with one stroke added to them or cut out of them; rings the stroke does not touch stay as they are. */
function reshape(lines: Line[], s: Stroke, area: MultiPolygon, add: boolean): Line[] {
  const touched = lines.filter((l) => l.x1 >= s.x0 && l.x0 <= s.x1 && l.y1 >= s.y0 && l.y0 <= s.y1);
  if (!touched.length) return add ? [...lines, ...area.flat().map(lineOf)] : lines;
  try {
    const [first, ...rest] = touched.map((l) => [ringOf(l)]);
    const now = polygonClipping.xor(first, ...rest), next = add ? polygonClipping.union(now, area) : polygonClipping.difference(now, area);
    const old = new Set(touched);
    return [...lines.filter((l) => !old.has(l)), ...next.flat().map(lineOf)];
  } catch (error) {
    console.warn('A coast could not be redrawn', error);
    return lines;
  }
}

/** The same world with the marks of one year on it. */
export function withMarks(geo: Geography, all: Mark[], year: number): Geography {
  const marks = all.filter((m) => m.y === undefined || m.y <= year);
  if (!marks.length) return geo;
  const strokes = marks.filter(isBrush).map(strokeOf);
  let { land, lakes } = geo;
  for (const s of strokes) {
    const k = s.mark.k;
    if (k !== 'land' && k !== 'sea' && k !== 'lake') continue;
    const area = outline(s);
    if (k === 'land') { land = reshape(land, s, area, true); lakes = reshape(lakes, s, area, false); }
    else if (k === 'sea') { land = reshape(land, s, area, false); lakes = reshape(lakes, s, area, false); }
    else lakes = reshape(lakes, s, area, true);
  }
  const of = (...kinds: string[]): Stroke[] => strokes.filter((s) => kinds.includes(s.mark.k));
  const grounds = of('ground'), shores = of('land', 'sea'), reliefs = of('relief'), woods = of('wood'), bare = of('clear');
  const lines = (k: string): Line[] => marks.filter((m) => m.k === k).map((m) => { const s = strokeOf({ ...m, k: 'clear', r: 1e-9 }); return { pts: s.pts, x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 }; });
  /** The last stroke over a point. */
  const top = (list: Stroke[], x: number, y: number): [Stroke, number] | null => { for (let i = list.length - 1; i >= 0; i--) { const d = reach(list[i], x, y); if (d < 1) return [list[i], d]; } return null; };
  return {
    ...geo, land, lakes, rivers: [...geo.rivers, ...lines('river')], roads: lines('road'), walls: lines('wall'),
    climate: grounds.length ? (x, y) => { const s = top(grounds, x, y); return s ? (s[0].mark as { g: string }).g : geo.climate(x, y); } : geo.climate,
    height: shores.length || reliefs.length ? (x, y) => {
      let h = geo.height(x, y);
      const shore = top(shores, x, y);
      if (shore) h = shore[0].mark.k === 'sea' ? 0 : Math.max(h, 40);
      if (h <= 0) return h;
      const up = top(reliefs, x, y);
      if (!up) return h;
      const [s, d] = up, kind = (s.mark as { g: Relief }).g, t = smooth(1, 0.55, d), q = s.r * 0.42;
      if (kind === 'flat') return h + (90 - h) * t;
      const rough = fbm(x / q + 50, y / q + 50, 821) * 0.7 + fbm((x / q) * 3.1, (y / q) * 3.1, 823) * 0.3;
      return h + ((kind === 'peaks' ? 1500 + rough * 4600 : kind === 'mountains' ? 350 + rough * 2600 : 60 + rough * 900) - h) * t;
    } : geo.height,
    woods: woods.length ? (x, y) => { const s = top(woods, x, y); return s ? ((s[0].mark as { g: string }).g === 'more' ? 0.34 : -0.6) * smooth(1, 0.8, s[1]) : 0; } : undefined,
    cleared: bare.length ? (x, y) => !!top(bare, x, y) : undefined,
    stamps: marks.flatMap((m) => (m.k === 'stamp' ? [{ x: mercX(m.p[0]), y: mercY(m.p[1]), name: m.g, size: m.s, flip: !!m.f }] : [])),
    names: marks.flatMap((m) => (m.k === 'name' ? [{ x: mercX(m.p[0]), y: mercY(m.p[1]), text: m.t, size: m.s, angle: m.a ?? 0 }] : [])),
  };
}

const POP: Record<SizeName, number> = { post: 1200, hamlet: 5000, village: 15000, town: 40000, burg: 70000, city: 300000, great: 2000000, mega: 8000000, giga: 24000000 };
/** The year's towns with the painted ones added, and those on cleared ground taken away. */
export function townsWith(towns: Town[], geo: Geography, all: Mark[], year: number): Town[] {
  const own = all.flatMap((m): Town[] => (m.k === 'town' && (m.y === undefined || m.y <= year) ? [{ name: m.t ?? '', x: mercX(m.p[0]), y: mercY(m.p[1]), pop: m.n ?? POP[m.z], style: m.g, shape: m.h ?? 'round', own: true }] : []));
  const over = all.flatMap((m) => (m.k === 'town' && m.over && (m.y === undefined || m.y <= year) ? [{ x: mercX(m.p[0]), y: mercY(m.p[1]), f: m.n }] : []));
  // A city built up in Street keeps the map's figure times what was built, unless it was founded there.
  for (const o of over) { const i = towns.findIndex((t) => !t.picture && Math.hypot(t.x - o.x, t.y - o.y) < 2e-4), mine = own.find((t) => t.x === o.x && t.y === o.y); if (i < 0 || !mine) continue; if (o.f !== undefined && o.f <= 5) mine.pop = towns[i].pop * o.f; towns = towns.filter((_, n) => n !== i); }
  return [...(geo.cleared ? towns.filter((t) => !geo.cleared!(t.x, t.y)) : towns), ...own];
}

/** Which marks change the ground of one tile: the rest need no repaint. `margin` is how far scenery reaches. */
export function touching(marks: Mark[], x0: number, y0: number, x1: number, y1: number, margin: number): number[] {
  const out: number[] = [];
  marks.forEach((m, i) => {
    if (m.k === 'town' || m.k === 'name' || m.k === 'road' || m.k === 'wall' || m.k === 'stamp') return;
    const s = strokeOf(isBrush(m) ? m : { ...m, k: 'clear', r: 1e-9 });
    if (s.x1 >= x0 - margin && s.x0 <= x1 + margin && s.y1 >= y0 - margin && s.y0 <= y1 + margin) out.push(i);
  });
  return out;
}
