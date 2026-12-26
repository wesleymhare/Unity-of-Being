/**
 * Mountains that differ from one range to the next (owner, 26 Dec 2026: "needs more diversity in tiles, esp mountains
 * because tibet looks wild just a ton of huge mountains"): walls of summits, lone horns, glaciers, old worn domes, wooded
 * slopes, tables, layered rock. High plains such as Tibet and the Altiplano are open country between their ranges.
 */
import { clamp, mix, noise, seeded, smooth, type RGB } from './noise.ts';
import { conifer, crown, many, relief, SKINS, sprite, SUPER, type Skin, type Stamp } from './stamps.ts';

const within = (v: number, a: number, b: number): boolean => v > a && v < b;
/** 1 inside a stretch of country, fading to 0 around it. */
const inside = (lng: number, lat: number, w: number, s: number, e: number, n: number, fade = 3): number => clamp(1 + Math.min(lng - w, e - lng, lat - s, n - lat) / fade);
/** Height above which mountains stand white: lower towards the poles, and far up in the dry highlands of Tibet and the Andes. */
export const snowAt = (lng: number, lat: number): number => {
  const plain = clamp(2850 - Math.max(0, Math.abs(lat) - 42) * 85 + Math.max(0, 32 - Math.abs(lat)) * 90, 500, 4600);
  const west = plain + (3750 - plain) * inside(lng, lat, -117, 34, -104, 44, 2);
  return west + (5650 - west) * Math.max(inside(lng, lat, 78, 30, 101, 37), inside(lng, lat, -71, -30, -65, -15, 2));
};
/** How far a place is high open plain, 0 to 1: high ground that does not rise over the country around it. */
export function highPlain(height: (x: number, y: number) => number, x: number, y: number, h: number): number {
  if (h < 2300) return 0;
  let sum = 0;
  for (const [dx, dy] of [[62, 0], [-62, 0], [0, 62], [0, -62], [40, 40], [-40, -40], [40, -40], [-40, 40]]) sum += height(x + dx, y + dy);
  const mean = sum / 8;
  return smooth(2500, 3400, mean) * (1 - smooth(120, 520, h - mean));
}
/** Its ground: dry gold and grey-green pasture. */
export const plateauTone = (c: RGB, plain: number, patch: number): RGB => mix(c, patch < 0.5 ? mix([150, 142, 92], [190, 166, 108], smooth(0.3, 0.5, patch)) : mix([190, 166, 108], [172, 148, 118], smooth(0.5, 0.7, patch)), plain * 0.85);

const LAYERS: RGB[] = [[196, 98, 62], [226, 176, 110], [168, 70, 56], [214, 198, 160], [142, 128, 112], [222, 142, 78]];
const OLD: Skin = { lit: [156, 166, 92], mid: [100, 116, 62], dark: [50, 62, 38], foot: [116, 128, 66], snow: 2 };
const FELL: Skin = { lit: [186, 172, 132], mid: [128, 118, 86], dark: [70, 66, 54], foot: [124, 128, 76], snow: 0.86, snowLit: [240, 243, 243], snowDark: [150, 166, 184] };
const PALE: Skin = { lit: [236, 226, 204], mid: [184, 170, 146], dark: [104, 92, 84], foot: [128, 122, 78], snow: 0.8, snowLit: [248, 249, 248], snowDark: [170, 184, 198] };
const SLATE: Skin = { lit: [168, 172, 172], mid: [106, 112, 118], dark: [48, 54, 64], foot: [112, 114, 80], snow: 0.6, snowLit: [244, 247, 248], snowDark: [130, 152, 178] };
const TABLE: Skin = { lit: [150, 160, 92], mid: [92, 108, 60], dark: [44, 52, 36], foot: [84, 108, 46], snow: 2 };

/** A mountain with woods climbing its sides. */
function wooded(seed: number, needles: boolean): Stamp {
  const r = seeded(seed), w = 64 + r() * 22, h = w * (0.4 + r() * 0.12), body = relief(seed, needles ? FELL : OLD, w, h, 1.05, 1 + Math.floor(r() * 3), 0.6), bw = body.img.width / SUPER, bh = body.img.height / SUPER;
  const trees = Array.from({ length: 5 }, (_, i) => (needles ? conifer(seed + i * 7, ['#233a26', '#3c5a34', '#7a9450']) : crown(seed + i * 7, ['#28401e', '#4c6a2a', '#90a848'], 3.4)));
  return sprite(bw, bh, body.ax, body.ay, (g) => {
    g.drawImage(body.img, 0, 0, bw, bh);
    const spots = Array.from({ length: 46 }, () => { const u = (r() + r() - 1) * 0.47, up = r() * r() * 0.6 * (1 - Math.abs(u) * 2); return { x: body.ax + u * w, y: body.ay + 5 * (1 - Math.abs(u) * 2) * r() - up * h, k: 0.42 + r() * 0.2, s: trees[Math.floor(r() * 5)] }; }).sort((a, b) => a.y - b.y);
    for (const t of spots) g.drawImage(t.s.img, t.x - t.s.ax * t.k, t.y - t.s.ay * t.k, (t.s.img.width / SUPER) * t.k, (t.s.img.height / SUPER) * t.k);
  });
}
/** A small cold lake with a pale shore. */
const tarn = (seed: number): Stamp => sprite(30, 14, 15, 7, (g) => {
  const r = seeded(seed), blob = (grow: number): void => { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, k = grow + noise(Math.cos(a) * 1.3 + 5, Math.sin(a) * 1.3 + 5, seed) * 0.5; g.lineTo(15 + Math.cos(a) * 11 * k, 7 + Math.sin(a) * 4.6 * k); } g.closePath(); };
  blob(0.86); g.fillStyle = 'rgba(238,230,204,.75)'; g.fill(); blob(0.7); g.fillStyle = r() < 0.5 ? '#6fa3a8' : '#7fb0a6'; g.fill(); g.strokeStyle = 'rgba(52,74,74,.55)'; g.lineWidth = 0.6; g.stroke();
});

/** Bare rock standing out of the ground. */
const crag = (seed: number): Stamp => { const r = seeded(seed), w = 17 + r() * 9; return relief(seed, { ...SLATE, foot: [140, 132, 92], snow: 2 }, w, w * (0.4 + r() * 0.3), 0.7, 2 + Math.floor(r() * 2), 0.8); };
/** A patch of flowering ground. */
const bloom = (seed: number, tones: string[]): Stamp => sprite(26, 13, 13, 7, (g) => { const r = seeded(seed); for (let i = 0; i < 60; i++) { const a = r() * 7, d = Math.sqrt(r()); g.globalAlpha = 0.5 + r() * 0.4; g.fillStyle = tones[Math.floor(r() * r() * tones.length)]; g.beginPath(); g.ellipse(13 + Math.cos(a) * d * 11.5, 6.5 + Math.sin(a) * d * 5, 0.5 + r() * 0.7, 0.4 + r() * 0.4, 0, 0, 7); g.fill(); } });
const salt = (seed: number): Stamp => sprite(34, 15, 17, 8, (g) => {
  const r = seeded(seed);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(250,244,230,${0.16 + r() * 0.16})`; g.beginPath(); g.ellipse(17 + (r() - 0.5) * 14, 7.5 + (r() - 0.5) * 5, 5 + r() * 5, 2 + r() * 2.4, 0, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(170,146,110,.35)'; g.lineWidth = 0.35; for (let i = 0; i < 12; i++) { const x = 6 + r() * 22, y = 3.5 + r() * 8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 + r() * 2, y + (r() - 0.5) * 2); g.stroke(); }
});
/** Red stone worn into an arch, with a tower beside it. */
const arch = (seed: number): Stamp => sprite(28, 20, 14, 17, (g) => {
  const r = seeded(seed), h = 9 + r() * 4, grad = g.createLinearGradient(3, 0, 24, 0); grad.addColorStop(0, '#dc9660'); grad.addColorStop(0.5, '#b4633c'); grad.addColorStop(1, '#6e3222');
  g.fillStyle = 'rgba(40,24,12,.25)'; g.beginPath(); g.ellipse(16, 17.4, 11, 2, 0, 0, 7); g.fill();
  g.fillStyle = grad; g.beginPath(); g.moveTo(3, 17); g.lineTo(4.5, 17 - h * 0.7); g.quadraticCurveTo(9.5, 15.4 - h, 15, 17 - h * 0.75); g.lineTo(17, 17); g.lineTo(13.4, 17); g.quadraticCurveTo(12.6, 18.6 - h * 0.72, 9.8, 18.4 - h * 0.74); g.quadraticCurveTo(7.2, 18.6 - h * 0.7, 6.8, 17); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(19.4, 17); g.lineTo(20.4, 17 - h * 0.6); g.lineTo(19.8, 17 - h); g.lineTo(23.2, 16.4 - h); g.lineTo(23, 17 - h * 0.6); g.lineTo(24.4, 17); g.closePath(); g.fill();
});
/** Beasts grazing, a few together. */
const herd = (from: number, coat: string, dark: string, big: number, most: number, build = ''): (() => Stamp[]) => () => many(4, from, (seed) => sprite(30, 18, 15, 12, (g) => {
  const r = seeded(seed), all = Array.from({ length: Math.max(3, most - Math.floor(r() * 3)) }, () => ({ x: 6 + r() * 18, y: 7 + r() * 8 })).sort((a, b) => a.y - b.y);
  for (const { x, y } of all) {
    const b = big * (0.85 + r() * 0.25), f = r() < 0.5 ? -1 : 1;
    g.save(); g.translate(x, y); g.scale(f, 1);
    g.fillStyle = 'rgba(30,26,12,.28)'; g.beginPath(); g.ellipse(0.3, 0.1, b * 0.75, b * 0.18, 0, 0, 7); g.fill();
    g.strokeStyle = dark; g.lineWidth = b * 0.13; for (const l of [-0.36, -0.22, 0.24, 0.38]) { g.beginPath(); g.moveTo(l * b, -b * 0.4); g.lineTo(l * b, 0); g.stroke(); }
    g.fillStyle = coat; g.beginPath(); g.ellipse(0, -b * 0.55, b * 0.52, b * 0.29, 0, 0, 7); g.fill();
    if (build === 'hump') { g.beginPath(); g.ellipse(b * 0.2, -b * 0.72, b * 0.3, b * 0.26, 0, 0, 7); g.fill(); }
    if (build === 'neck') { g.strokeStyle = coat; g.lineWidth = b * 0.2; g.beginPath(); g.moveTo(b * 0.4, -b * 0.6); g.lineTo(b * 0.62, -b * 1.05); g.stroke(); g.beginPath(); g.ellipse(b * 0.74, -b * 1.08, b * 0.18, b * 0.1, 0.3, 0, 7); g.fill(); }
    else { g.fillStyle = build === 'trunk' ? coat : dark; g.beginPath(); g.ellipse(b * 0.58, -b * 0.62, b * 0.19, b * 0.2, 0, 0, 7); g.fill(); }
    if (build === 'trunk') { g.strokeStyle = coat; g.lineWidth = b * 0.1; g.beginPath(); g.moveTo(b * 0.7, -b * 0.6); g.quadraticCurveTo(b * 0.84, -b * 0.3, b * 0.74, -b * 0.08); g.stroke(); g.fillStyle = dark; g.beginPath(); g.ellipse(b * 0.48, -b * 0.62, b * 0.1, b * 0.16, 0, 0, 7); g.fill(); }
    g.restore();
  }
}));

const size = (s: number, w: number, more: number): [() => number, number] => { const r = seeded(s); return [r, w + r() * more]; };
const wall = (skin: Skin, from: number): Stamp[] => many(5, from, (s) => { const [r, w] = size(s, 96, 34); return relief(s, skin, w, w * (0.3 + r() * 0.1), 1.05, 4 + Math.floor(r() * 3), 0.55, { ridge: true }); });
const MAKERS = {
  snowWall: () => wall(SKINS.snow, 61001), slateWall: () => wall(SLATE, 61507), brownWall: () => wall(SKINS.brown, 62003), greenWall: () => wall(OLD, 62501),
  horn: () => many(4, 63001, (s) => { const [r, w] = size(s, 46, 14); return relief(s, SLATE, w, w * (0.86 + r() * 0.2), 1.35, 1, 0.42); }),
  pale: () => many(5, 63507, (s) => { const [r, w] = size(s, 60, 22); return relief(s, PALE, w, w * (0.52 + r() * 0.14), 0.9, 3 + Math.floor(r() * 3), 0.85); }),
  glacier: () => many(5, 64007, (s) => { const [r, w] = size(s, 72, 22); return relief(s, { ...SLATE, snow: 0.42 }, w, w * (0.5 + r() * 0.12), 1.1, 2 + Math.floor(r() * 2), 0.5, { ice: true }); }),
  dome: () => many(6, 64511, (s) => { const [r, w] = size(s, 62, 24); return relief(s, OLD, w, w * (0.24 + r() * 0.08), 1, 2 + Math.floor(r() * 3), 0.3, { round: true }); }),
  fell: () => many(6, 65003, (s) => { const [r, w] = size(s, 66, 24); return relief(s, FELL, w, w * (0.28 + r() * 0.1), 1, 2 + Math.floor(r() * 2), 0.42, { round: true }); }),
  needles: () => many(5, 65519, (s) => wooded(s, true)), leaves: () => many(5, 66029, (s) => wooded(s, false)),
  layers: () => many(6, 66529, (s) => { const [r, w] = size(s, 56, 24); return relief(s, SKINS.brown, w, w * (0.32 + r() * 0.14), 1, 2 + Math.floor(r() * 2), 0.5, { bands: LAYERS }); }),
  block: () => many(5, 67003, (s) => { const [r, w] = size(s, 66, 24); return relief(s, SKINS.brown, w, w * (0.5 + r() * 0.1), 0.8, 1 + Math.floor(r() * 2), 0.45, { flat: 0.5 }); }),
  table: () => many(4, 67511, (s) => { const [r, w] = size(s, 54, 20); return relief(s, TABLE, w, w * (0.5 + r() * 0.12), 0.7, 1, 0.3, { flat: 0.5 }); }),
  tarn: () => many(5, 68023, tarn),
  crag: () => many(6, 68501, crag), heather: () => many(5, 68999, (s) => bloom(s, ['#8d6a86', '#a986a0', '#6f7048'])), poppies: () => many(5, 69497, (s) => bloom(s, ['#b9503a', '#d98a58', '#8a9a48'])),
  salt: () => many(4, 69997, salt), arch: () => many(4, 70501, arch),
  sheep: herd(70999, '#efe8d6', '#4a3c30', 2.3, 8), bison: herd(71503, '#5a3c26', '#2c1c12', 3.5, 7, 'hump'), camels: herd(72001, '#c09458', '#8a6638', 3.4, 4, 'neck'), elephants: herd(72503, '#8d8880', '#6c6862', 4.6, 4, 'trunk'),
  horses: herd(73009, '#8a5a34', '#4a2c18', 3.1, 6, 'neck'), deer: herd(73517, '#a87a4c', '#6a4628', 2.7, 5, 'neck'), yaks: herd(74017, '#3c3430', '#241e1c', 3.3, 5, 'hump'), llamas: herd(74521, '#e2d2b0', '#a88a60', 2.6, 6, 'neck'), roos: herd(75029, '#b07a4c', '#7a4c2c', 2.5, 5, 'neck'),
};
export type Range = keyof typeof MAKERS;
/** Each list is painted when a map first needs it. */
export function makeRanges(): Record<Range, Stamp[]> {
  const made: Partial<Record<Range, Stamp[]>> = {};
  return new Proxy(made as Record<Range, Stamp[]>, { get: (_, key: string) => (made[key as Range] ??= MAKERS[key as Range]()) });
}

type Rolls = (n: number) => number;
/** Which form a mountain takes; null leaves it as it was. `near` rolls alike for a whole neighbourhood, `r` for this one alone. */
export function mountainForm(kind: string, code: string, lng: number, lat: number, h: number, near: Rolls, r: Rolls): Range | null {
  const v = r(21), a = near(21);
  if (within(lng, -68, -58) && within(lat, 1, 8) && kind !== 'snow') return v < 0.7 ? 'table' : null;
  if (kind === 'snow') return v < 0.2 ? 'glacier' : a < 0.5 ? (v < 0.62 ? 'snowWall' : null) : v < 0.42 ? 'horn' : v < 0.55 ? 'slateWall' : null;
  if (kind === 'alpine') {
    if (within(lng, 10.8, 13.4) && within(lat, 45.9, 47)) return v < 0.75 ? 'pale' : null;
    return v < 0.1 ? 'horn' : v > 0.9 ? 'glacier' : a < 0.34 ? (v < 0.6 ? 'slateWall' : null) : a > 0.68 ? (v < 0.6 ? 'pale' : null) : null;
  }
  const dry = code.startsWith('B');
  if (dry) {
    if ((within(lng, 92, 107) && within(lat, 35, 42)) || (within(lng, -71, -63) && within(lat, -28, -15)) || (within(lng, -114, -107) && within(lat, 35, 40))) return v < 0.6 ? 'layers' : null;
    return a < 0.3 ? (v < 0.6 ? 'layers' : 'brownWall') : a > 0.66 ? (v < 0.6 ? 'block' : null) : v < 0.35 ? 'brownWall' : null;
  }
  if (code.startsWith('D') || code === 'ET') return a < 0.4 ? (v < 0.7 ? 'fell' : 'needles') : v < 0.6 ? (code === 'ET' ? 'fell' : 'needles') : null;
  if (code.startsWith('C') && !code.startsWith('Cs')) return kind === 'green' ? (a < 0.4 ? (v < 0.75 ? 'dome' : 'leaves') : v < 0.6 ? 'leaves' : a > 0.7 ? 'greenWall' : null) : v < 0.4 ? (h > 1700 ? 'needles' : 'leaves') : v < 0.55 ? 'brownWall' : null;
  if (code.startsWith('Cs')) return v < 0.22 ? 'block' : a < 0.35 && v < 0.6 ? 'pale' : v > 0.85 ? 'brownWall' : null;
  return v < 0.2 ? 'greenWall' : v < 0.35 ? 'leaves' : null;
}

/** Something of its own on open ground: beasts of that country, bare rock, a patch in flower. Rare, and never on a sown field. */
export function openGround(code: string, lng: number, lat: number, h: number, r: Rolls): Range | null {
  const v = r(31), arid = code.startsWith('BW'), grass = code.startsWith('BS') || code === 'Aw' || code === 'As', cold = code === 'ET' || code.startsWith('D');
  if (v > 0.62) return arid ? (v < 0.75 ? 'salt' : v < 0.85 && ((within(lng, -115, -105) && lat > 33) || within(lng, 5, 40)) ? 'arch' : 'crag') : code === 'Cfb' || code === 'Cfc' ? (v < 0.8 ? 'heather' : 'crag') : code.startsWith('Cs') || code === 'BSk' ? (v < 0.8 ? 'poppies' : 'crag') : code.startsWith('A') ? null : 'crag';
  if (within(lng, 112, 155) && lat < -10) return 'roos';
  if (h > 2600) return within(lng, 70, 105) ? 'yaks' : lng < -60 ? 'llamas' : null;
  if (lng < -30) return lat > 24 ? (within(lng, -112, -90) && lat < 56 ? 'bison' : cold || code.startsWith('C') ? 'deer' : null) : lat < -20 && lng < -60 ? 'llamas' : null;
  if (within(lng, -18, 52) && lat < 14) return grass ? 'elephants' : null;
  if (arid) return lat > 12 && within(lng, -16, 112) ? 'camels' : null;
  if (within(lng, 40, 122) && lat > 40 && (grass || cold)) return v < 0.4 ? 'horses' : 'sheep';
  if (within(lng, 68, 106) && within(lat, 6, 28)) return code.startsWith('A') && v < 0.2 ? 'elephants' : null;
  return cold ? 'deer' : lat > 30 && lng < 70 ? 'sheep' : null;
}
