// Pictures of Tile mode's board without a browser, from the app's own tile art (docs/TILES.md, "Districts and sprawl").
// Run: node data/tile-picture.mjs <out.png|jpg> <longitude> <latitude> <year> [tiles across, 14] [width, 1400]
//      node data/tile-picture.mjs <out.png|jpg> districts | cities       sheets of the pieces
// CANVAS_DIR as in street-picture.mjs. Banners, yields and wonders are left out.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const root = join(import.meta.dirname, '..'), buf = (f) => { const b = readFileSync(join(root, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = (f) => JSON.parse(readFileSync(join(root, 'public/data', f), 'utf8'));
const A = await import('../src/hex/art.ts'), T = await import('../src/hex/detail.ts'), S = await import('../src/hex/sprawl.ts');
const FINE = 4, made = new Map(), draw = { pat: (k) => [A.patternImage(k), 2], t: (k) => [A.terrainImage(k, FINE), FINE], city: (k) => [T.cityImage(k, FINE), FINE], q: (k) => [T.quarterImage(k, FINE), FINE] };
function stamp(key) {
  if (!made.has(key)) {
    const [m, ratio] = draw[key.split(':')[0]](key);
    if (!m) made.set(key, null);
    else { const c = createCanvas(m.width, m.height), k = c.getContext('2d'), p = k.createImageData(m.width, m.height); p.data.set(m.data); k.putImageData(p, 0, 0); made.set(key, { c, w: m.width / ratio, h: m.height / ratio }); }
  }
  return made.get(key);
}
const put = (g, key, x, y, k) => { const m = stamp(key); if (m) g.drawImage(m.c, x - (m.w / 2) * k, y - (m.h / 2) * k, m.w * k, m.h * k); };
const [out, ...rest] = process.argv.slice(2), save = (c) => writeFileSync(out, out.endsWith('.jpg') ? c.toBuffer('image/jpeg', 88) : c.toBuffer('image/png'));
const path = (g, x, y, k) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = ((60 * i - 30) * Math.PI) / 180; g.lineTo(x + Math.cos(a) * 57.735 * k, y + Math.sin(a) * 57.735 * k); } g.closePath(); };
if (rest[0] === 'districts' || rest[0] === 'cities') {
  const kinds = ['harbour', 'market', 'holy', 'campus', 'industry', 'camp', 'theatre', 'homes', 'farms'], manners = ['west', 'dry', 'india', 'east', 'africa', 'america'];
  const cells = rest[0] === 'districts' ? S.AGES.flatMap((a, i) => kinds.map((k, j) => [`q:${k}:${i}:${manners[(i + j) % 6]}:0:0:1`, `${S.quarterName(k, i)}, ${a}`])) : S.AGES.flatMap((a, i) => manners.map((m, j) => [`city:${(i + j) % 5}:${i}:${m}:0`, `${a} ${m}`]));
  const across = rest[0] === 'districts' ? 9 : 6, k = 1.7, c = createCanvas(across * 200, Math.ceil(cells.length / across) * 226), g = c.getContext('2d');
  g.fillStyle = '#2c6c8d'; g.fillRect(0, 0, c.width, c.height); g.font = '14px sans-serif'; g.textAlign = 'center';
  cells.forEach(([key, name], i) => { const x = (i % across) * 200 + 100, y = Math.floor(i / across) * 226 + 104; path(g, x, y, k); g.fillStyle = '#7aa843'; g.fill(); put(g, key, x, y, k); g.fillStyle = '#fff'; g.fillText(name, x, y + 116); });
  save(c);
} else {
  const G = await import('../src/hex/grid.ts'), D = await import('../src/hex/board-data.ts'), C = await import('../src/hex/cities.ts');
  const { groundPattern, artKey, bareKey } = await import('../src/hex/ground.ts');
  const [lng, lat, year, across = 14, width = 1400] = rest.map(Number), meta = json('hex/meta.json'), b = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), meta), props = json('polities-props.json');
  const k = width / across / 100, height = Math.round(width * 0.62), [cx, cy] = [G.mercX(lng), G.mercY(lat)], at = (h) => { const [x, y] = G.centerXY(h); return [width / 2 + ((x - cx) / G.HEX_W) * 100 * k, height / 2 + ((y - cy) / G.HEX_W) * 100 * k]; };
  const c = createCanvas(width, height), g = c.getContext('2d'); g.fillStyle = '#173d5a'; g.fillRect(0, 0, width, height); g.lineJoin = g.lineCap = 'round';
  const shown = (h) => { const [x, y] = at(h), m = 160 * k; return x > -m && y > -m && x < width + m && y < height + m; };
  const depth = new Map(b.shore.map((h) => [h, 1])); let edge = b.shore; for (let d = 2; d <= 4; d++) { const next = []; for (const h of edge) G.neighbours(h, (j) => { if (b.slot[j] < 0 && !depth.has(j)) { depth.set(j, d); next.push(j); } }); edge = next; }
  for (const [h, d] of depth) if (shown(h)) { path(g, ...at(h), k * 1.01); g.fillStyle = ['', '#3f8ba5', '#2c6c8d', '#245c7e', '#1f5273'][d]; g.fill(); }
  const land = []; for (let s = 0; s < b.size; s++) if (shown(b.hexes[s])) land.push(s);
  const fills = new Map(), food = Array.from({ length: b.size }, (_, s) => D.landYields(b, s).food);
  const fill = (key) => { if (!fills.has(key)) fills.set(key, g.createPattern(stamp(key).c, 'repeat')); return fills.get(key); };
  for (const s of land) { path(g, ...at(b.hexes[s]), k * 1.01); g.fillStyle = fill(groundPattern(b, s)); g.fill(); }
  const owners = b.ownersAt(year, props), age = S.ageOf(year), places = C.citiesAt(json('hex/city-tiles.json'), year);
  const grid = (([y0, y1, t]) => D.blendPopulation(D.decodePopulation(buf(`hex/pop/${y0}.bin`), b.size), D.decodePopulation(buf(`hex/pop/${y1}.bin`), b.size), t))(D.bracket(meta.popYears, year));
  const hue = (o) => props[o]?.c ?? '#caa64c';
  for (const s of land) if (owners[s] >= 0) { path(g, ...at(b.hexes[s]), k); g.globalAlpha = 0.2; g.fillStyle = hue(owners[s]); g.fill(); g.globalAlpha = 1; }
  for (const s of land) { path(g, ...at(b.hexes[s]), k); g.strokeStyle = 'rgba(30,40,22,.2)'; g.lineWidth = 1; g.stroke(); }
  const side = (h, d) => { const [x, y] = at(h), [p, q] = [[0, 1], [3, 4], [5, 0], [4, 5], [1, 2], [2, 3]][d], v = (n) => { const a = ((60 * n - 30) * Math.PI) / 180; return [x + Math.cos(a) * 57.735 * k, y + Math.sin(a) * 57.735 * k]; }; g.beginPath(); g.moveTo(...v(p)); g.lineTo(...v(q)); g.stroke(); };
  for (const s of land) { let d = 0; G.neighbours(b.hexes[s], (j) => { const t = b.slot[j]; if (t < 0 || !b.isLand(t)) { g.strokeStyle = 'rgba(239,227,182,.8)'; g.lineWidth = 3 * k; side(b.hexes[s], d); } d++; }); }
  const taken = new Set(places.map((p) => p.h)), towns = [];
  for (const p of places) { const s = b.slot[p.h]; if (s < 0) continue; const known = p.record === undefined ? undefined : D.cityPopulation(meta.cities[p.record], year)?.value; towns.push({ h: p.h, s, leading: p.great || (owners[s] >= 0 && !!props[owners[s]]?.cap?.includes?.(p.name)), pop: known ?? S.guessedTown(grid[s], age) }); }
  towns.sort((x, y) => Number(y.leading) - Number(x.leading) || y.pop - x.pop);
  for (const t of towns) { t.quarters = S.quartersOf(b, t, age, food, (h) => taken.has(h), (s) => owners[s] === owners[t.s]); for (const q of t.quarters) taken.add(q.h); }
  for (const f of json('rivers.geojson').features) if (f.geometry) for (const line of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) { g.beginPath(); for (const [x, y] of line) g.lineTo(width / 2 + ((G.mercX(x) - cx) / G.HEX_W) * 100 * k, height / 2 + ((G.mercY(y) - cy) / G.HEX_W) * 100 * k); g.strokeStyle = '#4a93ad'; g.lineWidth = 2.4 * k; g.stroke(); }
  for (const s of land) if (!taken.has(b.hexes[s])) { const key = artKey(b, s, food[s]) ?? bareKey(b, s); if (key) put(g, key, ...at(b.hexes[s]), k * 0.98); }
  for (const [w, tone] of [[6.5, 'rgba(70,56,30,.4)'], [4.4, age >= 5 ? '#c9c6bc' : '#d8c08c']]) for (const line of S.roadsOf(b, towns, (s) => owners[s], age >= 1)) if (shown(line[0])) { g.strokeStyle = tone; g.lineWidth = w * k; g.beginPath(); let pts = line.map(at); for (let n = 0; n < 3 && pts.length > 2; n++) pts = [pts[0], ...pts.slice(1).flatMap((z, i) => { const a = pts[i]; return [[a[0] * 0.75 + z[0] * 0.25, a[1] * 0.75 + z[1] * 0.25], [a[0] * 0.25 + z[0] * 0.75, a[1] * 0.25 + z[1] * 0.75]]; }), pts.at(-1)]; for (const p of pts) g.lineTo(...p); g.stroke(); }
  for (const s of land) { let d = 0; G.neighbours(b.hexes[s], (j) => { const t = b.slot[j]; if (owners[s] >= 0 && t >= 0 && b.isLand(t) && owners[t] !== owners[s]) { g.strokeStyle = hue(owners[s]); g.lineWidth = 3 * k; side(b.hexes[s], d); } d++; }); }
  const pieces = towns.flatMap((t) => [[t.h, S.cityKey(t.h, t.pop, year)], ...t.quarters.map((q) => [q.h, S.quarterKey(q, year)])]).filter(([h]) => shown(h)).sort((x, y) => at(x[0])[1] - at(y[0])[1]);
  for (const [h, key] of pieces) put(g, key, ...at(h), k * 0.98);
  save(c); console.log(out, `${pieces.length} city and district tiles`);
}
