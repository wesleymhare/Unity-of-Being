// The board round a place, as JSON for the 3D Tiles mockup (docs/MOCKUPS.md, "Third round"). Run: node data/tile-3d-data.mjs <out.json> <lng> <lat> <year> [across]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = join(import.meta.dirname, '..', 'public/data'), buf = (f) => { const b = readFileSync(join(root, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, json = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));
const G = await import('../src/hex/grid.ts'), D = await import('../src/hex/board-data.ts'), C = await import('../src/hex/cities.ts');
const [out, ...n] = process.argv.slice(2), [lng, lat, year, across = 30] = n.map(Number);
const b = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json')), props = json('polities-props.json'), list = Array.isArray(props) ? props : Object.values(props), owner = b.ownersAt(year, list);
const cx = G.mercX(lng), cy = G.mercY(lat), at = (x, y) => [+((x - cx) / G.HEX_W).toFixed(3), +((y - cy) / G.HEX_W).toFixed(3)], near = ([x, y]) => Math.abs(x) < across / 2 && Math.abs(y) < across / 2;
const tiles = []; for (let s = 0; s < b.size; s++) { const p = at(...G.centerXY(b.hexes[s])); if (near(p)) tiles.push([...p, b.base(s), b.feature(s), b.relief[s], owner[s], b.elevation[s]]); }
const cities = C.citiesAt(json('hex/city-tiles.json'), year).map((c) => ({ n: c.name, p: at(...G.centerXY(c.h)), great: c.great, pop: c.record ?? 0, o: owner[b.slot[c.h]] })).filter((c) => near(c.p));
const rivers = json('rivers.geojson').features.filter((f) => f.geometry).flatMap((f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)).map((l) => l.map(([x, y]) => at(G.mercX(x), G.mercY(y)))).filter((l) => l.some(near));
const used = new Set(tiles.map((t) => t[5])), owners = Object.fromEntries(list.filter((p) => used.has(p.k)).map((p) => [p.k, { n: p.n, c: p.c }]));
writeFileSync(out, JSON.stringify({ tiles, cities, rivers, owners })); console.log(tiles.length, cities.length, rivers.length, Object.values(owners).map((o) => o.n).join(', '));
