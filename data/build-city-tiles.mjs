// Which tiles are city tiles in each history era (docs/TILES.md, "City tiles").
//   node data/build-city-tiles.mjs        -> public/data/hex/city-tiles.json
// Inputs: data/cities/*.txt (hand-written, approximate), the recorded cities in hex/meta.json, the population
// grids (to rank them) and src/data/history-eras.json. Writes nothing else.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Board, cityPopulation, decodePopulation } from '../src/hex/board-data.ts';
import { hexAt, hexDistance, neighbours } from '../src/hex/grid.ts';
import { cityTiles } from '../src/hex/cities.ts';

/** A recorded figure this large makes a great city whatever the lists say. */
const GREAT_FIGURE = 1e6;
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => JSON.parse(readFileSync(`${root}/${p}`, 'utf8'));
const buf = (p) => { const b = readFileSync(`${root}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

export function parseCities(text, file) {
  return text.split(/\r?\n/).flatMap((line, i) => {
    if (!line.trim() || line.startsWith('#')) return [];
    const m = line.match(/^(.+?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?::-?\d*)?(?:,-?\d+(?::-?\d*)?)*)(?:\s+\*(\S*))?\s*$/);
    if (!m) throw new Error(`${file}:${i + 1}: cannot read "${line}"`);
    const spans = (s) => s.split(',').map((p) => { const [a, b] = p.split(':'); return [Number(a), b ? Number(b) : Infinity]; });
    const years = spans(m[4]), great = m[5] === undefined ? [] : m[5] ? spans(m[5]) : years;
    const lat = Number(m[2]), lng = Number(m[3]);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || [...years, ...great].some(([a, b]) => b < a)) throw new Error(`${file}:${i + 1}: bad numbers in "${line}"`);
    return [{ name: m[1].trim(), lat, lng, years, great }];
  });
}

/** How far (degrees) outside a border a coast city may sit and still belong to it. */
const NEAR = 0.25;

/** For a position: the records whose shape holds it, and those whose edge is within NEAR of it. */
export function borderIndex(features) {
  const shapes = features.filter((f) => !f.properties.g && f.geometry).map((f) => {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    return { k: f.properties.k, polys: polys.filter((rings) => rings[0]?.length > 2).map((rings) => {
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of rings[0]) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
      return { rings, box };
    }) };
  });
  const crosses = (x, y, ring) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [c, d] = ring[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
    }
    return inside;
  };
  const close = (x, y, ring, wide) => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const ax = (ring[j][0] - x) * wide, ay = ring[j][1] - y, bx = (ring[i][0] - x) * wide, by = ring[i][1] - y;
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      if ((ax + t * dx) ** 2 + (ay + t * dy) ** 2 <= NEAR * NEAR) return true;
    }
    return false;
  };
  return (lng, lat) => {
    const inside = [], near = [], wide = Math.max(0.2, Math.cos((lat * Math.PI) / 180)), reach = NEAR / wide;
    for (const shape of shapes) {
      let found = 0;
      for (const shift of [0, -360, 360]) {
        const x = lng + shift;
        for (const { rings, box } of shape.polys) {
          if (x < box[0] - reach || x > box[2] + reach || lat < box[1] - NEAR || lat > box[3] + NEAR) continue;
          if (rings.reduce((v, ring) => v !== crosses(x, lat, ring), false)) found = 2;
          else if (!found && rings.some((ring) => close(x, lat, ring, wide))) found = 1;
          if (found === 2) break;
        }
        if (found === 2) break;
      }
      if (found) (found === 2 ? inside : near).push(shape.k);
    }
    return [inside, near];
  };
}

export function build() {
  const meta = read('public/data/hex/meta.json');
  const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), meta);
  const eras = read('src/data/history-eras.json').eras;
  const borders = borderIndex(read('public/data/polities.geojson').features);
  const listed = readdirSync(`${root}/data/cities`).filter((f) => f.endsWith('.txt')).sort()
    .flatMap((f) => parseCities(readFileSync(`${root}/data/cities/${f}`, 'utf8'), f));
  const grids = new Map();
  const gridNear = (year) => {
    const y = meta.popYears.reduce((a, b) => (Math.abs(b - year) < Math.abs(a - year) ? b : a));
    if (!grids.has(y)) grids.set(y, decodePopulation(buf(`public/data/hex/pop/${y}.bin`), board.size));
    return grids.get(y);
  };
  const land = (h) => h >= 0 && board.slot[h] >= 0 && board.isLand(board.slot[h]);
  /** The point's own tile, else the nearest land tile within two steps (coast cities on a sea-centred tile). */
  const onLand = (lng, lat) => {
    const origin = hexAt(lng, lat);
    if (origin < 0) return -1;
    let edge = [origin];
    const seen = new Set(edge);
    for (let step = 0; step <= 2; step++) {
      const found = edge.find(land);
      if (found !== undefined) return found;
      const next = [];
      for (const h of edge) neighbours(h, (j) => { if (!seen.has(j)) { seen.add(j); next.push(j); } });
      edge = next;
    }
    return -1;
  };
  const key = (n) => n.normalize('NFKD').replace(/[^a-z]/gi, '').toLowerCase();
  const offBoard = new Set(), cities = [], index = new Map(), out = [], report = [];
  for (const era of eras) {
    const mid = Math.round((era.start + era.end) / 2), grid = gridNear(mid);
    const candidates = [];
    for (const c of listed) {
      const great = c.great.some(([a, b]) => a <= era.end && b >= era.start);
      if (!great && !c.years.some(([a, b]) => a <= mid && b >= mid)) continue;
      const h = onLand(c.lng, c.lat);
      if (h < 0) { offBoard.add(c.name); continue; }
      candidates.push({ name: c.name, lng: c.lng, lat: c.lat, h, great, famed: c.great.length > 0, pop: 0, founded: c.years[0][0] });
    }
    meta.cities.forEach((c, r) => {
      const pop = cityPopulation(c, mid);
      if (!pop) return;
      const h = land(c.h) ? c.h : onLand(c.lng, c.lat);
      if (h < 0) return;
      // The same place in both sources: one candidate, keeping the record for its population figures.
      // By name first (a step or two apart is the same town), else whatever listed place shares the tile.
      const open = candidates.filter((x) => x.record === undefined);
      const same = open.find((x) => key(x.name) === key(c.n) && hexDistance(x.h, h) <= 2) ?? open.find((x) => x.h === h);
      if (same) { same.record = r; same.pop = pop.value; same.great ||= pop.value >= GREAT_FIGURE; return; }
      candidates.push({ name: c.n, lng: c.lng, lat: c.lat, h, great: pop.value >= GREAT_FIGURE, famed: false, pop: pop.value, founded: c.p[0], record: r });
    });
    for (const c of candidates) { const s = board.slot[c.h]; let near = grid[s]; neighbours(c.h, (j) => { const t = board.slot[j]; if (t >= 0) near += grid[t]; }); c.near = near; }
    const chosen = cityTiles(candidates);
    out.push({
      id: era.id, from: era.start, to: era.end,
      tiles: chosen.map((c) => {
        const id = `${c.name}|${c.h}|${c.record ?? ''}`;
        if (!index.has(id)) {
          index.set(id, cities.length);
          cities.push([c.name, c.h, +c.lng.toFixed(2), +c.lat.toFixed(2), c.record ?? -1, ...borders(c.lng, c.lat)]);
        }
        return [index.get(id), c.great ? 1 : 0];
      }),
    });
    report.push({ era: era.id, from: era.start, to: era.end, candidates: candidates.length, tiles: chosen.length, great: chosen.filter((c) => c.great).length });
  }
  // Keep only the records alive in an era where the city is a tile: the rest can never own it.
  const props = read('public/data/polities-props.json'), used = cities.map(() => []);
  for (const era of out) for (const [i] of era.tiles) used[i].push(era);
  cities.forEach((c, i) => { for (const f of [5, 6]) c[f] = c[f].filter((k) => used[i].some((e) => props[k].s <= e.to && props[k].e >= e.from)); });
  return { data: { version: 1, note: 'City tiles per history era; hand-listed places are approximate. [name, hex, lng, lat, recorded city index or -1, border records holding it, border records just beside it]; era tiles are [city, great].', cities, eras: out }, report, listed: listed.length, offBoard: [...offBoard] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1].replace(/\//g, process.platform === 'win32' ? '\\' : '/')) {
  const { data, report, listed, offBoard } = build();
  writeFileSync(`${root}/public/data/hex/city-tiles.json`, `${JSON.stringify(data)}\n`);
  console.table(report);
  console.log(`${listed} hand-listed places, ${data.cities.length} distinct city tiles used; no land tile within two steps: ${offBoard.length} (${offBoard.slice(0, 25).join(', ')})`);
}
