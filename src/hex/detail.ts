/**
 * Cities and districts drawn close up (docs/TILES.md, "Districts and sprawl"): towns in seven ages and six manners, and the
 * quarters that spread over the tiles round them. Seen from above at a slant, as Civilization VI's board is; every shape is drawn
 * by this file and none is taken from a game. Units: a hex is 100 wide and 115.5 tall. Light comes from the upper left.
 * Ground, relief and woods are in art.ts and keep their look.
 */
import type { Manner, QuarterKind } from './sprawl.ts';

/** Pixels per unit of the picture being made. */
let RATIO = 2;
const TAU = Math.PI * 2, GW = 128, GH = 180;
type Ctx = CanvasRenderingContext2D;
type Img = { width: number; height: number; data: Uint8Array };
type Rand = () => number;
type P = [number, number];

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * RATIO); c.height = Math.ceil(h * RATIO);
  const g = c.getContext('2d')!;
  g.scale(RATIO, RATIO); g.lineCap = 'round'; g.lineJoin = 'round';
  return [c, g];
}
const image = (c: HTMLCanvasElement): Img => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height); return { width: d.width, height: d.height, data: new Uint8Array(d.data.buffer) }; };
/** The finished picture, a little greyer than the paints, to sit with the board's own colours. */
function soften(c: HTMLCanvasElement): Img {
  const m = image(c), d = m.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; for (let k = 0; k < 3; k++) d[i + k] = Math.round(y + (d[i + k] - y) * 0.86); }
  return m;
}
function rng(text: string): Rand {
  let s = 2166136261;
  for (const ch of text) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  s ||= 1;
  for (let i = 0; i < 4; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; }
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; };
}
const pick = <T>(r: Rand, list: readonly T[]): T => list[Math.floor(r() * list.length)];
/** Lighter (up to 1) or darker (down to -1) than a #rrggbb colour. */
function shade(hex: string, by: number): string {
  const n = parseInt(hex.slice(1), 16), to = by < 0 ? 0 : 255, a = Math.abs(by), mix = (v: number): number => Math.round(v + (to - v) * a);
  return `#${((1 << 24) | (mix(n >> 16) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`;
}
const alpha = (hex: string, a: number): string => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function shape(g: Ctx, pts: P[], fill: string | CanvasGradient): void {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill();
}
/** A soft round spot of colour. */
function glow(g: Ctx, x: number, y: number, rx: number, ry: number, colour: string, a: number): void {
  g.save(); g.translate(x, y); g.scale(1, ry / rx);
  const f = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  f.addColorStop(0, alpha(colour, a)); f.addColorStop(0.55, alpha(colour, a * 0.6)); f.addColorStop(1, alpha(colour, 0));
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); g.restore();
}
/** A point in the hex, evenly spread; `k` shrinks the hex. */
function spot(r: Rand, k = 1): P {
  for (;;) { const x = r() * 2 - 1, y = r() * 2 - 1; if (Math.abs(x) * 0.5 + Math.abs(y) * 1.1547 * 0.5 < 0.62) return [x * 48 * k, y * 55 * k]; }
}
const far = (list: P[]): P[] => list.sort((a, b) => a[1] - b[1]);
const under = (g: Ctx, x: number, y: number, w: number): void => { g.fillStyle = 'rgba(24,38,12,.32)'; g.beginPath(); g.ellipse(x + w * 0.45, y + w * 0.12, w * 1.05, w * 0.42, 0, 0, TAU); g.fill(); };
function broad(g: Ctx, x: number, y: number, w: number, tone: string, r: Rand): void {
  under(g, x, y, w); g.fillStyle = '#5b4327'; g.fillRect(x - w * 0.12, y - w * 0.7, w * 0.24, w * 0.8);
  const lumps: [number, number, number][] = [[0.36, -0.85, 0.66], [-0.42, -0.9, 0.62], [0, -1.35, 0.76]];
  for (const [dx, dy, k] of lumps) { g.fillStyle = shade(tone, -0.34); g.beginPath(); g.arc(x + dx * w + w * 0.1, y + dy * w + w * 0.12, w * k, 0, TAU); g.fill(); }
  for (const [dx, dy, k] of lumps) { g.fillStyle = tone; g.beginPath(); g.arc(x + dx * w - w * 0.05, y + dy * w - w * 0.05, w * k * 0.86, 0, TAU); g.fill(); }
  for (const [dx, dy, k] of lumps) { g.fillStyle = shade(tone, 0.26); g.beginPath(); g.arc(x + dx * w - w * 0.24, y + dy * w - w * 0.26, w * k * (0.42 + r() * 0.1), 0, TAU); g.fill(); }
}
function palm(g: Ctx, x: number, y: number, h: number, r: Rand): void {
  under(g, x, y, h * 0.3); const lean = (r() - 0.5) * h * 0.35, tx = x + lean, ty = y - h;
  g.strokeStyle = '#7b5c36'; g.lineWidth = h * 0.085; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, tx, ty); g.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r() * 0.4, dx = Math.cos(a) * h * 0.42, dy = Math.sin(a) * h * 0.2; g.strokeStyle = i % 2 ? '#3a8436' : '#5aa844'; g.lineWidth = h * 0.09; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dx * 0.6, ty + dy - h * 0.16, tx + dx, ty + dy + h * 0.1); g.stroke(); }
}
function farms(g: Ctx, wet: boolean, r: Rand, k = 1): void {
  const tones = wet ? ['#7fc05a', '#97cf6e', '#6fb0a0', '#8cc65a'] : ['#e0c85a', '#c9b448', '#a6bd4c', '#d9a94a', '#8fb044'];
  g.save(); g.rotate(-0.32); g.transform(1, 0, 0.2, 1, 0, 0);
  for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) {
    if (Math.abs(row) + Math.abs(col) > 3 || r() > 0.8 * k) continue;
    const x = col * 17 + (row & 1) * 4, y = row * 13.5, w = 15, h = 11.6, tone = pick(r, tones);
    g.fillStyle = shade(tone, -0.36); g.fillRect(x - w / 2 - 0.7, y - h / 2 - 0.7, w + 1.4, h + 1.6); g.fillStyle = tone; g.fillRect(x - w / 2, y - h / 2, w, h);
    g.strokeStyle = alpha(wet ? '#d9f0e2' : '#6f5a20', wet ? 0.5 : 0.32); g.lineWidth = 0.8; const down = r() < 0.5;
    for (let i = 1.6; i < (down ? w : h); i += 2) { g.beginPath(); if (down) { g.moveTo(x - w / 2 + i, y - h / 2); g.lineTo(x - w / 2 + i, y + h / 2); } else { g.moveTo(x - w / 2, y - h / 2 + i); g.lineTo(x + w / 2, y - h / 2 + i); } g.stroke(); }
    g.fillStyle = 'rgba(255,250,200,.16)'; g.fillRect(x - w / 2, y - h / 2, w * 0.5, h);
  }
  g.restore();
}

/** A box seen from above at a slant: `w` along the lower right, `d` along the lower left, `h` up. Returns the roof's four corners. */
function box(g: Ctx, x: number, y: number, w: number, d: number, h: number, wall: string): [P, P, P, P] {
  const s = 0.5, front: P = [x, y], right: P = [x + w, y - w * s], left: P = [x - d, y - d * s], back: P = [x + w - d, y - (w + d) * s], up = ([a, b]: P): P => [a, b - h];
  shape(g, [front, right, [right[0] + h * 0.45, right[1] + h * 0.1], [front[0] + h * 0.45, front[1] + h * 0.12]], 'rgba(30,26,18,.24)');
  shape(g, [front, left, up(left), up(front)], shade(wall, 0.12)); shape(g, [front, right, up(right), up(front)], shade(wall, -0.24));
  return [up(front), up(right), up(back), up(left)];
}
function flatTop(g: Ctx, [f, r, b, l]: [P, P, P, P], tone: string): void { shape(g, [f, r, b, l], tone); }
function gable(g: Ctx, [f, r, b, l]: [P, P, P, P], rise: number, tone: string): void {
  const m = (p: P, q: P): P => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - rise], a = m(f, l), z = m(r, b);
  shape(g, [l, a, z, b], shade(tone, 0.2)); shape(g, [f, a, l], shade(tone, 0.34)); shape(g, [f, r, z, a], shade(tone, -0.08)); g.strokeStyle = alpha('#ffffff', 0.25); g.lineWidth = 0.5; g.beginPath(); g.moveTo(...a); g.lineTo(...z); g.stroke();
}
function hip(g: Ctx, [f, r, b, l]: [P, P, P, P], rise: number, tone: string, flare = 0): void {
  const top: P = [(l[0] + r[0]) / 2, (f[1] + b[1]) / 2 - rise], o = (p: P): P => [p[0] + (p[0] - top[0]) * flare, p[1] + (p[1] - top[1] - rise) * flare];
  const [F, R, B, L] = [f, r, b, l].map(o); shape(g, [B, R, top], shade(tone, -0.06)); shape(g, [L, B, top], shade(tone, 0.12)); shape(g, [L, F, top], shade(tone, 0.24)); shape(g, [F, R, top], shade(tone, -0.16));
}
function dome(g: Ctx, x: number, y: number, w: number, tone: string): void { const f = g.createLinearGradient(x - w, y - w, x + w, y); f.addColorStop(0, shade(tone, 0.45)); f.addColorStop(0.5, tone); f.addColorStop(1, shade(tone, -0.35)); g.fillStyle = f; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.15, y - w * 0.9, x - w * 0.4, y - w * 1.2, x, y - w * 1.5); g.bezierCurveTo(x + w * 0.4, y - w * 1.2, x + w * 1.15, y - w * 0.9, x + w, y); g.closePath(); g.fill(); }
function spire(g: Ctx, x: number, y: number, w: number, h: number, wall: string, roof: string): void { const top = box(g, x, y, w, w, h, wall); hip(g, top, h * 0.75, roof); }
function windows(g: Ctx, x: number, y: number, w: number, d: number, h: number, lit: string, step = 2.6): void {
  g.strokeStyle = lit; g.lineWidth = 0.75; for (let z = 2; z < h - 0.8; z += step) { g.beginPath(); g.moveTo(x + 0.7, y - z - 0.35); g.lineTo(x + w - 0.6, y - z - (w - 0.6) * 0.5); g.moveTo(x - 0.7, y - z - 0.35); g.lineTo(x - d + 0.6, y - z - (d - 0.6) * 0.5); g.stroke(); }
}
const WALLS: Record<Manner, string[]> = { west: ['#efe3c6', '#e2cfa8', '#f4ecd9', '#d9bf98'], dry: ['#e6cd9c', '#d8b983', '#efdcb4', '#cfab78'], india: ['#ead2a4', '#e0b98a', '#f1e0bd', '#d59a76'], east: ['#f0e6d2', '#d8c4a4', '#e9dcc4', '#c9a27c'], africa: ['#cf9d64', '#b9834e', '#dbb27c', '#c48d58'], america: ['#efe2c2', '#d9b48a', '#c98a66', '#f3ead6'] };
const ROOFS: Record<Manner, string[]> = { west: ['#c4603c', '#b04e34', '#d07848'], dry: ['#e2c792', '#d4b47c', '#ecd6a8'], india: ['#c98052', '#d9b27c', '#b8684a'], east: ['#5f7480', '#4f6a6c', '#7a8a86'], africa: ['#c9a254', '#b58d44', '#d6b568'], america: ['#c9a254', '#b0854a', '#d8bc7c'] };

/** One ordinary house of a manner and age, standing at (x, y). */
function house(g: Ctx, x: number, y: number, k: number, manner: Manner, age: number, r: Rand): void {
  const wall = pick(r, WALLS[manner]), roof = pick(r, ROOFS[manner]), w = (5 + r() * 2.6) * k, d = (4.2 + r() * 1.8) * k, h = (3.6 + r() * 2.4) * k * (age >= 2 && manner === 'west' ? 1.25 : 1);
  if (age >= 5) { // plain modern houses and blocks
    if (r() < 0.45) { const tall = h * (1.4 + r() * 1.6), t = box(g, x, y, w, d, tall, pick(r, ['#e9e4d8', '#d8cfc0', '#cfd6dc', '#e2c9a8'])); flatTop(g, t, '#c9c8c2'); windows(g, x, y, w, d, tall, 'rgba(70,95,120,.55)'); } else gable(g, box(g, x, y, w, d, h, pick(r, ['#f2ece0', '#e6dccb', '#dfe5e8'])), h * 0.7, pick(r, ['#a9573f', '#7d5a4a', '#5f6e7b', '#b8794f']));
    return;
  }
  if (age === 4 && manner !== 'africa' && r() < 0.75) { const tall = h * 1.45; gable(g, box(g, x, y, w, d, tall, pick(r, ['#b56a4c', '#a45b42', '#cbb08c', '#c4835f'])), h * 0.6, pick(r, ['#5e6470', '#6b5a52', '#8a4a38'])); windows(g, x, y, w, d, tall, 'rgba(245,225,170,.6)', 3); return; }
  if (manner === 'africa' || (manner === 'america' && age < 3 && r() < 0.6) || (age === 0 && manner !== 'dry' && r() < 0.55)) { // round huts
    const R = w * 0.56; g.fillStyle = 'rgba(30,26,18,.24)'; g.beginPath(); g.ellipse(x + R * 0.6, y - R * 0.1, R * 1.2, R * 0.5, 0, 0, TAU); g.fill(); g.fillStyle = shade(wall, -0.1); g.fillRect(x - R * 0.8, y - h * 0.8, R * 1.6, h * 0.7); g.beginPath(); g.ellipse(x, y - h * 0.12, R * 0.8, R * 0.36, 0, 0, TAU); g.fill();
    shape(g, [[x - R * 1.2, y - h * 0.68], [x, y - h * 1.9], [x + R * 0.2, y - h * 0.5]], shade('#d2ac5c', 0.12)); shape(g, [[x + R * 1.2, y - h * 0.68], [x, y - h * 1.9], [x + R * 0.2, y - h * 0.5]], '#a37e3a'); return;
  }
  const top = box(g, x, y, w, d, h, wall);
  if (manner === 'dry' || (manner === 'india' && r() < 0.6) || (manner === 'america' && age < 3)) { flatTop(g, top, shade(roof, 0.12)); const [f, rr, b, l] = top; g.strokeStyle = shade(wall, 0.3); g.lineWidth = 0.7; g.beginPath(); g.moveTo(...l); g.lineTo(...f); g.lineTo(...rr); g.lineTo(...b); g.closePath(); g.stroke(); if (age >= 2 && r() < 0.16) dome(g, (l[0] + rr[0]) / 2, (f[1] + b[1]) / 2, w * 0.36, pick(r, ['#f0e2c0', '#69b0ac'])); }
  else if (manner === 'east') hip(g, top, h * 0.85, roof, 0.2); else gable(g, top, h * 0.78, age === 0 ? '#c2a052' : roof);
}
/** The building a town is known by. */
function pride(g: Ctx, x: number, y: number, k: number, manner: Manner, age: number, year: number): void {
  const pyramid = (steps: number, wall: string, flight: boolean): void => { for (let i = 0; i < steps; i++) { const w = (17 - i * (13 / steps)) * k; flatTop(g, box(g, x, y - i * 3.4 * k - i * (13 / steps) * k * 0.5, w, w, 3.6 * k, wall), shade(wall, 0.24)); } if (flight) { g.strokeStyle = shade(wall, 0.45); g.lineWidth = 2.6 * k; g.beginPath(); g.moveTo(x + 7 * k, y - 4 * k); g.lineTo(x + 2.4 * k, y - 3.4 * k * steps - 6 * k); g.stroke(); } };
  if (age >= 5) return;
  if (manner === 'america' && age < 3) { pyramid(5, '#dcc9a0', true); flatTop(g, box(g, x, y - 23.5 * k, 4 * k, 4 * k, 4 * k, '#c4553a'), '#e8d8b0'); return; }
  if (manner === 'dry') {
    if (age < 1) { pyramid(4, '#cfa468', true); return; }
    if (age === 1) { const t = box(g, x, y, 18 * k, 13 * k, 8 * k, '#ead7ae'); flatTop(g, t, '#d9bf8c'); columns(g, x, y, 18 * k, 13 * k, 8 * k); return; }
    flatTop(g, box(g, x, y, 15 * k, 15 * k, 7 * k, '#eedfba'), '#f5ebcf'); dome(g, x, y - 14 * k, 7 * k, '#3fa3a8'); for (const [dx, dy] of [[-15, -7.5], [15, -7.5]] as P[]) { box(g, x + dx * k, y + dy * k, 2 * k, 2 * k, 21 * k, '#f3e8cd'); dome(g, x + dx * k, y + dy * k - 21 * k, 1.9 * k, '#3fa3a8'); } return;
  }
  if (manner === 'india') { for (let i = 0; i < 5; i++) { const w = (12 - i * 2) * k; flatTop(g, box(g, x, y - i * 5.2 * k - i * k, w, w, 5.4 * k, i % 2 ? '#e8b987' : '#d99767'), '#f3d7ac'); } dome(g, x, y - 33 * k, 2.6 * k, '#e9c55a'); return; }
  if (manner === 'east') { for (let i = 0; i < 4; i++) { const w = (11 - i * 1.8) * k, yy = y - i * 7 * k - i * 0.9 * k; hip(g, box(g, x, yy, w, w, 5.4 * k, '#b5402e'), 3 * k, '#4d6a68', 0.3); } g.strokeStyle = '#e0b84a'; g.lineWidth = k; g.beginPath(); g.moveTo(x, y - 36 * k); g.lineTo(x, y - 42 * k); g.stroke(); return; }
  if (manner === 'africa') { flatTop(g, box(g, x, y, 13 * k, 10 * k, 9 * k, '#c08a50'), '#d9ab70'); for (const dx of [-6, 0, 7]) { const t = box(g, x + dx * k, y - Math.abs(dx) * 0.5 * k, 3.4 * k, 3.4 * k, 14 * k, '#c9955a'); hip(g, t, 4 * k, '#b27c44'); } return; }
  if (age <= 1) { const w = 19 * k, d = 11 * k; flatTop(g, box(g, x, y, w + 2, d + 2, 2 * k, '#e9e0cc'), '#f4eedf'); const t = box(g, x, y - 2.4 * k, w, d, 7.5 * k, '#f3ecdc'); columns(g, x, y - 2.4 * k, w, d, 7.5 * k); gable(g, t, 5 * k, year < -500 ? '#c2a052' : '#c8674a'); return; }
  if (age === 4) { gable(g, box(g, x, y, 21 * k, 12 * k, 9 * k, '#d9cfb8'), 5 * k, '#66788a'); const t = box(g, x - 11 * k, y - 5 * k, 5 * k, 5 * k, 24 * k, '#c9a987'); hip(g, t, 9 * k, '#4f6b74'); return; }
  gable(g, box(g, x, y, 20 * k, 9 * k, 11 * k, '#e5dcc6'), 7 * k, age === 3 ? '#b5563c' : '#71818c'); // a church, domed in the early modern age
  if (age === 3) { dome(g, x + 3 * k, y - 19 * k, 6 * k, '#7fa7a0'); g.strokeStyle = '#e0b84a'; g.lineWidth = k; g.beginPath(); g.moveTo(x + 3 * k, y - 28 * k); g.lineTo(x + 3 * k, y - 32 * k); g.stroke(); }
  spire(g, x - 6 * k, y - 1.5 * k, 5 * k, 19 * k, '#ddd2b8', age === 3 ? '#7fa7a0' : '#5b6b78');
}
function columns(g: Ctx, x: number, y: number, w: number, d: number, h: number): void { g.lineWidth = 0.9; for (let i = 0.8; i < w; i += 2.4) { g.strokeStyle = 'rgba(255,252,240,.95)'; g.beginPath(); g.moveTo(x + i, y - i * 0.5); g.lineTo(x + i, y - i * 0.5 - h); g.stroke(); } for (let i = 0.8; i < d; i += 2.4) { g.strokeStyle = 'rgba(120,100,70,.4)'; g.beginPath(); g.moveTo(x - i, y - i * 0.5); g.lineTo(x - i, y - i * 0.5 - h); g.stroke(); } }
function tower(g: Ctx, x: number, y: number, w: number, h: number, age: number, r: Rand): void {
  if (age === 5) { const wall = pick(r, ['#d9c6a4', '#c9b8a2', '#b7a08a', '#cfd3d2']), t = box(g, x, y, w, w, h * 0.72, wall); windows(g, x, y, w, w, h * 0.72, 'rgba(66,80,98,.6)'); flatTop(g, t, shade(wall, 0.2)); const k = w * 0.62, y2 = y - h * 0.72 - (w - k) * 0.5, u = box(g, x, y2, k, k, h * 0.28, wall); windows(g, x, y2, k, k, h * 0.28, 'rgba(66,80,98,.6)'); if (r() < 0.4) hip(g, u, h * 0.16, '#6f9a8c'); else flatTop(g, u, shade(wall, 0.3)); return; }
  const glass = pick(r, ['#7fb4d4', '#6aa3c9', '#94c6d8', '#a7bccb', '#5f8fb5']), t = box(g, x, y, w, w, h, glass); windows(g, x, y, w, w, h, 'rgba(240,250,255,.5)', 2.2); flatTop(g, t, shade(glass, 0.42));
  shape(g, [[x - w * 0.7, y - w * 0.35 - h], [x - w * 0.4, y - w * 0.2 - h], [x - w * 0.4, y - w * 0.2], [x - w * 0.7, y - w * 0.35]], 'rgba(255,255,255,.28)'); if (h > 42 && r() < 0.6) { g.strokeStyle = '#e8eef2'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y - h - w * 0.5); g.lineTo(x, y - h - w * 0.5 - 9); g.stroke(); }
}
function works(g: Ctx, x: number, y: number, k: number, smoky: boolean): void {
  const wall = smoky ? '#a45b42' : '#cdd3d6'; for (let i = 0; i < 3; i++) { const t = box(g, x - i * 5 * k, y - i * 2.5 * k, 11 * k, 5 * k, 5.4 * k, wall); gable(g, t, 2.6 * k, smoky ? '#5e6470' : '#9fb0ba'); }
  if (smoky) for (const dx of [4, 10]) { box(g, x + dx * k, y - 10 * k, 1.9 * k, 1.9 * k, 17 * k, '#8d4c38'); for (let i = 0; i < 4; i++) glow(g, x + (dx + 1 + i * 3) * k, y - (30 + i * 3) * k, (3 + i * 1.2) * k, (2.4 + i) * k, '#5f5a58', 0.5 - i * 0.09); }
}
function streets(g: Ctx, r: Rand, reach: number, tone: string, edge: string): void {
  g.save(); g.beginPath(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * TAU, w = reach * (0.86 + r() * 0.2); const x = Math.cos(a) * w * 50, y = Math.sin(a) * w * 44; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath();
  g.fillStyle = tone; g.globalAlpha = 0.82; g.fill(); g.globalAlpha = 1; g.clip(); g.strokeStyle = edge; g.lineWidth = 1.7;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(-80 + i * 17, -40); g.lineTo(80 + i * 17, 40); g.moveTo(80 + i * 17, -40); g.lineTo(-80 + i * 17, 40); g.stroke(); } g.restore();
}
/** A ring of wall with towers, drawn in two halves so the houses stand between them. */
function wallRing(g: Ctx, reach: number, manner: Manner, front: boolean): void {
  const tone = manner === 'dry' || manner === 'africa' ? '#d3ad74' : manner === 'east' ? '#a9a08f' : manner === 'india' ? '#c9825c' : '#bdb5a2', n = 12, h = 5.4, at = (i: number): P => { const a = (i / n) * TAU; return [Math.cos(a) * reach * 50, Math.sin(a) * reach * 43]; };
  for (let i = 0; i < n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1); if ((ay + by) / 2 > 0 !== front) continue; shape(g, [[ax, ay], [bx, by], [bx, by - h], [ax, ay - h]], shade(tone, (ax + bx) / 2 < 0 ? 0.14 : -0.16)); g.strokeStyle = shade(tone, 0.45); g.lineWidth = 1.1; g.setLineDash([1.5, 1.2]); g.beginPath(); g.moveTo(ax, ay - h); g.lineTo(bx, by - h); g.stroke(); g.setLineDash([]); }
  for (let i = 0; i < n; i++) { const [x, y] = at(i); if (y > 0.5 !== front) continue; const t = box(g, x, y + 1.6, 3, 3, h + 2, tone); if (manner === 'west' || manner === 'east') hip(g, t, 4, manner === 'west' ? '#71818c' : '#4f6a6c', manner === 'east' ? 0.2 : 0); else flatTop(g, t, shade(tone, 0.3)); }
}

/** A city's own tile. Key: city:<tier 0-4>:<age 0-6>:<manner>:<variant>. */
export function cityImage(key: string, ratio = 2): Img {
  RATIO = ratio;
  const [, ts, as, manner] = key.split(':') as [string, string, string, Manner], tier = Number(ts), age = Number(as), r = rng(key), [c, g] = canvas(GW, GH);
  g.translate(GW / 2, GH / 2 + 6);
  const reach = [0.5, 0.64, 0.78, 0.9, 0.98][tier], modern = age >= 5, walled = age >= 0 && age <= 3 && tier >= 1 && !(manner === 'africa' && age < 2);
  glow(g, 0, 0, reach * 60, reach * 50, '#5a4a2c', 0.4); streets(g, r, reach, modern ? '#b9b7ae' : age === 4 ? '#b3a68c' : '#cdb685', modern ? '#e6e4dc' : '#e2d0a2');
  if (walled) wallRing(g, reach * 0.93, manner, false);
  const lots: [number, number, number][] = []; // x, y, nearness to the middle
  const gap = tier < 1 ? 10.5 : 9;
  for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const x = (a - b) * gap + (r() - 0.5) * 3, y = (a + b) * gap * 0.5 + (r() - 0.5) * 2, d = Math.hypot(x / 50, y / 43); if (d < reach * (walled ? 0.8 : 0.95)) lots.push([x, y, 1 - d / reach]); }
  lots.sort((p, q) => p[1] - q[1]);
  const lone = !modern && tier > 0, middle = lone ? 0.62 - tier * 0.02 : 2; let done = false;
  for (const [x, y, near] of lots) {
    if (lone && !done && y > 6) { done = true; pride(g, -1, 9, 0.8 + tier * 0.12, manner, age, age ? 0 : -900); }
    if (near > middle && y < 11) continue; // room for the great building
    if (modern && near > 0.3 && tier > 0 && r() < 0.4 + tier * 0.13) tower(g, x, y + 3, 5.4 + r() * 2.6, (8 + near * (9 + tier * 9.5) * (0.6 + r() * 0.8)) * (age === 6 ? 1.15 : 0.95), age, r);
    else if (age === 4 && near < 0.35 && tier > 1 && r() < 0.12) works(g, x, y + 3, 0.7, true);
    else if (modern && near < 0.25 && r() < 0.14) broad(g, x, y + 2, 3, '#6aa13a', r); else house(g, x, y + 3, 1, manner, age, r);
  }
  if (lone && !done) pride(g, -1, 9, 0.8 + tier * 0.12, manner, age, 0);
  if (walled) wallRing(g, reach * 0.93, manner, true);
  return soften(c);
}
/** Streets that have spread past the city's own tile. Key: sprawl:<thick 0-2>:<age>:<manner>:<variant>. */

// ---- Districts --------------------------------------------------------------------------------------------
/** Each quarter's own colour, on its kerb and roofs, so it can be told from far off. */
export const QUARTER_TONE: Record<QuarterKind, string> = { harbour: '#3f93a6', market: '#d8a63c', holy: '#e9e2d0', campus: '#4d7fb8', industry: '#c47a3f', camp: '#b4483c', theatre: '#8d62a8', homes: '#b8ad93', farms: '#a9b04e' };
const hexPath = (g: Ctx, k: number): void => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = ((60 * i - 30) * Math.PI) / 180; g.lineTo(Math.cos(a) * 57.7 * k, Math.sin(a) * 57.7 * k); } g.closePath(); };
/** Paved ground with a kerb in the quarter's colour. */
function plate(g: Ctx, tone: string, kerb: string, k = 0.86): void {
  g.lineJoin = 'round'; hexPath(g, k); g.lineWidth = 7; g.strokeStyle = 'rgba(50,42,24,.28)'; g.stroke(); g.strokeStyle = shade(tone, -0.16); g.lineWidth = 5; g.stroke();
  g.fillStyle = tone; g.fill(); g.strokeStyle = kerb; g.lineWidth = 1.8; g.globalAlpha = 0.85; g.stroke(); g.globalAlpha = 1;
  g.save(); hexPath(g, k * 0.97); g.clip(); g.strokeStyle = shade(tone, 0.22); g.lineWidth = 2.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-70, -35 * s); g.lineTo(70, 35 * s); g.stroke(); } g.restore();
}
type Piece = [x: number, y: number, draw: () => void];
/** Houses in the free ground; `room` says how near the middle they may come. */
function round(g: Ctx, r: Rand, manner: Manner, age: number, room: number, full: number, reach = 0.86): Piece[] {
  const out: Piece[] = [], gap = 9.6;
  for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) {
    const x = (a - b) * gap + (r() - 0.5) * 2.6, y = (a + b) * gap * 0.5 + (r() - 0.5) * 2, d = Math.max(Math.abs(x) / 50, (Math.abs(y) + Math.abs(x) * 0.577) / 57.7);
    if (d > reach || Math.hypot(x / 50, y / 40) < room || r() > full) continue;
    out.push([x, y, r() < 0.12 ? (): void => broad(g, x, y + 2, 3 + r(), pick(r, ['#6d9a3e', '#5f8c38']), r) : (): void => house(g, x, y + 3, 0.95, manner, age, r)]);
  }
  return out;
}
const paint = (list: Piece[]): void => list.sort((a, b) => a[1] - b[1]).forEach((p) => p[2]());
const flag = (g: Ctx, x: number, y: number, h: number, tone: string): void => { g.strokeStyle = '#5b4a34'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.stroke(); shape(g, [[x, y - h], [x + h * 0.55, y - h * 0.84], [x, y - h * 0.66]], tone); };
function hall(g: Ctx, x: number, y: number, w: number, d: number, h: number, wall: string, roof: string, manner: Manner): void {
  const t = box(g, x, y, w, d, h, wall);
  if (manner === 'east') hip(g, t, h * 0.8, roof, 0.18); else if (manner === 'dry') flatTop(g, t, shade(roof, 0.25)); else gable(g, t, h * 0.7, roof);
}
function ship(g: Ctx, x: number, y: number, k: number, age: number): void {
  g.fillStyle = 'rgba(12,40,56,.35)'; g.beginPath(); g.ellipse(x + k, y + k * 0.8, 8 * k, 2.6 * k, 0, 0, TAU); g.fill();
  if (age >= 5) { shape(g, [[x - 10 * k, y - 3 * k], [x + 10 * k, y - 3 * k], [x + 8 * k, y + 1.4 * k], [x - 8.5 * k, y + 1.4 * k]], '#a4483c'); const tones = ['#4d7fb8', '#d8a63c', '#7f9a57', '#c47a3f', '#d9d6cc']; for (let i = 0; i < 6; i++) { g.fillStyle = tones[i % 5]; g.fillRect(x + (-8.6 + i * 2.4) * k, y - (5.4 + (i % 2) * 2) * k, 2.2 * k, (2.4 + (i % 2) * 2) * k); } g.fillStyle = '#f0eee6'; g.fillRect(x + 6 * k, y - 8.4 * k, 2.4 * k, 5.4 * k); return; }
  shape(g, [[x - 7.5 * k, y - 3.4 * k], [x + 7.5 * k, y - 3 * k], [x + 5 * k, y + 1.2 * k], [x - 5 * k, y + 1.2 * k]], age === 4 ? '#3f4348' : '#7a5230');
  if (age === 4) { g.fillStyle = '#d9d2c0'; g.fillRect(x - 3 * k, y - 5.6 * k, 6 * k, 2.4 * k); g.fillStyle = '#a4483c'; g.fillRect(x - 1 * k, y - 10 * k, 1.9 * k, 4.6 * k); glow(g, x + 3 * k, y - 12 * k, 4 * k, 2.4 * k, '#5f5a58', 0.5); return; }
  g.strokeStyle = '#5b4328'; g.lineWidth = 0.8 * k; for (const m of age >= 2 ? [-2.6, 2.4] : [0]) { g.beginPath(); g.moveTo(x + m * k, y - 3 * k); g.lineTo(x + m * k, y - 15 * k); g.stroke(); shape(g, [[x + (m - 3) * k, y - 14 * k], [x + (m + 2.6) * k, y - 13.4 * k], [x + (m + 3.4) * k, y - 5.4 * k], [x + (m - 2.4) * k, y - 5 * k]], '#f0e7d0'); }
}
/** Directions of the board's neighbours: east, west, north-east, north-west, south-east, south-west. */
const TOWARDS: P[] = [[1, 0], [-1, 0], [0.5, -0.866], [-0.5, -0.866], [0.5, 0.866], [-0.5, 0.866]];

/** One district. Key: q:<kind>:<age 0-6>:<manner>:<variant>:<direction of the sea, or of the city>:<thickness 0-2>. */
export function quarterImage(key: string, ratio = 2): Img {
  RATIO = ratio;
  const [, kind, as, manner, , ds, ts] = key.split(':') as [string, QuarterKind, string, Manner, string, string, string];
  const age = Number(as), thick = Number(ts), r = rng(key), [c, g] = canvas(GW, GH), modern = age >= 5, tone = QUARTER_TONE[kind], full = [0.35, 0.7, 0.95][thick];
  const ground = modern ? '#bdb9ad' : age === 4 ? '#b8ab90' : '#cbb88c', wall = WALLS[manner][0], stone = manner === 'dry' || manner === 'africa' ? '#e3cc9c' : '#e4dcc8';
  g.translate(GW / 2, GH / 2 + 6);
  if (kind === 'farms') {
    farms(g, manner === 'east' || manner === 'india', r, 1.15);
    if (age >= 2 && age <= 4 && manner === 'west') { const x = 22, y = -14; hip(g, box(g, x, y, 5, 5, 11, '#efe6d0'), 5, '#8a5a3c'); g.strokeStyle = '#f4eedd'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const a = i * (TAU / 4) + 0.5; g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + Math.cos(a) * 9, y - 12 + Math.sin(a) * 9); g.stroke(); } }
    paint(round(g, r, manner, age, 0, 0.09, 0.7)); return soften(c);
  }
  if (kind === 'homes') { plate(g, ground, shade(ground, 0.3), thick === 2 ? 0.92 : 0.8); paint(round(g, r, manner, age, 0, full, thick === 2 ? 0.92 : 0.8).map((p) => (modern && thick === 2 && r() < 0.3 ? [p[0], p[1], (): void => tower(g, p[0], p[1] + 3, 5 + r() * 2, 10 + r() * (age === 6 ? 20 : 13), age, r)] : p))); return soften(c); }
  if (kind === 'harbour') {
    const [dx, dy] = TOWARDS[Number(ds)] ?? TOWARDS[0], sea: P = [dx * 46, dy * 46];
    plate(g, ground, tone, 0.86);
    g.save(); hexPath(g, 1.02); g.clip(); g.fillStyle = shade(stone, -0.2); g.beginPath(); g.arc(sea[0], sea[1], 40, 0, TAU); g.fill(); g.fillStyle = '#3f8ba5'; g.beginPath(); g.arc(sea[0], sea[1], 37.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(190,226,230,.28)'; for (let i = 0; i < 16; i++) { const a = r() * TAU, q = r() * 34; g.fillRect(sea[0] + Math.cos(a) * q, sea[1] + Math.sin(a) * q, 5, 0.9); }
    g.strokeStyle = shade(modern ? '#b9b6ac' : '#9b7a50', -0.1); g.lineWidth = 3.4; for (const t of [-0.75, 0.05, 0.8]) { const ax = Math.atan2(-dy, -dx) + t; g.beginPath(); g.moveTo(sea[0] + Math.cos(ax) * 38, sea[1] + Math.sin(ax) * 38); g.lineTo(sea[0] + Math.cos(ax) * 17, sea[1] + Math.sin(ax) * 17); g.stroke(); } g.restore();
    const at = (a: number, q: number): P => { const base = Math.atan2(-dy, -dx) + a; return [sea[0] + Math.cos(base) * q, sea[1] + Math.sin(base) * q]; };
    const list: Piece[] = round(g, r, manner, age, 0, full).filter(([x, y]) => Math.hypot(x - sea[0], y - sea[1]) > 57);
    for (const a of [-0.45, 0.35]) { const [x, y] = at(a, 50); list.push([x, y, (): void => hall(g, x, y + 3, 13, 7, 6, modern ? '#d5dadc' : wall, modern ? '#5d94a4' : shade(tone, -0.05), manner)]); }
    for (const a of [-0.36, 0.46]) { const [x, y] = at(a, 25); list.push([x, y, (): void => ship(g, x, y, 1, age)]); }
    const [lx, ly] = at(-1.15, 45); list.push([lx, ly, (): void => { const t = box(g, lx, ly, 4, 4, 17, '#f0e9d8'); hip(g, t, 4, '#b4483c'); }]);
    if (age >= 4) for (const a of [-0.02, 0.62]) { const [x, y] = at(a, 42); list.push([x, y, (): void => { g.strokeStyle = age === 4 ? '#4b4f54' : '#d08a34'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x, y - 17); g.lineTo(x + 3, y); g.moveTo(x, y - 17); g.lineTo(x + dx * 13, y - 19 + dy * 5); g.stroke(); }]); }
    paint(list); return soften(c);
  }
  plate(g, ground, tone);
  const list = round(g, r, manner, age, { market: 0.44, holy: 0.5, campus: 0.56, industry: 0.6, camp: 0.72, theatre: 0.58 }[kind], full);
  const tree = (x: number, y: number, w = 3.6): void => { list.push([x, y, (): void => (manner === 'dry' ? palm(g, x, y + 2, 11, r) : broad(g, x, y + 2, w, pick(r, ['#6d9a3e', '#5f8c38']), r))]); };
  if (kind === 'market') {
    g.fillStyle = shade(stone, 0.1); g.beginPath(); g.ellipse(0, 4, 27, 17, 0, 0, TAU); g.fill();
    if (modern) for (const [x, y, h] of [[-13, 0, 26], [4, -5, 40], [16, 5, 22], [-2, 11, 16]]) list.push([x, y, (): void => { tower(g, x, y, 7, h * (age === 6 ? 1.15 : 0.9), age, r); shape(g, [[x - 6, y - 5], [x, y - 2], [x + 6, y - 5], [x, y + 0.5]], tone); }]);
    else {
      list.push([0, -8, (): void => { hall(g, -2, -7, 19, 9, 8, stone, tone, manner); if (age) columns(g, -2, -7, 19, 9, 8); }]);
      for (const [x, y] of [[-20, 3], [-10, 8], [2, 13], [13, 8], [22, 2], [-2, 3], [9, 0]]) list.push([x, y, (): void => { const cloth = pick(r, [tone, '#b4483c', '#5b86a8', '#efe6cf', '#7f9a57']), t = box(g, x, y, 4.6, 3.8, 3, '#8a6a42'); hip(g, t, 2.4, cloth, 0.22); }]);
    }
  } else if (kind === 'holy') {
    g.fillStyle = '#8fae57'; g.beginPath(); g.ellipse(0, 3, 29, 19, 0, 0, TAU); g.fill(); g.strokeStyle = '#efe6cf'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 21); g.lineTo(0, 4); g.stroke();
    const old: Manner = manner === 'america' && age >= 3 ? 'west' : manner; list.push([0, 10, (): void => pride(g, 0, 11, 0.98, old, Math.min(age, 3), -300)]);
    for (const [x, y] of [[-25, -2], [-22, 12], [24, -2], [22, 13], [-9, 20], [10, 20]]) tree(x, y);
  } else if (kind === 'campus') {
    g.fillStyle = '#8fb058'; g.beginPath(); g.ellipse(0, 5, 30, 19, 0, 0, TAU); g.fill(); const roof = tone, w = modern ? '#e3e6e6' : stone;
    list.push([0, -9, (): void => { hall(g, 2, -7, 21, 8, 8, w, roof, manner); if (modern) windows(g, 2, -7, 21, 8, 8, 'rgba(70,110,150,.6)'); else if (age) columns(g, 2, -7, 21, 8, 8); }]);
    list.push([-21, 6, (): void => hall(g, -21, 9, 6, 11, 6, w, roof, manner)], [20, 6, (): void => hall(g, 18, 9, 7, 11, 6, w, roof, manner)]);
    list.push([0, 12, (): void => { const t = box(g, 0, 13, 7, 7, modern ? 14 : 8, w); void t; dome(g, 0, 13 - 7 - (modern ? 14 : 8) * 0.95, 4.6, shade(roof, 0.12)); }]); for (const [x, y] of [[-9, 4], [9, 4], [-10, 20], [11, 20]]) tree(x, y, 3.2);
  } else if (kind === 'industry') {
    const smoky = age < 6; if (age >= 4) { g.strokeStyle = '#6a5d4c'; g.lineWidth = 1; for (const o of [0, 3.4]) { g.beginPath(); g.moveTo(-46, 6 + o); g.lineTo(20, 39 + o); g.stroke(); } }
    if (age < 4) for (const [x, y] of [[-14, -5], [10, -8], [-3, 10], [18, 8]]) list.push([x, y, (): void => { hall(g, x, y, 9, 6, 5.4, wall, shade(tone, -0.12), manner); glow(g, x + 2, y - 15, 4.5, 4, '#6a625c', 0.5); }]);
    else { list.push([-6, -8, (): void => works(g, 2, -8, 1.25, smoky)], [16, 8, (): void => works(g, 16, 10, 1.1, smoky)]); for (const [x, y] of [[-22, 6], [-14, 10]]) list.push([x, y, (): void => { const h = 11, w = 4.4; g.fillStyle = '#c9c4b6'; g.fillRect(x - w, y - h, w * 2, h); g.fillStyle = '#9d978a'; g.fillRect(x + w * 0.2, y - h, w * 0.8, h); g.beginPath(); g.ellipse(x, y, w, w * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = tone; g.beginPath(); g.ellipse(x, y - h, w, w * 0.45, 0, 0, TAU); g.fill(); }]); }
  } else if (kind === 'camp') {
    g.fillStyle = '#c0a876'; g.beginPath(); g.ellipse(0, 0, 34, 28, 0, 0, TAU); g.fill(); const walled = age <= 3; if (walled) wallRing(g, 0.7, manner, false);
    for (const [x, y] of [[-14, -8], [2, -13], [-17, 4], [15, -5]]) list.push([x, y, (): void => hall(g, x, y + 2, 11, 5.4, 4.6, modern ? '#a9ab8e' : wall, modern ? '#6f7656' : tone, manner)]);
    for (const [x, y] of [[4, 8], [-5, 13], [13, 9]]) list.push([x, y, (): void => (modern ? void hall(g, x, y, 5, 3, 2.2, '#6f7656', '#7f8762', 'dry') : shape(g, [[x - 4, y], [x, y - 7], [x + 4, y]], '#efe6cf'))]);
    list.push([0, 1, (): void => { flag(g, 0, 2, 20, tone); }]); if (walled) list.push([99, 99, (): void => wallRing(g, 0.7, manner, true)]);
  } else {
    if (age === 1 && (manner === 'west' || manner === 'dry')) list.push([0, 8, (): void => { g.fillStyle = 'rgba(30,26,18,.25)'; g.beginPath(); g.ellipse(4, 7, 30, 19, 0, 0, TAU); g.fill(); g.fillStyle = shade(stone, -0.22); g.beginPath(); g.ellipse(0, 4, 28, 18, 0, 0, TAU); g.fill(); g.fillRect(-28, -5, 56, 9); for (let i = 0; i < 5; i++) { g.fillStyle = shade(stone, 0.3 - i * 0.11); g.beginPath(); g.ellipse(0, -5 + i * 1.1, 28 - i * 3.4, 18 - i * 2.4, 0, 0, TAU); g.fill(); } g.fillStyle = '#d8bd84'; g.beginPath(); g.ellipse(0, 0.6, 12, 6.6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(60,48,30,.55)'; for (let i = -6; i <= 6; i++) { const a = (i / 7) * 1.35, x = Math.sin(a) * 27, y = 4 + Math.cos(a) * 17.4; g.fillRect(x - 1, y - 6, 2, 4.2); } }]);
    else { list.push([0, 4, (): void => { hall(g, 0, 3, 24, 14, modern ? 9 : 10, modern ? '#e6e4e8' : stone, tone, manner); if (!modern && age) columns(g, 0, 3, 24, 14, 10); if (modern) windows(g, 0, 3, 24, 14, 9, 'rgba(120,90,160,.5)'); else dome(g, 5, -16, 5.4, shade(tone, 0.2)); }]); g.fillStyle = shade(stone, 0.12); g.beginPath(); g.ellipse(0, 14, 24, 11, 0, 0, TAU); g.fill(); list.push([-3, 17, (): void => { g.fillStyle = '#8fc0cc'; g.beginPath(); g.ellipse(-3, 16, 5.4, 2.8, 0, 0, TAU); g.fill(); g.strokeStyle = '#f0ebdc'; g.lineWidth = 1.2; g.stroke(); }]); for (const [x, y] of [[-24, 8], [22, 14], [12, 21], [-16, 20]]) tree(x, y, 3.2); }
  }
  paint(list);
  return soften(c);
}
