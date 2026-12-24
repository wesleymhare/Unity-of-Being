/**
 * The tiles' own paint (docs/TILES.md, "The look of the land"): soft-edged ground, craggy mountains, clumped woods, ice and reefs,
 * beaches, and cities in seven ages and six manners that spill over the tiles round them. Bright, painterly and seen from above at
 * a slant, as Civilization VI's board is; every shape here is drawn by this file and none is taken from a game.
 * Units: a hex is 100 wide and 115.5 tall. Light comes from the upper left. Each picture is made once, from its key.
 */
import type { Land, Manner } from './lands.ts';

/** Pixels per unit of the picture being made; tileImage() sets it. */
let RATIO = 2;
const TAU = Math.PI * 2;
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
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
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

// ---- Ground ------------------------------------------------------------------------------------------------
/** Middle, light and dark of each kind of ground, and the colour of its small marks. */
export const GROUND: Record<Land | 'town' | 'sea1' | 'sea2' | 'sea3' | 'sea4', [string, string, string, string]> = {
  grass: ['#8db644', '#a9cd58', '#739c38', '#5f8a2e'], lush: ['#74ad3d', '#93c84f', '#5b9133', '#47802a'], plains: ['#c5b552', '#dccd6b', '#a99a43', '#8f8436'],
  savanna: ['#cdb351', '#e3cd6c', '#ab963f', '#8c8a35'], steppe: ['#c9bf78', '#dcd592', '#ada462', '#96904f'], scrub: ['#b9ad59', '#cfc474', '#978f47', '#6f7a37'],
  moor: ['#8c9150', '#a4a864', '#74763f', '#7c5a68'], alpine: ['#9fae62', '#bcc982', '#828f4e', '#f0f0e2'], desert: ['#e6c98a', '#f5dfa8', '#d0ad6c', '#bd985a'],
  dunes: ['#ecc983', '#fbe3aa', '#d3a963', '#c0924c'], stony: ['#cfae7a', '#e2c796', '#ad8d5e', '#8e7350'], redland: ['#cd7c46', '#e29a5e', '#ab5f34', '#8c4c2a'],
  oasis: ['#e6c98a', '#f5dfa8', '#d0ad6c', '#5f9a3a'], flood: ['#a9b44c', '#c4cb63', '#83973b', '#5f8a2e'], tundra: ['#a3a27d', '#bdbd9b', '#878768', '#736f58'],
  snow: ['#e6eef2', '#ffffff', '#c6d6e0', '#aabfcd'], woods: ['#7fa63f', '#94bb4e', '#668b33', '#547a2b'], taiga: ['#78955a', '#8faa70', '#607c48', '#4d6a3b'],
  jungle: ['#5c9438', '#74ab48', '#467a2c', '#37691f'], marsh: ['#7f9a58', '#98b16e', '#647f49', '#54703c'], mangrove: ['#6f9857', '#89b06c', '#547b46', '#456c39'],
  sea1: ['#46adc4', '#6cc6d2', '#3a9dba', '#b5e8ea'], sea2: ['#2f8db0', '#3f9dbd', '#27809f', '#7fc4d8'], sea3: ['#257a9f', '#2f89ae', '#1f6d92', '#5fa9c6'], sea4: ['#1f6a90', '#28779e', '#1a5d82', '#4f97b8'],
  lake: ['#3f9dbd', '#5fbcd2', '#2f81a5', '#8fd4e0'], town: ['#bdae84', '#d2c59c', '#9f9069', '#857753'] };

/** A small repeating tile of ground for the far view, in the same colours. Key: pat:<land>. */
export function patternImage(key: string): Img | null {
  const tones = GROUND[key.slice(4) as Land];
  if (!tones) return null;
  const S = 64, r = rng(key), [c, g] = canvas(S, S), [mid, light, dark, mark] = tones;
  g.fillStyle = mid; g.fillRect(0, 0, S, S);
  const wrap = (draw: () => void): void => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.save(); g.translate(dx, dy); draw(); g.restore(); } };
  for (let i = 0; i < 12; i++) { const x = r() * S, y = r() * S, w = 8 + r() * 12, t = i % 2 ? light : dark; wrap(() => glow(g, x, y, w, w * 0.7, t, 0.4)); }
  g.lineWidth = 0.8;
  for (let i = 0; i < 40; i++) { const x = r() * S, y = r() * S, t = pick(r, [light, dark, mark]); wrap(() => { g.strokeStyle = alpha(t, 0.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 1); g.stroke(); }); }
  return image(c);
}

const GW = 128, GH = 144;
/** One hex of ground with a soft, uneven edge that runs a little into its neighbours. Key: g:<land>:<variant>. */
export function groundImage(key: string): Img | null {
  const land = key.split(':')[1] as Land | 'sea1' | 'sea2' | 'sea3' | 'sea4', tones = GROUND[land];
  if (!tones) return null;
  const r = rng(key), [c, g] = canvas(GW, GH), [mid, light, dark, mark] = tones;
  g.fillStyle = mid; g.fillRect(0, 0, GW, GH);
  g.translate(GW / 2, GH / 2);
  for (let i = 0; i < 16; i++) { const [x, y] = spot(r, 1.25), w = 13 + r() * 20; glow(g, x, y, w, w * 0.6, i % 2 ? light : dark, 0.42); }
  // the sun from the upper left
  glow(g, -26, -34, 60, 44, light, 0.4); glow(g, 34, 42, 54, 36, dark, 0.38);
  const stroke = (n: number, tone: string, a: number, draw: (x: number, y: number) => void, w = 0.8): void => { g.strokeStyle = alpha(tone, a); g.lineWidth = w; for (let i = 0; i < n; i++) { const [x, y] = spot(r, 1.15); g.beginPath(); draw(x, y); g.stroke(); } };
  const tuft = (h: number) => (x: number, y: number): void => { for (const d of [-1.3, 0, 1.3]) { g.moveTo(x + d * 0.6, y); g.lineTo(x + d * 1.5, y - h * (0.8 + r() * 0.4)); } };
  const stones = (n: number, tone: string, size: number): void => { for (const [x, y] of far(Array.from({ length: n }, () => spot(r, 1.05)))) { const w = size * (0.5 + r()); g.fillStyle = alpha(mark, 0.5); g.beginPath(); g.ellipse(x + w * 0.5, y + w * 0.35, w, w * 0.45, 0, 0, TAU); g.fill(); shape(g, [[x - w, y], [x - w * 0.5, y - w * 0.9], [x + w * 0.4, y - w], [x + w, y - w * 0.1], [x + w * 0.3, y + w * 0.3]], tone); shape(g, [[x + w * 0.4, y - w], [x + w, y - w * 0.1], [x + w * 0.3, y + w * 0.3], [x + w * 0.1, y - w * 0.4]], shade('#6b5a44', 0.12)); } };
  const flowers = (n: number, colours: string[]): void => { for (let i = 0; i < n; i++) { const [x, y] = spot(r, 1.05); g.fillStyle = pick(r, colours); g.beginPath(); g.arc(x, y, 0.55 + r() * 0.4, 0, TAU); g.fill(); } };
  const ripples = (n: number, bend: number, crisp: number): void => {
    for (let i = 0; i < n; i++) {
      const y = -66 + (i + 0.3 + r() * 0.4) * (132 / n), k = bend * (0.7 + r() * 0.6), at = r() * 30;
      const crest = (lift: number): void => { g.beginPath(); g.moveTo(-70, y + lift); for (let x = -70; x < 70; x += 28) g.quadraticCurveTo(x + 14 + at * 0.2, y + lift - k * (((x / 28) & 1) ? 1.6 : -0.4), x + 28, y + lift); };
      crest(1.8); g.strokeStyle = alpha(dark, crisp); g.lineWidth = 3.2; g.stroke(); crest(0); g.strokeStyle = alpha(light, crisp); g.lineWidth = 1.8; g.stroke();
    }
  };
  switch (land) {
    case 'grass': stroke(70, mark, 0.5, tuft(2.4)); stroke(40, light, 0.7, tuft(2)); flowers(12, ['#f7f2c8', '#f2d64b', '#e9eef7']); break;
    case 'lush': stroke(110, mark, 0.5, tuft(3)); stroke(50, light, 0.7, tuft(2.6)); flowers(9, ['#f28ab0', '#f7f2c8', '#ffd24d']); break;
    case 'plains': stroke(110, mark, 0.42, tuft(3)); stroke(60, light, 0.75, tuft(3)); break;
    case 'savanna': stroke(90, mark, 0.45, tuft(3.4)); stroke(60, light, 0.8, tuft(3)); glow(g, 14, -8, 22, 12, '#8fa544', 0.35); break;
    case 'steppe': stroke(90, mark, 0.4, tuft(2)); stroke(50, light, 0.7, tuft(2)); ripples(4, 2, 0.16); break;
    case 'scrub': stones(6, '#ddd2ac', 1.8); stroke(60, mark, 0.45, tuft(2.4)); break;
    case 'moor': for (let i = 0; i < 9; i++) { const [x, y] = spot(r); glow(g, x, y, 8 + r() * 7, 5, '#9a6480', 0.42); } stroke(70, mark, 0.35, tuft(2)); stones(4, '#aaa99a', 1.8); break;
    case 'alpine': stones(9, '#b9b6a6', 2.2); flowers(16, ['#ffffff', '#c9b0f0', '#f2d64b']); break;
    case 'desert': ripples(7, 3, 0.32); break;
    case 'dunes': ripples(7, 9, 0.6); break;
    case 'stony': stones(17, '#dbc19a', 2.7); break;
    case 'redland': ripples(4, 4, 0.3); stones(6, '#df9a68', 2); stroke(26, '#93a05a', 0.7, tuft(2.4)); break;
    case 'oasis': ripples(6, 4, 0.35); glow(g, 0, 4, 42, 27, '#7da945', 0.95); glow(g, 0, 4, 30, 18, '#6d9f3c', 0.9); break;
    case 'flood': glow(g, 0, 0, 62, 40, '#86ad42', 0.75); stroke(60, mark, 0.5, tuft(2.6)); for (let i = 0; i < 5; i++) { const [x, y] = spot(r, 0.8); g.fillStyle = alpha('#7a5a34', 0.35); g.beginPath(); g.ellipse(x, y, 8, 2.6, -0.3, 0, TAU); g.fill(); } break;
    case 'tundra': for (let i = 0; i < 9; i++) { const [x, y] = spot(r); glow(g, x, y, 6 + r() * 9, 4, '#eef2f2', 0.75); } stroke(50, mark, 0.45, tuft(1.5)); flowers(12, ['#b5564a', '#c98f3f']); stones(5, '#b4b2a2', 1.8); break;
    case 'snow': ripples(5, 5, 0.5); for (let i = 0; i < 6; i++) { const [x, y] = spot(r); glow(g, x, y, 12, 5, '#9fbdd2', 0.35); } break;
    case 'woods': case 'taiga': case 'jungle': stroke(60, mark, 0.45, tuft(2.4)); break;
    case 'marsh': case 'mangrove': for (let i = 0; i < 8; i++) { const [x, y] = spot(r), w = 7 + r() * 9; g.fillStyle = alpha('#3f7f86', 0.75); g.beginPath(); g.ellipse(x, y, w, w * 0.4, 0, 0, TAU); g.fill(); g.strokeStyle = alpha('#b6dcd2', 0.55); g.lineWidth = 0.8; g.beginPath(); g.ellipse(x - 1, y - 0.6, w * 0.7, w * 0.24, 0, Math.PI, TAU); g.stroke(); } break;
    case 'sea1': case 'sea2': case 'sea3': case 'sea4': stroke(9, mark, 0.32, (x, y) => { g.moveTo(x - 5, y); g.quadraticCurveTo(x, y - 2.2, x + 5, y); }, 0.9); break;
    case 'lake': stroke(26, mark, 0.5, (x, y) => { g.moveTo(x - 4, y); g.quadraticCurveTo(x, y - 2, x + 4, y); }, 1); break;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  soften(c, r, land === 'lake' ? 1 : land.startsWith('sea') ? 1.22 : 1.12);
  return image(c);
}
/** Fades a picture out just past the hex's edge, unevenly. */
function soften(c: HTMLCanvasElement, r: Rand, reach: number): void {
  const [m, k] = canvas(c.width / RATIO, c.height / RATIO), steps = 9, wave = Array.from({ length: 24 }, () => r());
  k.translate(c.width / RATIO / 2, c.height / RATIO / 2);
  for (let i = 0; i < steps; i++) {
    const size = reach + 0.03 - (i / steps) * (reach - 0.94);
    k.beginPath();
    for (let p = 0; p < 24; p++) {
      const side = Math.floor(p / 4), t = (p % 4) / 4, a = ((60 * side - 30) * Math.PI) / 180, b = a + Math.PI / 3, w = 57.735 * size * (1 + (wave[p] - 0.5) * 0.1 * (reach > 1 ? 1 : 0.2));
      const x = (Math.cos(a) * (1 - t) + Math.cos(b) * t) * w, y = (Math.sin(a) * (1 - t) + Math.sin(b) * t) * w;
      if (p) k.lineTo(x, y); else k.moveTo(x, y);
    }
    k.closePath(); k.fillStyle = `rgba(0,0,0,${i === steps - 1 ? 1 : 0.24})`; k.fill();
  }
  const g = c.getContext('2d')!;
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over';
}

// ---- Shore and sea -------------------------------------------------------------------------------------------
/** The six sides in the order of grid.ts `edge()`: corner numbers. */
const SIDES: [number, number][] = [[0, 1], [3, 4], [5, 0], [4, 5], [1, 2], [2, 3]];
const corner = (k: number, size = 1): P => { const a = ((60 * k - 30) * Math.PI) / 180; return [Math.cos(a) * 57.735 * size, Math.sin(a) * 57.735 * size]; };
/** Beach and surf along the sides that touch water. Key: b:<bits of the sides>:<sand|rock|ice>. */
export function beachImage(key: string): Img {
  const [, bits, kind] = key.split(':'), mask = Number(bits), r = rng(key), [c, g] = canvas(GW, GH);
  g.translate(GW / 2, GH / 2);
  const [sand, wet] = kind === 'ice' ? ['#f4f8fa', '#c9dde7'] : kind === 'rock' ? ['#b8b09a', '#8d8873'] : ['#f3e2ae', '#dcc286'];
  const lines: P[][] = [];
  SIDES.forEach(([a, b], d) => {
    if (!(mask & (1 << d))) return;
    const [ax, ay] = corner(a), [bx, by] = corner(b), nx = (ax + bx) / 100, ny = (ay + by) / 100, pts: P[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, out = i % 8 ? (r() - 0.5) * 5 : 0; pts.push([ax + (bx - ax) * t + nx * out, ay + (by - ay) * t + ny * out]); }
    lines.push(pts);
  });
  const run = (pts: P[], out: number): void => { g.beginPath(); pts.forEach(([x, y], i) => { const l = Math.hypot(x, y), k = (l + out) / l; if (i) g.lineTo(x * k, y * k); else g.moveTo(x * k, y * k); }); };
  for (const [w, out, tone, a] of [[15, 5, '#7fd6d8', 0.35], [9, 3.5, '#a6e6e0', 0.45], [2, 6.5, '#ffffff', 0.55], [6.5, 0.5, wet, 1], [5, -1.6, sand, 1], [7, -4, sand, 0.4], [1, 3.4, '#ffffff', 0.85]] as [number, number, string, number][])
    for (const pts of lines) { run(pts, out); g.strokeStyle = alpha(tone, a); g.lineWidth = w; g.stroke(); }
  if (kind === 'rock') for (const pts of lines) for (const [x, y] of pts) if (r() < 0.45) { const w = 1.6 + r() * 2; shape(g, [[x - w, y], [x - w * 0.4, y - w * 1.3], [x + w * 0.5, y - w], [x + w, y + 0.6]], '#a39c88'); shape(g, [[x + w * 0.1, y - w * 1.1], [x + w * 0.5, y - w], [x + w, y + 0.6], [x + w * 0.1, y + 0.4]], '#6f6a5b'); }
  return image(c);
}
/** Key: s:<reef|ice|kelp>:<variant>. */
export function seaImage(key: string): Img {
  const kind = key.split(':')[1], r = rng(key), [c, g] = canvas(GW, GH);
  g.translate(GW / 2, GH / 2);
  if (kind === 'ice') {
    for (const [x, y] of far(Array.from({ length: 9 }, () => spot(r, 0.95)))) {
      const w = 7 + r() * 11, pts: P[] = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + r() * 0.5; return [x + Math.cos(a) * w * (0.8 + r() * 0.3), y + Math.sin(a) * w * 0.55 * (0.8 + r() * 0.3)]; });
      shape(g, pts.map(([a, b]) => [a + 1, b + 4]), 'rgba(18,70,100,.35)'); shape(g, pts.map(([a, b]) => [a, b + 2.4]), '#8fc2d8'); shape(g, pts, '#f6fbfd'); glow(g, x + w * 0.2, y + 1, w * 0.6, w * 0.3, '#c3dfec', 0.8);
      if (r() < 0.3) { shape(g, [[x - 5, y], [x - 1, y - 11], [x + 1, y]], '#ffffff'); shape(g, [[x - 1, y - 11], [x + 6, y], [x + 1, y]], '#a9cfe2'); }
    }
  } else if (kind === 'reef') {
    glow(g, 0, 0, 52, 38, '#7fe3d6', 0.6);
    for (let i = 0; i < 34; i++) { const [x, y] = spot(r, 0.75), w = 1.6 + r() * 3.4, tone = pick(r, ['#f28f7c', '#f6b65f', '#d97fb4', '#5fc7a0', '#f3e3a6', '#a986d9']); g.fillStyle = alpha('#17617a', 0.4); g.beginPath(); g.ellipse(x + 1, y + 1.4, w, w * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = alpha(tone, 0.92); g.beginPath(); g.ellipse(x, y, w, w * 0.62, r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(x - w * 0.3, y - w * 0.2, w * 0.35, w * 0.2, 0, 0, TAU); g.fill(); }
  } else for (let i = 0; i < 26; i++) { const [x, y] = spot(r, 0.6); g.strokeStyle = alpha(pick(r, ['#2f8a70', '#4a9a72']), 0.5); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 3, y - 3, x - 3, y - 6, x + 1, y - 9); g.stroke(); }
  return image(c);
}

// ---- Trees ---------------------------------------------------------------------------------------------------
const under = (g: Ctx, x: number, y: number, w: number): void => { g.fillStyle = 'rgba(24,38,12,.32)'; g.beginPath(); g.ellipse(x + w * 0.45, y + w * 0.12, w * 1.05, w * 0.42, 0, 0, TAU); g.fill(); };
function broad(g: Ctx, x: number, y: number, w: number, tone: string, r: Rand): void {
  under(g, x, y, w); g.fillStyle = '#5b4327'; g.fillRect(x - w * 0.12, y - w * 0.7, w * 0.24, w * 0.8);
  const lumps: [number, number, number][] = [[0.36, -0.85, 0.66], [-0.42, -0.9, 0.62], [0, -1.35, 0.76]];
  for (const [dx, dy, k] of lumps) { g.fillStyle = shade(tone, -0.34); g.beginPath(); g.arc(x + dx * w + w * 0.1, y + dy * w + w * 0.12, w * k, 0, TAU); g.fill(); }
  for (const [dx, dy, k] of lumps) { g.fillStyle = tone; g.beginPath(); g.arc(x + dx * w - w * 0.05, y + dy * w - w * 0.05, w * k * 0.86, 0, TAU); g.fill(); }
  for (const [dx, dy, k] of lumps) { g.fillStyle = shade(tone, 0.26); g.beginPath(); g.arc(x + dx * w - w * 0.24, y + dy * w - w * 0.26, w * k * (0.42 + r() * 0.1), 0, TAU); g.fill(); }
}
function pine(g: Ctx, x: number, y: number, h: number, tone: string, snowy: boolean): void {
  under(g, x, y, h * 0.26); g.fillStyle = '#4a3823'; g.fillRect(x - h * 0.04, y - h * 0.2, h * 0.08, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const base = y - h * (0.12 + i * 0.25), w = h * (0.3 - i * 0.07), top = base - h * 0.42;
    shape(g, [[x - w, base], [x, top], [x + w, base], [x, base + h * 0.05]], shade(tone, -0.3)); shape(g, [[x - w, base], [x, top], [x + w * 0.12, base + h * 0.04]], shade(tone, 0.08 + i * 0.05));
    if (snowy) shape(g, [[x - w * 0.62, base - h * 0.13], [x, top], [x + w * 0.3, base - h * 0.22], [x - w * 0.1, base - h * 0.14]], 'rgba(250,253,255,.9)');
  }
}
function palm(g: Ctx, x: number, y: number, h: number, r: Rand): void {
  under(g, x, y, h * 0.3); const lean = (r() - 0.5) * h * 0.35, tx = x + lean, ty = y - h;
  g.strokeStyle = '#7b5c36'; g.lineWidth = h * 0.085; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, tx, ty); g.stroke();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r() * 0.4, dx = Math.cos(a) * h * 0.42, dy = Math.sin(a) * h * 0.2; g.strokeStyle = i % 2 ? '#3a8436' : '#5aa844'; g.lineWidth = h * 0.09; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dx * 0.6, ty + dy - h * 0.16, tx + dx, ty + dy + h * 0.1); g.stroke(); }
}
function acacia(g: Ctx, x: number, y: number, w: number): void {
  under(g, x, y, w); g.strokeStyle = '#6a4d2c'; g.lineWidth = w * 0.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - w * 0.8); g.lineTo(x - w * 0.5, y - w * 1.25); g.moveTo(x, y - w * 0.8); g.lineTo(x + w * 0.5, y - w * 1.3); g.stroke();
  for (const [dy, k, tone] of [[-1.2, 1.15, '#5c7a2c'], [-1.36, 1.05, '#7f9e3c'], [-1.46, 0.6, '#a3bb58']] as [number, number, string][]) { g.fillStyle = tone; g.beginPath(); g.ellipse(x - (k < 0.7 ? w * 0.25 : 0), y + dy * w, w * k, w * k * 0.36, 0, 0, TAU); g.fill(); }
}
function bush(g: Ctx, x: number, y: number, w: number, tone: string): void { under(g, x, y, w); g.fillStyle = shade(tone, -0.25); g.beginPath(); g.ellipse(x, y - w * 0.4, w, w * 0.75, 0, 0, TAU); g.fill(); g.fillStyle = shade(tone, 0.14); g.beginPath(); g.ellipse(x - w * 0.25, y - w * 0.62, w * 0.62, w * 0.42, 0, 0, TAU); g.fill(); }
function cypress(g: Ctx, x: number, y: number, h: number): void { under(g, x, y, h * 0.2); g.fillStyle = '#35562c'; g.beginPath(); g.ellipse(x, y - h * 0.5, h * 0.15, h * 0.52, 0, 0, TAU); g.fill(); g.fillStyle = '#5b8040'; g.beginPath(); g.ellipse(x - h * 0.05, y - h * 0.55, h * 0.06, h * 0.4, 0, 0, TAU); g.fill(); }
function cactus(g: Ctx, x: number, y: number, h: number): void { under(g, x, y, h * 0.3); g.strokeStyle = '#4f7f3c'; g.lineWidth = h * 0.17; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.moveTo(x, y - h * 0.4); g.lineTo(x + h * 0.3, y - h * 0.45); g.lineTo(x + h * 0.3, y - h * 0.75); g.moveTo(x, y - h * 0.3); g.lineTo(x - h * 0.28, y - h * 0.36); g.lineTo(x - h * 0.28, y - h * 0.6); g.stroke(); }
/** What grows on a kind of land, farthest first. `k` thins it out and leaves the middle alone for a town. */
function plants(g: Ctx, land: Land, r: Rand, k = 1, where: (r: Rand) => P = (q) => spot(q, 0.93)): void {
  const spread = (n: number): P[] => far(Array.from({ length: Math.round(n * k) }, () => where(r)));
  switch (land) {
    case 'woods': for (const [x, y] of spread(44)) broad(g, x, y + 5, 5 + r() * 2.2, pick(r, ['#5f9a34', '#6da83c', '#4f8a30', '#7fae42', '#8aa23a']), r); break;
    case 'taiga': for (const [x, y] of spread(46)) pine(g, x, y + 6, 15 + r() * 7, pick(r, ['#3f7044', '#4a7d4a', '#37643f']), false); break;
    case 'jungle': for (const [x, y] of spread(52)) if (r() < 0.24) palm(g, x, y + 5, 16 + r() * 5, r); else broad(g, x, y + 6, 5.4 + r() * 2.8, pick(r, ['#3d8a30', '#2f7a2c', '#4f9c36', '#5fae3e']), r); break;
    case 'mangrove': for (const [x, y] of spread(19)) broad(g, x, y + 4, 4.4 + r() * 1.8, pick(r, ['#4b8a45', '#3c7a3c']), r); break;
    case 'marsh': for (const [x, y] of spread(26)) { g.strokeStyle = r() < 0.5 ? '#6f8a3a' : '#93a550'; g.lineWidth = 0.9; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 0.7, y); g.lineTo(x + i * 1.6, y - 6 - r() * 4); g.stroke(); } if (r() < 0.5) { g.fillStyle = '#7a4a28'; g.fillRect(x - 0.6, y - 10, 1.3, 3.6); } } break;
    case 'savanna': for (const [x, y] of spread(5)) acacia(g, x, y + 5, 5.5 + r() * 3); break;
    case 'scrub': for (const [x, y] of spread(13)) if (r() < 0.25) cypress(g, x, y + 4, 13 + r() * 4); else bush(g, x, y, 2.4 + r() * 2, pick(r, ['#75883c', '#8a9a4e', '#657a38'])); break;
    case 'oasis': glowPool(g); for (const [x, y] of far(Array.from({ length: 9 }, (_, i): P => { const a = (i / 9) * TAU + r() * 0.4; return [Math.cos(a) * 25, 4 + Math.sin(a) * 15]; }))) palm(g, x, y, 16 + r() * 6, r); break;
    case 'flood': for (const [x, y] of spread(6)) palm(g, x, y + 4, 13 + r() * 4, r); break;
    case 'desert': case 'stony': for (const [x, y] of spread(2)) if (r() < 0.5) bush(g, x, y, 2, '#8f8f4c'); break;
    case 'redland': for (const [x, y] of spread(6)) bush(g, x, y, 2.6 + r() * 1.6, '#8a9a56'); break;
    case 'grass': case 'lush': case 'plains': for (const [x, y] of spread(land === 'plains' ? 2 : 4)) broad(g, x, y + 4, 4 + r() * 1.6, pick(r, ['#6aa138', '#5c9434']), r); break;
    case 'tundra': for (const [x, y] of spread(3)) pine(g, x, y + 3, 8 + r() * 3, '#5b7a5a', true); break;
  }
}
function glowPool(g: Ctx): void { g.fillStyle = '#caa964'; g.beginPath(); g.ellipse(0, 5, 21, 11.5, 0, 0, TAU); g.fill(); g.fillStyle = '#2f9fb8'; g.beginPath(); g.ellipse(0, 5, 19, 10, 0, 0, TAU); g.fill(); g.fillStyle = '#6fd0d8'; g.beginPath(); g.ellipse(-3, 3, 12, 5, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(-4, 3, 8, 2.6, 0, Math.PI, TAU); g.stroke(); }

// ---- Hills and mountains -------------------------------------------------------------------------------------
const BARE: Partial<Record<Land, [string, string]>> = { desert: ['#d9b276', '#96703f'], dunes: ['#d9b276', '#96703f'], stony: ['#c8a06a', '#7f6040'], redland: ['#cf7a45', '#823f22'], oasis: ['#d9b276', '#96703f'], flood: ['#d9b276', '#96703f'],
  savanna: ['#b69a6a', '#6e5a3c'], scrub: ['#c2b48f', '#7d7259'], steppe: ['#b3a27c', '#6f634a'], plains: ['#a99c80', '#655c49'] };
function hill(g: Ctx, x: number, y: number, w: number, h: number, land: Land, r: Rand): void {
  const [mid, light, dark] = GROUND[land];
  glow(g, x + w * 0.22, y + 1, w * 0.62, h * 0.5, '#2a3010', 0.34);
  const top = (): void => { g.beginPath(); g.moveTo(x - w / 2, y); g.bezierCurveTo(x - w * 0.3, y - h * 0.16, x - w * 0.24, y - h, x - w * 0.03, y - h); g.bezierCurveTo(x + w * 0.18, y - h, x + w * 0.26, y - h * 0.24, x + w / 2, y); g.quadraticCurveTo(x, y + h * 0.3, x - w / 2, y); g.closePath(); };
  const f = g.createLinearGradient(x - w * 0.35, y - h, x + w * 0.42, y);
  f.addColorStop(0, shade(light, 0.2)); f.addColorStop(0.4, light); f.addColorStop(0.62, mid); f.addColorStop(1, shade(dark, -0.1)); top(); g.fillStyle = f; g.fill();
  g.save(); top(); g.clip();
  shape(g, [[x - w * 0.02, y - h * 1.02], [x + w * 0.1, y - h * 0.62], [x + w * 0.04, y - h * 0.3], [x + w * 0.14, y + h * 0.3], [x + w * 0.6, y + h * 0.3], [x + w * 0.4, y - h]], alpha(dark, 0.42)); // the side away from the sun
  glow(g, x - w * 0.16, y - h * 0.62, w * 0.2, h * 0.34, light, 0.6);
  g.strokeStyle = alpha(GROUND[land][3], 0.55); g.lineWidth = 0.8;
  for (let i = 0; i < 7; i++) { const a = x + (r() - 0.5) * w * 0.7, b = y - r() * h * 0.6; g.beginPath(); g.moveTo(a, b); g.lineTo(a - 0.8, b - 2); g.moveTo(a, b); g.lineTo(a + 0.8, b - 2); g.stroke(); }
  g.restore();
}
/** A crag: a jagged ridge line with lit and shaded faces, gullies and snow. */
function crag(g: Ctx, x: number, y: number, w: number, h: number, rock: [string, string], snow: number, foot: string, r: Rand): void {
  glow(g, x + w * 0.24, y - 1, w * 0.62, h * 0.24, '#1c1c14', 0.5);
  const px = x + (r() - 0.5) * w * 0.14, top = y - h, side = (dir: number): P[] => { const out: P[] = []; for (let i = 1; i <= 5; i++) { const t = i / 5; out.push([px + dir * w * 0.5 * (t ** 0.86) * (i < 5 ? 0.9 + r() * 0.2 : 1), top + h * (t + (i < 5 ? (r() - 0.62) * 0.13 : 0))]); } return out; };
  const west = side(-1), east = side(1), ridge: P[] = [[px, top]];
  for (let i = 1; i <= 4; i++) ridge.push([px + (i % 2 ? 1 : -0.5) * w * 0.07 * i * 0.55 + w * 0.03 * i, top + (h * i) / 4]);
  const lit = g.createLinearGradient(px - w * 0.3, top, px, y); lit.addColorStop(0, shade(rock[0], 0.26)); lit.addColorStop(0.75, rock[0]); lit.addColorStop(1, shade(rock[0], -0.1));
  const dim = g.createLinearGradient(px, top, px + w * 0.3, y); dim.addColorStop(0, rock[1]); dim.addColorStop(0.75, shade(rock[1], -0.16)); dim.addColorStop(1, shade(rock[1], -0.24));
  shape(g, [[px, top], ...west, ...[...ridge].reverse()], lit); shape(g, [[px, top], ...east, ...[...ridge].reverse()], dim);
  // facets
  for (let i = 0; i < 4; i++) { const t = 0.22 + i * 0.18, a = west[Math.min(4, i + 1)], m = ridge[Math.min(4, i + 1)]; shape(g, [[px + (m[0] - px) * 0.6, top + h * (t - 0.08)], [a[0] * 0.55 + m[0] * 0.45, a[1]], [m[0] - w * 0.02, m[1] - h * 0.03]], alpha(rock[1], 0.42)); }
  for (let i = 0; i < 4; i++) { const a = east[Math.min(4, i + 1)], m = ridge[Math.min(4, i + 1)]; shape(g, [[m[0] + w * 0.02, m[1] - h * 0.22], [a[0] * 0.5 + m[0] * 0.5, a[1] - h * 0.02], [m[0] + w * 0.05, m[1] - h * 0.02]], alpha(rock[0], 0.4)); }
  g.save(); g.beginPath(); g.ellipse(x, y + h * 0.05, w * 0.6, h * 0.1, 0, 0, TAU); g.clip(); glow(g, x, y + h * 0.05, w * 0.6, h * 0.1, foot, 0.75); g.restore();
  if (snow > 0) {
    const cap = (edge: P[], tone: string): void => { const cut = Math.max(1, Math.round(snow * 5)), rim: P[] = edge.slice(0, cut), end = rim[rim.length - 1], mid = ridge[Math.min(4, cut)], teeth: P[] = []; for (let i = 1; i < 5; i++) { const t = i / 5; teeth.push([end[0] + (mid[0] - end[0]) * t, end[1] + (mid[1] - end[1]) * t + (i % 2 ? h * 0.1 : -h * 0.06)]); } shape(g, [[px, top - 0.6], ...rim, ...teeth, ...ridge.slice(0, Math.min(4, cut) + 1).reverse()], tone); };
    cap(east, '#b9cfe0'); cap(west, '#ffffff');
  }
}
function volcano(g: Ctx, r: Rand, land: Land): void {
  const snowy = land === 'snow' || land === 'tundra' || land === 'taiga' || land === 'moor';
  crag(g, 0, 34, 104, 74, ['#8d7a68', '#4a3f3a'], snowy ? 0.34 : 0, GROUND[land][0], r);
  shape(g, [[-17, -22], [-9, -34], [9, -34], [16, -21], [0, -14]], '#5a4a42'); g.fillStyle = '#2c2220'; g.beginPath(); g.ellipse(0, -33, 11, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = '#ff7a2a'; g.beginPath(); g.ellipse(0, -32, 8, 2.7, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd25a'; g.beginPath(); g.ellipse(-1, -32, 4, 1.3, 0, 0, TAU); g.fill();
  g.strokeStyle = '#f2641e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, -30); g.bezierCurveTo(-7, -18, -2, -8, -11, 6); g.stroke(); g.strokeStyle = '#ffc24a'; g.lineWidth = 0.9; g.stroke();
  for (let i = 0; i < 7; i++) glow(g, 3 + i * 3.4 + r() * 3, -39 - i * 3.6, 5 + i * 1.5, 4 + i * 1.1, i < 3 ? '#6b625e' : '#b8b2ac', 0.75 - i * 0.07);
}

// ---- Farms ---------------------------------------------------------------------------------------------------
function farms(g: Ctx, land: Land, r: Rand, k = 1): void {
  const wet = land === 'lush', tones = wet ? ['#7fc05a', '#97cf6e', '#6fb0a0', '#8cc65a'] : ['#e0c85a', '#c9b448', '#a6bd4c', '#d9a94a', '#8fb044'];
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

/** What stands on a land tile. Key: t:<land>:<relief 0-3, 3 a volcano>:<variant>:<snow 0|1>[:farm]. */
export function terrainImage(key: string): Img | null {
  const [, name, rel, , snowy, farm] = key.split(':'), land = name as Land, relief = Number(rel), r = rng(key), H = 170, [c, g] = canvas(GW, H);
  if (!GROUND[land]) return null;
  g.translate(GW / 2, H / 2);
  const tree: Land | null = land === 'woods' || land === 'taiga' || land === 'jungle' || land === 'mangrove' ? land : null;
  if (relief === 3) volcano(g, r, land);
  else if (relief === 2) {
    const rock = BARE[land] ?? ['#a39c8c', '#575248'] as [string, string], foot = GROUND[land][0], snow = snowy === '1' ? 0.62 : BARE[land] && land !== 'plains' && land !== 'steppe' ? 0 : 0.3;
    const list: [number, number, number, number][] = [[-19 + r() * 5, -7 + r() * 5, 58, 50 + r() * 9], [23 - r() * 5, -3 + r() * 6, 54, 43 + r() * 9], [-1 + r() * 7, 19 + r() * 3, 74, 62 + r() * 9], [-28 + r() * 4, 33, 40, 26 + r() * 6], [30 + r() * 4, 34, 38, 23 + r() * 6]];
    for (const [x, y, w, h] of list) crag(g, x, y, w, h, rock, h > 36 ? snow : 0, foot, r);
    if (tree || land === 'alpine') for (const [x, y] of far(Array.from({ length: 11 }, (): P => [(r() - 0.5) * 84, 32 + r() * 13]))) if (land === 'jungle' || land === 'woods') broad(g, x, y, 3.6 + r(), '#5c9434', r); else pine(g, x, y, 9 + r() * 4, '#3f7044', snowy === '1');
  } else if (relief === 1) {
    const list: P[] = pick<P[]>(r, [[[-22, -12], [21, -16], [-1, 9], [-28, 30], [27, 27]], [[6, -20], [-24, -2], [25, 6], [-4, 27]], [[-18, -18], [24, -8], [-20, 14], [18, 28]], [[16, -22], [-20, -6], [18, 10], [-16, 30]]]);
    for (const [x, y] of list) hill(g, x + (r() - 0.5) * 7, y + (r() - 0.5) * 6, 50 + r() * 22, 17 + r() * 13, land, r);
    if (land === 'moor' || land === 'alpine' || land === 'stony') for (const [x, y] of list.slice(1)) crag(g, x, y - 5, 17, 11 + r() * 5, BARE[land] ?? ['#b5b0a2', '#6b675c'], 0, GROUND[land][0], r);
    plants(g, land, r, tree ? 0.62 : 0.8);
  } else if (farm === 'farm') { farms(g, land, r); cottage(g, 9 - r() * 14, 6 + r() * 8, r); plants(g, land === 'lush' ? 'lush' : 'grass', r, 0.6); }
  else { if (land === 'snow') for (let i = 0; i < 2; i++) crag(g, (r() - 0.5) * 60, (r() - 0.3) * 40, 15, 9, ['#ffffff', '#a9c4d6'], 0, '#e6eef2', r); plants(g, land, r); }
  return image(c);
}

// ---- Buildings -------------------------------------------------------------------------------------------------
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
function cottage(g: Ctx, x: number, y: number, r: Rand): void { const t = box(g, x, y, 6, 4.4, 3.6, '#efe4c8'); gable(g, t, 3, pick(r, ['#b5563a', '#a97a40'])); }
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
function wall(g: Ctx, reach: number, manner: Manner, front: boolean): void {
  const tone = manner === 'dry' || manner === 'africa' ? '#d3ad74' : manner === 'east' ? '#a9a08f' : manner === 'india' ? '#c9825c' : '#bdb5a2', n = 12, h = 5.4, at = (i: number): P => { const a = (i / n) * TAU; return [Math.cos(a) * reach * 50, Math.sin(a) * reach * 43]; };
  for (let i = 0; i < n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1); if ((ay + by) / 2 > 0 !== front) continue; shape(g, [[ax, ay], [bx, by], [bx, by - h], [ax, ay - h]], shade(tone, (ax + bx) / 2 < 0 ? 0.14 : -0.16)); g.strokeStyle = shade(tone, 0.45); g.lineWidth = 1.1; g.setLineDash([1.5, 1.2]); g.beginPath(); g.moveTo(ax, ay - h); g.lineTo(bx, by - h); g.stroke(); g.setLineDash([]); }
  for (let i = 0; i < n; i++) { const [x, y] = at(i); if (y > 0.5 !== front) continue; const t = box(g, x, y + 1.6, 3, 3, h + 2, tone); if (manner === 'west' || manner === 'east') hip(g, t, 4, manner === 'west' ? '#71818c' : '#4f6a6c', manner === 'east' ? 0.2 : 0); else flatTop(g, t, shade(tone, 0.3)); }
}

/** A city's own tile. Key: city:<tier 0-4>:<age 0-6>:<manner>:<variant>. */
export function cityImage(key: string): Img {
  const [, ts, as, manner] = key.split(':') as [string, string, string, Manner], tier = Number(ts), age = Number(as), r = rng(key), H = 180, [c, g] = canvas(GW, H);
  g.translate(GW / 2, H / 2 + 6);
  const reach = [0.5, 0.64, 0.78, 0.9, 0.98][tier], modern = age >= 5, walled = age >= 0 && age <= 3 && tier >= 1 && !(manner === 'africa' && age < 2);
  glow(g, 0, 0, reach * 60, reach * 50, '#5a4a2c', 0.4); streets(g, r, reach, modern ? '#b9b7ae' : age === 4 ? '#b3a68c' : '#cdb685', modern ? '#e6e4dc' : '#e2d0a2');
  if (walled) wall(g, reach * 0.93, manner, false);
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
  if (walled) wall(g, reach * 0.93, manner, true);
  return image(c);
}
/** Streets that have spread past the city's own tile. Key: sprawl:<thick 0-2>:<age>:<manner>:<variant>. */
export function sprawlImage(key: string): Img {
  const [, ts, as, manner] = key.split(':') as [string, string, string, Manner], thick = Number(ts), age = Number(as), r = rng(key), H = 180, [c, g] = canvas(GW, H);
  g.translate(GW / 2, H / 2 + 6);
  const modern = age >= 5;
  if (thick) streets(g, r, thick === 2 ? 1.02 : 0.88, modern ? '#bcbab0' : age === 4 ? '#b9ac90' : '#cbb788', modern ? '#e6e4dc' : '#e2d0a2'); else if (!modern || r() < 0.5) farms(g, 'grass', r, 0.7);
  const lots: P[] = [], gap = [14, 11, 9.4][thick], full = [0.32, 0.72, 0.94][thick];
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const x = (a - b) * gap + (r() - 0.5) * 4, y = (a + b) * gap * 0.5 + (r() - 0.5) * 3; if (Math.hypot(x / 50, y / 43) < (thick ? 0.96 : 0.8) && r() < full) lots.push([x, y]); }
  far(lots); const odd = Math.floor(lots.length * (0.3 + r() * 0.4));
  lots.forEach(([x, y], i) => {
    if (i === odd && age === 4 && thick) works(g, x, y + 3, 0.85, true); else if (i === odd && modern && thick === 1) works(g, x, y + 3, 0.9, false);
    else if (modern && thick === 2 && r() < 0.32) tower(g, x, y + 3, 5 + r() * 2, 11 + r() * (age === 6 ? 20 : 13), age, r);
    else if (r() < (thick === 2 ? 0.05 : 0.2)) (manner === 'dry' ? palm(g, x, y + 3, 10, r) : broad(g, x, y + 3, 3.1 + r(), pick(r, ['#6aa13a', '#5c9434']), r));
    else house(g, x, y + 3, thick ? 1 : 1.05, manner, age, r);
  });
  return image(c);
}

const MAKERS: Record<string, (key: string) => Img | null> = { pat: patternImage, g: groundImage, t: terrainImage, b: beachImage, s: seaImage, city: cityImage, sprawl: sprawlImage };
/** Pixels per unit for far, middle and near views, so a wide view does not hold full-size pictures. */
export const SIZES: Record<string, number> = { s: 0.75, m: 1.25, l: 2 };
/** The picture for a map image key, `<key>@<s|m|l>` (patterns have no size), with its pixel ratio; null if the key is not a tile picture. */
export function tileImage(id: string): { image: Img; ratio: number } | null {
  const [key, size] = id.split('@'), make = MAKERS[key.split(':')[0]];
  if (!make) return null;
  RATIO = SIZES[size] ?? 2;
  try { const made = make(key); return made && { image: made, ratio: RATIO }; } finally { RATIO = 2; }
}
