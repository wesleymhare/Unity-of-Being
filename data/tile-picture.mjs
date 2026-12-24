// Pictures of Tile mode's board without a browser, from the app's own tile art (docs/TILES.md, "The look of the land").
// Run: node data/tile-picture.mjs <out.png> <longitude> <latitude> <year> [tiles across, 16] [width, 1400]
//      node data/tile-picture.mjs <out.png> lands | cities | sprawl       sheets of the pieces
// CANVAS_DIR as in street-picture.mjs. City banners and borders are left out.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const root = join(import.meta.dirname, '..'), buf = (f) => { const b = readFileSync(join(root, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = (f) => JSON.parse(readFileSync(join(root, 'public/data', f), 'utf8'));
const A = await import('../src/hex/scenery.ts'), L = await import('../src/hex/lands.ts');
const made = new Map(), draw = { g: A.groundImage, t: A.terrainImage, b: A.beachImage, s: A.seaImage, city: A.cityImage, sprawl: A.sprawlImage };
function stamp(key) {
  if (!made.has(key)) { const m = draw[key.split(':')[0]](key); if (!m) made.set(key, null); else { const c = createCanvas(m.width, m.height), k = c.getContext('2d'), p = k.createImageData(m.width, m.height); p.data.set(m.data); k.putImageData(p, 0, 0); made.set(key, c); } }
  return made.get(key);
}
const [out, ...rest] = process.argv.slice(2);
const put = (g, key, x, y, k) => { const m = stamp(key); if (m) g.drawImage(m, x - (m.width / 4) * k, y - (m.height / 4) * k, (m.width / 2) * k, (m.height / 2) * k); };
if (rest[0] === 'lands' || rest[0] === 'cities' || rest[0] === 'sprawl') {
  const cells = rest[0] === 'lands' ? L.LANDS.flatMap((l) => [0, 1, 2].map((r) => [[`g:${l}:0`, l === 'lake' ? '' : `t:${l}:${r}:0:0`], `${L.LAND_NAMES[l]}${['', ' hills', ' mountains'][r]}`])).concat([[['g:lush:0', 't:lush:3:0:0'], 'Volcano'], [['g:plains:0', 't:plains:0:0:0:farm'], 'Farms'], [['g:lush:1', 't:lush:0:1:0:farm'], 'Wet farms'], [['s:ice:0'], 'Ice'], [['s:reef:0'], 'Reef'], [['s:kelp:0'], 'Kelp']])
    : L.AGES.flatMap((a, i) => ['west', 'dry', 'india', 'east', 'africa', 'america'].map((m, j) => [['g:grass:0', rest[0] === 'cities' ? `city:${(i + j) % 5}:${i}:${m}:0` : `sprawl:${(i + j) % 3}:${i}:${m}:0`], `${a} ${m}`]));
  const across = rest[0] === 'lands' ? 9 : 6, k = 1.5, c = createCanvas(across * 190, Math.ceil(cells.length / across) * 215), g = c.getContext('2d');
  g.fillStyle = '#2f7f9c'; g.fillRect(0, 0, c.width, c.height); g.font = '15px sans-serif'; g.textAlign = 'center';
  cells.forEach(([keys, name], i) => { const x = (i % across) * 190 + 95, y = Math.floor(i / across) * 215 + 105; for (const key of keys) if (key) put(g, key, x, y, k); g.fillStyle = '#fff'; g.fillText(name, x, y + 104); });
  writeFileSync(out, c.toBuffer('image/png'));
} else {
  const G = await import('../src/hex/grid.ts'), D = await import('../src/hex/board-data.ts'), C = await import('../src/hex/cities.ts');
  const [lng, lat, year, across = 16, width = 1400] = rest.map(Number), meta = json('hex/meta.json'), b = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), meta), eco = json('ecoregions.json'), props = json('polities-props.json');
  const k = width / across / 100, height = Math.round(width * 0.62), [cx, cy] = [G.mercX(lng), G.mercY(lat)], at = (h) => { const [x, y] = G.centerXY(h); return [width / 2 + ((x - cx) / G.HEX_W) * 100 * k, height / 2 + ((y - cy) / G.HEX_W) * 100 * k]; };
  const c = createCanvas(width, height), g = c.getContext('2d'); g.fillStyle = '#1d5f86'; g.fillRect(0, 0, width, height);
  const biome = (s) => (b.eco[s] ? eco.eco[b.eco[s] - 1]?.[1] ?? -1 : -1), food = Array.from({ length: b.size }, (_, s) => D.landYields(b, s).food);
  const { landArt, groundKey, beachKey } = await import('../src/hex/lands.ts');
  const land = [], shown = (h) => { const [x, y] = at(h); return x > -120 && y > -120 && x < width + 120 && y < height + 160; };
  const hexPath = (h, grow = 1.01) => { const [x, y] = at(h); g.beginPath(); for (let i = 0; i < 6; i++) { const a = ((60 * i - 30) * Math.PI) / 180; g.lineTo(x + Math.cos(a) * 57.735 * k * grow, y + Math.sin(a) * 57.735 * k * grow); } g.closePath(); };
  const depth = new Map(b.shore.map((h) => [h, 1])); let edge = b.shore; for (let d = 2; d <= 4; d++) { const next = []; for (const h of edge) G.neighbours(h, (j) => { if (b.slot[j] < 0 && !depth.has(j)) { depth.set(j, d); next.push(j); } }); edge = next; }
  for (const [h, d] of [...depth].reverse()) if (shown(h)) put(g, `g:sea${d}:${h % 2}`, ...at(h), k);
  for (let s = 0; s < b.size; s++) if (shown(b.hexes[s])) land.push(s);
  for (const s of land) put(g, groundKey(b, s, biome(s)), ...at(b.hexes[s]), k);
  for (const [h, d] of depth) if (shown(h)) { const sea = L.seaOf(h, d); if (sea) put(g, `s:${sea}:${h % 3}`, ...at(h), k); }
  for (const s of land) { const key = beachKey(b, s); if (key) put(g, key, ...at(b.hexes[s]), k); }
  g.lineCap = g.lineJoin = 'round';
  for (const [w, tone] of [[7, 'rgba(120,150,70,.55)'], [5, '#2f8fb0'], [2, '#7fd0e0']]) for (const f of json('rivers.geojson').features) if (f.geometry) for (const line of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) { g.beginPath(); for (const [x, y] of line) g.lineTo(width / 2 + ((G.mercX(x) - cx) / G.HEX_W) * 100 * k, height / 2 + ((G.mercY(y) - cy) / G.HEX_W) * 100 * k); g.strokeStyle = tone; g.lineWidth = w * k * 0.9; g.stroke(); }
  for (const s of land) { hexPath(b.hexes[s], 1); g.strokeStyle = 'rgba(40,50,20,.22)'; g.lineWidth = 1; g.stroke(); }
  const owners = b.ownersAt(year, props), age = L.ageOf(year), tiles = json('hex/city-tiles.json'), places = C.citiesAt(tiles, year), taken = new Set(places.map((p) => p.h)), sprawl = new Map(), towns = [];
  const grids = [D.bracket(meta.popYears, year)].map(([y0, y1, t]) => D.blendPopulation(D.decodePopulation(buf(`hex/pop/${y0}.bin`), b.size), D.decodePopulation(buf(`hex/pop/${y1}.bin`), b.size), t))[0];
  for (const p of places) { const s = b.slot[p.h]; if (s < 0) continue; const known = p.record === undefined ? undefined : D.cityPopulation(meta.cities[p.record], year)?.value; towns.push({ p, s, pop: known ?? L.guessedTown(grids[s], age) }); }
  towns.sort((x, y) => y.pop - x.pop);
  for (const { p, s, pop } of towns) for (const q of L.sprawlOf(b, p.h, L.sprawlTiles(pop, age, p.great ? 1 : 0), (h) => taken.has(h) || sprawl.has(h), (t) => owners[t] === owners[s])) sprawl.set(q.h, { ...q, manner: L.mannerAt(p.lng, p.lat, year) });
  const pieces = land.filter((s) => !taken.has(b.hexes[s])).map((s) => [b.hexes[s], sprawl.has(b.hexes[s]) ? L.sprawlKey(sprawl.get(b.hexes[s]), age) : landArt(b, s, food[s], biome(s))]).concat(towns.map(({ p, pop }) => [p.h, L.cityKey(p, pop, year)])).filter(([, key]) => key).sort((x, y) => x[0] - y[0]);
  for (const [h, key] of pieces) put(g, key, ...at(h), k);
  writeFileSync(out, c.toBuffer('image/png')); console.log(out, `${made.size} pictures`);
}
