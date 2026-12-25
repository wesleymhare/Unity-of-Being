// Mockup of Biomes' relief style with both layers in one picture (owner, 25 Dec 2026: "biomes releif would be cool if we could
// somehow integrate the koppen x ecoregions visually"): the soil's colour is the Köppen class, what grows on it is the
// ecoregion. Real climate, ecoregions, heights and rivers. Not used by the site.
// Run: VIEW=west,east,north node data/biomes-mockup.mjs <out.png>     (CANVAS_DIR as in street-picture.mjs)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas, loadImage, GlobalFonts, Path2D, ImageData } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const root = join(import.meta.dirname, '..'), json = (f) => JSON.parse(readFileSync(join(root, 'public/data', f), 'utf8')), buf = (f) => { const b = readFileSync(join(root, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
globalThis.OffscreenCanvas = function (w, h) { return createCanvas(w, h); };
globalThis.document = { createElement: () => createCanvas(8, 8) };
Object.assign(globalThis, { Path2D, ImageData, createImageBitmap: (blob) => blob.arrayBuffer().then((b) => loadImage(Buffer.from(b))), fetch: async (path) => new Response(readFileSync(join(root, 'public', path))) });
GlobalFonts.registerFromPath(join(root, 'public/fonts/im-fell-english-italic.woff2'), 'Fell'); GlobalFonts.registerFromPath(join(root, 'public/fonts/cinzel.woff2'), 'Cinzel'); GlobalFonts.registerFromPath(join(root, 'public/fonts/im-fell-english.woff2'), 'FellR');
const { mercX, mercY, loadAtlas } = await import('../src/painted/geography.ts'), { CLASSES } = await import('../src/biomes.ts');
const [WEST, EAST, NORTH] = (process.env.VIEW ?? '66,99,37').split(',').map(Number), W = 1700, H = 1700, SIDE = 560, N = W * H;
const world = (W * 360) / (EAST - WEST), left = mercX(WEST) * world, top = mercY(NORTH) * world, X = (l) => mercX(l) * world - left, Y = (l) => mercY(l) * world - top;
const unY = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + top)) / world))) * 180) / Math.PI;
const grid = (b, wide) => { const v = new DataView(b), out = new Uint16Array(4320 * 2160), n = wide ? 4 : 3; for (let i = 4, at = 0; i + n <= b.byteLength && at < out.length; i += n) { const run = v.getUint16(i + n - 2, true); out.fill(wide ? v.getUint16(i, true) : v.getUint8(i), at, at + run); at += run; } return out; };
const kop = grid(buf('koppen.bin'), false), eco = grid(buf('ecoregions.bin'), true), info = json('ecoregions.json');
let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v)), hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), h = (a, b) => hash(a * 57 + b * 131.7); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const lats = Float64Array.from({ length: H + 80 }, (_, y) => unY(y - 40));
/** The two grids at a pixel, their square cells softened by a little wandering. */
const cell = (x, y) => { const q = x + (noise(x / 9, y / 9) - 0.5) * 9 + (noise(x / 3, y / 3) - 0.5) * 3, r = y + (noise(x / 9 + 50, y / 9) - 0.5) * 9 + (noise(x / 3 + 50, y / 3) - 0.5) * 3, lng = WEST + (q / W) * (EAST - WEST), lat = lats[Math.max(0, Math.min(H + 79, Math.round(r) + 40))]; return Math.max(0, Math.min(2159, Math.floor((90 - lat) * 12))) * 4320 + Math.floor((lng + 180) * 12); };
const atlas = await loadAtlas('/'), geo = atlas.at(1000), elev = new Float32Array(N), K = new Uint8Array(N), E = new Uint16Array(N), land = createCanvas(W, H), lg = land.getContext('2d');
for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0; elev[i] = geo.height((x + 0.5 + left) / world, (y + 0.5 + top) / world); const c = cell(x, y); K[i] = kop[c]; E[i] = eco[c]; }
const cutRing = (r) => r.map(([a, b]) => [X(a), Y(Math.max(-60, Math.min(80, b)))]), path = (rings) => { const p = new Path2D(); for (const r of rings) { r.forEach(([u, v], i) => (i ? p.lineTo(u, v) : p.moveTo(u, v))); p.closePath(); } return p; };
lg.fillStyle = '#fff';
for (const poly of json('land.geojson').features[0].geometry.coordinates) { const off = Math.min(...poly[0].map((q) => q[0])) < -180 ? 360 : 0, r = poly.map((k) => cutRing(k.map(([a, b]) => [a + off, b]))); const xs = r[0].map((q) => q[0]), ys = r[0].map((q) => q[1]); if (xs.reduce((a, b) => Math.min(a, b)) > W || xs.reduce((a, b) => Math.max(a, b)) < 0 || ys.reduce((a, b) => Math.min(a, b)) > H || ys.reduce((a, b) => Math.max(a, b)) < 0) continue; lg.fill(path(r), 'evenodd'); }
const dry = lg.getImageData(0, 0, W, H).data, isLand = (i) => dry[i * 4 + 3] > 127;
// Coast cells the grids leave empty take their neighbour's class.
for (let pass = 0; pass < 14; pass++) for (let i = W; i < N - W; i++) if (isLand(i)) { if (!K[i]) K[i] = K[i - 1] || K[i + 1] || K[i - W] || K[i + W]; if (!E[i]) E[i] = E[i - 1] || E[i + 1] || E[i - W] || E[i + W]; }
const soft = (a, r) => { const t = new Float32Array(N), o = new Float32Array(N); for (let y = 0; y < H; y++) { let s = 0; for (let x = -r; x < W; x++) { if (x + r < W) s += a[y * W + x + r]; if (x - r - 1 >= 0) s -= a[y * W + x - r - 1]; if (x >= 0) t[y * W + x] = s / (2 * r + 1); } } for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += t[(y + r) * W + x]; if (y - r - 1 >= 0) s -= t[(y - r - 1) * W + x]; if (y >= 0) o[y * W + x] = s / (2 * r + 1); } } return o; };
const wide = soft(elev, 5), shore = soft(Float32Array.from({ length: N }, (_, i) => (isLand(i) ? 1 : 0)), 16);
const lightAt = (i) => { const d = (a, k) => a[i + k] - a[i - k] + a[i + k * W] - a[i - k * W]; return i > 6 * W && i < N - 6 * W ? Math.max(-1, Math.min(1, -(d(elev, 1) / 420 + d(wide, 5) / 1500) * -1)) * -1 : 0; };
// ---- Soil: natural earth dyed with the climate's own colour ----
const c = createCanvas(W + SIDE, H), g = c.getContext('2d'), im = g.createImageData(W, H), EARTH = [186, 164, 122];
const soil = (k, i = 0, e = 0) => { let q = mix(hex(CLASSES[k]?.colour ?? '#a8a078'), EARTH, 0.4); q = mix(q, [70, 78, 66], 0.1); return mix(q, hash(e * 3.3) > 0.5 ? [255, 244, 214] : [60, 62, 44], hash(e * 7.7) * 0.13); };
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0; let q;
  if (!isLand(i)) { q = mix([31, 74, 96], [120, 176, 178], Math.min(1, shore[i] * 1.7)); q = q.map((v) => v + (noise(x / 26, y / 8) - 0.5) * 9); }
  else {
    const k = K[i], l = -lightAt(i); q = soil(k, i, E[i]); q = mix(q, [240, 243, 245], clamp((elev[i] - 4300) / 1100) * 0.88);
    q = l > 0 ? mix(q, [255, 250, 232], l * 0.5) : mix(q, [26, 24, 38], -l * 0.62); const n = (noise(x / 2.3, y / 2.3) - 0.5) * 15 + (noise(x / 40, y / 40) - 0.5) * 14; q = q.map((v) => v + n);
    // A groove where one ecoregion ends; a lit step where the climate changes.
    if (x && y && x < W - 1 && y < H - 1) { if (K[i] !== K[i - 1] || K[i] !== K[i - W]) q = mix(q, [255, 252, 238], 0.5); else if (E[i] !== E[i - 1] || E[i] !== E[i - W] || E[i] !== E[i + 1]) q = mix(q, [52, 40, 26], 0.62); }
    if (shore[i] < 0.52) q = mix(q, [246, 232, 190], 0.45);
  }
  im.data.set([...q, 255], i * 4);
}
g.putImageData(im, 0, 0);
g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.lineCap = g.lineJoin = 'round';
for (const f of json('rivers.geojson').features) { if (!f.geometry) continue; for (const l of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) { if (!l.some(([a, b]) => a > WEST && a < EAST && b < NORTH && b > 4)) continue; const p = new Path2D(); l.forEach(([a, b], i) => (i ? p.lineTo(X(a), Y(b)) : p.moveTo(X(a), Y(b)))); g.lineWidth = 4.4; g.strokeStyle = 'rgba(240,228,190,.55)'; g.stroke(p); g.lineWidth = 2.6; g.strokeStyle = '#3f86a0'; g.stroke(p); } }
// ---- Cover: what grows there, tinted for each ecoregion ----
const shade = (q, t, to = [20, 26, 18]) => `rgb(${mix(q, to, t).map(Math.round)})`;
const COVER = [ // [kinds, spacing, colour]
  [['jungle'], 13, [38, 104, 52]], [['round', 'round', 'bare'], 17, [116, 136, 58]], [['tuft', 'tuft', 'tuft', 'acacia'], 18, [156, 150, 66]], [['tuft'], 15, [170, 164, 84]], [['reed', 'reed', 'palm'], 17, [88, 138, 84]],
  [['tuft', 'stone'], 17, [142, 138, 92]], [['bush', 'cypress'], 16, [98, 112, 56]], [['scrub', 'scrub', 'dune'], 24, [140, 118, 70]], [['mangrove'], 12, [44, 108, 84]], [['stone', 'tuft'], 22, [136, 140, 122]],
  [['round'], 14, [78, 124, 58]], [['pine'], 14, [66, 104, 60]], [['pine'], 13, [48, 92, 66]], [['pine'], 12, [44, 82, 66]], [['stone'], 34, [200, 206, 212]]];
function plant(k, x, y, s, q) {
  g.save(); g.translate(x, y); g.scale(s, s); const dark = shade(q, 0.45), mid = shade(q, 0), lit = shade(q, 0.34, [250, 246, 196]);
  const blob = (a, b, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }, shadow = (r) => { g.fillStyle = 'rgba(20,24,22,.34)'; g.beginPath(); g.ellipse(r * 0.55, 0.6, r * 1.15, r * 0.42, 0.2, 0, 7); g.fill(); }, line = (w, col, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); };
  if (k === 'jungle') { shadow(7); blob(-3, -4, 4.6, dark); blob(3.4, -4, 4.8, dark); blob(0, -8, 5, mid); blob(-3.6, -5.8, 3.2, mid); blob(-1.4, -9.6, 2.4, lit); }
  else if (k === 'round') { shadow(5); line(1.6, '#4a3826', [0, 0], [0, -4]); blob(0, -7, 5, dark); blob(-0.8, -8, 4, mid); blob(-1.9, -9.4, 1.9, lit); }
  else if (k === 'bare') { shadow(4); line(1.5, '#6a5236', [0, 0], [0, -6]); line(1, '#6a5236', [-3, -9], [0, -5], [3, -10]); blob(-2, -9, 2.2, lit); }
  else if (k === 'acacia') { shadow(6); line(1.4, '#4e3a24', [0, 0], [0, -6]); line(1.1, '#4e3a24', [-3.500, -8], [0, -5], [3.5, -8]); g.fillStyle = dark; g.beginPath(); g.ellipse(0, -8.6, 7.4, 2.7, 0, 0, 7); g.fill(); g.fillStyle = mid; g.beginPath(); g.ellipse(-0.6, -9.5, 6, 1.7, 0, 0, 7); g.fill(); }
  else if (k === 'tuft') for (const [a, b] of [[-3, -4], [-1, -6], [1, -5.4], [3, -3.6]]) line(1.1, a < 0 ? lit : dark, [a * 0.3, 0], [a, b]);
  else if (k === 'reed') { for (const [a, b] of [[-2.6, -7], [0, -9], [2.6, -7.500]]) { line(1, dark, [a * 0.6, 0], [a, b]); line(2, '#8a6236', [a, b], [a, b + 2.2]); } }
  else if (k === 'palm') { shadow(4); line(1.4, '#6a4e30', [0, 0], [1, -8]); for (const a of [-5, -3, 3, 5]) line(1.500, a < 0 ? mid : dark, [1, -8], [1 + a, -8.6 + Math.abs(a) * 0.5]); }
  else if (k === 'bush') { shadow(4); blob(-2, -2.4, 2.8, dark); blob(2, -2.6, 3, mid); blob(1, -3.8, 1.4, lit); }
  else if (k === 'cypress') { shadow(3); g.fillStyle = dark; g.beginPath(); g.ellipse(0, -6, 2.3, 6, 0, 0, 7); g.fill(); }
  else if (k === 'scrub') { blob(0, -1.4, 2, dark); blob(-0.8, -2, 1.3, mid); }
  else if (k === 'dune') { g.fillStyle = 'rgba(255,240,200,.5)'; g.beginPath(); g.moveTo(-8, 1); g.quadraticCurveTo(-1, -6, 8, 1); g.quadraticCurveTo(0, -2, -8, 1); g.fill(); line(0.9, 'rgba(90,50,30,.5)', [0.500, -2.7], [4, -1.4], [8, 1]); }
  else if (k === 'mangrove') { line(1, '#4a3826', [-3, 1], [0, -4], [3, 1]); line(1, '#4a3826', [0, 1], [0, -4]); blob(-2.4, -6, 3.3, dark); blob(2.2, -6.2, 3.3, mid); blob(0, -7.8, 2.6, mid); }
  else if (k === 'pine') { shadow(4); for (const [w, h, col] of [[5, -1.500, dark], [4.2, -5, mid], [3, -8.6, mid]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-w, h); g.lineTo(0, h - 6); g.lineTo(w, h); g.fill(); } }
  else if (k === 'stone') { g.fillStyle = 'rgba(40,40,50,.4)'; g.beginPath(); g.ellipse(1.5, 0.6, 3.6, 1.4, 0, 0, 7); g.fill(); g.fillStyle = '#a9a69e'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-1, -3.4); g.lineTo(2, -2.6); g.lineTo(3.2, 0.4); g.fill(); }
  g.restore();
}
const tint = (e) => { const b = COVER[info.eco[e - 1]?.[1] ?? 9][2]; return mix(mix(b, [214, 190, 70], hash(e * 1.7) * 0.26), [20, 84, 92], hash(e * 5.1) * 0.24); };
for (let y = 6; y < H; y += 5) for (let x = (y / 5) % 2 ? 0 : 5; x < W; x += 10) {
  const u = x + (rnd() - 0.5) * 9, v = y + (rnd() - 0.5) * 5, i = Math.max(0, Math.min(H - 1, Math.round(v))) * W + Math.max(0, Math.min(W - 1, Math.round(u))), e = E[i]; if (!e || !isLand(i) || shore[i] < 0.5) continue;
  const [kinds, gap] = COVER[info.eco[e - 1][1]]; if (rnd() > (50 / (gap * gap)) * 1.15 || elev[i] > 5000 || (elev[i] > 4100 && rnd() < 0.7)) continue;
  if (E[Math.min(N - 1, i + 7)] !== e || E[Math.max(0, i - 7)] !== e || E[Math.max(0, i - 6 * W)] !== e) continue; // keep the groove open
  plant(kinds[(rnd() * kinds.length) | 0], u, v, 0.92 + rnd() * 0.3, tint(e));
}
// ---- Names: ecoregions bent over their ground ----
const sums = new Map(); for (let i = 0; i < N; i += 7) if (E[i] && isLand(i)) { const s = sums.get(E[i]) ?? sums.set(E[i], { n: 0, x: 0, y: 0 }).get(E[i]); s.n++; s.x += i % W; s.y += (i / W) | 0; }
const boxes = []; g.textAlign = 'center'; g.textBaseline = 'middle';
for (const [e, s] of [...sums].sort((a, b) => b[1].n - a[1].n).slice(0, 30)) {
  const x = s.x / s.n, y = s.y / s.n, size = Math.max(17, Math.min(29, Math.sqrt(s.n) / 4.6)), words = info.eco[e - 1][0].split(' '), rows = []; for (const w of words) { const l = rows[rows.length - 1]; if (l && (l + ' ' + w).length < 19) rows[rows.length - 1] = `${l} ${w}`; else rows.push(w); }
  g.font = `italic ${size}px Fell`; const w = Math.max(...rows.map((r) => g.measureText(r).width)), h = rows.length * size, b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; if (s.n < 1100 || b[0] < 8 || b[2] > W - 8 || b[1] < 8 || b[3] > H - 8 || boxes.some((o) => b[0] < o[2] + 6 && b[2] > o[0] - 6 && b[1] < o[3] + 6 && b[3] > o[1] - 6)) continue; boxes.push(b);
  rows.forEach((r, i) => { const v = y + (i - (rows.length - 1) / 2) * size; g.lineWidth = 6; g.strokeStyle = 'rgba(250,243,220,.86)'; g.strokeText(r, x, v); g.fillStyle = '#2c2016'; g.fillText(r, x, v); });
}
g.restore();
// ---- The key reads both ways ----
g.fillStyle = '#f0e7cf'; g.fillRect(W, 0, SIDE, H); g.fillStyle = '#2c2016'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = '600 40px Cinzel'; g.fillText('Climate and life', W + 36, 74);
g.font = 'italic 25px Fell'; ['The soil’s colour is the climate.', 'What grows on it is the ecoregion.'].forEach((t, i) => g.fillText(t, W + 36, 116 + i * 31));
const seen = new Map(); for (let i = 0; i < N; i += 5) if (isLand(i) && K[i] && E[i]) { const m = seen.get(K[i]) ?? seen.set(K[i], new Map()).get(K[i]); m.set(E[i], (m.get(E[i]) ?? 0) + 1); }
const total = (m) => [...m.values()].reduce((a, b) => a + b, 0); let y = 178;
for (const [k, m] of [...seen].sort((a, b) => total(b[1]) - total(a[1])).slice(0, 11)) {
  const q = soil(k); g.save(); g.beginPath(); g.roundRect(W + 36, y, SIDE - 72, 74, 9); g.clip(); g.fillStyle = `rgb(${q.map(Math.round)})`; g.fillRect(W + 36, y, SIDE, 74); const top3 = [...m].sort((a, b) => b[1] - a[1]).slice(0, 3);
  top3.forEach(([e], j) => { const x0 = W + 36 + j * 163; if (j) { g.fillStyle = 'rgba(52,40,26,.7)'; g.fillRect(x0 - 1, y, 2.500, 74); } const kinds = COVER[info.eco[e - 1][1]][0]; for (let t = 0; t < 7; t++) plant(kinds[t % kinds.length], x0 + 18 + ((t * 47) % 128), y + 28 + ((t * 29) % 42), 1.35, tint(e)); }); g.restore();
  g.fillStyle = '#2c2016'; g.font = '27px FellR'; g.fillText(CLASSES[k].code, W + 36, y + 99); g.font = 'italic 23px Fell'; g.fillText(CLASSES[k].name, W + 92, y + 99); y += 124;
}
g.font = 'italic 21px Fell'; g.fillStyle = '#5d4c38'; ['Each strip: that climate’s soil with its three', 'largest ecoregions here. Pale line: climate changes.', 'Dark groove: ecoregion changes.'].forEach((t, i) => g.fillText(t, W + 36, y + 24 + i * 27));
writeFileSync(process.argv[2], c.toBuffer('image/jpeg', 90));
