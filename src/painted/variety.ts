/**
 * More looks for the Painted view (owner, 23 Dec 2026: "more looks and variations of the exisitng ones spread
 * properly. new culutres and sies for the city icons"). Adds to src/painted/stamps.ts and replaces none of it:
 * the first stamps keep their places and most of their share, and these join them where they belong.
 *
 * Everything here is made the first time it is needed, so a map of Europe never paints a stepped pyramid.
 * All of it is decoration, like the woods and roads: the building styles are picked by place and year from the
 * rough rules in `cityStyle`, not from any record of a town (docs/PAINTED.md).
 */
import { makeRanges } from './ranges.ts';
import { block, dark, dome, eaves, flat, from, hut, INK, lowRoof, minaret, onion, pagoda, poly, skyscraper, smoke, spire, steps, temple, type Style } from './brush.ts';
import { CULTURES, type CultureName } from './cultures.ts';
import { GROUNDS } from './grounds.ts';
import { WILD } from './wild.ts';
import { hash, noise, seeded, type Rand } from './noise.ts';
import { conifer, crown, gradientFill, house, makeStamps, many, palm, relief, shade, sprite, tower, SUPER, type G, type Skin, type Stamp, type Stamps } from './stamps.ts';

export const lazy = <T extends Record<string, () => Stamp[]>>(makers: T): { [K in keyof T]: Stamp[] } => {
  const out = {} as { [K in keyof T]: Stamp[] };
  for (const key of Object.keys(makers) as (keyof T)[]) {
    let made: Stamp[] | undefined;
    Object.defineProperty(out, key, { enumerable: true, get: () => (made ??= makers[key]()) });
  }
  return out;
};

// ---- Mountains and hills in more colours ----------------------------------------------------------------
const PEAKS: Record<string, Skin> = {
  red: { lit: [224, 142, 88], mid: [168, 86, 52], dark: [84, 38, 28], foot: [178, 122, 74], snow: 2 },
  jungle: { lit: [138, 158, 74], mid: [70, 98, 42], dark: [28, 46, 24], foot: [78, 104, 42], snow: 2 },
  basalt: { lit: [158, 150, 144], mid: [98, 92, 92], dark: [42, 38, 44], foot: [112, 112, 74], snow: 0.72, snowLit: [236, 240, 242], snowDark: [128, 146, 168] },
  gold: { lit: [226, 192, 118], mid: [170, 132, 76], dark: [92, 66, 42], foot: [180, 154, 92], snow: 0.78, snowLit: [244, 244, 240], snowDark: [150, 160, 172] },
};
const DOWNS: Record<string, Skin> = {
  lush: { lit: [150, 184, 82], mid: [92, 130, 50], dark: [44, 72, 32], foot: [104, 142, 58], snow: 2 },
  moor: { lit: [170, 148, 128], mid: [118, 98, 88], dark: [62, 52, 50], foot: [118, 118, 70], snow: 2 },
  red: { lit: [220, 146, 92], mid: [170, 98, 60], dark: [96, 50, 34], foot: [186, 132, 80], snow: 2 },
  gold: { lit: [222, 196, 112], mid: [170, 146, 76], dark: [100, 84, 44], foot: [176, 158, 86], snow: 2 },
};
const peaks = (skin: Skin, from: number, soft = false): Stamp[] => many(6, from, (s) => { const r = seeded(s), w = 60 + r() * 24; return relief(s, skin, soft ? w * 1.1 : w, w * (soft ? 0.44 + r() * 0.14 : 0.48 + r() * 0.2), 1.05 + r() * 0.3, 1 + Math.floor(r() * 3), 0.62); });
const downs = (skin: Skin, from: number): Stamp[] => many(5, from, (s) => { const r = seeded(s), w = 30 + r() * 16; return relief(s, skin, w, w * (0.22 + r() * 0.1), 1.05 + r() * 0.2, 1 + Math.floor(r() * 2), 0.34); });

/** Flat-topped table mountains, one to three together. */
function mesa(seed: number): Stamp {
  return sprite(64, 34, 32, 26, (g) => {
    const r = seeded(seed), n = 1 + Math.floor(r() * 3);
    shade(g, 36, 27, 30, 7, 0.45);
    for (let i = 0; i < n; i++) {
      const w = (i ? 13 : 26) + r() * 8, h = (i ? 11 : 15) + r() * 5, x = 32 + (i ? (i % 2 ? -1 : 1) * (15 + r() * 4) : 0), y = 26 + (i ? 2 : 0), flare = 4 + r() * 2;
      poly(g, gradientFill(g, x - w / 2, x + w / 2, '#cf8450', '#71382a'), x - w / 2 - flare, y, x - w / 2, y - h * 0.45, x - w / 2 + 1, y - h, x + w / 2 - 1, y - h + 0.8, x + w / 2, y - h * 0.45, x + w / 2 + flare, y);
      g.fillStyle = '#e3ab72'; g.beginPath(); g.ellipse(x, y - h + 0.5, w / 2 - 1, 1.9, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(244,204,150,.5)'; g.lineWidth = 0.7;
      for (const k of [0.34, 0.6, 0.8]) { g.beginPath(); g.moveTo(x - w / 2 - (k < 0.45 ? flare * 0.4 : -0.6), y - h * k); g.lineTo(x + w * 0.06, y - h * k + 0.6); g.stroke(); }
      g.strokeStyle = 'rgba(70,28,18,.4)'; for (let c = 0; c < 6; c++) { const cx = x - w / 2 + 2 + r() * (w - 4); g.beginPath(); g.moveTo(cx, y - h + 1.6); g.lineTo(cx + r() - 0.5, y - h * (0.3 + r() * 0.3)); g.stroke(); }
    }
  });
}
/** Steep green stone towers. */
function karst(seed: number): Stamp {
  return sprite(52, 42, 26, 35, (g) => {
    const r = seeded(seed), n = 3 + Math.floor(r() * 3);
    shade(g, 30, 36, 23, 6, 0.45);
    for (let i = 0; i < n; i++) {
      const x = 9 + ((i + 0.5) / n) * 34 + (r() - 0.5) * 4, w = 7 + r() * 5, h = 15 + r() * 15, y = 34 + (i % 2) * 2;
      const grad = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); grad.addColorStop(0, '#aab08a'); grad.addColorStop(0.5, '#6f7d58'); grad.addColorStop(1, '#36452f');
      g.beginPath(); g.moveTo(x - w * 0.62, y); g.bezierCurveTo(x - w * 0.5, y - h * 0.7, x - w * 0.42, y - h, x, y - h); g.bezierCurveTo(x + w * 0.42, y - h, x + w * 0.5, y - h * 0.7, x + w * 0.62, y); g.closePath(); g.fillStyle = grad; g.fill(); g.strokeStyle = 'rgba(28,36,20,.6)'; g.lineWidth = 0.5; g.stroke();
      for (let k = 0; k < 9; k++) { g.fillStyle = k % 3 ? '#4c6a30' : '#7f9a44'; g.beginPath(); g.arc(x + (r() - 0.5) * w * 0.7, y - h + r() * h * (k < 6 ? 0.28 : 0.95), 1 + r() * 1.2, 0, 7); g.fill(); }
    }
  });
}
/** A quiet volcano: a clean cone with a crater and, on tall ones, snow. */
function cone(seed: number, snowy: boolean): Stamp {
  const skin: Skin = snowy ? { lit: [172, 158, 152], mid: [112, 100, 104], dark: [54, 48, 58], foot: [112, 118, 72], snow: 0.5, snowLit: [246, 248, 248], snowDark: [150, 168, 192] } : { lit: [168, 126, 98], mid: [112, 80, 64], dark: [54, 38, 34], foot: [126, 114, 68], snow: 2 };
  const body = relief(seed, skin, 88, 50, 1.3, 1, 0.2), w = body.img.width / SUPER, h = body.img.height / SUPER;
  return sprite(w, h, body.ax, body.ay, (g) => { g.drawImage(body.img, 0, 0, w, h); const y = body.ay - 46; g.fillStyle = snowy ? 'rgba(96,100,118,.8)' : 'rgba(46,28,24,.75)'; g.beginPath(); g.ellipse(body.ax, y, 4.6, 1.5, 0, 0, 7); g.fill(); });
}

// ---- Trees and plants -----------------------------------------------------------------------------------
function acacia(seed: number): Stamp {
  return sprite(18, 15, 9, 12.5, (g) => {
    const r = seeded(seed), w = 5.4 + r() * 1.8, top = 4.6 + r() * 1.4;
    shade(g, 10.6, 12.6, 6, 1.7, 0.45);
    g.strokeStyle = '#5a4026'; g.lineWidth = 0.95; for (const x of [-0.6, 0.55]) { g.beginPath(); g.moveTo(9, 12.6); g.quadraticCurveTo(9 + x * 0.6, 9, 9 + x * w * 0.8, top + 0.8); g.stroke(); }
    for (const [dx, dy, k] of [[1.6, 0.9, 0.8], [-1.8, 0.5, 0.75], [0, -0.3, 0.95]]) { const grad = g.createLinearGradient(0, top - 1.6, 0, top + 1.6); grad.addColorStop(0, '#a3aa4c'); grad.addColorStop(1, '#46561f'); g.fillStyle = grad; g.beginPath(); g.ellipse(9 + dx, top + dy, w * k, 1.55, 0, 0, 7); g.fill(); }
  });
}
function baobab(seed: number): Stamp {
  return sprite(18, 18, 9, 15.5, (g) => {
    const r = seeded(seed);
    shade(g, 11, 15.6, 6, 1.9, 0.5);
    poly(g, gradientFill(g, 6.4, 11.6, '#a98b66', '#5b442f'), 6, 15.6, 6.8, 7.4, 11.2, 7.4, 12, 15.6);
    g.strokeStyle = '#6f553a'; g.lineWidth = 0.9;
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.08 + (i / 6) * 0.84), l = 3.6 + r() * 2, x = 9 + Math.cos(a) * (l + 1.4), y = 7.6 + Math.sin(a) * l; g.beginPath(); g.moveTo(9 + Math.cos(a) * 1.6, 7.6); g.lineTo(x, y); g.stroke(); g.fillStyle = i % 2 ? '#5f7430' : '#8b9c44'; g.beginPath(); g.ellipse(x, y, 1.7, 1, 0, 0, 7); g.fill(); }
  });
}
function birch(seed: number, gold: boolean): Stamp {
  const leaves = crown(seed, gold ? ['#8a6418', '#c39a2c', '#ecd06a'] : ['#4c6426', '#7f9a3e', '#bcc86a'], 3.1);
  return sprite(14, 16, 7, 13.4, (g) => { shade(g, 8.4, 13.4, 4, 1.5, 0.4); g.strokeStyle = '#efe9da'; g.lineWidth = 1.05; g.beginPath(); g.moveTo(7, 13.6); g.lineTo(7, 7); g.stroke(); g.strokeStyle = '#4c4438'; g.lineWidth = 0.35; for (const y of [9.4, 11, 12.4]) { g.beginPath(); g.moveTo(6.6, y); g.lineTo(7.2, y); g.stroke(); } g.drawImage(leaves.img, 0, -1.4, 14, 14); });
}
function bamboo(seed: number): Stamp {
  return sprite(12, 17, 6, 14.5, (g) => {
    const r = seeded(seed); shade(g, 7.4, 14.5, 4.6, 1.6, 0.45);
    for (let i = 0; i < 6; i++) { const x = 3.4 + i * 1.05, bend = (r() - 0.5) * 4, h = 9 + r() * 3.5; g.strokeStyle = i % 2 ? '#7f9438' : '#55702a'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, 14.5); g.quadraticCurveTo(x, 14.5 - h * 0.6, x + bend, 14.5 - h); g.stroke(); g.fillStyle = i % 2 ? '#a3b652' : '#6d8a34'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + bend * (1 - k * 0.18) + (r() - 0.5) * 2, 14.5 - h + k * 1.8, 1.5, 0.55, r() * 2 - 1, 0, 7); g.fill(); } }
  });
}
function cactus(seed: number): Stamp {
  return sprite(11, 14, 5.5, 12, (g) => {
    const r = seeded(seed), h = 6.6 + r() * 2.6; shade(g, 7, 12, 3.4, 1.2, 0.4);
    const arm = (x: number, y: number, out: number, up: number): void => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + out, y); g.lineTo(x + out, y - up); g.stroke(); };
    for (const [c, w] of [['#2f4420', 2], ['#6d8a3c', 1.2]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(5.5, 12); g.lineTo(5.5, 12 - h); g.stroke(); g.lineWidth = w * 0.8; arm(5.5, 12 - h * 0.42, -2.5, 2.4); if (seed % 2) arm(5.5, 12 - h * 0.56, 2.4, 2); }
  });
}
function bare(seed: number): Stamp {
  return sprite(12, 14, 6, 12, (g) => { const r = seeded(seed); shade(g, 7, 12, 3.6, 1.2, 0.35); g.strokeStyle = '#5e4c3a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(6, 12); g.lineTo(6 + (r() - 0.5), 5.5); g.stroke(); g.lineWidth = 0.5; for (let i = 0; i < 6; i++) { const y = 9 - i * 0.8, s = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(6, y); g.lineTo(6 + s * (2 + r() * 1.8), y - 1.6 - r() * 1.6); g.stroke(); } });
}
function tuft(seed: number, colours: string[]): Stamp {
  return sprite(10, 7, 5, 6, (g) => { const r = seeded(seed); g.lineWidth = 0.6; for (let i = 0; i < 9; i++) { const x = 1.6 + i * 0.85; g.strokeStyle = colours[i % colours.length]; g.beginPath(); g.moveTo(x, 6); g.quadraticCurveTo(x, 4, x + (r() - 0.4) * 3, 2 + r() * 1.8); g.stroke(); } });
}
function reeds(seed: number): Stamp {
  return sprite(14, 11, 7, 9.5, (g) => { const r = seeded(seed); g.fillStyle = 'rgba(112,152,146,.65)'; g.beginPath(); g.ellipse(7, 9, 6, 1.7, 0, 0, 7); g.fill(); g.lineWidth = 0.6; for (let i = 0; i < 9; i++) { const x = 2.5 + i * 1.05, h = 4 + r() * 3; g.strokeStyle = i % 2 ? '#55662a' : '#8a9440'; g.beginPath(); g.moveTo(x, 9.4); g.lineTo(x + (r() - 0.5) * 1.6, 9.4 - h); g.stroke(); if (i % 3 === 0) { g.strokeStyle = '#6a4526'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, 9.4 - h); g.lineTo(x, 8 - h); g.stroke(); g.lineWidth = 0.6; } } });
}
function flowers(seed: number): Stamp {
  return sprite(12, 7, 6, 4, (g) => { const r = seeded(seed), c = ['#e6d36a', '#d98b9a', '#efe8d2', '#a98bc4', '#d8694a'][seed % 5]; for (let i = 0; i < 12; i++) { g.fillStyle = i % 4 ? c : '#f2ecd8'; g.beginPath(); g.arc(1 + r() * 10, 1 + r() * 5, 0.45 + r() * 0.3, 0, 7); g.fill(); } });
}
function oasis(seed: number): Stamp {
  const trees = many(4, seed + 5, palm);
  return sprite(34, 24, 17, 17, (g) => {
    g.fillStyle = 'rgba(112,136,58,.75)'; g.beginPath(); g.ellipse(17, 17, 14, 5.6, 0, 0, 7); g.fill(); g.fillStyle = '#6ea3a6'; g.beginPath(); g.ellipse(17, 17.6, 8, 2.9, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,232,220,.7)'; g.lineWidth = 0.6; g.stroke();
    trees.forEach((t, i) => g.drawImage(t.img, [1, 8, 17, 21][i], [3.5, 0, 0.5, 4.5][i], 11.5, 13.2));
  });
}
// ---- On the sea -----------------------------------------------------------------------------------------
function iceberg(seed: number): Stamp {
  return sprite(24, 18, 12, 13, (g) => {
    const r = seeded(seed), h = 6 + r() * 5, w = 8 + r() * 3; g.fillStyle = 'rgba(190,226,226,.4)'; g.beginPath(); g.ellipse(12, 14, w + 2, 2.8, 0, 0, 7); g.fill();
    poly(g, '#f3f7f7', 12 - w, 13.6, 12 - w * 0.6, 13 - h * 0.6, 12 - w * 0.1, 13 - h, 12 + w * 0.15, 13.8); poly(g, '#a8c8d4', 12 + w * 0.15, 13.8, 12 - w * 0.1, 13 - h, 12 + w * 0.5, 13 - h * 0.5, 12 + w, 13.4);
  });
}
function floes(seed: number): Stamp {
  return sprite(34, 16, 17, 8, (g) => { const r = seeded(seed); for (let i = 0; i < 7; i++) { const x = 4 + r() * 26, y = 3 + r() * 10, w = 2 + r() * 3.4; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28; g.lineTo(x + Math.cos(a) * w * (0.8 + r() * 0.4), y + Math.sin(a) * w * 0.45); } g.closePath(); g.fillStyle = 'rgba(236,243,243,.9)'; g.fill(); g.strokeStyle = 'rgba(110,150,166,.6)'; g.lineWidth = 0.5; g.stroke(); } });
}
function reef(seed: number): Stamp {
  return sprite(30, 16, 15, 8, (g) => { const r = seeded(seed), grad = g.createRadialGradient(0, 0, 0, 0, 0, 1); grad.addColorStop(0, 'rgba(150,222,206,.62)'); grad.addColorStop(0.6, 'rgba(130,206,196,.38)'); grad.addColorStop(1, 'rgba(130,206,196,0)'); g.save(); g.translate(15, 8); g.scale(14, 7); g.fillStyle = grad; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); for (let i = 0; i < 9; i++) { g.fillStyle = ['rgba(222,150,124,.55)', 'rgba(238,214,160,.6)', 'rgba(80,140,136,.5)'][i % 3]; g.beginPath(); g.arc(5 + r() * 20, 4 + r() * 8, 0.6 + r() * 0.8, 0, 7); g.fill(); } });
}
function whale(): Stamp {
  return sprite(28, 18, 14, 13, (g) => { g.fillStyle = '#3f5560'; g.beginPath(); g.moveTo(3, 13); g.quadraticCurveTo(9, 6.5, 17, 9); g.quadraticCurveTo(21, 10.5, 22, 13); g.closePath(); g.fill(); g.beginPath(); g.moveTo(22.5, 13); g.quadraticCurveTo(23, 10, 21, 7.5); g.quadraticCurveTo(24, 7.6, 24.2, 9.4); g.quadraticCurveTo(25.4, 7.6, 27.4, 8.2); g.quadraticCurveTo(25, 10, 24.6, 13); g.closePath(); g.fill(); g.strokeStyle = 'rgba(224,240,238,.85)'; g.lineWidth = 0.7; for (const d of [-2.6, 0, 2.4]) { g.beginPath(); g.moveTo(9.5, 8); g.quadraticCurveTo(9.5 + d * 0.3, 4, 9.5 + d, 3.6 + Math.abs(d) * 0.5); g.stroke(); } g.beginPath(); g.moveTo(1, 13.6); g.quadraticCurveTo(14, 15.4, 27, 13.6); g.stroke(); });
}
function skerry(seed: number): Stamp {
  return sprite(20, 13, 10, 9, (g) => { const r = seeded(seed); g.strokeStyle = 'rgba(220,236,230,.7)'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(10, 9.4, 8, 2.4, 0, 0, 7); g.stroke(); for (let i = 0; i < 3; i++) { const x = 5 + i * 4.4 + r(), h = 3 + r() * 4; poly(g, gradientFill(g, x - 2, x + 2, '#9c9484', '#4c4a48'), x - 2.4, 9.6, x - 0.8, 9.4 - h, x + 1, 9.8 - h * 0.8, x + 2.4, 9.6); } });
}
/** Ships of other seas and times: a hull, then its sails, oars or funnels. */
function boat(seed: number, kind: 'junk' | 'galley' | 'longship' | 'dhow' | 'steamer' | 'freighter'): Stamp {
  return sprite(32, 26, 16, 20, (g) => {
    const r = seeded(seed), hull = (fill: string, x0: number, x1: number, bow: number, stern: number, deep = 21.4): void => { g.beginPath(); g.moveTo(x0, 17.5 - stern); g.quadraticCurveTo(x0 + 1.5, deep, x0 + 6, deep); g.lineTo(x1 - 6, deep); g.quadraticCurveTo(x1 - 1.5, deep - 0.6, x1, 17.5 - bow); g.quadraticCurveTo(x1 - 4, 18, x1 - 7, 18); g.lineTo(x0 + 6, 18); g.quadraticCurveTo(x0 + 3, 18, x0, 17.5 - stern); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#26180e'; g.lineWidth = 0.55; g.stroke(); };
    g.strokeStyle = 'rgba(214,232,228,.55)'; g.lineWidth = 0.8; for (const [y, a, b] of [[21.8, 3, 29], [23.6, 8, 25]]) { g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(16, y + 1.6, b, y); g.stroke(); }
    if (kind === 'steamer' || kind === 'freighter') {
      const cargo = kind === 'freighter';
      hull(cargo ? '#9c3f34' : '#33363c', 2, 30, 2.2, 1.4); g.fillStyle = cargo ? '#33404c' : '#b8493a'; g.fillRect(6, 18, 19.5, 1.3);
      if (cargo) { for (let i = 0; i < 6; i++) for (let j = 0; j < 1 + Math.floor(r() * 3); j++) { g.fillStyle = ['#d98a3a', '#4c8a9c', '#c4503e', '#e2d9c0', '#6b9458'][Math.floor(r() * 5)]; g.fillRect(10 + i * 2.8, 16 - j * 2.1, 2.6, 1.9); } block(g, 7, 18, 4, 7, '#f2ede0', '#a49c8a'); }
      else { block(g, 15, 18, 15, 3.4, '#f2e8d0', '#a49878'); for (const x of [11, 16, 21]) { block(g, x, 14.6, 2.2, 6, '#c8583e', '#6c2c22'); smoke(g, x - 1, 8, r); } }
      return;
    }
    if (kind === 'galley') { hull('#7a4a2a', 2, 30, 1.6, 4); g.strokeStyle = '#d9b98a'; g.lineWidth = 0.55; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(8 + i * 2.1, 18.6); g.lineTo(6.4 + i * 2.1, 22.6); g.stroke(); } }
    else if (kind === 'longship') { hull('#6b4426', 3, 29, 5.5, 5, 20.6); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#c4503e' : '#e2c46a'; g.beginPath(); g.arc(9.5 + i * 2.6, 18.4, 1.1, 0, 7); g.fill(); } }
    else hull(kind === 'junk' ? '#7c3f2a' : '#6d4a2c', 3, 29, kind === 'junk' ? 1.5 : 4, 3.4);
    g.strokeStyle = '#2c1c10'; g.lineWidth = 0.75;
    const mast = (x: number, top: number): void => { g.strokeStyle = '#2c1c10'; g.lineWidth = 0.75; g.beginPath(); g.moveTo(x, 18); g.lineTo(x, top); g.stroke(); };
    if (kind === 'junk') for (const [x, h, w] of [[10, 9, 6.5], [18, 13, 8.5], [25, 8, 5]]) { mast(x, 18 - h - 1.4); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#d8a45c', '#8e5a30'), x - w * 0.5, 16.6, x - w * 0.32, 17 - h, x + w * 0.3, 16.4 - h, x + w * 0.56, 15.8); g.strokeStyle = 'rgba(74,38,18,.7)'; g.lineWidth = 0.4; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x - w * 0.46, 16.6 - (h * k) / 5); g.lineTo(x + w * 0.46, 16 - (h * k) / 5); g.stroke(); } }
    else if (kind === 'dhow') for (const [x, h] of [[12, 12], [21, 9.5]]) { mast(x, 18 - h); poly(g, gradientFill(g, x - 5, x + 6, '#f0e6cc', '#b6a684'), x - 5, 13.6, x + 5.4, 16 - h * 1.05, x + 3.4, 16.6); }
    else { mast(16, 4.5); poly(g, gradientFill(g, 10, 22, kind === 'galley' ? '#ecdcb6' : '#e6d8b8', kind === 'galley' ? '#a8946c' : '#a4906c'), 10.4, 6, 21.6, 6, 22.4, 14.6, 16, 15.6, 9.8, 14.6); g.fillStyle = 'rgba(178,58,42,.85)'; if (kind === 'longship') for (const x of [11.6, 15, 18.4]) g.fillRect(x, 6.3, 1.7, 8.6); else { g.beginPath(); g.arc(16, 10.4, 2.1, 0, 7); g.fill(); } }
  });
}
// ---- Farm land ------------------------------------------------------------------------------------------
function plot(seed: number, fills: string[], line: string, extra?: (g: G, r: Rand) => void): Stamp {
  return sprite(24, 17, 12, 9, (g) => {
    const r = seeded(seed), q = [12 + (r() - 0.5) * 3, 1.5 + r() * 2, 21.5 - r() * 3, 8.5 + (r() - 0.5) * 2, 12 + (r() - 0.5) * 3, 15 - r() * 2, 2.5 + r() * 3, 8.5 + (r() - 0.5) * 2];
    const trace = (): void => { g.beginPath(); for (let i = 0; i < 8; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); };
    trace(); g.fillStyle = fills[Math.floor(r() * fills.length)]; g.globalAlpha = 0.88; g.fill(); g.save(); trace(); g.clip(); g.strokeStyle = line; g.lineWidth = 0.8; const lean = r() < 0.5 ? 14 : -14;
    for (let x = -16; x < 40; x += 2.6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + lean, 17); g.stroke(); } extra?.(g, r); g.restore(); trace(); g.strokeStyle = 'rgba(46,42,18,.6)'; g.lineWidth = 0.7; g.stroke(); g.globalAlpha = 1;
  });
}
function paddies(seed: number): Stamp {
  return sprite(28, 19, 14, 11, (g) => { const r = seeded(seed); for (let i = 0; i < 5; i++) { const y = 4 + i * 2.7, w = 7 + i * 1.2 + r() * 2; g.beginPath(); g.ellipse(14 + (r() - 0.5) * 2, y, w, 2.5, 0, 0, 7); g.fillStyle = i % 2 ? '#8fb3a4' : '#7f9c46'; g.fill(); g.strokeStyle = 'rgba(66,80,34,.75)'; g.lineWidth = 0.7; g.stroke(); g.strokeStyle = 'rgba(226,238,214,.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(14 - w * 0.6, y + 0.4); g.lineTo(14 + w * 0.5, y + 0.4); g.stroke(); } });
}

// ---- Buildings, by culture ------------------------------------------------------------------------------

export const STYLES = {
  west: { home: house, mark: (g, x, y, w, r) => tower(g, x, y, w * 0.62, w * (1.5 + r() * 0.8), Math.floor(r() * 5)), grand: (g, x, y, w) => { tower(g, x - w * 0.55, y, w * 0.42, w * 1.6, 2); tower(g, x + w * 0.55, y, w * 0.42, w * 1.6, 2); block(g, x, y, w * 0.8, w * 0.95, '#dccfae', '#8a7c5e'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#5d6472', '#343a46'), x - w * 0.46, y - w * 0.95, x, y - w * 1.55, x + w * 0.46, y - w * 0.95); g.fillStyle = '#4e4666'; g.beginPath(); g.arc(x, y - w * 0.66, w * 0.14, 0, 7); g.fill(); }, wall: ['#a89a7c', '#ddd2b4'], ground: 'rgba(150,128,88,.9)' },
  classical: { home: lowRoof(['#f3ead2', '#a3967a'], [['#c4714a', '#7c3f2c'], ['#b9623e', '#733826']]), mark: (g, x, y, w) => temple(g, x, y, w * 1.25, () => 0), grand: (g, x, y, w) => { for (const [ry, h] of [[0.46, 0.62], [0.36, 0.5]]) { g.fillStyle = ry > 0.4 ? gradientFill(g, x - w * 0.9, x + w * 0.9, '#ead9b2', '#8f7c5a') : '#7c6a4c'; g.beginPath(); g.ellipse(x, y - w * h, w * (ry * 2), w * ry * 0.72, 0, Math.PI, 0); g.lineTo(x + w * ry * 2, y - w * 0.1); g.ellipse(x, y - w * 0.1, w * ry * 2, w * ry * 0.72, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.45; g.stroke(); } g.fillStyle = '#5a4a34'; for (const row of [0.12, 0.36]) for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9, dx = Math.cos(Math.PI * a) * w * 0.86, dy = Math.sin(Math.PI * a) * w * 0.3; g.fillRect(x + dx - 0.35, y - w * row + dy - w * 0.12, 0.8, w * 0.13); } }, wall: ['#c9bc9a', '#efe6cc'], ground: 'rgba(196,176,130,.9)' },
  islamic: { home: flat([['#ecdcb8', '#9a8562'], ['#e0c898', '#8f7650'], ['#f1e7cf', '#a3937a']], 0.16), mark: (g, x, y, w) => { minaret(g, x + w * 0.42, y, w * 1.7, ['#4d9a98', '#27595e']); dome(g, x - w * 0.1, y - w * 0.46, w * 0.36, '#62aaa4', '#2c6468', 1.15); block(g, x - w * 0.1, y, w * 0.84, w * 0.48, '#efe3c4', '#9c8a68'); }, grand: (g, x, y, w) => { for (const s of [-0.86, 0.86]) minaret(g, x + s * w, y, w * 1.8, ['#d9b95e', '#8a6a2c']); dome(g, x, y - w * 0.72, w * 0.5, '#58aeb0', '#245a66', 1.2); for (const s of [-0.5, 0.5]) dome(g, x + s * w, y - w * 0.5, w * 0.2, '#58aeb0', '#245a66', 1.1); block(g, x, y, w * 1.4, w * 0.56, '#f1e6ca', '#a08e6c'); block(g, x, y, w * 0.5, w * 0.76, '#e4d2a6', '#8f7c58'); spire(g, x, y, w * 0.3, w * 0.58, '#3f7f86', '#234e58', 0.7); }, wall: ['#c4a878', '#ead6a8'], ground: 'rgba(206,180,126,.9)' },
  eastasia: { home: (g, x, y, w, r) => { const h = w * 0.36, t = from([['#5f6670', '#343a42'], ['#6d7268', '#3c4238'], ['#7a5a44', '#453024']] as const, r); block(g, x, y, w * 0.8, h, r() < 0.3 ? '#b35a44' : '#e6dcc6', r() < 0.3 ? '#6e2f26' : '#8f8268'); eaves(g, x, y - h + 0.3, w * 1.06, w * 0.4, t[0], t[1]); dark(g, x - w * 0.18, y - h * 0.7, w * 0.14, h * 0.7); }, mark: (g, x, y, w, r) => pagoda(3 + Math.floor(r() * 2))(g, x, y, w * 0.8, r), grand: (g, x, y, w) => { block(g, x, y, w * 1.8, w * 0.2, '#ddd2bc', '#95896f'); block(g, x, y - w * 0.2, w * 1.4, w * 0.34, '#c04e38', '#6e2a22'); eaves(g, x, y - w * 0.5, w * 1.8, w * 0.36, '#d8a840', '#8a5f22'); block(g, x, y - w * 0.8, w * 0.9, w * 0.22, '#c04e38', '#6e2a22'); eaves(g, x, y - w * 0.98, w * 1.25, w * 0.38, '#d8a840', '#8a5f22'); }, wall: ['#8f8a80', '#c4beb0'], ground: 'rgba(158,146,116,.9)' },
  southasia: { home: flat([['#eed3a8', '#9c7c54'], ['#e2b48e', '#8f5f48'], ['#f2e6d0', '#a49478']], 0.08, ['#f0e0c4', '#a08a6c']), mark: (g, x, y, w) => { block(g, x, y, w * 0.8, w * 0.3, '#dcae7c', '#7e5638'); spire(g, x, y - w * 0.28, w * 0.66, w * 1.35, '#e0b684', '#7e5638', 0.56); g.strokeStyle = 'rgba(110,66,40,.5)'; g.lineWidth = 0.4; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - w * 0.26, y - w * (0.28 + i * 0.18)); g.lineTo(x + w * 0.2, y - w * (0.28 + i * 0.18)); g.stroke(); } }, grand: (g, x, y, w) => { for (const [d, k] of [[-0.78, 0.8], [0.78, 0.8], [0, 1.35]]) { block(g, x + d * w, y, w * 0.6 * k, w * 0.34, '#e6be8e', '#84583a'); spire(g, x + d * w, y - w * 0.32, w * 0.56 * k, w * 1.2 * k, '#ecc896', '#84583a', 0.56); g.fillStyle = '#dcb64e'; g.beginPath(); g.arc(x + d * w, y - w * (0.36 + 1.2 * k), 0.8, 0, 7); g.fill(); } block(g, x, y, w * 1.9, w * 0.2, '#e6be8e', '#84583a'); }, wall: ['#b98662', '#e0b48c'], ground: 'rgba(196,160,108,.9)' },
  seasia: { home: (g, x, y, w) => { g.strokeStyle = '#4e3622'; g.lineWidth = 0.6; for (const d of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(x + d * w, y); g.lineTo(x + d * w, y - w * 0.22); g.stroke(); } block(g, x, y - w * 0.2, w * 0.8, w * 0.24, '#b98a56', '#6a4a2c'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#a8843e', '#5e4722'), x - w * 0.56, y - w * 0.42, x - w * 0.26, y - w * 0.86, x + w * 0.3, y - w * 0.86, x + w * 0.56, y - w * 0.42); }, mark: (g, x, y, w) => { block(g, x, y, w * 0.9, w * 0.22, '#c4b28a', '#6d6048'); spire(g, x, y - w * 0.2, w * 0.7, w * 1.3, '#d8bc6c', '#7c6030', 0.42); }, grand: (g, x, y, w) => { block(g, x, y, w * 2, w * 0.22, '#b5a88a', '#655a46'); block(g, x, y - w * 0.2, w * 1.4, w * 0.22, '#b5a88a', '#655a46'); for (const [d, k] of [[-0.74, 0.7], [0.74, 0.7], [-0.36, 0.9], [0.36, 0.9], [0, 1.3]]) spire(g, x + d * w, y - w * 0.38, w * 0.38 * k, w * 0.95 * k, '#c4b48e', '#655a46', 0.62); }, ground: 'rgba(134,132,76,.85)' },
  meso: { home: (g, x, y, w, r) => (r() < 0.5 ? flat([['#f1e8d2', '#a59878'], ['#e6c9a0', '#94744e']]) : lowRoof(['#f1e8d2', '#a59878'], [['#b08c48', '#66502a']], 0.5))(g, x, y, w, r), mark: steps(['#d8c8a2', '#84755a'], flat([['#b8503a', '#6a2a22']]), 4), grand: (g, x, y, w, r) => steps(['#e2d2aa', '#8a7a5c'], flat([['#c4583e', '#702c22']]), 6)(g, x, y, w * 1.5, r), ground: 'rgba(196,180,138,.9)' },
  andes: { home: lowRoof(['#b9a88c', '#6e604c'], [['#a88a48', '#5e4c28'], ['#947a42', '#54452a']], 0.52), mark: (g, x, y, w, r) => { for (let i = 0; i < 3; i++) block(g, x, y - i * w * 0.2, w * (1.4 - i * 0.28), w * 0.2, '#a89a80', '#5e5444'); lowRoof(['#c4b494', '#74664e'], [['#b59650', '#66522c']], 0.5)(g, x, y - w * 0.6, w * 0.6, r); }, grand: (g, x, y, w, r) => { for (let i = 0; i < 5; i++) { block(g, x, y - i * w * 0.17, w * (2 - i * 0.28), w * 0.17, '#b0a288', '#645846'); g.fillStyle = 'rgba(112,140,62,.75)'; g.fillRect(x - w * (0.98 - i * 0.14), y - (i + 1) * w * 0.17 - 0.2, w * 0.1, 0.8); } flat([['#d9b458', '#86662a']])(g, x, y - w * 0.85, w * 0.6, r); }, wall: ['#8f846e', '#bdb298'], ground: 'rgba(142,132,92,.9)' },
  african: { home: hut(['#c08a58', '#6e4a30'], ['#b8964e', '#665028']), mark: (g, x, y, w) => { for (const d of [-0.42, 0, 0.42]) { const h = w * (d ? 0.95 : 1.25); poly(g, gradientFill(g, x + d * w - w * 0.2, x + d * w + w * 0.2, '#d0965e', '#7a4e30'), x + d * w - w * 0.2, y, x + d * w - w * 0.1, y - h, x + d * w, y - h - w * 0.14, x + d * w + w * 0.1, y - h, x + d * w + w * 0.2, y); g.strokeStyle = '#4a3020'; g.lineWidth = 0.4; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + d * w - w * 0.22, y - h * k * 0.25); g.lineTo(x + d * w + w * 0.2, y - h * k * 0.25); g.stroke(); } } block(g, x, y, w * 1.2, w * 0.44, '#d0965e', '#7a4e30'); }, grand: (g, x, y, w) => { block(g, x, y, w * 2, w * 0.5, '#d49c62', '#7e5232'); for (const d of [-0.8, -0.4, 0, 0.4, 0.8]) { const h = w * (d === 0 ? 1.7 : Math.abs(d) < 0.5 ? 1.15 : 0.9); spire(g, x + d * w, y, w * 0.34, h, '#dca468', '#7e5232', 0.44); g.strokeStyle = '#4a3020'; g.lineWidth = 0.4; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x + d * w - w * 0.18, y - h * k * 0.17); g.lineTo(x + d * w + w * 0.16, y - h * k * 0.17); g.stroke(); } } }, wall: ['#b07c4e', '#d9a874'], ground: 'rgba(182,134,82,.88)' },
  steppe: { home: (g, x, y, w, r) => { block(g, x, y, w * 0.84, w * 0.3, '#f4efe2', '#a8a08c'); g.fillStyle = from(['#b8503a', '#4a6e8e', '#b98a3a'], r); g.fillRect(x - w * 0.42, y - w * 0.22, w * 0.84, w * 0.08); dome(g, x, y - w * 0.3, w * 0.45, '#fbf7ec', '#b4ac98', 0.6); dark(g, x - w * 0.1, y - w * 0.24, w * 0.15, w * 0.24); }, mark: (g, x, y, w, r) => { STYLES.steppe.home(g, x, y, w * 1.35, r); g.strokeStyle = '#4e3a26'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + w * 0.8, y); g.lineTo(x + w * 0.8, y - w * 1.5); g.stroke(); poly(g, '#b8503a', x + w * 0.8, y - w * 1.5, x + w * 1.4, y - w * 1.32, x + w * 0.8, y - w * 1.1); }, grand: (g, x, y, w, r) => { block(g, x, y, w * 1.8, w * 0.18, '#c4b08a', '#7a6a4e'); block(g, x, y - w * 0.16, w * 1.3, w * 0.4, '#f6e6b8', '#a88c50'); dome(g, x, y - w * 0.56, w * 0.7, '#f3d77e', '#a07c34', 0.72); STYLES.steppe.mark(g, x + w * 0.55, y + 1, w * 0.5, r); }, ground: 'rgba(168,152,92,.65)' },
  mud: { home: flat([['#dcb27c', '#84603e'], ['#cfa06a', '#7a5636'], ['#e4c496', '#906e4a']]), mark: steps(['#d6a872', '#7e5a3a'], null, 3), grand: (g, x, y, w, r) => steps(['#dcb07a', '#825c3a'], flat([['#5f8fae', '#30546c']]), 4)(g, x, y, w * 1.55, r), wall: ['#b88c5c', '#e0ba88'], ground: 'rgba(196,158,104,.9)' },
  nile: { home: flat([['#eed6a4', '#9c8054'], ['#e4c48c', '#8e7046']]), mark: (g, x, y, w, r) => { for (const d of [-0.36, 0.36]) poly(g, gradientFill(g, x + d * w - w * 0.3, x + d * w + w * 0.3, '#ead09a', '#94764a'), x + d * w - w * 0.32, y, x + d * w - w * 0.24, y - w * 0.95, x + d * w + w * 0.24, y - w * 0.95, x + d * w + w * 0.32, y); block(g, x, y, w * 0.4, w * 0.6, '#c8a468', '#7c603a'); if (r() < 0.6) { block(g, x - w * 0.9, y + 1, w * 0.14, w * 1.4, '#e4c48c', '#8e7046'); poly(g, '#e2b84a', x - w * 0.97, y + 1 - w * 1.4, x - w * 0.9, y + 1 - w * 1.62, x - w * 0.83, y + 1 - w * 1.4); } }, grand: (g, x, y, w) => { for (const [d, k] of [[0.7, 0.62], [-0.15, 1]]) { const h = w * 1.35 * k, b = w * 0.98 * k, cx = x + d * w; poly(g, '#ecd6a0', cx - b, y, cx, y - h, cx + b * 0.18, y); poly(g, '#a07e4c', cx + b * 0.18, y, cx, y - h, cx + b, y - w * 0.06); } }, wall: ['#c8a468', '#ecd09a'], ground: 'rgba(212,178,116,.9)' },
  nordic: { home: (g, x, y, w, r) => { const t = from([['#7f8a44', '#454e26'], ['#7a5636', '#42301e']] as const, r); block(g, x, y, w * 1.1, w * 0.26, '#8a6240', '#4e3624'); poly(g, gradientFill(g, x - w * 0.6, x + w * 0.6, t[0], t[1]), x - w * 0.66, y - w * 0.18, x - w * 0.42, y - w * 0.78, x, y - w * 0.68, x + w * 0.42, y - w * 0.78, x + w * 0.66, y - w * 0.18); dark(g, x - w * 0.1, y - w * 0.22, w * 0.14, w * 0.22); }, mark: (g, x, y, w) => { for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28, by = y - i * w * 0.46; block(g, x, by, w * 0.6 * k, w * 0.4, '#7a5030', '#40291a'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#5e4630', '#30221a'), x - w * 0.52 * k, by - w * 0.32, x, by - w * 0.78, x + w * 0.52 * k, by - w * 0.32); } }, grand: (g, x, y, w, r) => { STYLES.nordic.home(g, x, y, w * 1.9, r); STYLES.nordic.mark(g, x + w * 1.15, y + 1, w * 0.8, r); }, wall: ['#6e5236', '#9c7a50'], ground: 'rgba(130,118,76,.85)' },
  rus: { home: lowRoof(['#a87a4e', '#5e4028'], [['#7a5a3e', '#443020'], ['#5f7466', '#36453c'], ['#96603e', '#543424']], 0.55), mark: (g, x, y, w, r) => { const t = from([['#4d8a78', '#264c44'], ['#d9b14e', '#8a6a28'], ['#4f74a8', '#2a4066']] as const, r); block(g, x, y, w * 0.6, w * 0.9, '#f4efe2', '#a49c8a'); block(g, x, y - w * 0.9, w * 0.26, w * 0.3, '#f4efe2', '#a49c8a'); onion(g, x, y - w * 1.18, w * 0.44, t[0], t[1]); }, grand: (g, x, y, w) => { block(g, x, y, w * 1.4, w * 0.75, '#f6f0e2', '#a69c8a'); for (const [d, h, k, a, b] of [[-0.52, 1, 0.38, '#4f74a8', '#2a4066'], [0.52, 1, 0.38, '#4d8a78', '#264c44'], [-0.24, 1.15, 0.36, '#b8503a', '#6a2a22'], [0.26, 1.15, 0.36, '#4f74a8', '#2a4066'], [0, 1.35, 0.54, '#e2ba54', '#8e6c28']] as const) { block(g, x + d * w, y - w * 0.7, w * k * 0.62, w * (h - 0.68), '#f6f0e2', '#a69c8a'); onion(g, x + d * w, y - w * h, w * k, a, b); } }, wall: ['#b8674e', '#e0b09a'], ground: 'rgba(150,136,96,.9)' },
  roundhouse: { home: hut(['#a08a64', '#5c4c36'], ['#a8904e', '#5a4a28'], 0.62), mark: (g, x, y, w, r) => hut(['#a08a64', '#5c4c36'], ['#b09a56', '#5e4e2a'], 0.7)(g, x, y, w * 1.5, r), grand: (g, x, y, w, r) => { g.fillStyle = 'rgba(122,130,66,.95)'; g.beginPath(); g.ellipse(x, y - 1, w * 1.1, w * 0.42, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.4; g.stroke(); hut(['#a08a64', '#5c4c36'], ['#b8a05a', '#62512c'], 0.8)(g, x, y - w * 0.1, w * 1.5, r); }, wall: ['#7a5c3c', '#a88658'], ground: 'rgba(138,126,80,.8)' },
  pacific: { home: (g, x, y, w) => { block(g, x, y, w * 0.7, w * 0.2, '#a87c4a', '#5e4428'); poly(g, gradientFill(g, x - w / 2, x + w / 2, '#b89a52', '#66522a'), x - w * 0.6, y - w * 0.12, x - w * 0.44, y - w * 0.84, x, y - w * 0.62, x + w * 0.44, y - w * 0.84, x + w * 0.6, y - w * 0.12); }, mark: (g, x, y, w, r) => STYLES.pacific.home(g, x, y, w * 1.45, r), grand: (g, x, y, w, r) => { block(g, x, y, w * 1.9, w * 0.2, '#8e8678', '#4e4a42'); STYLES.pacific.home(g, x, y - w * 0.18, w * 1.6, r); }, ground: 'rgba(196,178,122,.7)' },
  colonial: { home: lowRoof(['#f8f1df', '#a89c84'], [['#c8683e', '#7c3a26'], ['#b85a38', '#6e3424']], 0.34), mark: (g, x, y, w) => { block(g, x + w * 0.2, y, w * 0.9, w * 0.55, '#fbf4e2', '#ac9f86'); poly(g, gradientFill(g, x - w * 0.3, x + w * 0.7, '#c8683e', '#7c3a26'), x - w * 0.3, y - w * 0.55, x - w * 0.1, y - w * 0.85, x + w * 0.5, y - w * 0.85, x + w * 0.72, y - w * 0.55); block(g, x - w * 0.36, y, w * 0.34, w * 1.15, '#fbf4e2', '#ac9f86'); dome(g, x - w * 0.36, y - w * 1.15, w * 0.18, '#c8683e', '#7c3a26'); dark(g, x - w * 0.42, y - w * 1.02, w * 0.12, w * 0.2); }, grand: (g, x, y, w) => { block(g, x, y, w * 1.1, w * 0.85, '#f8ecc8', '#a8905e'); dome(g, x, y - w * 0.85, w * 0.36, '#c8683e', '#7c3a26', 1.15); for (const s of [-0.6, 0.6]) { block(g, x + s * w, y, w * 0.32, w * 1.35, '#fbf4e2', '#ac9f86'); dome(g, x + s * w, y - w * 1.35, w * 0.17, '#e2b84a', '#8a6a2c', 1.2); } dark(g, x - w * 0.12, y - w * 0.4, w * 0.2, w * 0.4); }, wall: ['#c4b08a', '#ece0bc'], ground: 'rgba(190,166,116,.9)' },
  industrial: { home: lowRoof(['#a85c44', '#5e3228'], [['#5a5c64', '#33353c'], ['#6e5248', '#3e2e28']], 0.4), mark: (g, x, y, w, r) => { block(g, x, y, w * 1.05, w * 0.5, '#9c5440', '#562e24'); for (let i = 0; i < 3; i++) poly(g, gradientFill(g, x - w / 2, x + w / 2, '#6a6c74', '#3a3c44'), x - w * 0.52 + i * w * 0.35, y - w * 0.5, x - w * 0.52 + i * w * 0.35, y - w * 0.74, x - w * 0.17 + i * w * 0.35, y - w * 0.5); block(g, x + w * 0.4, y, w * 0.16, w * 1.7, '#b06a50', '#5e3228'); smoke(g, x + w * 0.4, y - w * 1.75, r); }, grand: (g, x, y, w) => { block(g, x, y, w * 1.7, w * 0.6, '#d9c49a', '#80704e'); poly(g, gradientFill(g, x - w, x + w, '#5e6a72', '#343c42'), x - w * 0.88, y - w * 0.6, x - w * 0.7, y - w * 0.85, x + w * 0.7, y - w * 0.85, x + w * 0.88, y - w * 0.6); block(g, x + w * 0.5, y, w * 0.34, w * 1.6, '#e2cea4', '#86764f'); g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(x + w * 0.48, y - w * 1.36, w * 0.13, 0, 7); g.fill(); poly(g, gradientFill(g, x + w * 0.3, x + w * 0.7, '#5e6a72', '#343c42'), x + w * 0.3, y - w * 1.6, x + w * 0.5, y - w * 2.15, x + w * 0.7, y - w * 1.6); }, ground: 'rgba(134,120,100,.9)' },
  modern: { home: (g, x, y, w, r) => { const t = from([['#d8d2c4', '#84807a'], ['#c08a6a', '#6e4a3a'], ['#a8bcc4', '#5a6e7a'], ['#e6dcc4', '#94886e']] as const, r); skyscraper(g, x, y, w * 0.72, w * (0.6 + r() * 0.7), t[0], t[1], 1); }, mark: (g, x, y, w, r) => { const t = from([['#a9ccd8', '#4c7486'], ['#d8d6d0', '#7c7e82'], ['#8fb0c4', '#40607a'], ['#c8a88a', '#735a48']] as const, r); skyscraper(g, x, y, w * (0.62 + r() * 0.2), w * (1.7 + r() * 1.5), t[0], t[1], r()); }, grand: (g, x, y, w) => { skyscraper(g, x - w * 0.5, y + 0.6, w * 0.55, w * 2.5, '#c4d4da', '#64808e', 0.8); skyscraper(g, x + w * 0.52, y + 0.4, w * 0.6, w * 2.1, '#dcd4c4', '#86806e', 0.5); skyscraper(g, x, y, w * 0.66, w * 3.3, '#a4d0de', '#44708a', 0.1); }, ground: 'rgba(146,142,130,.9)' },
} satisfies Record<string, Style> as Record<string, Style> & { steppe: Style; nordic: Style; pacific: Style };
/** The first nineteen looks, and those of cultures.ts. */
export type StyleName = CultureName | 'west' | 'classical' | 'islamic' | 'eastasia' | 'southasia' | 'seasia' | 'meso' | 'andes' | 'african' | 'steppe' | 'mud' | 'nile' | 'nordic' | 'rus' | 'roundhouse' | 'pacific' | 'colonial' | 'industrial' | 'modern';

export const LOOKS: Record<string, Style> = { ...STYLES, ...CULTURES };

/** Settlement sizes, from a lone farmstead (`post`) to a city of tens of millions (`giga`). */
export type SizeName = 'post' | 'giga' | 'hamlet' | 'village' | 'town' | 'city' | 'burg' | 'great' | 'mega';
/** How a settlement is laid out: a ring, a planned square, a star fort, on a crag, or along a harbour. */
export type ShapeName = 'round' | 'square' | 'star' | 'hill' | 'port';
const PLAN: Record<SizeName, { rx: number; ry: number; home: number; marks: number; grand: number; wall: boolean; sky: number }> = {
  post: { rx: 4, ry: 1.8, home: 4.8, marks: 0, grand: 0, wall: false, sky: 7 },
  hamlet: { rx: 7.5, ry: 3.6, home: 5.4, marks: 0, grand: 0, wall: false, sky: 8 }, village: { rx: 11, ry: 5.5, home: 6, marks: 1, grand: 0, wall: false, sky: 14 },
  town: { rx: 18, ry: 9, home: 6.4, marks: 3, grand: 0, wall: false, sky: 20 }, burg: { rx: 23, ry: 11, home: 6.4, marks: 4, grand: 1, wall: false, sky: 24 },
  city: { rx: 31, ry: 15, home: 6.4, marks: 5, grand: 1, wall: true, sky: 30 }, great: { rx: 36, ry: 17.5, home: 6.4, marks: 8, grand: 1.25, wall: true, sky: 36 },
  mega: { rx: 43, ry: 21, home: 6.2, marks: 14, grand: 1.55, wall: true, sky: 44 },
  giga: { rx: 52, ry: 25, home: 6, marks: 22, grand: 1.8, wall: true, sky: 52 },
};
export function settlement(style: Style, size: SizeName, seed: number, shape: ShapeName = 'round'): Stamp {
  const p = PLAN[size], hill = shape === 'hill' ? p.rx * 0.42 : 0, sea = shape === 'port' ? 9 : 0, star = shape === 'star' ? 7 : 0;
  const w = p.rx * 2 + 22 + star * 2, h = p.ry * 2 + p.sky + 14 + hill + sea + star, cx = w / 2, cy = h - p.ry - 8 - sea - star * 0.5;
  /** 1 on the edge of the settlement; a square one has a squarer edge. */
  const edge = (dx: number, dy: number, rx: number, ry: number): number => (shape === 'square' ? (Math.abs(dx / rx) ** 5 + Math.abs(dy / ry) ** 5) ** 0.4 : (dx / rx) ** 2 + (dy / ry) ** 2);
  const rim = (t: number): [number, number] => { const c = Math.cos(t), s = Math.sin(t), q = shape === 'square' ? (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2 : 1; return [cx + c * q * p.rx, cy + s * q * p.ry]; };
  /** How far up the crag a point stands. */
  const lift = (x: number, y: number): number => (hill ? hill * Math.max(0, 1 - ((x - cx) / p.rx) ** 2 * 0.95 - ((y - cy) / p.ry) ** 2 * 0.3) : 0);
  return sprite(w, h, cx, cy + p.ry * 0.25, (g) => {
    const r = seeded(seed), wall: [string, string] | undefined = star && p.rx > 17 ? style.wall ?? ['#8f8a7c', '#c8c0a8'] : p.wall ? style.wall : undefined;
    shade(g, cx + p.rx * 0.16, cy + p.ry * 0.4, p.rx * 1.34, p.ry * 1.35, 0.55);
    if (hill) {
      g.beginPath(); g.moveTo(cx - p.rx * 1.06, cy + p.ry * 0.5);
      for (let i = 0; i <= 16; i++) { const x = cx - p.rx + (i / 16) * p.rx * 2; g.lineTo(x, cy - p.ry * 0.5 - lift(x, cy) + (r() - 0.5) * 1.6); }
      g.lineTo(cx + p.rx * 1.06, cy + p.ry * 0.5); g.ellipse(cx, cy + p.ry * 0.5, p.rx * 1.06, p.ry * 0.62, 0, 0, Math.PI); g.closePath();
      g.fillStyle = gradientFill(g, cx - p.rx, cx + p.rx, '#b3a47c', '#5a5038'); g.fill(); g.strokeStyle = 'rgba(40,32,20,.6)'; g.lineWidth = 0.6; g.stroke();
      g.strokeStyle = 'rgba(70,58,36,.55)'; g.lineWidth = 0.5;
      for (let i = 0; i < 14; i++) { const x = cx - p.rx * 0.9 + r() * p.rx * 1.8, y = cy + p.ry * (0.1 + r() * 0.7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 2 - 1, y + 3 + r() * 3); g.stroke(); }
    }
    if (star && wall) {
      const points = (k: number): void => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + Math.PI / 16, out = (i % 2 ? 0.98 : 1.27) * k; g.lineTo(cx + Math.cos(a) * p.rx * out, cy + Math.sin(a) * p.ry * out); } g.closePath(); };
      points(1.07); g.fillStyle = '#7f9f9c'; g.fill(); g.strokeStyle = 'rgba(46,44,26,.7)'; g.lineWidth = 0.7; g.stroke();
      points(1); g.fillStyle = '#9ba55e'; g.fill(); g.strokeStyle = wall[0]; g.lineWidth = 1.9; g.stroke(); g.strokeStyle = wall[1]; g.lineWidth = 0.6; g.stroke();
    }
    if (p.rx > 20 && !hill) { g.fillStyle = style.ground; g.beginPath(); if (shape === 'square') for (let i = 0; i < 40; i++) g.lineTo(...rim((i / 40) * Math.PI * 2)); else g.ellipse(cx, cy, p.rx, p.ry, 0, 0, 7); g.fill(); }
    if (sea) {
      const y = cy + p.ry * 0.86;
      g.fillStyle = 'rgba(118,158,158,.95)'; g.beginPath(); g.ellipse(cx, y + 4, p.rx * 1.05, 7.5, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(206,228,220,.7)'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(cx, y + 5, p.rx * 0.95, 6, 0, 0.2, 2.9); g.stroke();
    }
    const ring = (a: number, b: number): void => {
      if (!wall || star || hill) return;
      for (const [lw, c] of [[4.4, '#2c2218'], [2.8, wall[0]], [0.8, wall[1]]] as const) { g.beginPath(); if (shape === 'square') for (let i = 0; i <= 28; i++) g.lineTo(...rim(a + ((b - a) * i) / 28)); else g.ellipse(cx, cy, p.rx, p.ry, 0, a, b); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); }
      const n = shape === 'square' ? 6 : 4;
      for (let i = 0; i <= n; i++) { const [x, y] = rim(a + ((b - a) * (i + 0.5)) / (n + 1)); block(g, x, y + 2.6, 4, 6.4, wall[1], wall[0]); }
    };
    ring(Math.PI, Math.PI * 2);
    const things: { x: number; y: number; draw: () => void }[] = [], keep: [number, number, number][] = [];
    const up = (x: number, y: number): number => y - lift(x, y);
    if (p.grand) { const gw = 8 * p.grand; keep.push([cx, cy + 1, gw * 1.15]); things.push({ x: cx, y: cy + 1, draw: () => style.grand(g, cx, up(cx, cy + 1), gw, r) }); }
    for (let i = 0; i < p.marks; i++) {
      const a = i * 2.4 + r() * 0.7 + 0.6, d = p.marks === 1 ? 0.1 : 0.42 + r() * 0.34, x = cx + Math.cos(a) * p.rx * d, y = cy + Math.sin(a) * p.ry * d + 1, mw = 6.2 + r() * 1.6;
      if (keep.some(([kx, ky, kr]) => Math.abs(kx - x) < kr && Math.abs(ky - y) < kr * 0.34)) continue;
      keep.push([x, y, mw * 0.7]); things.push({ x, y, draw: () => style.mark(g, x, up(x, y), mw, r) });
    }
    const square = shape === 'square', inner = wall && !hill && !star ? 4.5 : 0, rx = p.rx - inner, ry = p.ry - inner * 0.6, loose = square ? 0.12 : 0.5;
    for (let y = cy - ry; y <= cy + ry; y += p.home * (square ? 0.68 : 0.58)) for (let x = cx - rx; x <= cx + rx; x += p.home * 1.02) {
      const px = x + (r() - 0.5) * p.home * loose, py = y + (r() - 0.5) * p.home * loose * 0.5, s = p.home * (0.78 + r() * 0.35);
      if (edge(px - cx, py - cy, rx, ry) >= 1.05 || keep.some(([kx, ky, kr]) => Math.abs(kx - px) < kr && py > ky - kr * 0.3 && py < ky + kr * 0.45)) continue;
      things.push({ x: px, y: py + s * 0.3, draw: () => style.home(g, px, up(px, py) + s * 0.3, s, r) });
    }
    things.sort((a, b) => a.y - b.y); for (const t of things) t.draw();
    ring(0, Math.PI);
    if (sea) {
      const y = cy + p.ry * 0.9 + 1.5, n = Math.max(2, Math.round(p.rx / 9));
      for (let i = 0; i < n; i++) {
        const x = cx - p.rx * 0.7 + ((i + 0.5) / n) * p.rx * 1.4, long = 4.5 + r() * 2.5, bx = x + 3.4, by = y + 2.4 + r() * 2;
        poly(g, '#8a6a48', x - 0.8, y - 1, x + 0.8, y - 1, x + 1.6, y + long, x, y + long);
        g.fillStyle = '#5e4028'; g.beginPath(); g.moveTo(bx - 2.2, by); g.quadraticCurveTo(bx, by + 2.4, bx + 2.4, by - 0.2); g.closePath(); g.fill();
        g.strokeStyle = '#3a2a1c'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 4.6); g.stroke(); g.fillStyle = '#f0e8d2'; g.beginPath(); g.moveTo(bx + 0.2, by - 4.4); g.lineTo(bx + 2.2, by - 1.2); g.lineTo(bx + 0.2, by - 0.8); g.fill();
      }
    }
  });
}

/**
 * Which look a town has, from where it is and the year. Broad and simplified on purpose: real places mixed
 * styles, and nothing here is a claim about one town.
 */
export function cityStyle(lng: number, lat: number, year: number, pop: number): StyleName {
  if ((year >= 1930 && pop >= 150000) || (year >= 1965 && pop >= 50000)) return 'modern';
  const europe = lng > -11 && lng < 40 && lat > 36.5 && !(lng > 26 && lat < 41.5);
  if (year >= 1830 && year < 1965 && pop >= 60000 && (europe || (lng < -60 && lat > 32) || (lng > 129 && lat > 31 && year >= 1880))) return 'industrial';
  if (lng < -30 && lng > -170) {
    if (lat > 58 && year < 1800) return 'roundhouse';
    if (year >= (lat > 30 ? 1640 : 1550)) return lat > 32 ? 'west' : 'colonial';
    if (lng > -118 && lng < -102 && lat > 29 && lat < 38.5) return 'mud';
    if (lat > 11 && lat < 24.5 && lng < -83) return 'meso';
    if (lat < 6 && lng < -62) return 'andes';
    return lat > 24.5 ? 'roundhouse' : 'pacific';
  }
  if (lat < -10 && lng > 112) return year >= 1800 && lat < -11 && lng < 180 ? 'west' : 'pacific';
  if (lng > 142 && lat < 24) return 'pacific';
  if (lng > 92 && lat < 21.5 && !(lng > 105.5 && lng < 123 && lat > 19.5)) return 'seasia';
  if (lng > 98 && lat < 41 || lng > 118 && lat < 48) return 'eastasia';
  if (lng > 72 && lat < 32 || lng > 66 && lat < 29) return 'southasia';
  if (lng > 46 && lat > 43) return year < 1650 ? 'steppe' : 'rus';
  if (lng > 98) return 'steppe';
  if (lat < 17 && lng < 52 && !(lng > 42 && lat > 12)) return 'african';
  if (lng > 28 && lng < 37.5 && lat < 21.8 && year < 1400) return 'african';
  if (lng > 24 && lat < 31.7 && lng < 34.5) return year < -30 ? 'nile' : year < 640 ? 'classical' : 'islamic';
  if (lat < 37.4 && lng < 24 && !(lng > 11.8 && lng < 16 && lat > 36.4) && !(lng < -4.4 && lat > 36)) return year < -600 ? 'mud' : year < 690 ? 'classical' : 'islamic';
  // Armenia and Georgia: stone churches and towers.
  if (lng > 41.5 && lng < 46.8 && lat > 39 && lat < 43 && year >= 300) return 'west';
  if (lng > 26 && lat < 42) return lng < 43 ? (year < -330 ? 'mud' : year < (lat > 36.5 ? 1100 : 640) ? 'classical' : 'islamic') : year < 650 ? 'mud' : 'islamic';
  // Europe.
  if (lng < 1 && lat < 40.5 && year >= 740 && year < 1250) return 'islamic';
  if (lat > 54.4 && lng > 4 && lng < 27) return year < 500 ? 'roundhouse' : year < 1300 ? 'nordic' : 'west';
  if (lng > 27 && lat > 44 || lng > 40) return year < 850 ? 'roundhouse' : 'rus';
  if (lat < 45.5) return year < (lng > 11 ? -800 : -400) ? 'roundhouse' : year < 520 ? 'classical' : 'west';
  if (year < 0) return 'roundhouse';
  return year < 460 && (lng < 9 || lat < 49.2) && lat < 55 ? 'classical' : year < 460 ? 'roundhouse' : 'west';
}

// ---- Everything together --------------------------------------------------------------------------------
export function makeMore() {
  const towns = new Map<string, Stamp[]>();
  /** Mountains and hills in the colours of a special ground (grounds.ts). */
  const coats = new Map<string, Stamp[]>();
  return {
    peak: lazy({ red: () => peaks(PEAKS.red, 20011), jungle: () => peaks(PEAKS.jungle, 21001, true), basalt: () => peaks(PEAKS.basalt, 22003), gold: () => peaks(PEAKS.gold, 23003) }),
    range: makeRanges(),
    down: lazy({ lush: () => downs(DOWNS.lush, 24007), moor: () => downs(DOWNS.moor, 25003), red: () => downs(DOWNS.red, 26003), gold: () => downs(DOWNS.gold, 27011) }),
    form: lazy({ mesa: () => many(6, 28001, mesa), karst: () => many(6, 28603, karst), quiet: () => [cone(29009, true), cone(29077, false)], oasis: () => many(3, 29501, oasis) }),
    plant: lazy({
      jungle: () => many(9, 30011, (s) => crown(s, ['#14301c', '#2c5a28', '#6f9a3c'], 5)), acacia: () => many(6, 30803, acacia), baobab: () => many(4, 31013, baobab),
      birch: () => many(6, 31511, (s) => birch(s, false)), goldBirch: () => many(6, 32003, (s) => birch(s, true)),
      autumn: () => many(9, 32503, (s) => crown(s, ([['#6e2a18', '#b0502a', '#e09a4c'], ['#7a4a14', '#c08428', '#ecc458'], ['#5a2018', '#98382a', '#d0704a']] as [string, string, string][])[s % 3], 3.9)),
      blossom: () => many(5, 33013, (s) => crown(s, ['#8e5a62', '#d99aa4', '#fbe0dc'], 3.4)), bamboo: () => many(5, 33503, bamboo),
      gum: () => many(7, 34019, (s) => crown(s, ['#48543a', '#7f8a5c', '#bcc08c'], 3.6)), olive: () => many(6, 34501, (s) => crown(s, ['#454c34', '#7a8258', '#b4b88a'], 2.8)),
      giant: () => many(5, 35023, (s) => { const t = conifer(s, ['#1c3324', '#33583a', '#64864c']); return sprite(14, 21, 7, 17.8, (g) => g.drawImage(t.img, 0.2, 0, 13.6, 20.6)); }),
      larch: () => many(6, 35509, (s) => conifer(s, ['#5a4a1c', '#8f7a2e', '#ccb256'])), spruce: () => many(7, 36007, (s) => conifer(s, ['#1b2f2e', '#305050', '#62867a'])),
      cactus: () => many(6, 36523, cactus), bare: () => many(5, 37003, bare), date: () => many(4, 37501, palm),
      steppeGrass: () => many(6, 38011, (s) => tuft(s, ['#b89a4c', '#dcc474', '#8f7a3a'])), savannaGrass: () => many(6, 38501, (s) => tuft(s, ['#a8903a', '#d0b858', '#76803a'])), sedge: () => many(5, 39019, (s) => tuft(s, ['#8a6e48', '#a89a5c', '#6a7048'])),
      reeds: () => many(5, 39503, reeds), flowers: () => many(10, 40009, flowers),
    }),
    wild: lazy(WILD),
    coat(code: string, kind: 'peak' | 'hill'): Stamp[] | null {
      const skin = GROUNDS[code]?.[kind], key = `${code}/${kind}`;
      if (!skin) return null;
      let made = coats.get(key);
      if (!made) { let seed = 71000; for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) % 900001; coats.set(key, made = kind === 'peak' ? peaks(skin, seed) : downs(skin, seed)); }
      return made;
    },
    sea: lazy({ iceberg: () => many(6, 41011, iceberg), floes: () => many(5, 41507, floes), reef: () => many(5, 42013, reef), whale: () => [whale()], skerry: () => many(5, 42509, skerry) }),
    boat: lazy({ junk: () => many(3, 46011, (s) => boat(s, 'junk')), galley: () => many(3, 46307, (s) => boat(s, 'galley')), longship: () => many(3, 46601, (s) => boat(s, 'longship')), dhow: () => many(3, 47017, (s) => boat(s, 'dhow')), steamer: () => many(3, 47309, (s) => boat(s, 'steamer')), freighter: () => many(4, 47609, (s) => boat(s, 'freighter')) }),
    farm: lazy({
      paddy: () => many(6, 43003, paddies), vines: () => many(5, 43517, (s) => plot(s, ['#8e7a44', '#9a8a4e'], 'rgba(70,96,34,.95)')), green: () => many(6, 44017, (s) => plot(s, ['#7f9a3c', '#94a848', '#6c8a3a'], 'rgba(52,78,24,.45)')),
      gold: () => many(6, 44501, (s) => plot(s, ['#d9b44e', '#c89c3a', '#e2c468'], 'rgba(140,96,28,.5)')), orchard: () => many(5, 45007, (s) => plot(s, ['#93a04c', '#a3a456'], 'rgba(0,0,0,0)', (g) => { for (let y = 3; y < 16; y += 3) for (let x = 3 + (y % 2) * 1.5; x < 22; x += 3) { g.fillStyle = 'rgba(30,40,14,.4)'; g.beginPath(); g.arc(x + 0.5, y + 0.5, 1.1, 0, 7); g.fill(); g.fillStyle = '#58752c'; g.beginPath(); g.arc(x, y, 1.05, 0, 7); g.fill(); } })),
      terrace: () => many(5, 45503, (s) => plot(s, ['#a8a052', '#b8a45c'], 'rgba(84,70,40,.5)')),
    }),
    /** Towns of one look and size; the four old sizes of `west` stay with the old stamps. */
    town(style: StyleName, size: SizeName, shape: ShapeName = 'round'): Stamp[] {
      const key = shape === 'round' ? `${style}/${size}` : `${style}/${size}/${shape}`;
      let made = towns.get(key);
      if (!made) { let seed = 50000; for (const c of key) seed = (seed * 31 + c.charCodeAt(0)) % 900001; made = many(size === 'giga' || size === 'mega' || size === 'great' ? 3 : 4, seed, (s) => settlement(LOOKS[style], size, s, shape)); towns.set(key, made); }
      return made;
    },
  };
}
export type More = ReturnType<typeof makeMore>;
export type AllStamps = Stamps & { more: More };
export const makeAllStamps = (): AllStamps => ({ ...makeStamps(), more: makeMore() });

// ---- Where the new looks go -----------------------------------------------------------------------------
type Rolls = (n: number) => number;
const within = (v: number, a: number, b: number): boolean => v > a && v < b;
export const redLand = (lng: number, lat: number): boolean => (within(lng, 112, 147) && lat < -17) || (within(lng, -116, -100) && within(lat, 29, 41)) || (within(lng, 33, 48) && within(lat, 14, 31)) || (within(lng, 12, 30) && within(lat, -30, -17));

/** A different coat for a share of the mountains; null keeps the first look. */
export function peakLook(kind: string, code: string, lng: number, lat: number, x: number, y: number, r: Rolls): keyof More['peak'] | null {
  if (kind === 'snow') return null;
  const patch = noise(x / 170, y / 170, 401) * 0.7 + r(11) * 0.3;
  if (kind === 'brown' && redLand(lng, lat)) return patch > 0.3 ? 'red' : null;
  if (code === 'Af' || code === 'Am' || code === 'Aw' || code.startsWith('Cw')) return patch > 0.45 && kind !== 'alpine' ? 'jungle' : null;
  if ((within(lng, -25, -13) && lat > 62) || (within(lng, 35, 43) && within(lat, 4, 16)) || (within(lng, 138, 162) && lat > 41)) return patch > 0.35 ? 'basalt' : null;
  if ((code.startsWith('B') || kind === 'brown') && within(lng, 44, 112) && lat > 26) return patch > 0.45 ? 'gold' : null;
  return kind === 'alpine' && patch > 0.66 ? 'basalt' : null;
}
export function downLook(kind: string, code: string, lng: number, lat: number, x: number, y: number, r: Rolls): keyof More['down'] | null {
  const patch = noise(x / 130, y / 130, 409) * 0.7 + r(11) * 0.3;
  if (kind === 'snow') return null;
  if ((kind === 'brown' || kind === 'sand') && redLand(lng, lat)) return patch > 0.4 ? 'red' : null;
  if (code.startsWith('BS')) return patch > 0.5 ? 'gold' : null;
  if (code === 'Cfb' || code === 'Cfc' || code === 'ET') return patch > 0.56 ? 'moor' : patch < 0.4 ? 'lush' : null;
  if (code.startsWith('A') || code === 'Cfa' || code.startsWith('Cw')) return patch > 0.45 ? 'lush' : null;
  return null;
}
/** Another tree for a share of the woods; null keeps the first one. Kinds change in patches, as real woods do. */
export function treeLook(code: string, lng: number, lat: number, h: number, x: number, y: number, r: Rolls): keyof More['plant'] | null {
  const patch = noise(x / 95, y / 95, 421) * 0.72 + r(11) * 0.28, v = r(12), asia = within(lng, 98, 146) && within(lat, 20, 44);
  if (within(lng, 112, 155) && within(lat, -44, -10)) return v < 0.6 ? 'gum' : null;
  if (code === 'Af' || code === 'Am') return patch > 0.38 ? 'jungle' : null;
  if (code === 'Aw' || code === 'As' || code === 'BSh') {
    if (within(lng, -18, 90)) return v < 0.03 && lng < 52 ? 'baobab' : patch > 0.42 ? 'acacia' : null;
    return lng < -90 && code === 'BSh' ? (v < 0.4 ? 'cactus' : null) : patch > 0.6 ? 'jungle' : null;
  }
  if (code.startsWith('BS')) return lng < -95 && lat < 40 && v < 0.3 ? 'cactus' : v > 0.93 ? 'bare' : null;
  if (code.startsWith('Cs')) return lng < -115 && lat > 37 ? (patch > 0.45 ? 'giant' : null) : patch > 0.55 && h < 700 ? 'olive' : null;
  if (asia && (code.startsWith('C') || code === 'Dwa')) return v < 0.07 ? 'blossom' : patch > 0.62 ? 'bamboo' : patch < 0.12 ? 'autumn' : null;
  if (code === 'Cfb' && lng < -115) return patch > 0.35 ? 'giant' : null;
  if (code === 'Cfa' || code === 'Dfa' || code === 'Dfb') return patch > 0.86 ? 'autumn' : patch < 0.3 ? 'birch' : v < 0.12 ? 'spruce' : null;
  if (code === 'Cfb' || code === 'Cwb') return patch < 0.3 ? 'birch' : null;
  if (code.startsWith('D')) return patch > 0.6 ? 'spruce' : patch < 0.36 ? (within(lng, 60, 170) ? 'larch' : 'birch') : null;
  return code === 'ET' && v < 0.3 ? 'bare' : null;
}
/** The same for the first painting (storybook.ts), whose woods are more mixed and more golden. */
export function firstTreeLook(code: string, lng: number, lat: number, h: number, x: number, y: number, r: Rolls): keyof More['plant'] | null {
  const patch = noise(x / 95, y / 95, 421) * 0.72 + r(11) * 0.28, v = r(12), asia = within(lng, 98, 146) && within(lat, 20, 44);
  if (within(lng, 112, 155) && within(lat, -44, -10)) return v < 0.6 ? 'gum' : null;
  if (code === 'Af' || code === 'Am') return patch > 0.38 ? 'jungle' : null;
  if (code === 'Aw' || code === 'As' || code === 'BSh') {
    if (within(lng, -18, 90)) return v < 0.03 && lng < 52 ? 'baobab' : patch > 0.42 ? 'acacia' : null;
    return lng < -90 && code === 'BSh' ? (v < 0.4 ? 'cactus' : null) : patch > 0.6 ? 'jungle' : null;
  }
  if (code.startsWith('BS')) return lng < -95 && lat < 40 && v < 0.3 ? 'cactus' : v > 0.93 ? 'bare' : null;
  if (code.startsWith('Cs')) return lng < -115 && lat > 37 ? (patch > 0.45 ? 'giant' : null) : patch > 0.55 && h < 700 ? 'olive' : null;
  if (asia && (code.startsWith('C') || code === 'Dwa')) return v < 0.07 ? 'blossom' : patch > 0.62 ? 'bamboo' : patch < 0.32 ? 'autumn' : null;
  if (code === 'Cfb' && lng < -115) return patch > 0.35 ? 'giant' : null;
  if (code === 'Cfa' || code === 'Dfa' || code === 'Dfb') return patch > 0.64 ? 'autumn' : patch < 0.34 ? (v < 0.4 ? 'goldBirch' : 'birch') : v < 0.12 ? 'spruce' : null;
  if (code === 'Cfb' || code === 'Cwb') return patch > 0.68 ? 'autumn' : patch < 0.3 ? 'birch' : null;
  if (code.startsWith('D')) return patch > 0.6 ? 'spruce' : patch < 0.36 ? (within(lng, 60, 170) ? 'larch' : 'birch') : null;
  return code === 'ET' && v < 0.3 ? 'bare' : null;
}
/** Small growth on open ground: grass, flowers, cactus. null leaves the ground as it was. */
export function growth(code: string, lng: number, lat: number, r: Rolls): keyof More['plant'] | null {
  const v = r(13);
  if (code.startsWith('BS')) return lng < -95 && v < 0.02 ? 'cactus' : v < 0.17 ? 'steppeGrass' : null;
  if (code.startsWith('BW')) return lng < -60 && v < 0.05 ? 'cactus' : v > 0.985 ? 'steppeGrass' : null;
  if (code === 'Aw' || code === 'As') return v < 0.16 ? 'savannaGrass' : null;
  if (code === 'ET') return v < 0.12 ? 'sedge' : null;
  if (code.startsWith('C') || code === 'Dfa' || code === 'Dfb') return v < 0.035 ? 'flowers' : null;
  return code.startsWith('D') && lat < 58 && v < 0.02 ? 'sedge' : null;
}
/** The fields round a town, by climate; null keeps the first ones. */
export function farmLook(code: string, lng: number, v: number): keyof More['farm'] | null {
  if (lng > 66 && lng < 146 && (code.startsWith('A') || code.startsWith('C') || code === 'Dwa')) return v < 0.62 ? 'paddy' : v < 0.8 ? 'green' : null;
  if (code.startsWith('Cs')) return v < 0.3 ? 'vines' : v < 0.52 ? 'orchard' : v < 0.7 ? 'gold' : null;
  if (code.startsWith('A')) return v < 0.4 ? 'green' : v < 0.6 ? 'orchard' : null;
  if (code.startsWith('B')) return v < 0.35 ? 'terrace' : v < 0.55 ? 'gold' : null;
  return v < 0.25 ? 'green' : v < 0.5 ? 'gold' : v < 0.6 ? 'orchard' : null;
}
/** The ships off a port, by the look of its town; null keeps the first ones. */
export function boatLook(style: StyleName | undefined, v: number): keyof More['boat'] | null {
  if (style === 'modern') return 'freighter';
  if (style === 'industrial') return v < 0.75 ? 'steamer' : null;
  if (style === 'eastasia' || style === 'seasia') return 'junk';
  if (style === 'classical' || style === 'nile' || style === 'mud') return 'galley';
  if (style === 'nordic') return 'longship';
  return style === 'islamic' || style === 'southasia' || style === 'african' ? 'dhow' : null;
}
export const steady = (x: number, y: number, salt: number): number => hash(Math.round(x * 1e6), Math.round(y * 1e6), salt);
