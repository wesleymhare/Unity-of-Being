/** Plants and ground details for the special grounds of src/painted/grounds.ts, drawn like the rest of the scenery. */
import { INK, poly } from './brush.ts';
import { seeded } from './noise.ts';
import { crown, gradientFill, many, relief, shade, sprite, type G, type Stamp } from './stamps.ts';

const stroke = (g: G, colour: string, width: number, ...p: number[]): void => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const tuft = (seed: number, stems: string[], heads: string[]): Stamp => sprite(11, 8, 5.5, 7, (g) => { const r = seeded(seed); for (let i = 0; i < 9; i++) { const x = 1.6 + i * 0.95, top = 2 + r() * 2.4, lean = (r() - 0.5) * 1.4; stroke(g, stems[i % stems.length], 0.55, x, 7, x + lean, top); g.fillStyle = heads[i % heads.length]; g.beginPath(); g.ellipse(x + lean, top, 0.75, 1.15, 0, 0, 7); g.fill(); } });
const cracks = (seed: number, line: string, width: number, fill: string, w: number, h: number): Stamp => sprite(w, h, w / 2, h / 2, (g) => {
  const r = seeded(seed), n = 5 + Math.floor(r() * 2), ring = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28 + r() * 0.5; return [w / 2 + Math.cos(a) * w * (0.24 + r() * 0.1), h / 2 + Math.sin(a) * h * (0.24 + r() * 0.1)]; });
  g.beginPath(); for (const [x, y] of ring) g.lineTo(x, y); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = width; g.stroke();
  for (const [x, y] of ring) stroke(g, line, width * 0.9, x, y, w / 2 + (x - w / 2) * 1.75, h / 2 + (y - h / 2) * 1.75);
});
function mushroom(seed: number): Stamp {
  return sprite(16, 18, 8, 15.6, (g) => {
    const r = seeded(seed), [a, b, spots] = [['#d9604c', '#7c2a28', '#f6e8d4'], ['#8f74c4', '#48346e', '#d8ccf0'], ['#d99a4c', '#7e4e22', '#f4e2b8'], ['#5fa8a4', '#28585c', '#c8f0e4']][Math.floor(r() * 4)], h = 7 + r() * 3.6, w = 4.6 + r() * 1.8;
    shade(g, 9.4, 15.7, 5, 1.8, 0.5);
    poly(g, gradientFill(g, 6.4, 9.8, '#f2e6cc', '#9a8a72'), 6.6, 15.6, 7.2, 15.6 - h, 9, 15.6 - h, 9.6, 15.6);
    g.beginPath(); g.moveTo(8 - w, 16 - h); g.bezierCurveTo(8 - w, 10.4 - h, 8 + w, 10.4 - h, 8 + w, 16 - h); g.quadraticCurveTo(8, 17.6 - h, 8 - w, 16 - h); g.closePath(); g.fillStyle = gradientFill(g, 8 - w, 8 + w, a, b); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.45; g.stroke();
    g.fillStyle = spots; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(8 + (i - 2) * w * 0.36, 14.2 - h + Math.abs(i - 2) * 0.6 - r() * 0.8, 0.75, 0.55, 0, 0, 7); g.fill(); }
  });
}
function crystal(seed: number): Stamp {
  return sprite(16, 18, 8, 15.6, (g) => {
    const r = seeded(seed), [a, b] = [['#d8f0fa', '#5a86c4'], ['#ecd8fa', '#8a5cc0'], ['#d0f6e8', '#3f9c94']][Math.floor(r() * 3)];
    shade(g, 9.4, 15.6, 5, 1.7, 0.45);
    for (const [x, h, lean] of [[4.8, 5 + r() * 2.5, -1.8], [11.2, 5.4 + r() * 3, 1.7], [7.8, 9 + r() * 4, r() - 0.5]]) {
      poly(g, gradientFill(g, x - 1.8, x + 1.8, a, b), x - 1.3, 15.6, x - 1.7 + lean * 0.7, 15.6 - h * 0.8, x + lean, 15.6 - h, x + 1.7 + lean * 0.7, 15.6 - h * 0.74, x + 1.4, 15.6);
      stroke(g, 'rgba(255,255,255,.75)', 0.45, x - 0.5, 15, x - 0.5 + lean * 0.8, 15.6 - h * 0.86);
    }
  });
}
function deadTree(seed: number): Stamp {
  return sprite(16, 18, 8, 15.6, (g) => { const r = seeded(seed); shade(g, 9.2, 15.6, 4.4, 1.5, 0.45); const limb = (x: number, y: number, a: number, l: number, w: number): void => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; stroke(g, '#2e2628', w + 0.5, x, y, ex, ey); stroke(g, '#6a5a56', w, x, y, ex, ey); if (l > 1.8) for (const d of [-0.6, 0.55]) limb(ex, ey, a + d + (r() - 0.5) * 0.5, l * 0.62, w * 0.62); }; limb(8, 15.6, -Math.PI / 2 + (r() - 0.5) * 0.3, 5.2, 1.4); });
}
function glowTree(seed: number): Stamp {
  const t = crown(seed, ([['#1e5a5c', '#3f9c94', '#a4f0d4'], ['#34407e', '#6474c4', '#c4d0ff'], ['#5c3a7c', '#9a68bc', '#ecc4f4']] as [string, string, string][])[seed % 3], 4.2), w = t.img.width / 2, h = t.img.height / 2;
  return sprite(w + 4, h + 4, t.ax + 2, t.ay + 2, (g) => { const r = seeded(seed), glow = g.createRadialGradient(w / 2 + 2, h * 0.4 + 2, 0, w / 2 + 2, h * 0.4 + 2, w * 0.6); glow.addColorStop(0, 'rgba(170,255,226,.42)'); glow.addColorStop(1, 'rgba(170,255,226,0)'); g.fillStyle = glow; g.fillRect(0, 0, w + 4, h + 4); g.drawImage(t.img, 2, 2, w, h); g.fillStyle = '#fbffd8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w / 2 + 2 + (r() - 0.5) * w * 0.7, h * 0.4 + 2 + (r() - 0.5) * h * 0.6, 0.45, 0, 7); g.fill(); } });
}
function mangrove(seed: number): Stamp {
  const t = crown(seed, ['#24421f', '#4a7034', '#93a854'], 3.8), w = t.img.width / 2, h = t.img.height / 2;
  return sprite(w + 2, h + 5, t.ax + 1, h + 2, (g) => { const r = seeded(seed), cx = w / 2 + 1; g.fillStyle = 'rgba(110,156,150,.55)'; g.beginPath(); g.ellipse(cx, h + 2.4, w * 0.46, 1.7, 0, 0, 7); g.fill(); for (let i = 0; i < 6; i++) { const d = (i - 2.5) * 1.2; g.strokeStyle = '#5a4430'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(cx + d * 0.2, h - 3.5); g.quadraticCurveTo(cx + d, h - 2, cx + d * 1.15 + r() * 0.4, h + 2.6); g.stroke(); } g.drawImage(t.img, 1, -1, w, h); });
}
const hoodoo = (seed: number): Stamp => sprite(18, 18, 9, 15.6, (g) => { const r = seeded(seed); shade(g, 10.6, 15.8, 7, 2, 0.45); for (const [x, k] of [[4.4, 0.7], [13.6, 0.8], [9, 1.15]]) { const h = (6.4 + r() * 3.4) * k; for (let i = 0; i < 4; i++) { const w = (3.4 - i * 0.5) * k * (i % 2 ? 0.78 : 1), y = 15.6 - (i * h) / 4; poly(g, gradientFill(g, x - w / 2, x + w / 2, ['#d98a58', '#ecb682', '#c8704a', '#e0a070'][i], '#74392a'), x - w / 2, y, x - w * 0.46, y - h / 4, x + w * 0.46, y - h / 4, x + w / 2, y); } g.fillStyle = gradientFill(g, x - 2, x + 2, '#b87c5c', '#5c3428'); g.beginPath(); g.ellipse(x, 15.6 - h - 0.5, 1.9 * k, 1.05 * k, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.4; g.stroke(); } });
const pool = (seed: number): Stamp => sprite(17, 10, 8.5, 5.5, (g) => { const r = seeded(seed); g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; g.lineTo(8.5 + Math.cos(a) * (4.8 + r() * 2.2), 5.2 + Math.sin(a) * (2 + r() * 1.1)); } g.closePath(); g.fillStyle = '#6f9690'; g.fill(); g.strokeStyle = 'rgba(52,62,34,.75)'; g.lineWidth = 0.7; g.stroke(); stroke(g, 'rgba(206,228,214,.7)', 0.5, 6, 5, 10, 4.8); for (let i = 0; i < 6; i++) { const x = 3 + r() * 11; stroke(g, i % 2 ? '#5b6c2e' : '#8a9440', 0.55, x, 7.6, x + r() - 0.5, 4.2 - r() * 1.6); } });
const lavaCrack = (seed: number): Stamp => sprite(20, 11, 10, 6, (g) => { const r = seeded(seed), p: number[] = []; for (let i = 0; i < 6; i++) p.push(2 + i * 3.2, 5.5 + (r() - 0.5) * 5); for (const [c, w] of [['rgba(30,20,20,.8)', 3], ['#c8401e', 1.7], ['#ffb04a', 0.8]] as const) stroke(g, c, w, ...p); });
const toadstool = (seed: number): Stamp => sprite(10, 7, 5, 6, (g) => { const r = seeded(seed), c = ['#d9604c', '#8f74c4', '#d99a4c', '#e2c46a'][seed % 4]; for (let i = 0; i < 3; i++) { const x = 2 + i * 2.8, h = 1.8 + r() * 1.6; stroke(g, '#efe4cc', 0.8, x, 6, x, 6 - h); g.fillStyle = c; g.beginPath(); g.ellipse(x, 6 - h, 1.35, 1, 0, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.3; g.stroke(); } });
const shard = (seed: number): Stamp => sprite(10, 8, 5, 7, (g) => { const r = seeded(seed), c = ['#cfeafa', '#e2ccfa', '#c4f4e2'][seed % 3]; for (let i = 0; i < 3; i++) { const x = 2 + i * 2.8, h = 2.4 + r() * 2.4; poly(g, c, x - 0.8, 7, x + (i - 1) * 0.9, 7 - h, x + 0.8, 7); } });
const fern = (seed: number): Stamp => sprite(9, 7, 4.5, 6, (g) => { const r = seeded(seed); for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.12 + (i / 6) * 0.76); g.strokeStyle = i % 2 ? '#4a6a2c' : '#7f9c48'; g.lineWidth = 0.75; g.beginPath(); g.moveTo(4.5, 6); g.quadraticCurveTo(4.5 + Math.cos(a) * 2, 6 + Math.sin(a) * 3.4, 4.5 + Math.cos(a) * (3 + r()), 6 + Math.sin(a) * 2.6); g.stroke(); } });
const moss = (seed: number): Stamp => sprite(13, 8, 6.5, 5, (g) => { const r = seeded(seed); for (let i = 0; i < 6; i++) { g.fillStyle = ['rgba(132,150,58,.85)', 'rgba(168,178,78,.8)', 'rgba(96,116,48,.85)'][i % 3]; g.beginPath(); g.ellipse(2.5 + r() * 8, 2.5 + r() * 3.4, 1.4 + r() * 1.4, 0.9 + r() * 0.5, 0, 0, 7); g.fill(); } });
const bones = (seed: number): Stamp => sprite(18, 11, 9, 8.5, (g) => { const r = seeded(seed); g.strokeStyle = '#e8dfc8'; g.lineWidth = 0.9; stroke(g, '#e8dfc8', 1, 3, 8.4, 14, 8); for (let i = 0; i < 5; i++) { const x = 5 + i * 1.9; g.strokeStyle = '#e8dfc8'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, 8.3); g.quadraticCurveTo(x - 1.4, 5, x + 0.6, 3.4 + r()); g.stroke(); } g.fillStyle = '#f2ead6'; g.beginPath(); g.ellipse(15, 7.2, 1.9, 1.5, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.35; g.stroke(); g.fillStyle = '#33241a'; g.fillRect(15.2, 6.6, 0.8, 0.8); });
const bigDune = (seed: number): Stamp => { const r = seeded(seed), w = 34 + r() * 18; return relief(seed, { lit: [252, 220, 152], mid: [218, 170, 104], dark: [150, 104, 64], foot: [234, 194, 126], snow: 2 }, w, w * 0.2, 1, 1 + Math.floor(r() * 2), 0.08); };

/** What can be drawn, each made when first needed (see `lazy` in variety.ts). */
export const WILD = {
  mushroom: () => many(8, 60011, mushroom), crystal: () => many(8, 60913, crystal), deadTree: () => many(6, 61519, deadTree), glowTree: () => many(9, 62011, glowTree), mangrove: () => many(6, 63029, mangrove),
  bogTree: () => many(6, 63607, (s) => crown(s, ['#3a4224', '#6a7038', '#a4a058'], 2.9)), hoodoo: () => many(6, 64007, hoodoo), pool: () => many(6, 64609, pool), lavaCrack: () => many(5, 65003, lavaCrack), toadstool: () => many(8, 65521, toadstool),
  shard: () => many(6, 66103, shard), fern: () => many(5, 66601, fern), moss: () => many(6, 67003, moss), bones: () => many(3, 67511, bones), bigDune: () => many(5, 68023, bigDune),
  saltCrack: () => many(6, 68501, (s) => cracks(s, 'rgba(176,164,146,.6)', 0.5, 'rgba(255,255,255,.22)', 20, 12)), crevasse: () => many(5, 69001, (s) => cracks(s, 'rgba(104,152,188,.65)', 0.7, 'rgba(210,236,246,.3)', 22, 12)),
  heather: () => many(6, 69503, (s) => tuft(s, ['#6a6440', '#847a4c'], ['#a86a98', '#c08cb0', '#8a5880'])), lavender: () => many(6, 70001, (s) => tuft(s, ['#76844e', '#8c9860'], ['#8a70c0', '#a68ad4', '#7058a4'])),
};
