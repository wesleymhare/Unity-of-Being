/**
 * Countries dealt at random (owner, 25 Dec 2026: "a dice random button and maybe some presets like big factions cyberpunk
 * world medieval world"). Towns are scattered on land and each takes the ground nearest to it; shared borders are
 * roughened the same way from both sides, so neighbours fit. No map and no page.
 */
import { MAX_LANDS, type Land } from './edit.ts';

type Point = [number, number];
type Box = [west: number, south: number, east: number, north: number];
export type DealKind = 'medieval' | 'factions' | 'cyberpunk' | 'tribes';
const KINDS: Record<DealKind, { many: number; colours: string[]; name: (word: string, r: () => number) => string }> = {
  medieval: { many: 46, colours: ['#b8584a', '#5b83b0', '#cfa246', '#6d9a5f', '#91699f', '#4c948f', '#b56a84', '#8f8b50', '#cf8148', '#6270a3'], name: (w, r) => pick([`Kingdom of ${w}`, `Duchy of ${w}`, `County of ${w}`, `${w} Marches`, `Principality of ${w}`, w], r) },
  factions: { many: 7, colours: ['#b5413c', '#3f6fae', '#d3a236', '#4f8a57', '#7d579b', '#d07a35', '#3f918d'], name: (w, r) => pick([`${w} Pact`, `Union of ${w}`, `${w} Dominion`, `${w} League`, `The ${w} Compact`], r) },
  cyberpunk: { many: 28, colours: ['#e0457b', '#24b6c9', '#f0b429', '#8a4fe0', '#38c98a', '#f0683a', '#4a6cf0', '#c9d13a'], name: (w, r) => pick([`${w} Holdings`, `${w} Free Zone`, `${w} Grid`, `${w} Combine`, `${w} Sprawl`, `${w} Trust`], r) },
  tribes: { many: 80, colours: ['#a8794f', '#7d8f56', '#b08d4a', '#6d8791', '#9a6a5c', '#8a7a9a', '#5f8a74'], name: (w, r) => pick([`${w}`, `${w} clans`, `People of ${w}`], r) },
};
const pick = <T>(list: T[], r: () => number): T => list[Math.floor(r() * list.length)];
export function word(r: () => number): string {
  const a = pick(['V', 'K', 'Th', 'M', 'S', 'R', 'D', 'Br', 'L', 'H', 'T', 'N', 'Gr', 'F', 'Al', 'Or', 'Es', 'C'], r), v = (): string => pick(['a', 'e', 'i', 'o', 'u', 'ae', 'ia'], r), m = pick(['r', 'l', 'n', 'st', 'm', 'v', 'rd', 'll', 'nd', 'sk', 'th'], r), z = pick(['n', 'r', 'th', 'm', 'ria', 'don', 'mar', 'vik', 'na', 'sk', 'len'], r);
  return a + (/^(Al|Or|Es)$/.test(a) ? '' : v()) + m + v() + z;
}

function within([x, y]: Point, rings: Point[][]): boolean {
  let c = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c;
  return c;
}
/** The part of a convex shape nearer to `a` than to `b`. Widths shrink towards the poles as they do on the ground. */
function nearer(shape: Point[], a: Point, b: Point, k: number): Point[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = (b[0] - a[0]) * k * k, ny = b[1] - a[1], side = (p: Point): number => (p[0] - mx) * nx + (p[1] - my) * ny, out: Point[] = [];
  for (let i = 0; i < shape.length; i++) {
    const p = shape[i], q = shape[(i + 1) % shape.length], s = side(p), t = side(q);
    if (s <= 0) out.push(p);
    if (s < 0 !== t < 0 && s !== t) { const f = s / (s - t); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); }
  }
  return out;
}
const near = (v: number): number => Math.round(v * 1000) / 1000;
/** Bends a border. The bends come from its two ends alone, so both sides of it bend alike. */
export function roughen(a: Point, b: Point, depth = 3): Point[] {
  if (depth === 0) return [];
  const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), [p, q] = flip ? [b, a] : [a, b], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (long < 0.25) return [];
  const s = Math.sin(p[0] * 127.1 + p[1] * 311.7 + q[0] * 74.7 + q[1] * 269.5) * 43758.5453, off = (s - Math.floor(s) - 0.5) * 0.3;
  const m: Point = [near((p[0] + q[0]) / 2 - (q[1] - p[1]) * off), near((p[1] + q[1]) / 2 + (q[0] - p[0]) * off)];
  return [...roughen(a, m, depth - 1), m, ...roughen(m, b, depth - 1)];
}
/** The middle of a ring, by area. */
export function middle(r: Point[]): Point {
  let s = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const c = r[j][0] * r[i][1] - r[i][0] * r[j][1]; s += c; x += (r[j][0] + r[i][0]) * c; y += (r[j][1] + r[i][1]) * c; }
  return Math.abs(s) > 1e-9 ? [x / (3 * s), y / (3 * s)] : r[0];
}

export function deal(kind: DealKind, coasts: GeoJSON.FeatureCollection, box: Box, year: number, r: () => number): Land[] {
  const { many, colours, name } = KINDS[kind], [w, s, e, n] = box, polygons: { rings: Point[][]; b: Box }[] = [];
  for (const f of coasts.features) {
    const g = f.geometry, list = g.type === 'MultiPolygon' ? g.coordinates : g.type === 'Polygon' ? [g.coordinates] : [];
    // The Old World is stored a whole turn to the west.
    for (const p of list) for (const turn of [0, 360]) {
      const rings = p.map((ring) => ring.map(([x, y]): Point => [x + turn, y])), xs = rings[0].map((q) => q[0]), ys = rings[0].map((q) => q[1]);
      const b: Box = [xs.reduce((a, v) => Math.min(a, v)), ys.reduce((a, v) => Math.min(a, v)), xs.reduce((a, v) => Math.max(a, v)), ys.reduce((a, v) => Math.max(a, v))];
      if (b[2] > w && b[0] < e && b[3] > s && b[1] < n) polygons.push({ rings, b });
    }
  }
  const dry = (p: Point): boolean => polygons.some(({ rings, b }) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && within(p, rings));
  const seats: Point[] = [], k = Math.cos((((s + n) / 2) * Math.PI) / 180), apart = Math.sqrt(((e - w) * k * (n - s)) / many) * 0.42, far = apart * 3;
  for (let tries = 0; tries < many * 60 && seats.length < Math.min(many, MAX_LANDS); tries++) {
    const p: Point = [w + r() * (e - w), s + r() * (n - s)];
    if (seats.every((q) => Math.hypot((q[0] - p[0]) * k, q[1] - p[1]) > apart) && dry(p)) seats.push(p);
  }
  const used = new Set<string>();
  return seats.map((a, i) => {
    // Nobody holds land very far from their seat, so open sea and empty country stay empty.
    let shape: Point[] = Array.from({ length: 14 }, (_, j): Point => [a[0] + (Math.cos((j / 7) * Math.PI) * far) / k, a[1] + Math.sin((j / 7) * Math.PI) * far]);
    for (const b of seats) if (b !== a && shape.length) shape = nearer(shape, a, b, k);
    const corners = shape.map(([x, y]): Point => [near(x), near(y)]).filter((p, j, all) => { const q = all[(j + 1) % all.length]; return p[0] !== q[0] || p[1] !== q[1]; });
    const ring = corners.flatMap((p, j) => [p, ...roughen(p, corners[(j + 1) % corners.length], 2)]);
    let t = word(r);
    while (used.has(t)) t = word(r);
    used.add(t);
    return { n: name(t, r), c: colours[(i * 3 + Math.floor(i / colours.length)) % colours.length], y: year, r: ring.map(([x, y]): Point => [Math.max(-180, Math.min(180, x)), Math.max(-84, Math.min(84, y))]) };
  }).filter((l) => l.r.length > 2);
}
