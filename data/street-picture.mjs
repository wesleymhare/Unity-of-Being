// A picture of Street mode without a browser: the app's own models, ground and town, drawn by a small software
// renderer with the same camera, sun and painted surfaces as src/street/view.ts. For judging the look (docs/STREET.md).
// Run: node data/street-picture.mjs <out.png> [site] [x] [y] [distance] [turn] | node data/street-picture.mjs <out.png> models <name...>
// A site can also be `corner` (set by hand) or `hand` (a house built piece by piece). HOUR sets the time, SEASON=Autumn the time of year, STYLE=east the pack's look,
// PEDS=0 leaves the peds out, CUT=0 cuts the hand-built roof and walls away.
// CUTOUT=1 leaves out ground and sky, so the things stand on nothing (for item pictures).
// Needs @napi-rs/canvas; set CANVAS_DIR to a node_modules folder that has it.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODELS, model } from '../src/street/models.ts';
import { CHUNK, paintGround } from '../src/street/ground.ts';
import { SIZE, Town, standing } from '../src/street/town.ts';
import { smooth } from '../src/painted/noise.ts';
import { CUT, GLOW, GRAIN, GRIT, PANES, SIZES, TURF, surfaces } from '../src/street/surface.ts';
import { LOOK as BASE, daylight } from '../src/street/look.ts';
import { Crowd, looksFor } from '../src/street/crowd.ts';
import { Traffic } from '../src/street/traffic.ts';
import { LAMPS } from '../src/street/moving.ts';
import { ALL } from '../src/street/made.ts';
import { Peds } from '../src/street/peds.ts';
import { demo } from './street-demo.mjs';

const hour = Number(process.env.HOUR ?? 15), LOOK = { ...BASE, ...daylight(hour, process.env.SEASON) }, style = process.env.STYLE ?? '';
const { createCanvas, loadImage } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const [out, site = 'temperate', ...rest] = process.argv.slice(2);
/** A corner of a town, set by hand. */
function corner() {
  const t = new Town('temperate', 7), at = (x, y) => ({ x, y }), run = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(at(x, y)); return out; };
  t.free = true; t.use('road', run(20, 34, 31, 34)); t.use('road', run(25, 28, 25, 39)); t.use('water', [...run(20, 38, 22, 39), ...run(20, 37, 21, 37)]); t.use('sand', [at(23, 38), at(23, 39), at(22, 37), at(20, 36), at(21, 36)]);
  for (const [id, x, y] of [['plaza', 26, 35], ['truck', 28, 35], ['court', 29, 35], ['playground', 28, 36], ['garden', 29, 36], ['bed', 24, 35], ['leaf', 23, 36], ['leaf', 24, 37], ['blossom', 24, 36], ['pine', 22, 36], ['bush', 24, 38], ['birch', 23, 35], ['leaf', 26, 37], ['blossom', 27, 37], ['pine', 28, 37], ['leaf', 29, 37], ['leaf', 20, 35], ['blossom', 21, 35], ['bench', 0, 0], ['church', 21, 32], ['leaf', 22, 30], ['pine', 21, 30], ['leaf', 30, 36], ['birch', 30, 35], ['statue', 22, 35]]) if (id !== 'bench') t.use(id, [at(x, y)]);
  const grow = (item, model, x, y, size = 1) => { for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) t.trees.delete((y + dy) * SIZE + x + dx); const id = 5000 + t.buildings.size, b = { id, item, model, x, y, size, turn: t.facing(x, y, size), left: 0 }; t.buildings.set(id, b); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) t.cover[(y + dy) * SIZE + x + dx] = id; };
  for (const [i, m, x, y] of [['shops', 'shop0', 24, 33], ['shops', 'shop1', 23, 33], ['rows', 'row0', 24, 32], ['rows', 'row1', 24, 31], ['shops', 'shop3', 26, 33], ['flats', 'flats0', 27, 33], ['shops', 'shop2', 28, 33], ['flats', 'flats1', 26, 32], ['rows', 'row2', 26, 31], ['houses', 'house0', 29, 33], ['houses', 'house4', 30, 33], ['houses', 'house2', 27, 32], ['houses', 'house3', 24, 30], ['houses', 'house6', 26, 30], ['houses', 'house1', 28, 32], ['houses', 'house7', 29, 32], ['flats', 'flats2', 23, 32], ['houses', 'house5', 24, 29], ['houses', 'house3', 26, 29], ['houses', 'house2', 30, 32], ['houses', 'house4', 23, 31]]) grow(i, m, x, y);
  return t;
}
const ROW = Number(process.env.ROW ?? 5), GAP = Number(process.env.GAP ?? 2.1);
const only = site === 'models' ? rest : null, S = 2, W = 1280 * S, H = 720 * S;
const [cx, cz, distance, turn] = only ? (process.env.AT?.split(",").map(Number) ?? [5, 3, 13, 0.6]) : site === 'corner' || site === 'hand' ? [Number(rest[0] ?? 26.1), Number(rest[1] ?? 34), Number(rest[2] ?? 10.6), Number(rest[3] ?? 0.62)] : [Number(rest[0] ?? 27), Number(rest[1] ?? 32), Number(rest[2] ?? 26), Number(rest[3] ?? 0.6)];
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
const hex = (c) => [1, 3, 5].map((i) => lin(parseInt(c.slice(i, i + 2), 16) / 255));
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (from, to) => { const f = unit(to.map((v, i) => v - from[i])), r = unit(cross(f, [0, 1, 0])); return { from, f, r, u: cross(r, f) }; };
// The painted surfaces, each with its smaller copies.
const levels = (() => { let n = GRAIN, data = Float32Array.from(surfaces(), (v) => v / 255); const count = data.length / n / n / 4, out = [{ n, data }]; while (n > 1) { const m = n / 2, next = new Float32Array(count * m * m * 4); for (let l = 0; l < count; l++) for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) { let s = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += data[((l * n + y * 2 + b) * n + x * 2 + a) * 4 + k]; next[((l * m + y) * m + x) * 4 + k] = s / 4; } out.push({ n: m, data: next }); n = m; data = next; } return out; })();
const paintAt = (u, v, layer, lod) => {
  const { n, data } = levels[Math.max(0, Math.min(levels.length - 1, Math.round(lod)))], x = (u - Math.floor(u)) * n - 0.5, y = (v - Math.floor(v)) * n - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), a = x - x0, b = y - y0, o = [0, 0, 0, 0];
  for (const [i, j, w] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const at = ((layer * n + ((y0 + j + n) % n)) * n + ((x0 + i + n) % n)) * 4; for (let k = 0; k < 4; k++) o[k] += data[at + k] * w; }
  return o;
};
const target = [cx, 0, cz], eye = [cx + Math.sin(turn) * Math.cos(LOOK.pitch) * distance, Math.sin(LOOK.pitch) * distance, cz + Math.cos(turn) * Math.cos(LOOK.pitch) * distance];
const cam = frame(eye, target), focal = H / 2 / Math.tan((LOOK.fov * Math.PI) / 360);
const project = (p) => { const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], z = dot(d, cam.f); return [W / 2 + (dot(d, cam.r) / z) * focal, H / 2 - (dot(d, cam.u) / z) * focal, 1 / z]; };
const sun = unit(LOOK.sun), light = frame(sun.map((v, i) => target[i] + v * 60), target), SM = 3000, reach = distance * 0.75;
const lit = (p) => { const d = [p[0] - light.from[0], p[1] - light.from[1], p[2] - light.from[2]]; return [SM / 2 + (dot(d, light.r) / reach) * (SM / 2), SM / 2 - (dot(d, light.u) / reach) * (SM / 2), -dot(d, light.f)]; };

function fill(w, h, depth, a, b, c, each) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (!area) return;
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5, u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area, v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area, q = 1 - u - v;
    if (u < 0 || v < 0 || q < 0) continue;
    const z = u * a[2] + v * b[2] + q * c[2], at = y * w + x;
    if (z > depth[at] && each?.(at, u, v, q, z) !== false) depth[at] = z;
  }
}
const town = only ? new Town() : site === 'corner' ? corner() : site === 'hand' ? demo(style) : Town.sample(site, 4, style);
if (process.env.SEASON) town.day = ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(process.env.SEASON) * 30 + 2; else town.civic.seasons = false;
const things = only ? only.map((m, i) => ({ model: m, x: 1 + (i % ROW) * GAP, z: 1 + Math.floor(i / ROW) * GAP * 1.05, turn: Number(process.env.FACE ?? 0), scale: 1 })) : standing(town, process.env.CUT ? { storey: Number(process.env.CUT), low: true, roofs: false } : ALL);
const inView = (t) => { const p = project([t.x, 0, t.z]); return p[2] > 0 && p[0] > -1500 && p[0] < W + 1500 && p[1] > -1200 && p[1] < H + 2500; }, near = things.filter(inView);
const tris = [];
const stand = (t) => {
  const s = model(t.model), c = Math.cos(t.turn), q = Math.sin(t.turn), go = (a, i) => [a[i] * c + a[i + 2] * q, a[i + 1], a[i + 2] * c - a[i] * q];
  for (let i = 0; i < s.position.length; i += 9) {
    const p = [0, 3, 6].map((k) => { const v = go(s.position, i + k); return [v[0] * t.scale + t.x, v[1] * t.scale + (t.y ?? 0), v[2] * t.scale + t.z]; });
    tris.push({ p, n: [0, 3, 6].map((k) => go(s.normal, i + k)), v: [0, 3, 6].map((k) => [s.colour[i + k], s.colour[i + k + 1], s.colour[i + k + 2]].map(lin)), q: [0, 3, 6].map((k) => [s.tex[i + k], s.tex[i + k + 1]]), layer: Math.floor(s.tex[i + 2] + 0.5), chance: (s.tex[i + 2] - Math.floor(s.tex[i + 2] + 0.5)) * 2.5, leaf: s.tex[i + 2] >= CUT });
  }
};
near.forEach(stand);
// The peds, a while after the hour struck, each wearing a picture from the pack.
let clothes = null;
if (!only && process.env.PEDS !== '0') {
  const D = 'public/data/street/peds', b = readFileSync(`${D}.bin`), peds = new Peds(JSON.parse(readFileSync(`${D}.json`, 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), crowd = new Crowd(town, peds.pack.peds, Number(process.env.PEDS ?? 90));
  if (process.env.LOOKS) crowd.size = () => Number(process.env.LOOKS);
  const traffic = new Traffic(town, looksFor(peds.pack.peds, town.style).filter((l) => !peds.pack.peds[l].rolls));
  for (let i = 0; i < 1500; i++) { crowd.step(0.05, hour); traffic.step(0.05, hour, crowd.figures()); }
  for (const m of [...traffic.movers(), ...crowd.dogs()].filter(inView)) stand({ ...m, scale: Math.max(0.01, m.scale) });
  const im = await loadImage(`${D}.webp`), c = createCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); clothes = { w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data };
  for (const f of [...crowd.figures(), ...traffic.figures()]) {
    const s = peds.shape(f.look, f.pose), c = Math.cos(f.turn), q = Math.sin(f.turn), at = (i) => [s.position[i * 3] * c + s.position[i * 3 + 2] * q + f.x, s.position[i * 3 + 1] + 0.004 + f.y, s.position[i * 3 + 2] * c - s.position[i * 3] * q + f.z], n = (i) => [s.normal[i * 3] * c + s.normal[i * 3 + 2] * q, s.normal[i * 3 + 1], s.normal[i * 3 + 2] * c - s.normal[i * 3] * q];
    const seen = project(at(0)); if (seen[2] <= 0 || seen[0] < -100 || seen[0] > W + 100 || seen[1] < -100 || seen[1] > H + 200) continue;
    for (let i = 0; i < s.index.length; i += 3) { const k = [...s.index.subarray(i, i + 3)]; tris.push({ p: k.map(at), n: k.map(n), q: k.map((j) => [s.uv[j * 2], s.uv[j * 2 + 1]]), worn: true }); }
  }
}
const shadow = new Float32Array(SM * SM).fill(-Infinity);
const on = (t, u, v, q) => [0, 1].map((i) => t.q[0][i] * u + t.q[1][i] * v + t.q[2][i] * q);
for (const t of tris) if (!t.worn || distance < 12) fill(SM, SM, shadow, ...t.p.map((p) => { const l = lit(p); if (t.layer === CUT) l[2] -= LOOK.leafShade; return l; }), t.leaf ? (_, u, v, q) => paintAt(...on(t, u, v, q), t.layer, 2)[3] > 0.42 : undefined);
const sky = hex(LOOK.sky), earth = hex(LOOK.earth), sunny = hex(LOOK.sunColour);
const shadeAt = (n, p, colour) => {
  const l = lit([p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02]); let open = 0;
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const x = Math.floor(l[0] + dx), y = Math.floor(l[1] + dy); if (x < 0 || y < 0 || x >= SM || y >= SM || shadow[y * SM + x] < l[2] + 0.012) open += 0.2; }
  const k = Math.max(0, dot(n, sun)) * open * LOOK.sunPower, up = n[1] * 0.5 + 0.5;
  return colour.map((v, i) => (v * (sunny[i] * k + (earth[i] * (1 - up) + sky[i] * up) * LOOK.skyPower)) / Math.PI);
};
const depth = new Float32Array(W * H), rgb = new Float32Array(W * H * 3), paper = hex(LOOK.paper);
for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = paper[k];
const px = 64, chunks = new Map(), sample = (x, z) => {
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return null;
  const a = Math.floor(x / CHUNK), b = Math.floor(z / CHUNK), key = b * 10 + a;
  if (!chunks.has(key)) { const c = createCanvas(CHUNK * px, CHUNK * px), g = c.getContext('2d'); paintGround(g, town, a, b, px, (n) => createCanvas(n, n)); chunks.set(key, g.getImageData(0, 0, CHUNK * px, CHUNK * px).data); }
  const d = chunks.get(key), i = (Math.floor((z - b * CHUNK) * px) * CHUNK * px + Math.floor((x - a * CHUNK) * px)) * 4;
  return [lin(d[i] / 255), lin(d[i + 1] / 255), lin(d[i + 2] / 255)];
};
const lampList = things.filter((t) => LAMPS.test(t.model)), lampsAt = (p) => { let s = 0; for (const l of lampList) { const r = Math.hypot(l.x - p[0], l.z - p[2]) / 0.8; if (r < 1) s += r < 0.35 ? 1 - r * 1.086 : r < 0.7 ? 0.62 - (r - 0.35) * 1.257 : 0.18 - (r - 0.7) * 0.6; } return s; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const a = (x + 0.5 - W / 2) / focal, b = -(y + 0.5 - H / 2) / focal, d = [0, 1, 2].map((i) => cam.f[i] + cam.r[i] * a + cam.u[i] * b);
  if (d[1] >= 0) continue;
  const k = -eye[1] / d[1], p = [eye[0] + d[0] * k, 0, eye[2] + d[2] * k], c = process.env.CUTOUT ? null : sample(p[0], p[2]);
  if (!c) continue;
  { const lod = Math.log2(Math.max(1, (k * GRAIN) / focal / 1.5)), grass = paintAt(p[0] / SIZES[TURF], p[2] / SIZES[TURF], TURF, lod), grit = paintAt(p[0] / SIZES[GRIT], p[2] / SIZES[GRIT], GRIT, lod), green = smooth(0, 0.12, (c[1] - Math.max(c[0] * 0.9, c[2])) / Math.max(c[1], 0.01)); for (let i = 0; i < 3; i++) c[i] *= (grit[i] + (grass[i] - grit[i]) * green) * 1.9922; }
  depth[y * W + x] = 1 / k; const s = shadeAt([0, 1, 0], p, c), under = LOOK.lamps > 0.01 ? lampsAt(p) : 0; for (let i = 0; i < 3; i++) rgb[(y * W + x) * 3 + i] = s[i] + under * [1, 0.456, 0.107][i] * LOOK.lamps * 0.5;
}
for (const t of tris) {
  const s = t.p.map(project), flat = cross(t.p[1].map((v, k) => v - t.p[0][k]), t.p[2].map((v, k) => v - t.p[0][k])), facing = dot(flat, [eye[0] - t.p[0][0], eye[1] - t.p[0][1], eye[2] - t.p[0][2]]) > 0;
  if (t.worn) {
    fill(W, H, depth, ...s, (at, u, v, q) => {
      const [x, y] = on(t, u, v, q), i = (Math.floor(y * clothes.h) * clothes.w + Math.floor(x * clothes.w)) * 4; if (clothes.d[i + 3] < 107) return false;
      const p = [0, 1, 2].map((i) => t.p[0][i] * u + t.p[1][i] * v + t.p[2][i] * q), c = shadeAt(unit([0, 1, 2].map((i) => t.n[0][i] * u + t.n[1][i] * v + t.n[2][i] * q)), p, [0, 1, 2].map((j) => lin(clothes.d[i + j] / 255))); for (let j = 0; j < 3; j++) rgb[at * 3 + j] = c[j];
    }); continue;
  }
  if (!facing) continue;
  const area = (a) => Math.abs((a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[1][1] - a[0][1]) * (a[2][0] - a[0][0])), lod = 0.5 * Math.log2(Math.max(1, (area(t.q) * GRAIN * GRAIN) / Math.max(0.01, area(s))));
  fill(W, H, depth, ...s, (at, u, v, q) => {
    const k = paintAt(...on(t, u, v, q), t.layer, t.leaf ? Math.min(lod, 4) : lod);
    if (t.leaf && k[3] < 0.42) return false;
    const p = [0, 1, 2].map((i) => t.p[0][i] * u + t.p[1][i] * v + t.p[2][i] * q), n = unit([0, 1, 2].map((i) => t.n[0][i] * u + t.n[1][i] * v + t.n[2][i] * q)), own = t.leaf ? 1 : k[3];
    const c = shadeAt(n, p, [0, 1, 2].map((i) => k[i] * 1.9922 * (1 - own + (t.v[0][i] * u + t.v[1][i] * v + t.v[2][i] * q) * own))); for (let i = 0; i < 3; i++) rgb[at * 3 + i] = c[i] + LOOK.lamps * (t.layer === GLOW ? t.v[0][i] * 1.4 : PANES.includes(t.layer) ? k[i] * [2, 1.32, 0.62][i] * (t.chance < 0.55 ? 0.35 + t.chance : 0.02) : 0);
  });
}
const w = W / S, h = H / S, canvas = createCanvas(w, h), g = canvas.getContext('2d'), img = g.createImageData(w, h);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
  let sum = 0, n = 0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const at = (y * S + j) * W + x * S + i; if (process.env.CUTOUT && !(depth[at] > 0)) continue; n++; if (k < 3) sum += srgb(rgb[at * 3 + k]); }
  img.data[(y * w + x) * 4 + k] = k === 3 ? (n / S / S) * 255 : n ? (sum / n) * 255 : 0;
}
g.putImageData(img, 0, 0); writeFileSync(out, canvas.toBuffer('image/png'));
const t = town.totals(); console.log(`${out}: ${tris.length} triangles, ${things.length} things, ${t.people} people, ${t.jobs} jobs, approval ${t.approval}, power ${t.power}, water ${t.water}, income ${t.income}`);
