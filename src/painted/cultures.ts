/**
 * More building looks for painted towns (owner, 23 Dec 2026: "new culutres and sies for the city icons").
 * They join the nineteen looks of src/painted/variety.ts and replace none of them: `cityLook` there gives a
 * share of the towns of a region one of these. The six invented ones at the end are only placed by hand.
 * Decoration, not a record of any town (docs/PAINTED.md).
 */
import { block, dark, dome, eaves, flat, from, hut, INK, lowRoof, minaret, onion, pagoda, poly, skyscraper, smoke, spire, steps, type Build, type Style } from './brush.ts';
import { gradientFill, type G } from './stamps.ts';

type Pair = [string, string];
const STONE: Pair = ['#dccfae', '#8a7c5e'], WHITE: Pair = ['#fbf6ea', '#aaa190'], BRICK: Pair = ['#b8604a', '#6a3228'];
const line = (g: G, colour: string, width: number, ...p: number[]): void => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const pole = (g: G, x: number, y: number, h: number, colour = '#d9b95e'): void => line(g, colour, 0.55, x, y, x, y - h);
const cross = (g: G, x: number, y: number, s = 2): void => { pole(g, x, y, s); line(g, '#d9b95e', 0.5, x - s * 0.3, y - s * 0.65, x + s * 0.3, y - s * 0.65); };
const flag = (g: G, x: number, y: number, h: number, colour: string): void => { line(g, '#3a2c1e', 0.5, x, y, x, y - h); poly(g, colour, x, y - h, x + h * 0.55, y - h * 0.8, x, y - h * 0.62); };
/** A pointed roof seen from its corner, on a tower of the given width. */
const cap = (g: G, x: number, y: number, w: number, h: number, [a, b]: Pair): void => poly(g, gradientFill(g, x - w / 2, x + w / 2, a, b), x - w / 2, y, x, y - h, x + w / 2, y);
const windows = (g: G, x: number, y: number, w: number, rows: number, across: number, gap: number, colour = '#4a3a2c'): void => { g.fillStyle = colour; for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) g.fillRect(x - w * 0.36 + (i * w * 0.72) / Math.max(1, across - 1) - 0.25, y - gap * (j + 1), 0.6, 0.95); };
/** A house with its gable end to the viewer. */
const gable = (walls: Pair[], roofs: Pair[], tall = 0.62, beams?: string): Build => (g, x, y, w, r) => {
  const h = w * (0.5 + r() * 0.2), t = from(walls, r), k = w * 0.86;
  block(g, x, y, k, h, ...t);
  poly(g, gradientFill(g, x - k / 2, x + k / 2, ...from(roofs, r)), x - k * 0.6, y - h, x - k * 0.08, y - h - w * tall, x + k * 0.16, y - h - w * tall, x + k * 0.6, y - h);
  if (beams) { line(g, beams, 0.35, x - k * 0.42, y, x - k * 0.1, y - h); line(g, beams, 0.35, x + k * 0.42, y, x + k * 0.12, y - h); line(g, beams, 0.35, x - k / 2, y - h * 0.5, x + k / 2, y - h * 0.5); }
  dark(g, x - w * 0.09, y - h * 0.5, w * 0.14, h * 0.5);
};
/** A narrow house whose gable climbs in steps. */
const stepped = (walls: Pair[]): Build => (g, x, y, w, r) => {
  const t = from(walls, r), h = w * (0.62 + r() * 0.2), k = w * 0.7;
  block(g, x, y, k, h, ...t);
  for (let i = 1; i < 4; i++) block(g, x, y - h - (i - 1) * w * 0.13, k * (1 - i * 0.24), w * 0.13, ...t);
  windows(g, x, y - h * 0.3, k, 2, 2, w * 0.2, '#f2e4b6'); dark(g, x - w * 0.07, y - h * 0.36, w * 0.14, h * 0.36);
};
const roundHut = (walls: Pair, roof: Pair): Build => (g, x, y, w) => { block(g, x, y, w * 0.66, w * 0.32, ...walls); dome(g, x, y - w * 0.26, w * 0.46, ...roof, 0.95); dark(g, x - w * 0.08, y - w * 0.25, w * 0.15, w * 0.25); };
/** A tower of square storeys, each smaller, under one spire. */
const belfry = (walls: Pair, roof: Pair, tall = 1.5): Build => (g, x, y, w) => { block(g, x, y, w * 0.5, w * tall, ...walls); block(g, x, y - w * tall, w * 0.38, w * 0.34, ...walls); g.fillStyle = '#4a3a2c'; g.fillRect(x - w * 0.09, y - w * tall - w * 0.26, w * 0.18, w * 0.2); cap(g, x, y - w * (tall + 0.34), w * 0.5, w * 0.7, roof); };
/** A great domed hall with smaller domes on its shoulders. */
const domed = (walls: Pair, lead: Pair, side = 0.3): Build => (g, x, y, w) => { block(g, x, y, w * 1.5, w * 0.5, ...walls); for (const d of [-0.5, 0.5]) dome(g, x + d * w, y - w * 0.48, w * side, ...lead, 0.9); block(g, x, y - w * 0.46, w * 0.86, w * 0.24, ...walls); dome(g, x, y - w * 0.68, w * 0.46, ...lead, 0.92); windows(g, x, y - w * 0.08, w * 1.4, 1, 7, w * 0.2); };

const CONCRETE: Pair[] = [['#d2d0c6', '#86867e'], ['#c4c8c4', '#767c7a'], ['#d8cdb6', '#8c8068']];

export const CULTURES = {
  // ---- Europe ------------------------------------------------------------------------------------------
  gothic: {
    home: gable([['#efe4c8', '#9a8c6e'], ['#e4d2ac', '#8e7a58'], ['#d9c49c', '#7e6a4a']], [['#6a7280', '#363c48'], ['#7e5644', '#442c24'], ['#8a6a4a', '#4c3828']], 0.7, 'rgba(70,46,28,.8)'),
    mark: belfry(STONE, ['#66707e', '#343a46'], 1.35),
    grand: (g, x, y, w) => {
      block(g, x + w * 0.1, y, w * 1.35, w * 0.7, '#e4d9bc', '#93866a'); poly(g, gradientFill(g, x - w * 0.6, x + w * 0.8, '#6f7a88', '#3a414e'), x - w * 0.5, y - w * 0.7, x - w * 0.2, y - w * 1.15, x + w * 0.62, y - w * 1.15, x + w * 0.82, y - w * 0.7);
      for (let i = 0; i < 5; i++) line(g, 'rgba(110,98,74,.8)', 0.5, x + w * (0.05 + i * 0.16), y, x + w * (0.05 + i * 0.16), y - w * 0.62);
      for (const d of [-0.66, -0.2]) { block(g, x + d * w, y + 0.4, w * 0.36, w * 1.35, '#efe5ca', '#9a8d70'); cap(g, x + d * w, y - w * 1.3, w * 0.4, w * 0.75, ['#6f7a88', '#3a414e']); }
      g.fillStyle = '#4a6a94'; g.beginPath(); g.arc(x - w * 0.43, y - w * 0.72, w * 0.13, 0, 7); g.fill(); g.strokeStyle = '#efe5ca'; g.lineWidth = 0.35; g.stroke(); dark(g, x - w * 0.51, y - w * 0.36, w * 0.16, w * 0.36);
    }, wall: ['#a49a86', '#d8d0ba'], ground: 'rgba(146,130,94,.9)',
  },
  hanse: {
    home: stepped([['#c4684c', '#713528'], ['#d08a5c', '#7c4a30'], ['#e2d2ae', '#93815e'], ['#a8523e', '#5c2a22']]),
    mark: belfry(BRICK, ['#7fae98', '#3d6a5a'], 1.5),
    grand: (g, x, y, w) => { block(g, x + w * 0.25, y, w * 1.2, w * 0.62, ...BRICK); poly(g, gradientFill(g, x - w * 0.4, x + w * 0.9, '#8c4a3a', '#4c241e'), x - w * 0.4, y - w * 0.62, x - w * 0.15, y - w * 1.1, x + w * 0.7, y - w * 1.1, x + w * 0.9, y - w * 0.62); for (const d of [-0.62, -0.2]) { block(g, x + d * w, y + 0.4, w * 0.4, w * 1.2, '#c4684c', '#6c3428'); cap(g, x + d * w, y - w * 1.18, w * 0.46, w * 1.05, ['#86b8a0', '#3f6e5c']); } dark(g, x - w * 0.5, y - w * 0.34, w * 0.18, w * 0.34); },
    wall: ['#9c5442', '#cc8a70'], ground: 'rgba(150,128,96,.9)',
  },
  italian: {
    home: lowRoof(['#ecc98e', '#9c7a4a'], [['#c9704a', '#7e3e2a'], ['#bd6240', '#743626']], 0.24),
    mark: (g, x, y, w, r) => { const h = w * (1.5 + r() * 0.9); block(g, x, y, w * 0.4, h, '#e2b07a', '#8a6242'); windows(g, x, y - h + w * 0.42, w * 0.44, 1, 2, w * 0.1); if (r() < 0.55) cap(g, x, y - h, w * 0.5, w * 0.34, ['#c9704a', '#7e3e2a']); else for (const d of [-0.16, 0, 0.16]) block(g, x + d * w, y - h, w * 0.09, w * 0.12, '#e2b07a', '#8a6242'); },
    grand: (g, x, y, w) => { block(g, x - w * 0.2, y, w * 1.3, w * 0.52, '#f6efdd', '#a89c84'); poly(g, '#c06a48', x - w * 0.86, y - w * 0.52, x - w * 0.74, y - w * 0.72, x + w * 0.3, y - w * 0.72, x + w * 0.45, y - w * 0.52); block(g, x + w * 0.34, y - w * 0.36, w * 0.76, w * 0.4, '#f6efdd', '#a89c84'); dome(g, x + w * 0.34, y - w * 0.74, w * 0.42, '#d0704a', '#7c3c2a', 1.25); for (const d of [-0.2, 0, 0.2]) line(g, 'rgba(250,240,220,.75)', 0.4, x + w * (0.34 + d * 1.6), y - w * 0.78, x + w * (0.34 + d * 0.5), y - w * 1.22); block(g, x + w * 0.34, y - w * 1.22, w * 0.12, w * 0.18, '#fbf5e6', '#b4a890'); block(g, x - w * 0.84, y + 0.5, w * 0.27, w * 1.5, '#f2e2c8', '#a0866a'); cap(g, x - w * 0.84, y - w * 1.44, w * 0.32, w * 0.2, ['#c9704a', '#7e3e2a']); },
    wall: ['#c49a6c', '#ecd0a2'], ground: 'rgba(202,172,120,.9)',
  },
  byzantine: {
    home: lowRoof(['#e9d3ae', '#96795a'], [['#b8573c', '#6c3024'], ['#c26a48', '#743a2a']], 0.28),
    mark: (g, x, y, w) => { block(g, x, y, w * 0.86, w * 0.5, '#dba67c', '#865640'); line(g, 'rgba(248,228,196,.7)', 0.4, x - w * 0.4, y - w * 0.2, x + w * 0.4, y - w * 0.2); block(g, x, y - w * 0.46, w * 0.42, w * 0.3, '#e6b68c', '#8f5e46'); dome(g, x, y - w * 0.74, w * 0.27, '#b8573c', '#6a3024', 0.7); cross(g, x, y - w * 0.9, w * 0.32); },
    grand: (g, x, y, w) => { domed(['#e4a884', '#8a5644'], ['#a9b2b4', '#5c666c'], 0.34)(g, x, y, w * 1.08, () => 0); cross(g, x, y - w * 1.2, w * 0.36); },
    wall: ['#b88a6c', '#ecd4b0'], ground: 'rgba(196,166,122,.9)',
  },
  ottoman: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.74, w * 0.28, '#e4d4b4', '#8f7e60'); block(g, x, y - w * 0.26, w * 0.9, w * 0.3, ...from([['#f4ead2', '#a5987c'], ['#d9a478', '#84583e'], ['#c4d0c4', '#76847a']] as Pair[], r)); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#c0603e', '#6e3424'), x - w * 0.56, y - w * 0.55, x - w * 0.24, y - w * 0.82, x + w * 0.26, y - w * 0.82, x + w * 0.56, y - w * 0.55); windows(g, x, y - w * 0.18, w * 0.84, 1, 3, w * 0.24); },
    mark: (g, x, y, w) => { block(g, x - w * 0.12, y, w * 0.76, w * 0.42, ...STONE); dome(g, x - w * 0.12, y - w * 0.4, w * 0.34, '#9fabb0', '#525e66', 0.85); minaret(g, x + w * 0.42, y, w * 1.75, ['#8c989e', '#4a555c']); },
    grand: (g, x, y, w) => { for (const d of [-0.94, 0.94]) minaret(g, x + d * w, y - w * 0.12, w * 1.95, ['#8c989e', '#4a555c']); domed(STONE, ['#a4b0b6', '#54606a'])(g, x, y, w, () => 0); for (const d of [-0.62, 0.62]) minaret(g, x + d * w, y + 0.6, w * 1.55, ['#8c989e', '#4a555c']); },
    wall: ['#b0a184', '#e2d6b8'], ground: 'rgba(188,164,116,.9)',
  },
  alpine: {
    home: (g, x, y, w, r) => { const k = w * 1.02; block(g, x, y, k * 0.8, w * 0.22, '#f0e8d6', '#a09680'); block(g, x, y - w * 0.2, k * 0.86, w * 0.26, '#a8734a', '#5c3c28'); line(g, '#d9604a', 0.5, x - k * 0.36, y - w * 0.27, x + k * 0.3, y - w * 0.27); poly(g, gradientFill(g, x - k / 2, x + k / 2, ...from([['#8c6a4c', '#4a3626'], ['#9a8a78', '#544a40']] as Pair[], r)), x - k * 0.66, y - w * 0.38, x, y - w * 0.8, x + k * 0.66, y - w * 0.38); },
    mark: belfry(WHITE, ['#b8503a', '#6a2c22'], 1.05),
    grand: (g, x, y, w) => { block(g, x, y, w * 1.1, w * 0.7, '#ece4d0', '#958a74'); cap(g, x, y - w * 0.7, w * 1.2, w * 0.4, ['#7a6a5c', '#40362e']); for (const d of [-0.62, 0.62]) { block(g, x + d * w, y + 0.4, w * 0.34, w * 1.1, '#f2ead8', '#9a8f78'); cap(g, x + d * w, y - w * 1.08, w * 0.42, w * 0.62, ['#b8503a', '#6a2c22']); } flag(g, x, y - w * 1.08, w * 0.4, '#c4402e'); },
    wall: ['#968c7c', '#d0c6b2'], ground: 'rgba(132,136,84,.85)',
  },
  baroque: {
    home: (g, x, y, w, r) => { const t = from([['#f2d28e', '#a07c44'], ['#e8b4a0', '#94604e'], ['#cfe0d0', '#7c9280'], ['#f4ead4', '#a5987e'], ['#c4d4e2', '#73869a']] as Pair[], r), h = w * (0.5 + r() * 0.14); block(g, x, y, w * 0.92, h, ...t); windows(g, x, y - h * 0.1, w * 0.9, 2, 3, h * 0.36, '#6a5a4a'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#a8553e', '#5e2e24'), x - w * 0.5, y - h, x - w * 0.4, y - h - w * 0.3, x + w * 0.4, y - h - w * 0.3, x + w * 0.5, y - h); },
    mark: (g, x, y, w) => { block(g, x, y, w * 0.46, w * 1.05, '#f4e6c4', '#a08c64'); onion(g, x, y - w * 1.02, w * 0.46, '#86b89e', '#3e6c5a'); pole(g, x, y - w * 1.66, w * 0.24); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.9, w * 0.46, '#f4dca4', '#a4824e'); windows(g, x, y - w * 0.04, w * 1.85, 2, 9, w * 0.17, '#6a563c'); poly(g, gradientFill(g, x - w, x + w, '#7c8a92', '#434e58'), x - w * 0.97, y - w * 0.46, x - w * 0.88, y - w * 0.64, x + w * 0.88, y - w * 0.64, x + w * 0.97, y - w * 0.46); block(g, x, y - w * 0.4, w * 0.52, w * 0.42, '#fbeecb', '#ad9468'); dome(g, x, y - w * 0.8, w * 0.32, '#8cc0a4', '#40705c', 1.2); block(g, x, y - w * 1.16, w * 0.1, w * 0.16, '#fbeecb', '#ad9468'); pole(g, x, y - w * 1.3, w * 0.26); },
    wall: ['#a8806a', '#d8b89c'], ground: 'rgba(190,172,132,.9)',
  },
  minoan: {
    home: flat([['#f8f0de', '#aa9e86'], ['#e8c9a0', '#96764e'], ['#c9705a', '#74382e']]),
    mark: (g, x, y, w) => { block(g, x, y, w, w * 0.36, '#f8f0de', '#aa9e86'); g.fillStyle = '#4a3428'; g.fillRect(x - w * 0.4, y - w * 0.68, w * 0.8, w * 0.32); for (const d of [-0.34, -0.11, 0.11, 0.34]) block(g, x + d * w, y - w * 0.36, w * 0.1, w * 0.32, '#c8523c', '#74281e'); block(g, x, y - w * 0.66, w * 0.96, w * 0.1, '#5c86ac', '#33506e'); },
    grand: (g, x, y, w) => { for (const [d, k, l] of [[0, 1.8, 0], [-0.24, 1.2, 0.42], [0.3, 0.7, 0.84]] as const) { const by = y - w * l; g.fillStyle = '#4a3428'; g.fillRect(x + w * d - (w * k) / 2, by - w * 0.32, w * k, w * 0.32); for (let i = 0; i < Math.round(k * 5); i++) block(g, x + w * d - (w * k) / 2 + ((i + 0.5) / Math.round(k * 5)) * w * k, by, w * 0.09, w * 0.32, '#cc5a40', '#762a20'); block(g, x + w * d, by - w * 0.3, w * k * 1.04, w * 0.11, '#f8f0de', '#a89c84'); } for (const d of [0.12, 0.44]) poly(g, '#f4ecd8', x + w * d, y - w * 1.26, x + w * (d + 0.02), y - w * 1.46, x + w * (d + 0.1), y - w * 1.26); },
    ground: 'rgba(210,186,136,.9)',
  },
  // ---- Africa and western Asia -------------------------------------------------------------------------
  moorish: {
    home: flat([['#fbf4e4', '#aca28c'], ['#f2e0c0', '#a08a64'], ['#e6b98e', '#946a48']]),
    mark: (g, x, y, w, r) => { const h = w * (1.25 + r() * 0.5); block(g, x, y, w * 0.44, h, '#d99a68', '#80502f'); g.fillStyle = 'rgba(94,150,120,.9)'; g.fillRect(x - w * 0.2, y - h + w * 0.08, w * 0.4, w * 0.16); block(g, x, y - h, w * 0.22, w * 0.28, '#d99a68', '#80502f'); dome(g, x, y - h - w * 0.26, w * 0.1, '#e2c46a', '#8a6a28'); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.6, w * 0.46, '#fbf4e4', '#aca28c'); for (let i = 0; i < 6; i++) { g.fillStyle = '#6a4a34'; g.beginPath(); g.arc(x - w * 0.64 + i * w * 0.256, y - w * 0.18, w * 0.08, Math.PI, 0); g.rect(x - w * 0.72 + i * w * 0.256, y - w * 0.18, w * 0.16, w * 0.18); g.fill(); } poly(g, gradientFill(g, x - w, x + w, '#6fae8a', '#34644c'), x - w * 0.84, y - w * 0.46, x - w * 0.66, y - w * 0.66, x + w * 0.66, y - w * 0.66, x + w * 0.84, y - w * 0.46); block(g, x + w * 0.5, y - w * 0.3, w * 0.38, w * 1.35, '#d99a68', '#80502f'); g.fillStyle = 'rgba(94,150,120,.95)'; for (const k of [0.75, 1.3]) g.fillRect(x + w * 0.34, y - w * k, w * 0.32, w * 0.14); block(g, x + w * 0.5, y - w * 1.62, w * 0.2, w * 0.24, '#d99a68', '#80502f'); pole(g, x + w * 0.5, y - w * 1.84, w * 0.26); },
    wall: ['#c08658', '#e8bc8c'], ground: 'rgba(212,176,124,.9)',
  },
  persian: {
    home: (g, x, y, w, r) => { flat([['#e2c494', '#8e7248'], ['#d8b482', '#84663e'], ['#ead4ac', '#988058']], 0.4, ['#e2c494', '#8a6e46'])(g, x, y, w, r); if (r() < 0.2) { block(g, x + w * 0.24, y - w * 0.4, w * 0.2, w * 0.62, '#dcbc8a', '#84683e'); for (const d of [0.18, 0.24, 0.3]) line(g, '#5a4228', 0.35, x + w * d, y - w * 0.98, x + w * d, y - w * 0.74); } },
    mark: (g, x, y, w) => { block(g, x, y, w * 0.8, w * 0.52, '#dcbc8a', '#84683e'); block(g, x, y, w * 0.44, w * 0.74, '#4f9cae', '#295a6c'); g.fillStyle = '#e8d2a4'; g.beginPath(); g.moveTo(x - w * 0.14, y); g.lineTo(x - w * 0.14, y - w * 0.36); g.quadraticCurveTo(x, y - w * 0.62, x + w * 0.14, y - w * 0.36); g.lineTo(x + w * 0.14, y); g.fill(); onion(g, x + w * 0.02, y - w * 0.7, w * 0.46, '#5fb8c0', '#2a6c7c'); },
    grand: (g, x, y, w) => { for (const d of [-0.52, 0.52]) minaret(g, x + d * w, y - w * 0.3, w * 1.35, ['#5fb8c0', '#2a6c7c']); block(g, x, y, w * 1.8, w * 0.42, '#dcbc8a', '#84683e'); for (let i = 0; i < 8; i++) { g.fillStyle = '#6a5030'; g.fillRect(x - w * 0.82 + i * w * 0.22, y - w * 0.3, w * 0.1, w * 0.3); } onion(g, x, y - w * 0.56, w * 0.82, '#62bcc6', '#276878'); block(g, x, y + 0.4, w * 0.62, w * 0.86, '#478fb0', '#24506e'); g.fillStyle = '#ecd6a8'; g.beginPath(); g.moveTo(x - w * 0.2, y + 0.4); g.lineTo(x - w * 0.2, y - w * 0.42); g.quadraticCurveTo(x, y - w * 0.78, x + w * 0.2, y - w * 0.42); g.lineTo(x + w * 0.2, y + 0.4); g.fill(); dark(g, x - w * 0.08, y - w * 0.3, w * 0.16, w * 0.33); },
    wall: ['#b8935e', '#e4c896'], ground: 'rgba(210,180,128,.9)',
  },
  achaemenid: {
    home: flat([['#e6cc9c', '#94784e'], ['#d6b27e', '#84643e']]),
    mark: (g, x, y, w) => { block(g, x, y, w, w * 0.18, '#d8caa6', '#887a58'); for (const d of [-0.36, -0.12, 0.12, 0.36]) block(g, x + d * w, y - w * 0.18, w * 0.09, w * 0.6, '#f0e4c4', '#a08f6c'); block(g, x, y - w * 0.76, w * 0.98, w * 0.13, '#5c8ca4', '#2f5468'); },
    grand: (g, x, y, w) => { block(g, x, y, w * 2, w * 0.24, '#d8caa6', '#887a58'); poly(g, '#efe2c0', x - w * 0.8, y, x - w * 0.4, y - w * 0.24, x - w * 0.3, y - w * 0.24, x - w * 0.6, y); g.fillStyle = '#6a543a'; g.fillRect(x - w * 0.7, y - w * 0.94, w * 1.4, w * 0.7); for (let i = 0; i < 8; i++) block(g, x - w * 0.7 + i * w * 0.2, y - w * 0.24, w * 0.08, w * 0.72, '#f4e8ca', '#a69572'); block(g, x, y - w * 0.94, w * 1.56, w * 0.17, '#4f86a4', '#2a4c64'); for (const d of [-0.86, 0.86]) block(g, x + d * w, y - w * 0.22, w * 0.3, w * 0.94, '#dcc08c', '#8a6e44'); g.fillStyle = '#e2bc4e'; for (let i = 0; i < 9; i++) g.fillRect(x - w * 0.7 + i * w * 0.17, y - w * 1.05, w * 0.07, w * 0.07); },
    wall: ['#bc9862', '#e6ca94'], ground: 'rgba(212,184,132,.9)',
  },
  swahili: {
    home: (g, x, y, w, r) => { if (r() < 0.6) flat([['#fbf6ea', '#aca494'], ['#f0e6d2', '#a0947c']])(g, x, y, w, r); else lowRoof(['#f0e6d2', '#a0947c'], [['#a88a50', '#5e4a2a']], 0.5)(g, x, y, w, r); },
    mark: (g, x, y, w) => { block(g, x, y, w * 0.9, w * 0.5, ...WHITE); for (const d of [-0.36, -0.12, 0.12, 0.36]) cap(g, x + d * w, y - w * 0.5, w * 0.16, w * 0.13, WHITE); spire(g, x + w * 0.12, y - w * 0.5, w * 0.34, w * 0.86, '#fbf6ea', '#a89e8a', 0.62); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.7, w * 0.5, ...WHITE); for (let i = 0; i < 6; i++) { g.fillStyle = '#6a5440'; g.beginPath(); g.arc(x - w * 0.68 + i * w * 0.27, y - w * 0.2, w * 0.08, Math.PI, 0); g.rect(x - w * 0.76 + i * w * 0.27, y - w * 0.2, w * 0.16, w * 0.2); g.fill(); } for (let i = 0; i < 5; i++) dome(g, x - w * 0.6 + i * w * 0.3, y - w * 0.49, w * 0.15, '#fbf6ea', '#a89e8a', 1.1); minaret(g, x + w * 0.9, y, w * 1.3, ['#fbf6ea', '#a89e8a']); flag(g, x, y - w * 0.64, w * 0.5, '#b8402e'); },
    wall: ['#cfc4ac', '#f6efdc'], ground: 'rgba(218,198,150,.9)',
  },
  ethiopian: {
    home: hut(['#a98a68', '#604a34'], ['#a48a50', '#584828'], 0.5),
    mark: (g, x, y, w) => { block(g, x, y, w * 1, w * 0.32, '#c49a70', '#70502f'); for (let i = 0; i < 5; i++) line(g, '#5a4028', 0.45, x - w * 0.4 + i * w * 0.2, y, x - w * 0.4 + i * w * 0.2, y - w * 0.3); poly(g, gradientFill(g, x - w * 0.6, x + w * 0.6, '#b89a5a', '#62502c'), x - w * 0.68, y - w * 0.3, x, y - w * 0.92, x + w * 0.68, y - w * 0.3); cross(g, x, y - w * 0.92, w * 0.4); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.2, w * 0.7, '#a8644c', '#5e3428'); for (const k of [0.22, 0.48]) line(g, 'rgba(240,206,164,.7)', 0.7, x - w * 0.58, y - w * k, x + w * 0.58, y - w * k); windows(g, x, y - w * 0.12, w * 1.1, 2, 5, w * 0.24, '#33241a'); for (const [d, h] of [[-0.92, 1.9], [0.86, 1.5], [1.14, 1.05]] as const) { poly(g, gradientFill(g, x + d * w - w * 0.12, x + d * w + w * 0.12, '#cabfae', '#73695c'), x + d * w - w * 0.11, y + 0.5, x + d * w - w * 0.08, y - w * h, x + d * w, y - w * (h + 0.1), x + d * w + w * 0.08, y - w * h, x + d * w + w * 0.11, y + 0.5); for (let k = 0.3; k < h - 0.1; k += 0.26) line(g, 'rgba(74,64,54,.7)', 0.35, x + d * w - w * 0.08, y - w * k, x + d * w + w * 0.08, y - w * k); } cross(g, x, y - w * 0.7, w * 0.44); },
    ground: 'rgba(168,142,92,.88)',
  },
  zimbabwe: {
    home: roundHut(['#c9946a', '#74502f'], ['#b8a05a', '#64542c']),
    mark: (g, x, y, w) => { for (const d of [-0.32, 0.3]) roundHut(['#c9946a', '#74502f'], ['#b8a05a', '#64542c'])(g, x + d * w, y - w * 0.2, w * 0.8, () => 0); g.beginPath(); g.ellipse(x, y - w * 0.1, w * 0.78, w * 0.3, 0, 0, Math.PI); g.strokeStyle = '#2f2a22'; g.lineWidth = w * 0.36; g.stroke(); g.strokeStyle = '#b4a68c'; g.lineWidth = w * 0.26; g.stroke(); },
    grand: (g, x, y, w) => { const ring = (a: number, b: number): void => { for (const [lw, c] of [[0.46, '#2f2a22'], [0.38, '#a89a80'], [0.08, '#dccfb4']] as const) { g.beginPath(); g.ellipse(x, y - w * 0.3, w * 1.05, w * 0.42, 0, a, b); g.strokeStyle = c; g.lineWidth = w * lw; g.stroke(); } }; ring(Math.PI, Math.PI * 2); spire(g, x + w * 0.34, y - w * 0.18, w * 0.42, w * 1.15, '#c0b298', '#6c6250', 0.5); for (const d of [-0.5, -0.06]) roundHut(['#c9946a', '#74502f'], ['#b8a05a', '#64542c'])(g, x + d * w, y - w * 0.14, w * 0.62, () => 0); ring(0, Math.PI); },
    wall: ['#94866c', '#c8bca0'], ground: 'rgba(188,158,100,.88)',
  },
  // ---- South and east Asia -----------------------------------------------------------------------------
  dravidian: {
    home: lowRoof(['#f8ecd4', '#ab9c80'], [['#d2b27a', '#7e6440'], ['#c29a66', '#6e5232']], 0.3),
    mark: (g, x, y, w) => { const c = ['#e2a24c', '#d9705a', '#6faab0', '#e6c46a', '#c87a9a']; block(g, x, y, w * 0.86, w * 0.36, '#e0c498', '#8a6e48'); dark(g, x - w * 0.1, y - w * 0.3, w * 0.2, w * 0.3); for (let i = 0; i < 5; i++) block(g, x, y - w * (0.36 + i * 0.22), w * (0.78 - i * 0.11), w * 0.22, c[i], '#7a4a3a'); block(g, x, y - w * 1.46, w * 0.36, w * 0.12, '#e6c46a', '#8a6a28'); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.9, w * 0.26, '#e0c498', '#8a6e48'); block(g, x, y - w * 0.22, w * 0.7, w * 0.3, '#ecd4ac', '#947650'); dome(g, x, y - w * 0.5, w * 0.26, '#e2b84c', '#8a6424', 1); const c = ['#e2a24c', '#d9705a', '#6faab0', '#e6c46a', '#c87a9a', '#7cae78']; for (const d of [-0.78, 0.78]) { block(g, x + d * w, y + 0.4, w * 0.62, w * 0.34, '#e0c498', '#8a6e48'); for (let i = 0; i < 6; i++) block(g, x + d * w, y - w * (0.32 + i * 0.19), w * (0.56 - i * 0.065), w * 0.19, c[i], '#74463a'); block(g, x + d * w, y - w * 1.46, w * 0.24, w * 0.1, '#e6c46a', '#8a6a28'); } },
    wall: ['#c49a6a', '#ecca98'], ground: 'rgba(206,170,112,.9)',
  },
  japan: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.84, w * 0.32, ...from([['#e8dcc4', '#928670'], ['#a87a52', '#5c4230'], ['#fbf6ea', '#a8a090']] as Pair[], r)); const t = from([['#7c8088', '#42464e'], ['#a8925e', '#5c4e30']] as Pair[], r); poly(g, gradientFill(g, x - w / 2, x + w / 2, ...t), x - w * 0.6, y - w * 0.28, x - w * 0.32, y - w * 0.66, x + w * 0.32, y - w * 0.66, x + w * 0.6, y - w * 0.28); line(g, 'rgba(250,244,230,.6)', 0.4, x - w * 0.3, y - w * 0.65, x + w * 0.3, y - w * 0.65); dark(g, x - w * 0.12, y - w * 0.24, w * 0.24, w * 0.24); },
    mark: (g, x, y, w, r) => { if (r() < 0.4) { for (const d of [-0.32, 0.32]) block(g, x + d * w, y, w * 0.12, w * 0.8, '#d9523a', '#7e2a20'); block(g, x, y - w * 0.56, w * 0.8, w * 0.09, '#d9523a', '#7e2a20'); block(g, x, y - w * 0.78, w * 1.06, w * 0.13, '#3f3a3a', '#1f1c1c'); } else pagoda(3)(g, x, y, w * 0.8, r); },
    grand: (g, x, y, w) => { poly(g, gradientFill(g, x - w, x + w, '#a8a498', '#5c5850'), x - w * 0.98, y, x - w * 0.76, y - w * 0.42, x + w * 0.76, y - w * 0.42, x + w * 0.98, y); for (const [k, by, h] of [[1.24, 0.42, 0.3], [0.92, 0.84, 0.26], [0.6, 1.22, 0.24]] as const) { block(g, x, y - w * by, w * k, w * h, '#fdfaf2', '#b0aca4'); eaves(g, x, y - w * (by + h) + 0.4, w * (k + 0.26), w * 0.2, '#747e88', '#3a414a'); } poly(g, '#fdfaf2', x - w * 0.24, y - w * 0.78, x, y - w * 1.02, x + w * 0.24, y - w * 0.78); for (const d of [-0.16, 0.16]) pole(g, x + d * w, y - w * 1.6, w * 0.16); },
    wall: ['#a09c90', '#f4f0e4'], ground: 'rgba(176,166,124,.9)',
  },
  tibet: {
    home: (g, x, y, w, r) => { const h = w * (0.5 + r() * 0.35); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#fdfaf0', '#aea694'), x - w * 0.48, y, x - w * 0.4, y - h, x + w * 0.4, y - h, x + w * 0.48, y); g.fillStyle = '#8c3a30'; g.fillRect(x - w * 0.4, y - h, w * 0.8, w * 0.1); windows(g, x, y - h * 0.08, w * 0.74, 2, 3, h * 0.32, '#33241a'); },
    mark: (g, x, y, w) => { block(g, x, y, w * 0.8, w * 0.22, ...WHITE); block(g, x, y - w * 0.22, w * 0.6, w * 0.16, ...WHITE); dome(g, x, y - w * 0.36, w * 0.28, '#fdfaf0', '#aea694', 1.15); block(g, x, y - w * 0.66, w * 0.16, w * 0.14, '#e2bc4e', '#8a6424'); spire(g, x, y - w * 0.8, w * 0.14, w * 0.5, '#e2bc4e', '#8a6424'); },
    grand: (g, x, y, w) => { for (const [k, by, h, c] of [[2, 0, 0.62, WHITE], [1.5, 0.5, 0.5, WHITE], [0.86, 0.84, 0.62, ['#a8483a', '#5c241e']]] as [number, number, number, Pair][]) { poly(g, gradientFill(g, x - (w * k) / 2, x + (w * k) / 2, ...c), x - (w * k) / 2, y - w * by, x - (w * k) / 2 + w * 0.09, y - w * (by + h), x + (w * k) / 2 - w * 0.09, y - w * (by + h), x + (w * k) / 2, y - w * by); windows(g, x, y - w * (by + 0.06), w * k * 0.84, 2, Math.round(k * 5), w * h * 0.32, '#33241a'); } for (const d of [-0.22, 0.2]) eaves(g, x + d * w, y - w * 1.45, w * 0.4, w * 0.2, '#f0cc62', '#94702a'); },
    wall: ['#b8a890', '#f2e8d4'], ground: 'rgba(182,162,122,.88)',
  },
  java: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.7, w * 0.26, '#b07a4c', '#64422a'); poly(g, gradientFill(g, x - w / 2, x + w / 2, ...from([['#b8603e', '#6a3424'], ['#8c7a4a', '#4c4228']] as Pair[], r)), x - w * 0.62, y - w * 0.22, x - w * 0.2, y - w * 0.5, x - w * 0.12, y - w * 0.86, x + w * 0.12, y - w * 0.86, x + w * 0.2, y - w * 0.5, x + w * 0.62, y - w * 0.22); },
    mark: (g, x, y, w, r) => { const n = 4 + Math.floor(r() * 3); block(g, x, y, w * 0.5, w * 0.28, '#c4805a', '#6c4230'); for (let i = 0; i < n; i++) { const k = 1 - (i / n) * 0.62, by = y - w * (0.24 + i * 0.25); poly(g, gradientFill(g, x - w * 0.4, x + w * 0.4, '#5c5248', '#2c2620'), x - w * 0.46 * k, by, x - w * 0.16 * k, by - w * 0.22, x + w * 0.16 * k, by - w * 0.22, x + w * 0.46 * k, by); } },
    grand: (g, x, y, w) => { for (let i = 0; i < 4; i++) block(g, x, y - i * w * 0.2, w * (1.9 - i * 0.36), w * 0.2, '#b0a690', '#5e5648'); for (let i = 0; i < 4; i++) for (let k = 0; k < 6 - i; k++) dome(g, x + (k - (5 - i) / 2) * w * 0.3, y - w * (0.2 + i * 0.2), w * 0.08, '#cabfa6', '#6e6452', 1.3); dome(g, x, y - w * 0.78, w * 0.3, '#c8bda4', '#6a604e', 1); spire(g, x, y - w * 1.06, w * 0.14, w * 0.46, '#c8bda4', '#6a604e'); },
    ground: 'rgba(148,138,84,.88)',
  },
  // ---- The Americas ------------------------------------------------------------------------------------
  maya: {
    home: (g, x, y, w) => { block(g, x, y, w * 0.76, w * 0.28, '#f4ead2', '#a59a7e'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#c0a058', '#6a562c'), x - w * 0.56, y - w * 0.22, x - w * 0.18, y - w * 0.8, x + w * 0.18, y - w * 0.8, x + w * 0.56, y - w * 0.22); dark(g, x - w * 0.08, y - w * 0.22, w * 0.16, w * 0.22); },
    mark: (g, x, y, w) => { for (let i = 0; i < 6; i++) block(g, x, y - i * w * 0.17, w * (1.05 - i * 0.13), w * 0.17, '#e4d8ba', '#8c8064'); poly(g, 'rgba(255,248,224,.8)', x - w * 0.1, y, x - w * 0.07, y - w * 1, x + w * 0.07, y - w * 1, x + w * 0.1, y); block(g, x, y - w * 1.02, w * 0.36, w * 0.2, '#c8523c', '#702a20'); block(g, x, y - w * 1.22, w * 0.28, w * 0.36, '#d86a4a', '#7a3426'); },
    grand: (g, x, y, w) => { block(g, x - w * 0.86, y - w * 0.1, w * 0.6, w * 0.4, '#e4d8ba', '#8c8064'); block(g, x - w * 0.86, y - w * 0.5, w * 0.42, w * 0.3, '#c8523c', '#702a20'); for (let i = 0; i < 8; i++) block(g, x + w * 0.1, y - i * w * 0.17, w * (1.45 - i * 0.14), w * 0.17, '#ece2c6', '#94886a'); poly(g, 'rgba(255,250,232,.85)', x - w * 0.04, y, x + w * 0.02, y - w * 1.36, x + w * 0.18, y - w * 1.36, x + w * 0.24, y); block(g, x + w * 0.1, y - w * 1.36, w * 0.42, w * 0.24, '#c8523c', '#702a20'); block(g, x + w * 0.1, y - w * 1.6, w * 0.3, w * 0.44, '#dc704e', '#7e3628'); g.fillStyle = '#6aa28c'; for (const k of [1.68, 1.84]) g.fillRect(x - w * 0.02, y - w * k, w * 0.24, w * 0.06); },
    ground: 'rgba(196,184,136,.88)',
  },
  mounds: {
    home: (g, x, y, w) => { block(g, x, y, w * 0.8, w * 0.28, '#b89468', '#6a5034'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#c2a45c', '#6c582e'), x - w * 0.56, y - w * 0.24, x - w * 0.34, y - w * 0.8, x + w * 0.34, y - w * 0.8, x + w * 0.56, y - w * 0.24); },
    mark: (g, x, y, w) => { poly(g, gradientFill(g, x - w * 0.7, x + w * 0.7, '#a0aa58', '#4c5a2a'), x - w * 0.78, y, x - w * 0.46, y - w * 0.46, x + w * 0.46, y - w * 0.46, x + w * 0.78, y); poly(g, 'rgba(206,176,116,.9)', x - w * 0.1, y, x - w * 0.07, y - w * 0.46, x + w * 0.07, y - w * 0.46, x + w * 0.1, y); poly(g, gradientFill(g, x - w * 0.3, x + w * 0.3, '#c2a45c', '#6c582e'), x - w * 0.34, y - w * 0.58, x - w * 0.18, y - w * 0.92, x + w * 0.18, y - w * 0.92, x + w * 0.34, y - w * 0.58); block(g, x, y - w * 0.44, w * 0.5, w * 0.16, '#b89468', '#6a5034'); },
    grand: (g, x, y, w) => { for (const [k, by, h] of [[2.1, 0, 0.42], [1.45, 0.4, 0.38], [0.92, 0.76, 0.24]] as const) poly(g, gradientFill(g, x - w, x + w, '#a4ae5c', '#4a582a'), x - (w * k) / 2, y - w * by, x - (w * k) / 2 + w * 0.24, y - w * (by + h), x + (w * k) / 2 - w * 0.24, y - w * (by + h), x + (w * k) / 2, y - w * by); poly(g, 'rgba(210,180,120,.95)', x - w * 0.36, y, x - w * 0.24, y - w * 0.8, x - w * 0.1, y - w * 0.8, x - w * 0.12, y); block(g, x, y - w * 0.98, w * 0.6, w * 0.2, '#b89468', '#6a5034'); poly(g, gradientFill(g, x - w * 0.4, x + w * 0.4, '#c8aa60', '#6e5a30'), x - w * 0.42, y - w * 1.12, x - w * 0.26, y - w * 1.55, x + w * 0.26, y - w * 1.55, x + w * 0.42, y - w * 1.12); },
    wall: ['#7e6240', '#b8966a'], ground: 'rgba(158,148,88,.88)',
  },
  longhouse: {
    home: (g, x, y, w, r) => { const k = w * (1.2 + r() * 0.4); g.beginPath(); g.moveTo(x - k / 2, y); g.lineTo(x - k / 2, y - w * 0.28); g.quadraticCurveTo(x - k * 0.44, y - w * 0.62, x - k * 0.2, y - w * 0.62); g.lineTo(x + k * 0.36, y - w * 0.62); g.quadraticCurveTo(x + k / 2, y - w * 0.6, x + k / 2, y - w * 0.28); g.lineTo(x + k / 2, y); g.closePath(); g.fillStyle = gradientFill(g, x - k / 2, x + k / 2, '#b08c60', '#5a4430'); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.45; g.stroke(); for (let i = 1; i < 6; i++) line(g, 'rgba(70,48,30,.55)', 0.35, x - k / 2 + (i * k) / 6, y, x - k / 2 + (i * k) / 6, y - w * 0.58); dark(g, x - k * 0.44, y - w * 0.3, w * 0.16, w * 0.3); },
    mark: (g, x, y, w, r) => { CULTURES.longhouse.home(g, x, y, w * 1.25, () => 0.8); smoke(g, x - w * 0.2, y - w * 0.76, r); },
    grand: (g, x, y, w, r) => { CULTURES.longhouse.home(g, x - w * 0.1, y - w * 0.34, w * 1.35, () => 0.9); CULTURES.longhouse.home(g, x + w * 0.1, y, w * 1.5, () => 0.9); smoke(g, x, y - w * 1.0, r); },
    wall: ['#6e5438', '#a07e54'], ground: 'rgba(140,122,78,.85)',
  },
  pueblo: {
    home: (g, x, y, w, r) => { flat([['#d99c6c', '#80563a'], ['#cc8c5e', '#744c32'], ['#e2ac7c', '#8a6042']])(g, x, y, w, r); if (r() < 0.35) line(g, '#5a3c24', 0.5, x + w * 0.1, y, x + w * 0.24, y - w * 0.8); },
    mark: (g, x, y, w) => { for (const [k, by, d] of [[1.3, 0, 0], [0.92, 0.36, 0.1], [0.52, 0.7, 0.16]] as const) { block(g, x + d * w, y - w * by, w * k, w * 0.38, '#dca070', '#80563a'); windows(g, x + d * w, y - w * by, w * k * 0.9, 1, Math.max(2, Math.round(k * 4)), w * 0.24); for (let i = 0; i < 4; i++) line(g, '#5a3c24', 0.4, x + d * w - w * k * 0.4 + i * w * k * 0.24, y - w * (by + 0.32), x + d * w - w * k * 0.44 + i * w * k * 0.24, y - w * (by + 0.3)); } line(g, '#6a4528', 0.55, x - w * 0.4, y, x - w * 0.24, y - w * 0.52); },
    grand: (g, x, y, w) => { for (let i = 0; i < 4; i++) { block(g, x + i * w * 0.05, y - i * w * 0.3, w * (2.1 - i * 0.42), w * 0.32, '#e0a676', '#84583c'); windows(g, x + i * w * 0.05, y - i * w * 0.3, w * (2 - i * 0.42), 1, 9 - i * 2, w * 0.2); } g.fillStyle = '#8a5e3e'; g.strokeStyle = INK; g.lineWidth = 0.4; for (const d of [-0.62, 0.7]) { g.beginPath(); g.ellipse(x + d * w, y + w * 0.12, w * 0.2, w * 0.08, 0, 0, 7); g.fill(); g.stroke(); } for (const d of [-0.7, 0.5]) line(g, '#6a4528', 0.55, x + d * w, y, x + (d + 0.14) * w, y - w * 0.46); },
    ground: 'rgba(214,166,112,.88)',
  },
  totem: {
    home: (g, x, y, w) => { block(g, x, y, w * 1.04, w * 0.34, '#a08060', '#584434'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#8a7a66', '#48403a'), x - w * 0.6, y - w * 0.32, x, y - w * 0.62, x + w * 0.6, y - w * 0.32); g.fillStyle = '#b8402e'; g.beginPath(); g.arc(x, y - w * 0.22, w * 0.12, 0, 7); g.fill(); dark(g, x - w * 0.06, y - w * 0.16, w * 0.12, w * 0.16); },
    mark: (g, x, y, w) => { const c = ['#b8402e', '#2f3a3a', '#5f9c94', '#e4d8b8', '#b8402e', '#2f3a3a']; for (let i = 0; i < 6; i++) block(g, x, y - i * w * 0.24, w * 0.3, w * 0.24, c[i], '#3a2a22'); poly(g, '#5f9c94', x - w * 0.5, y - w * 1.24, x, y - w * 1.1, x + w * 0.5, y - w * 1.24, x + w * 0.44, y - w * 1.08, x, y - w * 0.96, x - w * 0.44, y - w * 1.08); },
    grand: (g, x, y, w, r) => { CULTURES.totem.home(g, x, y, w * 1.7, r); for (const d of [-1, 1]) CULTURES.totem.mark(g, x + d * w, y + 0.6, w * 0.8, r); },
    ground: 'rgba(122,124,84,.85)',
  },
  frontier: {
    home: gable([['#f8f2e2', '#a59c88'], ['#c0644c', '#6c362a'], ['#d8c69c', '#8a7a56'], ['#b8c4bc', '#6c7a74']], [['#6a625c', '#36322e'], ['#8a6248', '#4a3428']], 0.44),
    mark: (g, x, y, w) => { block(g, x + w * 0.1, y, w * 0.8, w * 0.42, ...WHITE); poly(g, gradientFill(g, x - w * 0.3, x + w * 0.5, '#6a625c', '#36322e'), x - w * 0.34, y - w * 0.42, x - w * 0.16, y - w * 0.7, x + w * 0.42, y - w * 0.7, x + w * 0.56, y - w * 0.42); block(g, x - w * 0.34, y + 0.3, w * 0.3, w * 0.84, ...WHITE); cap(g, x - w * 0.34, y - w * 0.82, w * 0.34, w * 0.72, ['#f4eee0', '#8f8878']); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.7, w * 0.52, '#c46a50', '#703a2c'); windows(g, x, y - w * 0.04, w * 1.6, 2, 9, w * 0.2, '#fbf4e0'); block(g, x, y + 0.3, w * 0.56, w * 0.6, ...WHITE); poly(g, '#fbf6ea', x - w * 0.34, y - w * 0.58, x, y - w * 0.82, x + w * 0.34, y - w * 0.58); block(g, x, y - w * 0.72, w * 0.26, w * 0.36, ...WHITE); dome(g, x, y - w * 1.06, w * 0.15, '#e2bc4e', '#8a6424', 1.1); pole(g, x, y - w * 1.2, w * 0.3); },
    ground: 'rgba(162,148,98,.85)',
  },
  // ---- The last hundred years --------------------------------------------------------------------------
  deco: {
    home: (g, x, y, w, r) => { const t = from([['#b8674e', '#673629'], ['#dcc8a0', '#8a7850'], ['#c8a07a', '#785a40']] as Pair[], r), h = w * (0.6 + r() * 0.5); block(g, x, y, w * 0.8, h, ...t); windows(g, x, y - h * 0.05, w * 0.76, 3, 3, h * 0.27, '#f6e6b0'); if (r() < 0.3) { line(g, '#4a3626', 0.4, x + w * 0.1, y - h, x + w * 0.1, y - h - w * 0.12); block(g, x + w * 0.1, y - h - w * 0.1, w * 0.24, w * 0.22, '#9a7450', '#543c2a'); } },
    mark: (g, x, y, w, r) => { const h = w * (1.5 + r() * 1.1), t = from([['#e4d2a8', '#8c7a54'], ['#cfae88', '#7c5e42'], ['#c8c4b8', '#77746a']] as Pair[], r); for (const [k, top] of [[0.82, 0.55], [0.6, 0.82], [0.36, 1]] as const) { block(g, x, y, w * k, h * top, ...t); for (const d of [-0.28, 0, 0.28]) line(g, 'rgba(84,68,46,.6)', 0.4, x + d * w * k, y - 1, x + d * w * k, y - h * top + 0.8); } if (r() < 0.6) pole(g, x, y - h, w * 0.4, '#b8b4a8'); },
    grand: (g, x, y, w) => { for (const [k, top] of [[1.3, 0.7], [0.96, 1.25], [0.66, 2.1], [0.42, 2.5]] as const) { block(g, x, y, w * k, w * top, '#e4d6b4', '#8f8060'); for (let i = 0; i < 5; i++) line(g, 'rgba(94,80,56,.6)', 0.4, x + (i - 2) * w * k * 0.19, y - 1, x + (i - 2) * w * k * 0.19, y - w * top + 1); } for (let i = 0; i < 3; i++) dome(g, x, y - w * (2.5 + i * 0.12), w * (0.2 - i * 0.05), '#dfe6e6', '#7c8a8e', 1); spire(g, x, y - w * 2.76, w * 0.12, w * 0.7, '#dfe6e6', '#7c8a8e'); },
    ground: 'rgba(150,140,118,.9)',
  },
  blocks: {
    home: (g, x, y, w, r) => { const t = from(CONCRETE, r), h = w * (0.5 + r() * 0.5); block(g, x, y, w * 1.05, h, ...t); windows(g, x, y - h * 0.04, w * 1.02, Math.max(2, Math.round(h / 1.6)), 5, 1.5, '#5a6a76'); },
    mark: (g, x, y, w, r) => { const t = from(CONCRETE, r), h = w * (1 + r() * 0.9); block(g, x, y, w * 0.8, h, ...t); windows(g, x, y - 0.3, w * 0.78, Math.floor(h / 1.6), 4, 1.5, '#5a6a76'); g.fillStyle = from(['#c4503e', '#5a8aa8', '#d9a24a'], r); g.fillRect(x - w * 0.4, y - h, w * 0.1, h); },
    grand: (g, x, y, w) => { for (const [k, h] of [[1.7, 0.5], [1.1, 0.95], [0.62, 1.7]] as const) { block(g, x, y, w * k, w * h, '#efe2c0', '#988a68'); for (let i = 0; i < 6; i++) line(g, 'rgba(120,104,74,.6)', 0.4, x + ((i - 2.5) * w * k) / 6.4, y - 1, x + ((i - 2.5) * w * k) / 6.4, y - w * h + 1); } for (const d of [-0.72, 0.72]) { block(g, x + d * w, y, w * 0.26, w * 0.8, '#efe2c0', '#988a68'); cap(g, x + d * w, y - w * 0.8, w * 0.2, w * 0.34, ['#e2d4b0', '#8f8262']); } block(g, x, y - w * 1.7, w * 0.34, w * 0.3, '#efe2c0', '#988a68'); spire(g, x, y - w * 2, w * 0.2, w * 0.8, '#e6c25a', '#8e6c28'); },
    ground: 'rgba(146,150,128,.88)',
  },
  sunbelt: {
    home: (g, x, y, w, r) => { const t = from([['#e8927a', '#8e4e40'], ['#f0cf7c', '#9a7a3c'], ['#8cc4bc', '#467a74'], ['#f6eeda', '#a49a82'], ['#d98f58', '#80502f'], ['#a6bcd8', '#5a7090']] as Pair[], r), h = w * (0.42 + r() * 0.4); block(g, x, y, w * 0.86, h, ...t); windows(g, x, y - h * 0.1, w * 0.8, 1, 2, h * 0.4); if (r() < 0.3) block(g, x + w * 0.16, y - h, w * 0.16, w * 0.14, '#4a7ab0', '#28466a'); },
    mark: (g, x, y, w, r) => { const t = from([['#f4f0e4', '#9c9a90'], ['#a8d0d8', '#4e7c88'], ['#f0dcb8', '#9a8460']] as Pair[], r); skyscraper(g, x, y, w * 0.6, w * (1.3 + r() * 1.1), t[0], t[1], 0.4 + r() * 0.6); },
    grand: (g, x, y, w) => { skyscraper(g, x - w * 0.5, y, w * 0.46, w * 1.9, '#f4f0e4', '#9c9a90', 0.8); skyscraper(g, x + w * 0.48, y, w * 0.5, w * 2.2, '#a8d0d8', '#4e7c88', 0.5); block(g, x, y + 0.6, w * 0.9, w * 0.42, '#fbf6ea', '#aea694'); dome(g, x, y - w * 0.36, w * 0.3, '#fbf6ea', '#aea694', 1); },
    ground: 'rgba(196,172,126,.88)',
  },
  gulf: {
    home: flat([['#f2e4c8', '#a08e6c'], ['#e6d2ac', '#94805a'], ['#fbf6ea', '#aca694']], 0.12),
    mark: (g, x, y, w, r) => { const h = w * (1.8 + r() * 1.6), t = from([['#b4dce4', '#4c808e'], ['#e4d8b8', '#8a7e60'], ['#9cc4d4', '#3e6a80']] as Pair[], r); g.beginPath(); g.moveTo(x - w * 0.32, y); g.quadraticCurveTo(x - w * 0.36, y - h * 0.7, x + w * (r() < 0.5 ? 0.2 : -0.16), y - h); g.quadraticCurveTo(x + w * 0.38, y - h * 0.6, x + w * 0.32, y); g.closePath(); g.fillStyle = gradientFill(g, x - w * 0.34, x + w * 0.34, ...t); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.45; g.stroke(); for (let k = 1.6; k < h * 0.86; k += 1.7) line(g, 'rgba(246,252,252,.45)', 0.4, x - w * 0.24, y - k, x + w * 0.1, y - k); },
    grand: (g, x, y, w) => { for (const [k, top] of [[0.95, 0.9], [0.72, 1.7], [0.5, 2.6], [0.28, 3.5]] as const) { block(g, x, y, w * k, w * top, '#c0e0e6', '#54848f'); for (let j = 1; j < top * 7; j++) line(g, 'rgba(250,254,254,.4)', 0.35, x - w * k * 0.4, y - j * w * 0.14, x + w * k * 0.05, y - j * w * 0.14); } spire(g, x, y - w * 3.5, w * 0.14, w * 1, '#d8eef0', '#6c98a2'); },
    ground: 'rgba(222,200,152,.9)',
  },
  // ---- Invented peoples, placed by hand only -------------------------------------------------------------
  elven: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.5, w * 0.46, '#fbf8ee', '#a6b0a0'); spire(g, x, y - w * 0.4, w * 0.72, w * 0.9, ...from([['#7fc4a4', '#357660'], ['#a6cf7a', '#54803c'], ['#8fc0d0', '#3f6e84']] as Pair[], r), 0.5); g.fillStyle = '#e8d27a'; g.fillRect(x - w * 0.07, y - w * 0.28, w * 0.14, w * 0.28); },
    mark: (g, x, y, w, r) => { const h = w * (1.6 + r() * 0.8); poly(g, gradientFill(g, x - w * 0.2, x + w * 0.2, '#fdfbf2', '#a2b0a6'), x - w * 0.22, y, x - w * 0.1, y - h, x + w * 0.1, y - h, x + w * 0.22, y); g.fillStyle = '#7fc4a4'; for (const k of [0.4, 0.7]) { g.beginPath(); g.ellipse(x, y - h * k, w * 0.32, w * 0.09, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.35; g.stroke(); } spire(g, x, y - h, w * 0.4, w * 0.8, '#8fd0b0', '#3a7c66', 0.62); pole(g, x, y - h - w * 0.8, w * 0.2); },
    grand: (g, x, y, w) => { g.fillStyle = '#7a5a3c'; poly(g, gradientFill(g, x - w * 0.3, x + w * 0.3, '#b09070', '#5c4632'), x - w * 0.42, y, x - w * 0.16, y - w * 0.9, x + w * 0.18, y - w * 0.9, x + w * 0.46, y); for (const [dx, dy, k, c] of [[-0.6, 1.1, 0.5, '#4f8a4a'], [0.6, 1.15, 0.52, '#467e48'], [0, 1.5, 0.66, '#6cae5c'], [-0.3, 1.0, 0.42, '#7cbe68'], [0.32, 1.0, 0.4, '#5c9c52'], [0.1, 1.75, 0.36, '#9ad07a']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx * w, y - dy * w, k * w, k * w * 0.66, 0, 0, 7); g.fill(); } for (const d of [-0.62, 0.66]) { block(g, x + d * w, y, w * 0.2, w * 0.9, '#fdfbf2', '#a2b0a6'); spire(g, x + d * w, y - w * 0.9, w * 0.32, w * 0.6, '#8fd0b0', '#3a7c66', 0.6); } g.fillStyle = '#ffe9a0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + Math.sin(i * 2.3) * w * 0.7, y - w * (1.0 + (i % 4) * 0.2), 0.5, 0, 7); g.fill(); } },
    wall: ['#a8bcae', '#f4f6ea'], ground: 'rgba(138,176,104,.85)',
  },
  dwarven: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.9, w * 0.42, '#a49c90', '#544e48'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#6e7078', '#36383e'), x - w * 0.5, y - w * 0.42, x - w * 0.3, y - w * 0.66, x + w * 0.3, y - w * 0.66, x + w * 0.5, y - w * 0.42); g.fillStyle = r() < 0.6 ? '#f2b84a' : '#33241a'; g.fillRect(x - w * 0.1, y - w * 0.28, w * 0.2, w * 0.28); },
    mark: (g, x, y, w, r) => { block(g, x, y, w * 0.7, w * 0.9, '#b0a698', '#5c554c'); block(g, x, y - w * 0.86, w * 0.84, w * 0.2, '#c4b8a4', '#6a6156'); g.fillStyle = '#e8b848'; g.fillRect(x - w * 0.3, y - w * 0.66, w * 0.6, w * 0.07); g.fillStyle = '#f2b84a'; g.fillRect(x - w * 0.1, y - w * 0.4, w * 0.2, w * 0.4); if (r() < 0.6) smoke(g, x, y - w * 1.1, r); },
    grand: (g, x, y, w) => { poly(g, gradientFill(g, x - w, x + w, '#a89c8e', '#46403a'), x - w * 1.15, y, x - w * 0.8, y - w * 0.9, x - w * 0.3, y - w * 1.7, x + w * 0.16, y - w * 1.95, x + w * 0.7, y - w * 1.1, x + w * 1.15, y); block(g, x, y + 0.3, w * 1, w * 0.94, '#c8bcaa', '#6e645a'); for (const d of [-0.38, 0.38]) block(g, x + d * w, y + 0.5, w * 0.2, w * 0.86, '#dccfba', '#7c7164'); g.fillStyle = '#f6c456'; g.beginPath(); g.arc(x, y - w * 0.38, w * 0.2, Math.PI, 0); g.rect(x - w * 0.2, y - w * 0.38, w * 0.4, w * 0.42); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.4; g.stroke(); block(g, x, y - w * 0.9, w * 1.1, w * 0.14, '#e8b848', '#8a6424'); },
    wall: ['#6e6860', '#b4aa9a'], ground: 'rgba(132,124,108,.92)',
  },
  orcish: {
    home: (g, x, y, w) => { poly(g, gradientFill(g, x - w / 2, x + w / 2, '#9a6e4c', '#3e2a20'), x - w * 0.5, y, x - w * 0.08, y - w * 0.72, x + w * 0.12, y - w * 0.68, x + w * 0.5, y); for (const [a, b] of [[-0.2, -0.24], [0.06, 0], [0.24, 0.3]]) line(g, '#e6dcc4', 0.55, x + a * w * 0.4, y - w * 0.6, x + b * w, y - w * 1); dark(g, x - w * 0.12, y - w * 0.34, w * 0.22, w * 0.34); },
    mark: (g, x, y, w) => { for (const d of [-0.24, 0.24]) line(g, '#4a3424', 0.9, x + d * w, y, x + d * w * 0.7, y - w * 1.2); block(g, x, y - w * 1.1, w * 0.7, w * 0.3, '#7a583c', '#382618'); for (const d of [-0.3, -0.1, 0.1, 0.3]) poly(g, '#e6dcc4', x + d * w - w * 0.05, y - w * 1.38, x + d * w, y - w * 1.62, x + d * w + w * 0.05, y - w * 1.38); flag(g, x + w * 0.3, y - w * 1.4, w * 0.7, '#8c2a22'); },
    grand: (g, x, y, w, r) => { block(g, x, y, w * 1.5, w * 0.66, '#6a4c36', '#2e2018'); poly(g, gradientFill(g, x - w, x + w, '#8a4a34', '#38201a'), x - w * 0.9, y - w * 0.6, x - w * 0.3, y - w * 1.3, x + w * 0.34, y - w * 1.24, x + w * 0.9, y - w * 0.6); for (const d of [-0.8, -0.4, 0, 0.4, 0.8]) poly(g, '#e6dcc4', x + d * w - w * 0.06, y - w * 0.62, x + d * w * 1.12, y - w * 1.02 - (d ? 0 : w * 0.5), x + d * w + w * 0.06, y - w * 0.62); g.fillStyle = '#f07a34'; g.fillRect(x - w * 0.14, y - w * 0.4, w * 0.28, w * 0.4); smoke(g, x + w * 0.2, y - w * 1.3, r); },
    wall: ['#4e3828', '#8a6a4a'], ground: 'rgba(118,94,70,.9)',
  },
  shadow: {
    home: (g, x, y, w, r) => { block(g, x, y, w * 0.6, w * 0.5, '#6c6478', '#28242f'); spire(g, x, y - w * 0.46, w * 0.72, w * 0.8, '#4c4458', '#1c1a22', 0.36); g.fillStyle = r() < 0.6 ? '#b06af0' : '#7ae08a'; g.fillRect(x - w * 0.06, y - w * 0.34, w * 0.12, w * 0.16); },
    mark: (g, x, y, w, r) => { const h = w * (1.5 + r() * 0.9); poly(g, gradientFill(g, x - w * 0.24, x + w * 0.24, '#6c6478', '#221e2a'), x - w * 0.28, y, x - w * 0.16, y - h, x + w * 0.16, y - h, x + w * 0.28, y); for (const d of [-0.18, 0, 0.18]) poly(g, '#2c2836', x + d * w - w * 0.07, y - h, x + d * w * 1.3, y - h - w * (d ? 0.4 : 0.8), x + d * w + w * 0.07, y - h); g.fillStyle = '#c080ff'; for (const k of [0.35, 0.7]) g.fillRect(x - w * 0.05, y - h * k, w * 0.1, w * 0.2); },
    grand: (g, x, y, w) => { for (const [d, h, k] of [[-0.7, 1.2, 0.3], [0.7, 1.3, 0.3], [-0.36, 1.7, 0.34], [0.36, 1.6, 0.34], [0, 2.5, 0.46]] as const) { poly(g, gradientFill(g, x + d * w - w * k * 0.6, x + d * w + w * k * 0.6, '#6e667c', '#1e1a26'), x + d * w - w * k * 0.62, y, x + d * w - w * k * 0.36, y - w * h * 0.72, x + d * w, y - w * h, x + d * w + w * k * 0.36, y - w * h * 0.72, x + d * w + w * k * 0.62, y); g.fillStyle = '#c080ff'; g.fillRect(x + d * w - w * 0.03, y - w * h * 0.62, w * 0.07, w * 0.2); } g.fillStyle = '#7ae08a'; g.beginPath(); g.arc(x, y - w * 1.9, w * 0.1, 0, 7); g.fill(); },
    wall: ['#3a3444', '#7c7488'], ground: 'rgba(84,78,84,.92)',
  },
  arcane: {
    home: (g, x, y, w, r) => { const t = from([['#8a6ac0', '#48347a'], ['#4f86c4', '#28487c'], ['#c06a9a', '#6e3456']] as Pair[], r); block(g, x, y, w * 0.6, w * 0.5, '#f2e8d8', '#9c8e7c'); cap(g, x, y - w * 0.46, w * 0.84, w * 0.8, t); g.fillStyle = '#ffd86a'; g.fillRect(x - w * 0.07, y - w * 0.32, w * 0.14, w * 0.2); },
    mark: (g, x, y, w, r) => { const h = w * (1.2 + r() * 0.8); block(g, x, y, w * 0.42, h, '#f2e8d8', '#9c8e7c'); block(g, x, y - h, w * 0.6, w * 0.26, '#f2e8d8', '#9c8e7c'); cap(g, x, y - h - w * 0.24, w * 0.74, w * 0.9, ['#6a5ac0', '#352c74']); g.fillStyle = '#8af0f0'; g.beginPath(); g.arc(x, y - h - w * 1.26, w * 0.1, 0, 7); g.fill(); },
    grand: (g, x, y, w) => { block(g, x, y, w * 1.5, w * 0.5, '#f2e8d8', '#9c8e7c'); for (const d of [-0.66, 0.66]) { block(g, x + d * w, y, w * 0.32, w * 1.05, '#f2e8d8', '#9c8e7c'); cap(g, x + d * w, y - w * 1.05, w * 0.44, w * 0.7, ['#4f86c4', '#28487c']); } block(g, x, y, w * 0.54, w * 1.5, '#fbf2e2', '#a6988a'); dome(g, x, y - w * 1.48, w * 0.34, '#7a64cc', '#3a2c7c', 1.1); g.strokeStyle = '#ffd86a'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(x, y - w * 2.2, w * 0.34, w * 0.12, -0.3, 0, 7); g.stroke(); g.fillStyle = '#8af0f0'; g.beginPath(); g.arc(x, y - w * 2.2, w * 0.15, 0, 7); g.fill(); g.fillStyle = '#ffd86a'; for (const d of [-0.18, 0, 0.18]) g.fillRect(x + d * w - 0.35, y - w * 0.9, 0.8, 1.4); },
    wall: ['#a498b4', '#efe6f2'], ground: 'rgba(170,158,150,.9)',
  },
  ruins: {
    home: (g, x, y, w, r) => { const h = w * (0.2 + r() * 0.4); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#c4bca6', '#68614f'), x - w * 0.42, y, x - w * 0.42, y - h, x - w * 0.2, y - h * 0.6, x, y - h * (0.8 + r() * 0.6), x + w * 0.2, y - h * 0.4, x + w * 0.42, y - h * 0.7, x + w * 0.42, y); g.fillStyle = '#6a8a40'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + (r() - 0.5) * w * 0.8, y - r() * h * 0.7, w * 0.08, 0, 7); g.fill(); } },
    mark: (g, x, y, w, r) => { for (const d of [-0.4, -0.14, 0.14, 0.4]) { const h = w * (0.3 + r() * 0.75); block(g, x + d * w, y, w * 0.13, h, '#d8d0ba', '#7c7460'); } if (r() < 0.6) block(g, x - w * 0.27, y - w * 0.66, w * 0.4, w * 0.11, '#d8d0ba', '#7c7460'); },
    grand: (g, x, y, w) => { poly(g, gradientFill(g, x - w * 0.8, x + w * 0.8, '#ccc3ac', '#6a6250'), x - w * 0.8, y, x - w * 0.8, y - w * 1, x - w * 0.6, y - w * 1.2, x - w * 0.42, y - w * 0.8, x - w * 0.1, y - w * 0.62, x + w * 0.2, y - w * 0.3, x + w * 0.5, y - w * 0.52, x + w * 0.8, y - w * 0.36, x + w * 0.8, y); g.fillStyle = '#4a4436'; g.beginPath(); g.arc(x - w * 0.5, y - w * 0.36, w * 0.15, Math.PI, 0); g.rect(x - w * 0.65, y - w * 0.36, w * 0.3, w * 0.36); g.fill(); g.fillStyle = '#6f9044'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(x + Math.sin(i * 1.7) * w * 0.74, y - w * (0.06 + ((i * 7) % 10) * 0.06), w * 0.08, 0, 7); g.fill(); } },
    ground: 'rgba(132,136,92,.8)',
  },
} satisfies Record<string, Style> as Record<string, Style> & { longhouse: Style; totem: Style };

export type CultureName = 'gothic' | 'hanse' | 'italian' | 'byzantine' | 'ottoman' | 'alpine' | 'baroque' | 'minoan' | 'moorish' | 'persian' | 'achaemenid' | 'swahili' | 'ethiopian' | 'zimbabwe' | 'dravidian' | 'japan' | 'tibet' | 'java' | 'maya' | 'mounds' | 'longhouse' | 'pueblo' | 'totem' | 'frontier' | 'deco' | 'blocks' | 'sunbelt' | 'gulf' | FantasyName;
export type FantasyName = 'elven' | 'dwarven' | 'orcish' | 'shadow' | 'arcane' | 'ruins';
export const FANTASY: FantasyName[] = ['elven', 'dwarven', 'orcish', 'shadow', 'arcane', 'ruins'];
/** How each look is called in the Worldbuild tools. */
export const LOOK_NAMES: Record<string, string> = {
  west: 'Castle town', classical: 'Greek and Roman', islamic: 'Domes and minarets', eastasia: 'Chinese', southasia: 'North Indian', seasia: 'Khmer and Thai', meso: 'Aztec', andes: 'Andean', african: 'Sahel', steppe: 'Yurts',
  mud: 'Mesopotamian', nile: 'Egyptian', nordic: 'Norse', rus: 'Onion domes', roundhouse: 'Roundhouses', pacific: 'Pacific', colonial: 'Spanish colonial', industrial: 'Factories', modern: 'Skyscrapers',
  gothic: 'Gothic', hanse: 'Brick gables', italian: 'Italian', byzantine: 'Byzantine', ottoman: 'Ottoman', alpine: 'Alpine', baroque: 'Baroque', minoan: 'Minoan', moorish: 'Moorish', persian: 'Persian', achaemenid: 'Ancient Persian',
  swahili: 'Swahili coast', ethiopian: 'Ethiopian', zimbabwe: 'Great Zimbabwe', dravidian: 'South Indian', japan: 'Japanese', tibet: 'Tibetan', java: 'Javanese', maya: 'Maya', mounds: 'Mound builders', longhouse: 'Longhouses', pueblo: 'Pueblo',
  totem: 'Totem coast', frontier: 'Clapboard', deco: 'Art Deco', blocks: 'Concrete blocks', sunbelt: 'Sunny modern', gulf: 'Glass towers', elven: 'Elven', dwarven: 'Dwarven', orcish: 'Orcish', shadow: 'Shadow', arcane: 'Arcane', ruins: 'Ruins',
};
