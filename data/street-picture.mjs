// A picture of Street mode without a browser: the app's own models, ground and town, drawn by a small software
// renderer with the same camera, sun and edge line as src/street/view.ts. For judging the look (docs/STREET.md).
// Run: node data/street-picture.mjs <out.png> [site] [x] [y] [distance] [turn] | node data/street-picture.mjs <out.png> models <name...>
// Needs @napi-rs/canvas; set CANVAS_DIR to a node_modules folder that has it.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODELS, model } from '../src/street/models.ts';
import { CHUNK, paintGround } from '../src/street/ground.ts';
import { SIZE, Town, standing } from '../src/street/town.ts';
import { fbm } from '../src/painted/noise.ts';
import { LOOK } from '../src/street/look.ts';

const { createCanvas } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const [out, site = 'temperate', ...rest] = process.argv.slice(2);
/** Looks to choose between (owner, 23 Dec 2026). Colour is saturation, lightness and warmth; `foot` darkens the ground line. */
const LOOKS = {
  toy: {},
  painted: { edgeWidth: 0, sat: 0.98, light: 0.92, warm: 0.09, foot: 0.42, sunColour: '#ffe2a8', sunPower: 3.5, sky: '#bcd4f0', skyPower: 1.45, sun: [-1, 0.85, 0.35], tree: 1.12, speckle: 0.16, paper: '#8fb9c9' },
  clean: { edgeWidth: 0, sat: 0.74, light: 0.93, warm: 0.02, foot: 0.3, sunColour: '#fff6e6', sunPower: 3.5, sky: '#cfe2f7', skyPower: 1.35, sun: [-0.5, 1, 0.6], tree: 1, speckle: 0.05, paper: '#c9dfea' },
  candy: { edgeWidth: 1.5, edge: 0.16, sat: 1.12, light: 1.13, warm: 0.02, foot: 0.08, sunColour: '#fff4e8', sunPower: 2.4, sky: '#fbeaff', skyPower: 2.25, tree: 1.3, squat: 0.86, speckle: 0, paper: '#ffd9e2' },
};
const style = LOOKS[process.env.LOOK] ?? {}; Object.assign(LOOK, style);
const grade = (c, x = 0, y = 1, z = 0) => { const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, s = style.sat ?? 1, w = style.warm ?? 0, k = (style.light ?? 1) ** 2 * (1 - (style.foot ?? 0) * Math.max(0, 1 - y / 0.22) ** 1.5) * (1 + (style.speckle ?? 0) * (fbm(x * 7 + y * 5, z * 7 + y * 9, 5) - 0.5) * 2); return [0, 1, 2].map((i) => Math.max(0, Math.min(1, (g + (c[i] - g) * s) * k * (1 + (i === 0 ? w : i === 2 ? -w * 1.6 : 0))))); };
/** A corner of a town, set by hand. */
function corner() {
  const t = new Town('temperate', 7), at = (x, y) => ({ x, y }), run = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(at(x, y)); return out; };
  t.free = true; t.use('road', run(20, 34, 31, 34)); t.use('road', run(25, 28, 25, 39)); t.use('water', [...run(20, 38, 22, 39), ...run(20, 37, 21, 37)]); t.use('sand', [at(23, 38), at(23, 39), at(22, 37), at(20, 36), at(21, 36)]);
  for (const [id, x, y] of [['plaza', 26, 35], ['truck', 28, 35], ['court', 29, 35], ['playground', 28, 36], ['garden', 29, 36], ['bed', 24, 35], ['leaf', 23, 36], ['leaf', 24, 37], ['blossom', 24, 36], ['pine', 22, 36], ['bush', 24, 38], ['birch', 23, 35], ['leaf', 26, 37], ['blossom', 27, 37], ['pine', 28, 37], ['leaf', 29, 37], ['leaf', 20, 35], ['blossom', 21, 35], ['bench', 0, 0], ['church', 21, 32], ['leaf', 22, 30], ['pine', 21, 30], ['leaf', 30, 36], ['birch', 30, 35], ['statue', 22, 35]]) if (id !== 'bench') t.use(id, [at(x, y)]);
  const grow = (item, model, x, y, size = 1) => { for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) t.trees.delete((y + dy) * SIZE + x + dx); const id = 5000 + t.buildings.size, b = { id, item, model, x, y, size, turn: t.facing(x, y, size), left: 0 }; t.buildings.set(id, b); for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) t.cover[(y + dy) * SIZE + x + dx] = id; };
  for (const [i, m, x, y] of [['shops', 'shop0', 24, 33], ['shops', 'shop1', 23, 33], ['rows', 'row0', 24, 32], ['rows', 'row1', 24, 31], ['shops', 'shop3', 26, 33], ['flats', 'flats0', 27, 33], ['shops', 'shop2', 28, 33], ['flats', 'flats1', 26, 32], ['rows', 'row2', 26, 31], ['houses', 'house0', 29, 33], ['houses', 'house4', 30, 33], ['houses', 'house2', 27, 32], ['houses', 'house3', 24, 30], ['houses', 'house6', 26, 30], ['houses', 'house1', 28, 32], ['houses', 'house7', 29, 32], ['flats', 'flats2', 23, 32], ['houses', 'house5', 24, 29], ['houses', 'house3', 26, 29], ['houses', 'house2', 30, 32], ['houses', 'house4', 23, 31]]) grow(i, m, x, y);
  return t;
}
const only = site === 'models' ? rest : null, S = 2, W = 1280 * S, H = 720 * S;
const [cx, cz, distance, turn] = only ? [5, 3, 13, 0.6] : site === 'corner' ? [26.1, 34.0, 10.6, 0.62] : [Number(rest[0] ?? 27), Number(rest[1] ?? 32), Number(rest[2] ?? 26), Number(rest[3] ?? 0.6)];
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
const hex = (c) => [1, 3, 5].map((i) => lin(parseInt(c.slice(i, i + 2), 16) / 255));
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frame = (from, to) => { const f = unit(to.map((v, i) => v - from[i])), r = unit(cross(f, [0, 1, 0])); return { from, f, r, u: cross(r, f) }; };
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
    if (z > depth[at]) { depth[at] = z; each?.(at, u, v, q, z); }
  }
}
const town = only ? new Town() : site === 'corner' ? corner() : Town.sample(site, 4);
const things = only ? only.map((m, i) => ({ model: m, x: 1 + (i % 5) * 2.1, z: 1 + Math.floor(i / 5) * 2.2, turn: 0, scale: 1 })) : standing(town);
const TREES = /^(leaf|birch|pine|blossom|autumn|bush|palm|cypress)/;
if (style.tree) for (const t of things) if (TREES.test(t.model)) t.scale *= style.tree;
const near = things.filter((t) => { const p = project([t.x, 0, t.z]); return p[2] > 0 && p[0] > -300 && p[0] < W + 300 && p[1] > -200 && p[1] < H + 500; });
const tris = [];
for (const t of near) {
  const tree = TREES.test(t.model), s = model(t.model), c = Math.cos(t.turn), q = Math.sin(t.turn), go = (a, i) => [a[i] * c + a[i + 2] * q, a[i + 1], a[i + 2] * c - a[i] * q];
  for (let i = 0; i < s.position.length; i += 9) {
    const p = [0, 3, 6].map((k) => { const v = go(s.position, i + k); return [v[0] * t.scale + t.x, v[1] * t.scale * (tree ? 1 : style.squat ?? 1), v[2] * t.scale + t.z]; });
    tris.push({ p, n: [0, 3, 6].map((k) => go(s.normal, i + k)), c: [s.colour[i], s.colour[i + 1], s.colour[i + 2]].map(lin), o: [0, 3, 6].map((k) => go(s.out, i + k)) });
  }
}
const shadow = new Float32Array(SM * SM).fill(-Infinity);
for (const t of tris) fill(SM, SM, shadow, ...t.p.map(lit));
const sky = hex(LOOK.sky), earth = hex(LOOK.earth), sunny = hex(LOOK.sunColour);
const shadeAt = (n, p, colour) => {
  const l = lit([p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02]); let open = 0;
  for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const x = Math.floor(l[0] + dx), y = Math.floor(l[1] + dy); if (x < 0 || y < 0 || x >= SM || y >= SM || shadow[y * SM + x] < l[2] + 0.012) open += 0.2; }
  const k = Math.max(0, dot(n, sun)) * open * LOOK.sunPower, up = n[1] * 0.5 + 0.5;
  return colour.map((v, i) => (v * (sunny[i] * k + (earth[i] * (1 - up) + sky[i] * up) * LOOK.skyPower)) / Math.PI);
};
const depth = new Float32Array(W * H), rgb = new Float32Array(W * H * 3), paper = hex(LOOK.paper);
for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) rgb[i * 3 + k] = paper[k];
const px = 48, chunks = new Map(), sample = (x, z) => {
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return null;
  const a = Math.floor(x / CHUNK), b = Math.floor(z / CHUNK), key = b * 10 + a;
  if (!chunks.has(key)) { const c = createCanvas(CHUNK * px, CHUNK * px), g = c.getContext('2d'); paintGround(g, town, a, b, px, (n) => createCanvas(n, n)); chunks.set(key, g.getImageData(0, 0, CHUNK * px, CHUNK * px).data); }
  const d = chunks.get(key), i = (Math.floor((z - b * CHUNK) * px) * CHUNK * px + Math.floor((x - a * CHUNK) * px)) * 4;
  return [lin(d[i] / 255), lin(d[i + 1] / 255), lin(d[i + 2] / 255)];
};
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const a = (x + 0.5 - W / 2) / focal, b = -(y + 0.5 - H / 2) / focal, d = [0, 1, 2].map((i) => cam.f[i] + cam.r[i] * a + cam.u[i] * b);
  if (d[1] >= 0) continue;
  const k = -eye[1] / d[1], p = [eye[0] + d[0] * k, 0, eye[2] + d[2] * k], raw = sample(p[0], p[2]), c = raw && grade(raw, p[0], 1, p[2]);
  if (!c) continue;
  depth[y * W + x] = 1 / k; const s = shadeAt([0, 1, 0], p, c); for (let i = 0; i < 3; i++) rgb[(y * W + x) * 3 + i] = s[i];
}
for (const t of tris) {
  const s = t.p.map(project), flat = cross(t.p[1].map((v, k) => v - t.p[0][k]), t.p[2].map((v, k) => v - t.p[0][k])), facing = dot(flat, [eye[0] - t.p[0][0], eye[1] - t.p[0][1], eye[2] - t.p[0][2]]) > 0;
  if (facing) fill(W, H, depth, ...s, (at, u, v, q) => { const p = [0, 1, 2].map((i) => t.p[0][i] * u + t.p[1][i] * v + t.p[2][i] * q), n = unit([0, 1, 2].map((i) => t.n[0][i] * u + t.n[1][i] * v + t.n[2][i] * q)), c = shadeAt(n, p, grade(t.c, p[0], p[1], p[2])); for (let i = 0; i < 3; i++) rgb[at * 3 + i] = c[i]; });
  else if (LOOK.edgeWidth) { const grow = (LOOK.edgeWidth * S) / focal; fill(W, H, depth, ...t.p.map((p, i) => project(p.map((v, k) => v + t.o[i][k] * grow * distance))), (at) => { for (let i = 0; i < 3; i++) rgb[at * 3 + i] = grade(t.c)[i] * LOOK.edge; }); }
}
const w = W / S, h = H / S, canvas = createCanvas(w, h), g = canvas.getContext('2d'), img = g.createImageData(w, h);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) {
  if (k === 3) { img.data[(y * w + x) * 4 + 3] = 255; continue; }
  let sum = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) sum += srgb(rgb[((y * S + j) * W + x * S + i) * 3 + k]);
  img.data[(y * w + x) * 4 + k] = (sum / S / S) * 255;
}
g.putImageData(img, 0, 0); writeFileSync(out, canvas.toBuffer('image/png'));
const t = town.totals(); console.log(`${out}: ${tris.length} triangles, ${things.length} things, ${t.people} people, ${t.jobs} jobs, approval ${t.approval}, power ${t.power}, water ${t.water}, income ${t.income}`);
