/**
 * Stamps of the Painted view: small pictures painted once, then scattered by src/painted/render.ts. All
 * art is our own, made in code in the manner of a hand-painted fantasy map. Mountains and hills are
 * little 3D shapes lit from the upper left and painted pixel by pixel; trees, towns and ships are drawn.
 * Painted PNG images can replace any list here later: only `makeStamps` has to change.
 */
import { clamp, fbm, mix, noise, seeded, smooth, type Rand, type RGB } from './noise.ts';

/** A sprite and the point inside it (design pixels) that sits on the ground. */
export interface Stamp { img: OffscreenCanvas; ax: number; ay: number }
export type MountainKind = 'snow' | 'alpine' | 'brown' | 'green';
export type HillKind = 'green' | 'brown' | 'sand' | 'snow';
export interface Stamps {
  mountain: Record<MountainKind, Stamp[]>; hill: Record<HillKind, Stamp[]>;
  pine: Stamp[]; leaf: Stamp[]; cypress: Stamp[]; scrub: Stamp[]; palm: Stamp[]; snowPine: Stamp[];
  dune: Stamp[]; rock: Stamp[]; field: Stamp[];
  hamlet: Stamp[]; village: Stamp[]; town: Stamp[]; city: Stamp[]; ship: Stamp[]; volcano: Stamp;
}

/** Sprites are painted at twice their map size so they stay crisp when enlarged. */
export const SUPER = 2;

export type G = OffscreenCanvasRenderingContext2D;
export function sprite(w: number, h: number, ax: number, ay: number, draw: (g: G) => void): Stamp {
  const img = new OffscreenCanvas(Math.ceil(w * SUPER), Math.ceil(h * SUPER));
  const g = img.getContext('2d')!;
  g.scale(SUPER, SUPER);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  draw(g);
  return { img, ax, ay };
}

export function shade(g: G, x: number, y: number, rx: number, ry: number, alpha: number): void {
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  grad.addColorStop(0, `rgba(24,22,12,${alpha})`);
  grad.addColorStop(0.55, `rgba(24,22,12,${alpha * 0.6})`);
  grad.addColorStop(1, 'rgba(24,22,12,0)');
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = grad; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}

// ---- Mountains and hills: lit 3D shapes -------------------------------------------------------------
export interface Skin {
  lit: RGB; mid: RGB; dark: RGB; foot: RGB;
  /** Snow starts at this share of the height; above 1 there is none. */
  snow: number; snowLit?: RGB; snowDark?: RGB;
}
/** What makes one mountain unlike the next (ranges.ts). */
export interface Shape { /** Summits stand in a row, as one wall. */ ridge?: boolean; /** Cut off flat at this share of the height. */ flat?: number; /** Old and worn: round instead of pointed. */ round?: boolean; /** Layers of rock in these colours. */ bands?: RGB[]; /** A river of ice comes down the front. */ ice?: boolean }
export const SKINS: Record<MountainKind, Skin> = {
  snow: { lit: [246, 246, 242], mid: [200, 204, 206], dark: [112, 122, 136], foot: [208, 211, 207], snow: 2 },
  alpine: { lit: [200, 172, 142], mid: [136, 110, 94], dark: [66, 50, 48], foot: [116, 110, 68], snow: 0.52, snowLit: [242, 245, 246], snowDark: [132, 154, 176] },
  brown: { lit: [204, 162, 106], mid: [140, 102, 66], dark: [68, 46, 34], foot: [160, 134, 82], snow: 2 },
  green: { lit: [182, 164, 94], mid: [120, 104, 58], dark: [56, 48, 28], foot: [114, 124, 58], snow: 2 },
};
const HILLS: Record<HillKind, Skin> = {
  green: { lit: [164, 164, 80], mid: [112, 120, 54], dark: [56, 66, 32], foot: [120, 136, 62], snow: 2 },
  brown: { lit: [188, 152, 98], mid: [134, 104, 66], dark: [76, 56, 38], foot: [152, 132, 78], snow: 2 },
  sand: { lit: [232, 204, 140], mid: [190, 156, 98], dark: [126, 96, 60], foot: [206, 178, 114], snow: 2 },
  snow: { lit: [246, 247, 244], mid: [210, 215, 218], dark: [146, 158, 174], foot: [214, 218, 216], snow: 2 },
};

/**
 * Paints one summit (or several joined ones) as a height field seen from the front and above: nearer
 * ground is drawn first and each column only ever grows upward.
 */
export function relief(seed: number, skin: Skin, w: number, h: number, sharp: number, summits: number, rough: number, shape: Shape = {}): Stamp {
  const r = seeded(seed);
  const pw = Math.round(w * SUPER), depth = Math.round(w * 0.34 * SUPER), rise = h * SUPER;
  const ph = Math.round(rise + depth + 4);
  const baseY = ph - depth / 2 - 3;
  const peaks = Array.from({ length: summits }, (_, i) => ({
    u: i ? (i % 2 ? -1 : 1) * (0.3 + r() * 0.3) : (r() - 0.5) * 0.2,
    v: i ? -0.1 - r() * 0.45 : (r() - 0.5) * 0.15,
    top: i ? 0.45 + r() * 0.3 : 1,
    wide: i ? 0.5 + r() * 0.2 : 0.86 + r() * 0.12,
    turn: r() * 9,
  }));
  if (shape.ridge) peaks.forEach((p, i) => { p.u = -0.7 + (1.4 * i) / Math.max(1, summits - 1) + (r() - 0.5) * 0.14; p.v = (r() - 0.5) * 0.3 - 0.1; p.top = (0.62 + r() * 0.38) * (1 - Math.abs(p.u) * 0.35); p.wide = 0.36 + r() * 0.14; });
  const NU = pw, NV = depth * 2;
  const z = new Float32Array(NU * NV);
  const salt = (seed % 977) + 3;
  for (let j = 0; j < NV; j++) {
    const v = (j / (NV - 1)) * 2 - 1;
    for (let i = 0; i < NU; i++) {
      const u = (i / (NU - 1)) * 2 - 1;
      let best = 0;
      for (const p of peaks) {
        const du = u - p.u, dv = (v - p.v) * 0.9, angle = Math.atan2(dv, du);
        // Spurs and gullies running down from the summit.
        const spur = noise(angle * 3.2 + p.turn, 0.5, salt) - 0.5 + (noise(angle * 8 + p.turn, 1.5, salt + 1) - 0.5) * 0.5;
        const d = (Math.hypot(du, dv) / p.wide) * (1 + spur * rough);
        if (d < 1) best = Math.max(best, p.top * (shape.round ? Math.pow(1 - d * d, 1.7) : Math.pow(1 - d, sharp)));
      }
      if (best > 0) {
        const ridge = 1 - Math.abs(noise(u * 4.5, v * 4.5, salt + 5) * 2 - 1);
        best *= 1 - rough * 0.42 + rough * 0.62 * ridge;
        best += (noise(u * 13, v * 13, salt + 9) - 0.5) * 0.05 * rough * smooth(0, 0.2, best);
      }
      if (shape.flat && best > shape.flat) best = shape.flat + (best - shape.flat) * 0.1;
      z[j * NU + i] = Math.max(0, best);
    }
  }
  let top = 0;
  for (const value of z) top = Math.max(top, value);
  const norm = 1 / (top || 1);

  const img = new ImageData(pw, ph);
  const low = new Int16Array(pw).fill(ph);
  const lx = -0.78, lv = 0.2, lz = 0.59;
  for (let j = NV - 1; j >= 0; j--) {
    const v = (j / (NV - 1)) * 2 - 1;
    for (let i = 0; i < NU; i++) {
      const height = z[j * NU + i] * norm;
      if (height <= 0.004) continue;
      const y = Math.max(0, Math.round(baseY + (v * depth) / 2 - height * rise));
      if (y >= low[i]) continue;
      const zl = z[j * NU + Math.max(0, i - 2)], zr = z[j * NU + Math.min(NU - 1, i + 2)];
      const zb = z[Math.max(0, j - 3) * NU + i], zf = z[Math.min(NV - 1, j + 3) * NU + i];
      const gu = (zr - zl) * norm * NU * 0.2, gv = (zf - zb) * norm * NV * 0.12;
      const len = Math.hypot(gu, gv, 1);
      const light = clamp(((-gu * lx - gv * lv + lz) / len) * 0.9 + 0.08);
      const grain = noise(i * 0.33, j * 0.14, salt + 13) - 0.5, patch = fbm(i / 17, j / 17, salt + 17) - 0.5;
      const t = clamp(light + grain * 0.2 + patch * 0.18);
      let c = t < 0.5 ? mix(skin.dark, skin.mid, smooth(0.08, 0.5, t)) : mix(skin.mid, skin.lit, smooth(0.5, 0.88, t));
      if (shape.bands) {
        const at = height * 7.5 + (noise(i / 15, j / 15, salt + 25) - 0.5) * 1.5 + (i / NU) * 1.3, band = shape.bands[((Math.floor(at) % shape.bands.length) + shape.bands.length) % shape.bands.length];
        c = mix(c, mix([band[0] * 0.42, band[1] * 0.4, band[2] * 0.42], band, smooth(0.1, 0.72, t)), 0.75);
      }
      if (shape.ice && v > -0.25 && height < 0.72) {
        const off = Math.abs((i / (NU - 1)) * 2 - 1 - 0.1 - Math.sin(v * 4 + salt) * 0.13), wide = 0.07 + (1 - height) * 0.09;
        c = mix(c, mix([122, 160, 184], [232, 244, 248], clamp(t * 0.8 + 0.25 + Math.sin(height * 60) * 0.12)), 1 - smooth(wide * 0.7, wide, off));
      }
      if (skin.snow <= 1) {
        const line = skin.snow + (noise(i / 9, j / 15, salt + 21) - 0.5) * 0.34 + grain * 0.12;
        if (height > line) c = mix(skin.snowDark!, skin.snowLit!, smooth(0.26, 0.7, t));
      }
      // The foot melts into the ground.
      c = mix(skin.foot, c, smooth(0.02, 0.34, height));
      const alpha = 255 * smooth(0.004, 0.17, height);
      const end = Math.min(low[i], ph);
      for (let py = y; py < end; py++) {
        const under = py - y, k = under < 1 ? 0.72 : under < 2 ? 0.88 : 1;
        const at = (py * pw + i) * 4;
        img.data[at] = c[0] * k; img.data[at + 1] = c[1] * k; img.data[at + 2] = c[2] * k; img.data[at + 3] = alpha;
      }
      low[i] = y;
    }
  }
  const paint = new OffscreenCanvas(pw, ph);
  paint.getContext('2d')!.putImageData(img, 0, 0);
  return sprite(w + 14, ph / SUPER + 8, w / 2 + 7, baseY / SUPER + 2, (g) => {
    shade(g, w / 2 + 7 + w * 0.12, baseY / SUPER + 3, w * 0.52, w * 0.15, 0.42);
    g.drawImage(paint, 7, 2, pw / SUPER, ph / SUPER);
  });
}

function volcano(seed: number): Stamp {
  const cone = relief(seed, { lit: [126, 100, 88], mid: [78, 62, 58], dark: [36, 28, 30], foot: [104, 96, 66], snow: 2 }, 92, 58, 1.25, 1, 0.34);
  const cw = cone.img.width / SUPER, ch = cone.img.height / SUPER;
  return sprite(cw + 20, ch + 34, cone.ax, cone.ay + 34, (g) => {
    const r = seeded(seed + 1);
    g.drawImage(cone.img, 0, 34, cw, ch);
    const cx = cone.ax, top = 34 + cone.ay - 54;
    // Crater glow and two lava streams.
    const glow = g.createRadialGradient(cx, top + 3, 0, cx, top + 3, 12);
    glow.addColorStop(0, 'rgba(255,196,80,.95)'); glow.addColorStop(0.35, 'rgba(236,104,30,.8)'); glow.addColorStop(1, 'rgba(236,104,30,0)');
    g.fillStyle = glow; g.fillRect(cx - 13, top - 10, 26, 26);
    for (const side of [-1, 0.7]) {
      let x = cx, y = top + 4;
      g.beginPath(); g.moveTo(x, y);
      for (let i = 0; i < 7; i++) { x += side * (1.2 + r() * 3.4) + (r() - 0.5) * 2; y += 3 + r() * 2.4; g.lineTo(x, y); }
      g.strokeStyle = 'rgba(232,90,24,.55)'; g.lineWidth = 2.6; g.stroke();
      g.strokeStyle = '#ffb347'; g.lineWidth = 0.9; g.stroke();
    }
    for (const [dx, dy, s, a] of [[1, -4, 4.5, 0.9], [6, -10, 6.5, 0.8], [13, -16, 8, 0.65], [22, -20, 9, 0.45], [31, -22, 7.5, 0.28]]) {
      const puff = g.createRadialGradient(cx + dx - s * 0.3, top + dy - s * 0.3, 0, cx + dx, top + dy, s);
      puff.addColorStop(0, `rgba(226,220,210,${a})`); puff.addColorStop(0.7, `rgba(158,150,144,${a * 0.85})`); puff.addColorStop(1, 'rgba(150,142,138,0)');
      g.fillStyle = puff; g.beginPath(); g.arc(cx + dx, top + dy, s, 0, 7); g.fill();
    }
  });
}

// ---- Trees: small and many ---------------------------------------------------------------------------
export function conifer(seed: number, tones: [string, string, string], cap?: string): Stamp {
  return sprite(11, 15, 5.5, 12.5, (g) => {
    const r = seeded(seed), h = 8.5 + r() * 3.4, base = 12.4, half = 2.7 + r() * 0.8, top = base - h;
    shade(g, 7.4, base, 4.2, 1.7, 0.55);
    const outline = (from: number, to: number): void => {
      g.beginPath(); g.moveTo(5.5, top);
      for (let i = 1; i <= 4; i++) { const y = top + (h * i) / 4, wide = (half * i) / 4; g.lineTo(5.5 + to * wide, y); g.lineTo(5.5 + to * wide * 0.55, y - 0.6); }
      g.lineTo(5.5, base + 0.4);
      for (let i = 4; i >= 1; i--) { const y = top + (h * i) / 4, wide = (half * i) / 4; g.lineTo(5.5 + from * wide * 0.55, y - 0.6); g.lineTo(5.5 + from * wide, y); }
      g.closePath();
    };
    outline(-1, 1); g.fillStyle = tones[0]; g.fill();
    outline(-1, 0.05); g.fillStyle = tones[1]; g.fill();
    g.strokeStyle = tones[2]; g.lineWidth = 0.75;
    for (let i = 1; i <= 3; i++) { const y = top + (h * i) / 4; g.beginPath(); g.moveTo(5.2, y - 1.8); g.lineTo(5.5 - (half * i) / 4.6, y - 0.2); g.stroke(); }
    if (cap) { g.strokeStyle = cap; g.lineWidth = 1; for (let i = 1; i <= 3; i++) { const y = top + (h * i) / 4; g.beginPath(); g.moveTo(5.5, y - 2.4); g.lineTo(5.5 - (half * i) / 5, y - 0.9); g.stroke(); } }
  });
}

export function crown(seed: number, tones: [string, string, string], size: number): Stamp {
  return sprite(14, 14, 7, 11, (g) => {
    const r = seeded(seed), s = size * (0.85 + r() * 0.35);
    shade(g, 8.6, 10.8, s * 1.35, s * 0.55, 0.55);
    const blobs: [number, number, number][] = [[7, 8.4 - s * 0.55, s * 0.82]];
    for (let i = 0; i < 4; i++) blobs.push([7 + (r() - 0.5) * s * 1.5, 8.6 - s * 0.5 + (r() - 0.5) * s * 0.9, s * (0.42 + r() * 0.3)]);
    blobs.sort((a, b) => a[1] - b[1]);
    for (const [x, y, rad] of blobs) {
      const grad = g.createRadialGradient(x - rad * 0.45, y - rad * 0.55, 0, x, y, rad * 1.12);
      grad.addColorStop(0, tones[2]); grad.addColorStop(0.5, tones[1]); grad.addColorStop(1, tones[0]);
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    g.fillStyle = tones[2]; g.globalAlpha = 0.5;
    for (let i = 0; i < 6; i++) g.fillRect(7 + (r() - 0.7) * s * 1.2, 8.6 - s * 0.7 + (r() - 0.6) * s * 0.8, 0.7, 0.7);
    g.globalAlpha = 1;
  });
}

function cypress(seed: number): Stamp {
  return sprite(8, 15, 4, 12.5, (g) => {
    const r = seeded(seed), h = 8 + r() * 3.5;
    shade(g, 5.8, 12.4, 3.4, 1.4, 0.55);
    const grad = g.createLinearGradient(2, 0, 6.2, 0);
    grad.addColorStop(0, '#71843a'); grad.addColorStop(0.5, '#435625'); grad.addColorStop(1, '#222f17');
    g.fillStyle = grad; g.beginPath(); g.ellipse(4, 12.4 - h / 2, 1.5 + r() * 0.4, h / 2, 0, 0, 7); g.fill();
  });
}

export function palm(seed: number): Stamp {
  return sprite(14, 16, 6, 13.5, (g) => {
    const r = seeded(seed), tx = 6.5 + (r() - 0.5) * 3;
    shade(g, 8, 13.4, 5, 1.6, 0.45);
    g.strokeStyle = '#6a4a28'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(6, 13.5); g.quadraticCurveTo(5.4, 9, tx, 5.5); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + r();
      g.strokeStyle = i % 2 ? '#5d7a2c' : '#82993c'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(tx, 5.5); g.quadraticCurveTo(tx + Math.cos(a) * 3, 3 + Math.sin(a), tx + Math.cos(a) * 5, 5.5 + Math.sin(a) * 2.6); g.stroke();
    }
  });
}

// ---- Ground details -----------------------------------------------------------------------------------
function dune(seed: number): Stamp {
  return sprite(30, 12, 15, 8, (g) => {
    const r = seeded(seed), w = 18 + r() * 9, x = 15 - w / 2, crest = 4 + r() * 2;
    g.beginPath(); g.moveTo(x, 9); g.quadraticCurveTo(x + w * 0.45, crest - 3, x + w, 8.5); g.quadraticCurveTo(x + w * 0.55, crest + 0.5, x, 9); g.fillStyle = 'rgba(150,110,62,.34)'; g.fill();
    g.beginPath(); g.moveTo(x, 9); g.quadraticCurveTo(x + w * 0.45, crest - 3, x + w, 8.5); g.strokeStyle = 'rgba(250,230,176,.65)'; g.lineWidth = 0.9; g.stroke();
  });
}

function boulders(seed: number): Stamp {
  return sprite(16, 11, 8, 8, (g) => {
    const r = seeded(seed);
    shade(g, 9.5, 8, 6.5, 2.4, 0.4);
    for (let i = 0; i < 3; i++) {
      const x = 3.5 + i * 4 + r() * 2, y = 7.6 - (i === 1 ? 1.2 : 0), s = 1.6 + r() * 1.6;
      const grad = g.createLinearGradient(x - s, y - s, x + s, y + s);
      grad.addColorStop(0, '#c2ac84'); grad.addColorStop(1, '#5e4c36');
      g.fillStyle = grad; g.beginPath(); g.moveTo(x - s, y + 0.6); g.lineTo(x - s * 0.5, y - s * 0.8); g.lineTo(x + s * 0.35, y - s); g.lineTo(x + s, y + 0.4); g.closePath(); g.fill();
    }
  });
}

function field(seed: number): Stamp {
  return sprite(24, 17, 12, 9, (g) => {
    const r = seeded(seed);
    const fill = ['#8a5c2e', '#a8863a', '#7d6a2c', '#b59a4c'][Math.floor(r() * 4)];
    // A diamond plot with furrows.
    const q: [number, number][] = [[12 + (r() - 0.5) * 3, 1.5 + r() * 2], [21.5 - r() * 3, 8.5 + (r() - 0.5) * 2], [12 + (r() - 0.5) * 3, 15 - r() * 2], [2.5 + r() * 3, 8.5 + (r() - 0.5) * 2]];
    const trace = (): void => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    trace(); g.globalAlpha = 0.85; g.fillStyle = fill; g.fill();
    g.save(); trace(); g.clip(); g.strokeStyle = 'rgba(48,30,10,.5)'; g.lineWidth = 0.8;
    const lean = r() < 0.5 ? 14 : -14;
    for (let x = -16; x < 40; x += 2.7) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + lean, 17); g.stroke(); }
    g.restore();
    trace(); g.strokeStyle = 'rgba(46,32,14,.65)'; g.lineWidth = 0.7; g.stroke();
    g.globalAlpha = 1;
  });
}

// ---- Settlements and ships ------------------------------------------------------------------------------
const ROOFS: [string, string][] = [['#9c4630', '#5e2a1e'], ['#7a3b2a', '#46231a'], ['#5d6472', '#343a46'], ['#8a5a34', '#51341f'], ['#6d4a5c', '#402c37']];
export function gradientFill(g: G, x0: number, x1: number, light: string, dark: string): CanvasGradient {
  const grad = g.createLinearGradient(x0, 0, x1, 0);
  grad.addColorStop(0, light); grad.addColorStop(0.55, light); grad.addColorStop(0.58, dark); grad.addColorStop(1, dark);
  return grad;
}
export function house(g: G, x: number, y: number, w: number, r: Rand): void {
  const h = w * (0.45 + r() * 0.2), [light, dark] = ROOFS[Math.floor(r() * r() * ROOFS.length)];
  g.fillStyle = gradientFill(g, x - w / 2, x + w / 2, '#d3c4a0', '#7d6e52'); g.fillRect(x - w / 2, y - h, w, h);
  g.strokeStyle = 'rgba(30,20,12,.7)'; g.lineWidth = 0.45; g.strokeRect(x - w / 2, y - h, w, h);
  g.beginPath(); g.moveTo(x - w / 2 - 0.6, y - h); g.lineTo(x - w * 0.12, y - h - w * 0.5); g.lineTo(x + w * 0.2, y - h - w * 0.46); g.lineTo(x + w / 2 + 0.6, y - h); g.closePath();
  g.fillStyle = gradientFill(g, x - w / 2, x + w / 2, light, dark); g.fill(); g.stroke();
  g.fillStyle = '#33241a'; g.fillRect(x - w * 0.2, y - h * 0.55, w * 0.13, h * 0.55);
}
export function tower(g: G, x: number, y: number, w: number, h: number, roof: number): void {
  const [light, dark] = ROOFS[roof];
  g.fillStyle = gradientFill(g, x - w / 2, x + w / 2, '#cfc3a6', '#736750'); g.fillRect(x - w / 2, y - h, w, h);
  g.strokeStyle = 'rgba(30,20,12,.75)'; g.lineWidth = 0.45; g.strokeRect(x - w / 2, y - h, w, h);
  g.beginPath(); g.moveTo(x - w * 0.72, y - h); g.lineTo(x, y - h - w * 1.4); g.lineTo(x + w * 0.72, y - h); g.closePath();
  g.fillStyle = gradientFill(g, x - w * 0.72, x + w * 0.72, light, dark); g.fill(); g.stroke();
  g.fillStyle = '#2e2016'; g.fillRect(x - w * 0.14, y - h * 0.72, w * 0.22, h * 0.16);
}

/** A cluster of houses inside an ellipse, drawn back to front. */
function cluster(g: G, cx: number, cy: number, rx: number, ry: number, size: number, r: Rand, keep: (y: number) => boolean): void {
  for (let y = cy - ry; y <= cy + ry; y += size * 0.56) for (let x = cx - rx; x <= cx + rx; x += size * 0.92) {
    const px = x + (r() - 0.5) * size * 0.5, py = y + (r() - 0.5) * size * 0.25;
    if (((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 < 1.05 && keep(py)) house(g, px, py + size * 0.3, size * (0.78 + r() * 0.35), r);
  }
}

function hamlet(seed: number): Stamp {
  return sprite(20, 15, 10, 10, (g) => {
    const r = seeded(seed);
    shade(g, 12, 11, 9, 3.4, 0.5);
    house(g, 7.5, 9, 5.4, r); house(g, 13.5, 10.5, 5.8, r); house(g, 9.5, 12.5, 5, r);
  });
}
function village(seed: number): Stamp {
  return sprite(34, 26, 17, 17, (g) => {
    const r = seeded(seed);
    shade(g, 20, 19, 16, 6.5, 0.55);
    cluster(g, 17, 15, 11, 5.5, 6, r, (y) => y < 15);
    tower(g, 17 + (r() - 0.5) * 6, 17, 3.6, 8.5, Math.floor(r() * 5));
    cluster(g, 17, 15, 11, 5.5, 6, r, (y) => y >= 15);
  });
}
function town(seed: number): Stamp {
  return sprite(50, 40, 25, 26, (g) => {
    const r = seeded(seed);
    shade(g, 29, 29, 25, 10, 0.58);
    cluster(g, 25, 24, 18, 9, 6.4, r, (y) => y < 23);
    tower(g, 19, 25, 4.6, 12, 4); tower(g, 31, 22, 3.8, 9, 2);
    cluster(g, 25, 24, 18, 9, 6.4, r, (y) => y >= 23);
    tower(g, 34 + r() * 4, 30, 3.4, 6.5, 1);
  });
}
function city(seed: number): Stamp {
  return sprite(80, 66, 40, 44, (g) => {
    const r = seeded(seed), cx = 40, cy = 42, rx = 31, ry = 15;
    shade(g, cx + 6, cy + 8, 42, 18, 0.62);
    g.fillStyle = 'rgba(150,128,88,.9)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
    const wall = (from: number, to: number): void => {
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, from, to); g.lineWidth = 4.4; g.strokeStyle = '#2c2218'; g.stroke();
      g.lineWidth = 2.8; g.strokeStyle = '#a89a7c'; g.stroke(); g.lineWidth = 0.8; g.strokeStyle = '#ddd2b4'; g.stroke();
    };
    wall(Math.PI, Math.PI * 2);
    for (const a of [1, 1.2, 1.5, 1.8, 2]) tower(g, cx + Math.cos(a * Math.PI) * rx, cy + Math.sin(a * Math.PI) * ry + 2, 4.2, 7, 1);
    cluster(g, cx, cy, rx - 5, ry - 3, 6.2, r, (y) => y < cy);
    // Cathedral and keep.
    tower(g, cx - 11, cy + 1, 5.4, 19, 4); tower(g, cx + 12, cy - 2, 5, 14, 2);
    g.fillStyle = gradientFill(g, cx - 6, cx + 8, '#dccfae', '#8a7c5e'); g.fillRect(cx - 6, cy - 12, 14, 13); g.strokeStyle = 'rgba(30,20,12,.8)'; g.lineWidth = 0.5; g.strokeRect(cx - 6, cy - 12, 14, 13);
    g.beginPath(); g.ellipse(cx + 1, cy - 12, 8, 9.5, 0, Math.PI, Math.PI * 2); g.closePath(); g.fillStyle = gradientFill(g, cx - 7, cx + 9, '#a64a30', '#5e281c'); g.fill(); g.stroke();
    g.fillStyle = '#d9c689'; g.fillRect(cx + 0.4, cy - 25, 1.2, 4);
    cluster(g, cx, cy, rx - 4, ry - 2.5, 6.4, r, (y) => y >= cy);
    wall(0, Math.PI);
    for (const a of [0.16, 0.4, 0.6, 0.84]) tower(g, cx + Math.cos(a * Math.PI) * rx, cy + Math.sin(a * Math.PI) * ry + 3, 4.8, 8, 1);
  });
}

function ship(seed: number): Stamp {
  return sprite(28, 26, 14, 20, (g) => {
    const r = seeded(seed);
    g.strokeStyle = 'rgba(214,232,228,.55)'; g.lineWidth = 0.8;
    for (const [y, a, b] of [[21.5, 3, 25], [23.5, 7, 21]]) { g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(14, y + 1.8, b, y); g.stroke(); }
    g.beginPath(); g.moveTo(4, 16); g.quadraticCurveTo(6, 22, 12, 21.5); g.lineTo(21, 20.5); g.quadraticCurveTo(25, 18, 25.5, 14.5); g.lineTo(20, 17); g.lineTo(8, 17.5); g.closePath();
    g.fillStyle = '#5a3a22'; g.fill(); g.strokeStyle = '#26180e'; g.lineWidth = 0.6; g.stroke();
    for (const [x, top, w, h] of [[10.5, 5 + r() * 2, 6.5, 8], [17.5, 3 + r() * 2, 7, 10]]) {
      g.strokeStyle = '#2c1c10'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 17.5); g.lineTo(x, top - 1.5); g.stroke();
      g.beginPath(); g.moveTo(x - w / 2, top); g.quadraticCurveTo(x + w * 0.2, top + 1, x + w / 2, top); g.quadraticCurveTo(x + w * 0.75, top + h * 0.55, x + w / 2, top + h); g.quadraticCurveTo(x, top + h - 1.4, x - w / 2, top + h); g.quadraticCurveTo(x - w * 0.22, top + h * 0.5, x - w / 2, top); g.closePath();
      g.fillStyle = gradientFill(g, x - w / 2, x + w / 2, '#ece2c4', '#b3a37e'); g.fill(); g.lineWidth = 0.45; g.stroke();
    }
  });
}

export const many = (n: number, from: number, make: (seed: number) => Stamp): Stamp[] => Array.from({ length: n }, (_, i) => make(from + i * 97));
export function makeStamps(): Stamps {
  const mountains = (kind: MountainKind, from: number): Stamp[] => many(9, from, (s) => {
    const r = seeded(s), w = 62 + r() * 22;
    // Green mountains are broader and lower than bare rock, so they do not read as fir trees.
    const soft = kind === 'green';
    return relief(s, SKINS[kind], soft ? w * 1.15 : w, w * (soft ? 0.38 + r() * 0.14 : 0.5 + r() * 0.2), soft ? 0.98 + r() * 0.2 : 1.12 + r() * 0.3, 1 + Math.floor(r() * 3), soft ? 0.7 : 0.6);
  });
  const hills = (kind: HillKind, from: number): Stamp[] => many(7, from, (s) => {
    const r = seeded(s), w = 30 + r() * 16;
    return relief(s, HILLS[kind], w, w * (0.22 + r() * 0.1), 1.05 + r() * 0.2, 1 + Math.floor(r() * 2), 0.34);
  });
  return {
    mountain: { snow: mountains('snow', 11), alpine: mountains('alpine', 1213), brown: mountains('brown', 2417), green: mountains('green', 3631) },
    hill: { green: hills('green', 4801), brown: hills('brown', 5557), sand: hills('sand', 6101), snow: hills('snow', 6703) },
    pine: many(10, 7001, (s) => conifer(s, ['#233018', '#3d4f22', '#6f8236'])),
    snowPine: many(6, 7603, (s) => conifer(s, ['#3a4a46', '#64766e', '#8fa098'], '#e9eeec')),
    leaf: many(12, 8009, (s) => crown(s, ['#25331a', '#465a22', '#8d9c3e'], 4)),
    scrub: many(8, 8803, (s) => crown(s, ['#3a431c', '#66702e', '#a3a552'], 2.6)),
    cypress: many(5, 9001, cypress), palm: many(5, 9403, palm),
    dune: many(8, 9601, dune), rock: many(6, 9809, boulders), field: many(10, 9901, field),
    hamlet: many(5, 10007, hamlet), village: many(6, 10501, village), town: many(5, 11003, town), city: many(4, 12007, city),
    ship: many(4, 12503, ship), volcano: volcano(13001),
  };
}
