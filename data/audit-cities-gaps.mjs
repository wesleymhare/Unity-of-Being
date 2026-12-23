// City gaps and crowding per era, measured on the population grid (owner, 18 Dec 2026: "an absurd amount of cities
// but also big gaps"):   node data/audit-cities-gaps.mjs [era-id ...]
//  - Gap: people living more than GAP_KM from the nearest city tile; the biggest clumps of them, by 6-degree cell.
//  - Crowding: city tiles whose catchment (the tiles nearer to them than to any other city) holds under CROWD_FRACTION
//    of an even share of the era's people; ordinary towns serving almost nobody.
// Reads public/data/hex/city-tiles.json and the grids; writes nothing.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Board, decodePopulation } from '../src/hex/board-data.ts';
import { CELLS, centerLngLat, neighbours } from '../src/hex/grid.ts';

// Same regions as data/audit-cities-regions.mjs (which prints on import, so the function is repeated here).
export function region(lng, lat) {
  if (lng < -30) return lat > 12 ? 'N.Amer' : 'L.Amer';
  if (lng > 110 && lat < -8) return 'Oceania';
  if (lng < 62 && lat >= 36) return lng < 52 || lat < 50 ? 'Europe' : 'C.Asia';
  if (lng < 62 && lat >= 12) return 'MidEast+N.Af';
  if (lng < 52) return 'S.Sahara';
  if (lng < 93 && lat < 36) return 'S.Asia';
  if (lng >= 92 && lat < 22 && lng < 112) return 'SE.Asia';
  if (lng >= 95 && lat < 10) return 'SE.Asia';
  if (lat >= 50 || lng < 75) return 'C.Asia';
  return 'E.Asia';
}

export const GAP_KM = Number(process.env.GAP_KM ?? 250);
const CROWD_FRACTION = Number(process.env.CROWD_FRACTION ?? 0.15);
const HEX_KM = 62.5;
const CELL = Number(process.env.CELL ?? 6), TOP = Number(process.env.TOP ?? 8);
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => JSON.parse(readFileSync(`${root}/${p}`, 'utf8'));
const buf = (p) => { const b = readFileSync(`${root}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

export function measure(board, grid, cityHexes, cityIds) {
  const dist = new Int32Array(CELLS).fill(-1), owner = new Int32Array(CELLS).fill(-1);
  let edge = [];
  cityHexes.forEach((h, i) => { if (dist[h] < 0) { dist[h] = 0; owner[h] = cityIds[i]; edge.push(h); } });
  // Multi-source breadth-first search over every cell (sea included), so an island is near the coast it faces.
  while (edge.length) {
    const next = [];
    for (const h of edge) neighbours(h, (j) => { if (j >= 0 && j < CELLS && dist[j] < 0) { dist[j] = dist[h] + 1; owner[j] = owner[h]; next.push(j); } });
    edge = next;
  }
  return { dist, owner };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1].replace(/\//g, process.platform === 'win32' ? '\\' : '/')) {
  const meta = read('public/data/hex/meta.json'), ct = read('public/data/hex/city-tiles.json');
  const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), meta);
  const eras = read('src/data/history-eras.json').eras;
  const hexOfSlot = new Int32Array(board.size);
  for (let h = 0; h < board.slot.length; h++) if (board.slot[h] >= 0) hexOfSlot[board.slot[h]] = h;
  const only = process.argv.slice(2);
  for (const e of ct.eras) {
    if (!e.tiles.length || (only.length && !only.includes(e.id))) continue;
    const era = eras.find((x) => x.id === e.id), mid = Math.round((era.start + era.end) / 2);
    const y = meta.popYears.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
    const grid = decodePopulation(buf(`public/data/hex/pop/${y}.bin`), board.size);
    const { dist, owner } = measure(board, grid, e.tiles.map(([i]) => ct.cities[i][1]), e.tiles.map(([i]) => i));
    let total = 0, far = 0, farRegion = {}, cells = new Map(), catch_ = new Map();
    for (let s = 0; s < board.size; s++) {
      const p = grid[s]; if (!p) continue;
      const h = hexOfSlot[s], [lng, lat] = centerLngLat(h);
      total += p;
      catch_.set(owner[h], (catch_.get(owner[h]) ?? 0) + p);
      const km = dist[h] * HEX_KM * Math.cos((lat * Math.PI) / 180);
      if (km > GAP_KM) {
        far += p; const r = region(lng, lat); farRegion[r] = (farRegion[r] ?? 0) + p;
        const key = `${Math.floor(lng / CELL) * CELL},${Math.floor(lat / CELL) * CELL}`, c = cells.get(key) ?? { p: 0, sx: 0, sy: 0 };
        c.p += p; c.sx += p * lng; c.sy += p * lat; cells.set(key, c);
      }
    }
    const share = total / e.tiles.length, crowded = e.tiles.filter(([i, great]) => !great && (catch_.get(i) ?? 0) < share * CROWD_FRACTION);
    const gaps = [...cells.values()].sort((a, b) => b.p - a.p).slice(0, TOP).map((c) => `${(c.sx / c.p).toFixed(0)}E,${(c.sy / c.p).toFixed(0)}N ${(c.p / 1e6).toFixed(2)}M`);
    console.log(`${e.id.padEnd(11)} cities ${String(e.tiles.length).padStart(4)}  people ${(total / 1e6).toFixed(0).padStart(5)}M  >${GAP_KM}km from a city: ${(far / total * 100).toFixed(1).padStart(4)}%  redundant ordinary towns: ${String(crowded.length).padStart(4)} (${(crowded.length / e.tiles.length * 100).toFixed(0)}%)`);
    console.log(`    gaps by region: ${Object.entries(farRegion).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([r, p]) => `${r} ${(p / 1e6).toFixed(1)}M`).join(', ') || '-'}`);
    console.log(`    biggest gap clumps: ${gaps.join(' | ') || '-'}`);
  }
}
