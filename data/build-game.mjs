/**
 * Bakes the tile maps for the strategy game (game.html) from the map's own data.
 *
 *   public/data/game/grid.json     the world as square tiles on the equal-area Equal Earth projection:
 *                                  run-length pairs [value, length]; -1 outside the globe, 0 water,
 *                                  1..11 land, where (value - 1) / 10 is how well the climate feeds people
 *   public/data/game/<year>.json   who holds each tile at that year's start: nations, their parts
 *                                  (one per map polity, which is what researched figures are keyed on)
 *                                  and run-length pairs [part index + 1 (0 = unclaimed), length]
 *
 * Run from the repo root, after the polity data changes:   node data/build-game.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const YEARS = [-500, 1, 400, 800, 1200, 1444, 1648, 1815, 1914, 1950, 2000];
const WIDTH = 720;
const LAT_TOP = 78;
const LAT_BOTTOM = -56;
/** Realms played as one nation. Every other realm member (Holy Roman Empire states...) plays on its own. */
const MERGED_REALMS = new Set([
  'British Empire', 'French Third Republic', 'French Fourth Republic', 'Spanish Empire',
  'Portuguese Empire', 'Netherlands', 'Russian Federation',
]);
/** Köppen classes in koppen.bin order (see src/biomes.ts); the number is how well the climate feeds people. */
const KOPPEN = ['', 'Af', 'Am', 'As', 'Aw', 'BSh', 'BSk', 'BWh', 'BWk', 'Cfa', 'Cfb', 'Cfc', 'Csa', 'Csb', 'Csc',
  'Cwa', 'Cwb', 'Cwc', 'Dfa', 'Dfb', 'Dfc', 'Dfd', 'Dsa', 'Dsb', 'Dsc', 'Dsd', 'Dwa', 'Dwb', 'Dwc', 'Dwd', 'EF', 'ET'];
const FERTILITY = {
  Af: 0.5, Am: 0.7, As: 0.6, Aw: 0.6, BSh: 0.35, BSk: 0.3, BWh: 0.06, BWk: 0.08, Cfa: 1, Cfb: 1, Cfc: 0.4,
  Csa: 0.9, Csb: 0.8, Csc: 0.4, Cwa: 1, Cwb: 0.8, Cwc: 0.4, Dfa: 0.8, Dfb: 0.6, Dfc: 0.12, Dfd: 0.05,
  Dsa: 0.6, Dsb: 0.45, Dsc: 0.12, Dsd: 0.05, Dwa: 0.7, Dwb: 0.55, Dwc: 0.12, Dwd: 0.05, EF: 0, ET: 0.04,
};

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

// ---- Equal Earth projection ------------------------------------------------
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796;
const M = Math.sqrt(3) / 2;
const RAD = Math.PI / 180;
function projectLat(lat) {
  const t = Math.asin(M * Math.sin(lat * RAD));
  const t2 = t * t, t6 = t2 * t2 * t2;
  return {
    y: t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)),
    // x = longitude (radians) * k
    k: Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
  };
}
const X_MAX = Math.PI * projectLat(0).k;
const CELL = (2 * X_MAX) / WIDTH;
const Y_TOP = projectLat(LAT_TOP).y;
const HEIGHT = Math.ceil((Y_TOP - projectLat(LAT_BOTTOM).y) / CELL);
const toGrid = (lng, lat) => {
  const p = projectLat(lat);
  return [(lng * RAD * p.k + X_MAX) / CELL, (Y_TOP - p.y) / CELL];
};

/** Calls paint(index) for every tile whose centre is inside the polygon (rings: outer first, then holes). */
function fillPolygon(rings, paint) {
  const edges = [];
  let top = Infinity, bottom = -Infinity;
  for (const ring of rings) {
    const pts = ring.map(([lng, lat]) => toGrid(lng, lat));
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (a[1] === b[1]) continue;
      edges.push(a[1] < b[1] ? [a, b] : [b, a]);
      top = Math.min(top, a[1], b[1]);
      bottom = Math.max(bottom, a[1], b[1]);
    }
  }
  for (let row = Math.max(0, Math.ceil(top - 0.5)); row < HEIGHT && row + 0.5 < bottom; row++) {
    const y = row + 0.5;
    const xs = [];
    for (const [a, b] of edges) {
      if (y >= a[1] && y < b[1]) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let col = Math.max(0, Math.ceil(xs[i] - 0.5)); col < WIDTH && col + 0.5 < xs[i + 1]; col++) paint(row * WIDTH + col);
    }
  }
}
function polygons(geometry) {
  if (geometry?.type === 'Polygon') return [geometry.coordinates];
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates;
  return (geometry?.geometries ?? []).flatMap(polygons);
}

function runs(values) {
  const out = [];
  for (let i = 0; i < values.length;) {
    let j = i + 1;
    while (j < values.length && values[j] === values[i]) j++;
    out.push(values[i], j - i);
    i = j;
  }
  return out;
}

// ---- The shared land grid ---------------------------------------------------
const koppenRaw = readFileSync('public/data/koppen.bin');
const kw = koppenRaw.readUInt16LE(0), kh = koppenRaw.readUInt16LE(2);
const koppen = new Uint8Array(kw * kh);
for (let o = 4, i = 0; o < koppenRaw.length; o += 3) {
  const length = koppenRaw.readUInt16LE(o + 1);
  koppen.fill(koppenRaw[o], i, i + length);
  i += length;
}

const land = new Uint8Array(WIDTH * HEIGHT);
// land.geojson keeps Afro-Eurasia in a frame shifted by -360 degrees (data/geo_labels.py, load_land),
// so a polygon reaching past the antimeridian is also painted shifted back.
function paintBothFrames(geometry, value) {
  for (const rings of polygons(geometry)) {
    const west = rings[0].some(([lng]) => lng < -180.5);
    for (const shift of west ? [0, 360] : [0]) {
      fillPolygon(rings.map((ring) => ring.map(([lng, lat]) => [lng + shift, lat])), (i) => { land[i] = value; });
    }
  }
}
for (const f of read('public/data/land.geojson').features) paintBothFrames(f.geometry, 1);
for (const f of read('public/data/lakes.geojson').features) {
  if (f.properties.s !== undefined || f.properties.e !== undefined) continue; // lakes that only exist in some years
  paintBothFrames(f.geometry, 0);
}

const grid = new Int8Array(WIDTH * HEIGHT);
const rowLat = [], rowLngPerTile = []; // lets the game tell where in the world a tile is
for (let row = 0; row < HEIGHT; row++) {
  const y = Y_TOP - (row + 0.5) * CELL;
  let lo = -90, hi = 90;
  for (let n = 0; n < 40; n++) { const mid = (lo + hi) / 2; if (projectLat(mid).y < y) lo = mid; else hi = mid; }
  const lat = lo;
  const { k } = projectLat(lat);
  rowLat.push(Math.round(lat * 100) / 100);
  rowLngPerTile.push(Math.round((CELL / k / RAD) * 1e4) / 1e4);
  for (let col = 0; col < WIDTH; col++) {
    const lng = (((col + 0.5) * CELL - X_MAX) / k) / RAD;
    const i = row * WIDTH + col;
    if (lng < -180 || lng > 180) { grid[i] = -1; continue; }
    if (!land[i]) continue;
    const kr = Math.min(kh - 1, Math.max(0, Math.floor(((90 - lat) / 180) * kh)));
    const kc = Math.min(kw - 1, Math.max(0, Math.floor(((lng + 180) / 360) * kw)));
    const code = KOPPEN[koppen[kr * kw + kc]];
    grid[i] = 1 + Math.round((code ? FERTILITY[code] : 0.5) * 10);
  }
}
mkdirSync('public/data/game', { recursive: true });
writeFileSync('public/data/game/grid.json', JSON.stringify({
  width: WIDTH, height: HEIGHT, cellKm2: Math.round((CELL * 6371) ** 2), years: YEARS, rowLat, rowLngPerTile, runs: runs(grid),
}));
console.log(`grid ${WIDTH}x${HEIGHT}, ${grid.reduce((n, v) => n + (v > 0 ? 1 : 0), 0)} land tiles`);

// ---- One file per start year ------------------------------------------------
const props = read('public/data/polities-props.json');
const shapes = read('public/data/polities.geojson').features;

for (const year of YEARS) {
  const active = props.filter((p) => !p.g && p.s <= year && year <= p.e).sort((a, b) => b.sz - a.sz);
  const parts = []; // { n, q, nation, props, shapes }
  const byKey = new Map();
  for (const p of active) {
    const key = p.q || p.n;
    let part = byKey.get(key);
    if (!part) {
      part = { n: p.n, q: p.q, realm: MERGED_REALMS.has(p.m) ? p.m : p.n, c: p.c, at: [p.lx, p.ly], keys: [] };
      byKey.set(key, part);
      parts.push(part);
    }
    part.keys.push(p.k);
  }
  const owner = new Int16Array(WIDTH * HEIGHT);
  // Largest first, so small states drawn inside large ones stay on top.
  parts.forEach((part, index) => {
    for (const k of part.keys) {
      for (const rings of polygons(shapes[k].geometry)) {
        fillPolygon(rings, (i) => { if (grid[i] > 0) owner[i] = index + 1; });
      }
    }
  });
  const count = new Array(parts.length + 1).fill(0);
  for (const v of owner) count[v]++;
  // A state smaller than one tile still gets the land tile nearest its label point.
  parts.forEach((part, index) => {
    if (count[index + 1]) return;
    const [cx, cy] = toGrid(...part.at);
    let best = -1, bestDistance = 16;
    for (let row = Math.max(0, Math.floor(cy) - 3); row <= Math.min(HEIGHT - 1, Math.floor(cy) + 3); row++) {
      for (let col = Math.max(0, Math.floor(cx) - 3); col <= Math.min(WIDTH - 1, Math.floor(cx) + 3); col++) {
        const i = row * WIDTH + col;
        const distance = (col + 0.5 - cx) ** 2 + (row + 0.5 - cy) ** 2;
        if (grid[i] > 0 && distance < bestDistance && (owner[i] === 0 || count[owner[i]] > 1)) { best = i; bestDistance = distance; }
      }
    }
    if (best < 0) return;
    count[owner[best]]--;
    owner[best] = index + 1;
    count[index + 1] = 1;
  });

  const nations = [];
  const nationOf = new Map();
  const outParts = [];
  const remap = new Int16Array(parts.length + 1);
  parts.forEach((part, index) => {
    if (!count[index + 1]) return;
    let nation = nationOf.get(part.realm);
    if (nation === undefined) {
      nation = nations.length;
      nationOf.set(part.realm, nation);
      nations.push({ n: part.realm, c: part.c }); // parts are sorted by size: the largest gives the colour
    }
    outParts.push({ n: part.n, q: part.q, nation });
    remap[index + 1] = outParts.length;
  });
  const owners = Array.from(owner, (v) => remap[v]);
  writeFileSync(`public/data/game/${year}.json`, JSON.stringify({ year, nations, parts: outParts, runs: runs(owners) }));
  const lost = parts.length - outParts.length;
  console.log(`${year}: ${nations.length} nations, ${outParts.length} parts${lost ? `, ${lost} too small or hidden to place` : ''}`);
}
