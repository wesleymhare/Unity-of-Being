// Which tiles are city tiles in each history era (docs/TILES.md, "City tiles").
//   node data/build-city-tiles.mjs        -> public/data/hex/city-tiles.json
// Inputs: data/cities/*.txt (hand-written, approximate), the recorded cities in hex/meta.json, the population
// grids (to rank them) and src/data/history-eras.json. Writes nothing else.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Board, cityPopulation, decodePopulation } from '../src/hex/board-data.ts';
import { CELLS, hexAt, hexDistance, neighbours, centerLngLat } from '../src/hex/grid.ts';
import { BIG_FIGURE, cityTiles } from '../src/hex/cities.ts';

/**
 * Ordinary towns that serve almost nobody are dropped (owner, 18 Dec 2026: "an absurd amount of cities"). A town's
 * catchment is the people on the tiles nearer to it than to any other city. From PRUNE_FROM on, an ordinary town
 * (not great, not famed, no recorded figure of BIG_FIGURE) whose catchment holds under MIN_SHARE of the world's people is
 * removed, lowest first, unless that would leave it more than FILL_KM from the nearest other city. Earlier eras keep
 * every listed city: their lists are short, the places real, and their people grids too coarse to rank towns.
 */
const PRUNE_FROM = Number(process.env.PRUNE_FROM ?? 1573);
const MIN_SHARE = Number(process.env.MIN_SHARE ?? 0.0001);
const FILL_KM = 250, HEX_KM = 62.5;

/**
 * Gaps (owner, 18 Dec 2026: "big gaps"). From GAP_FILL_FROM on, people living more than FILL_KM from every city tile
 * get one: the place of the pool (data/cities-pool, GeoNames) that serves most of the still-unserved people on and round
 * its tile, repeatedly, until the best left would serve under GAP_MIN_SHARE of the era's people. Earlier eras are
 * filled by hand (data/cities/gap-ancient.txt) because a modern town says nothing about 3000 BCE. A filled place is
 * a density guess, like the gated Asian towns: where the grid puts people, the board shows somewhere for them to live.
 */
const GAP_FILL_FROM = Number(process.env.GAP_FILL_FROM ?? -336);
const GAP_MIN_SHARE = Number(process.env.GAP_MIN_SHARE ?? 0.00003);

function boardIndex(board) {
  if (boardIndex.done) return boardIndex.done;
  const hexOfSlot = new Int32Array(board.size), kmPerStep = new Float32Array(board.size);
  for (let h = 0; h < board.slot.length; h++) if (board.slot[h] >= 0) { hexOfSlot[board.slot[h]] = h; kmPerStep[board.slot[h]] = HEX_KM * Math.cos((centerLngLat(h)[1] * Math.PI) / 180); }
  return (boardIndex.done = { hexOfSlot, kmPerStep });
}

export function fillGaps(chosen, grid, board, pool, eraStart) {
  const { hexOfSlot, kmPerStep } = boardIndex(board);
  let total = 0;
  for (let s = 0; s < board.size; s++) total += grid[s];
  const dist = new Int32Array(CELLS).fill(-1), gap = new Uint8Array(board.size);
  let edge = [];
  for (const c of chosen) if (dist[c.h] < 0) { dist[c.h] = 0; edge.push(c.h); }
  while (edge.length) {
    const next = [];
    for (const h of edge) neighbours(h, (j) => { if (j >= 0 && j < CELLS && dist[j] < 0) { dist[j] = dist[h] + 1; next.push(j); } });
    edge = next;
  }
  for (let s = 0; s < board.size; s++) gap[s] = grid[s] && dist[hexOfSlot[s]] * kmPerStep[s] > FILL_KM ? 1 : 0;
  const score = (p) => { let v = 0; for (const s of p.ring) if (gap[s]) v += grid[s]; return v; };
  const open = pool.filter((p) => dist[p.h] * kmPerStep[board.slot[p.h]] > FILL_KM / 2)
    .map((p) => ({ p, v: score(p) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const added = [], floor = total * GAP_MIN_SHARE;
  while (open.length) {
    const top = open.shift();
    top.v = score(top.p);
    if (open.length && top.v < open[0].v) { // stale: put it back where its new score belongs
      let lo = 0, hi = open.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (open[mid].v > top.v) lo = mid + 1; else hi = mid; }
      open.splice(lo, 0, top);
      continue;
    }
    if (top.v < floor) break;
    const p = top.p;
    if (dist[p.h] * kmPerStep[board.slot[p.h]] <= FILL_KM / 2) continue; // an earlier pick is now close
    added.push({ name: p.name, lng: p.lng, lat: p.lat, h: p.h, great: false, famed: false, pop: 0, near: top.v, founded: eraStart, filled: true });
    // The new city is a source: lower the distances it improves and clear the gaps that closes.
    dist[p.h] = 0;
    let wave = [p.h];
    while (wave.length) {
      const next = [];
      for (const h of wave) neighbours(h, (j) => {
        if (j < 0 || j >= CELLS || (dist[j] >= 0 && dist[j] <= dist[h] + 1)) return;
        dist[j] = dist[h] + 1; next.push(j);
        const s = board.slot[j];
        if (s >= 0 && gap[s] && dist[j] * kmPerStep[s] <= FILL_KM) gap[s] = 0;
      });
      wave = next;
    }
  }
  return added;
}

export function pruneByCatchment(chosen, grid, board) {
  const hexOfSlot = pruneByCatchment.hexOfSlot ??= (() => { const a = new Int32Array(board.size); for (let h = 0; h < board.slot.length; h++) if (board.slot[h] >= 0) a[board.slot[h]] = h; return a; })();
  let total = 0;
  for (let s = 0; s < board.size; s++) total += grid[s];
  const floor = total * MIN_SHARE;
  let cities = chosen;
  for (;;) {
    const owner = new Int32Array(CELLS).fill(-1), seen = new Uint8Array(CELLS);
    let edge = [];
    cities.forEach((c, i) => { owner[c.h] = i; seen[c.h] = 1; edge.push(c.h); });
    while (edge.length) {
      const next = [];
      for (const h of edge) neighbours(h, (j) => { if (j >= 0 && j < CELLS && !seen[j]) { seen[j] = 1; owner[j] = owner[h]; next.push(j); } });
      edge = next;
    }
    const people = new Float64Array(cities.length);
    for (let s = 0; s < board.size; s++) if (grid[s]) { const o = owner[hexOfSlot[s]]; if (o >= 0) people[o] += grid[s]; }
    const weak = cities.map((c, i) => i).filter((i) => !cities[i].great && !cities[i].famed && cities[i].pop < BIG_FIGURE && people[i] < floor)
      .sort((a, b) => people[a] - people[b]);
    const drop = new Set(), dropped = [];
    for (const i of weak) {
      const c = cities[i], cos = Math.cos((centerLngLat(c.h)[1] * Math.PI) / 180);
      // Not beside another town dropped this round (their catchments merge, so the figures are stale), and someone must be left to serve it.
      if (dropped.some((d) => hexDistance(d.h, c.h) <= 8)) continue;
      const near = cities.some((o, k) => k !== i && !drop.has(k) && hexDistance(o.h, c.h) * HEX_KM * cos <= FILL_KM);
      if (!near) continue;
      drop.add(i); dropped.push(c);
    }
    if (!drop.size) return cities;
    cities = cities.filter((c, i) => !drop.has(i));
  }
}

/** A generated place needs this many people on its tile and the six round it, in the era's grid, to be a city then. */
const GATE_PEOPLE = Number(process.env.GATE_PEOPLE ?? 60000);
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
    .flatMap((f) => parseCities(readFileSync(`${root}/data/cities/${f}`, 'utf8'), f).map((c) => (f.startsWith('modern-') ? { ...c, gated: true } : c)));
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
  // The gap pool (data/make-gap-pool.py): each place's own tile, and the tiles round it, as grid slots.
  const pool = readFileSync(`${root}/data/cities-pool/geonames-pool.tsv`, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => {
    const [name, lat, lng] = l.split('\t'), h = onLand(Number(lng), Number(lat));
    if (h < 0) return [];
    const ring = [board.slot[h]];
    neighbours(h, (j) => { if (board.slot[j] >= 0) ring.push(board.slot[j]); });
    return [{ name, lat: Number(lat), lng: Number(lng), h, ring }];
  });
  const key = (n) => n.normalize('NFKD').replace(/[^a-z]/gi, '').toLowerCase();
  const offBoard = new Set(), cities = [], index = new Map(), out = [], report = [];
  for (const era of eras) {
    const mid = Math.round((era.start + era.end) / 2), grid = gridNear(mid);
    const candidates = [];
    for (const c of listed) {
      const great = c.great.some(([a, b]) => a <= era.end && b >= era.start);
      if (!great && !c.years.some(([a, b]) => a <= mid && b >= mid)) continue;
      // Generated places (data/make-modern-cities.py) are towns today of unknown age: they appear in an era only where
      // the population grid puts enough people on and round them (checked below, once the grid is read).
      const h = onLand(c.lng, c.lat);
      if (h < 0) { offBoard.add(c.name); continue; }
      candidates.push({ name: c.name, lng: c.lng, lat: c.lat, h, great, famed: c.great.length > 0, pop: 0, founded: c.years[0][0], gated: !!c.gated && !great });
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
    let chosen = cityTiles(candidates.filter((c) => !c.gated || c.near >= GATE_PEOPLE));
    if (era.start >= PRUNE_FROM) chosen = pruneByCatchment(chosen, grid, board);
    if (era.start >= GAP_FILL_FROM) chosen = [...chosen, ...fillGaps(chosen, grid, board, pool, mid)];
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
    report.push({ era: era.id, from: era.start, to: era.end, pool: candidates.map((c) => [c.lng, c.lat, c.gated && c.near < GATE_PEOPLE ? 0 : 1]), candidates: candidates.length, filled: chosen.filter((x) => x.filled).length, tiles: chosen.length, great: chosen.filter((c) => c.great).length });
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
  console.table(report.map(({ pool, ...r }) => r));
  console.log(`${listed} hand-listed places, ${data.cities.length} distinct city tiles used; no land tile within two steps: ${offBoard.length} (${offBoard.slice(0, 25).join(', ')})`);
}


