// City tiles vs people per region and era (owner: "not too many nor too little"):  node data/audit-cities-regions.mjs
// Prints each region's share of the world's people (population grid at the era's middle year) next to its share of city tiles.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Board, decodePopulation } from '../src/hex/board-data.ts';
import { centerLngLat } from '../src/hex/grid.ts';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => JSON.parse(readFileSync(`${root}/${p}`, 'utf8'));
const buf = (p) => { const b = readFileSync(`${root}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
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
const NAMES = ['Europe', 'MidEast+N.Af', 'S.Sahara', 'S.Asia', 'E.Asia', 'SE.Asia', 'C.Asia', 'N.Amer', 'L.Amer', 'Oceania'];
const meta = read('public/data/hex/meta.json'), cityTiles = read('public/data/hex/city-tiles.json');
const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), meta);
const eras = read('src/data/history-eras.json').eras;
const regionOfSlot = new Array(board.size);
for (let h = 0; h < board.slot.length; h++) { const s = board.slot[h]; if (s < 0) continue; const [lng, lat] = centerLngLat(h); regionOfSlot[s] = region(lng, lat); }
const popYears = meta.popYears;
console.log('era shares: people% / cities%   (flag = cities% under 60% or over 170% of people%)');
console.log('era'.padEnd(12) + 'tiles'.padStart(6) + NAMES.map((n) => n.padStart(14)).join(''));
for (const e of cityTiles.eras) {
  if (!e.tiles.length) continue;
  const era = eras.find((x) => x.id === e.id), mid = Math.round((era.start + era.end) / 2);
  const y = popYears.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  const grid = decodePopulation(buf(`public/data/hex/pop/${y}.bin`), board.size);
  const people = Object.fromEntries(NAMES.map((n) => [n, 0])), cnt = { ...people };
  for (let s = 0; s < board.size; s++) if (grid[s] && regionOfSlot[s]) people[regionOfSlot[s]] += grid[s];
  for (const [i] of e.tiles) cnt[region(cityTiles.cities[i][2], cityTiles.cities[i][3])]++;
  const tp = Object.values(people).reduce((a, b) => a + b, 0) || 1;
  console.log(e.id.padEnd(12) + String(e.tiles.length).padStart(6) + NAMES.map((n) => {
    const p = people[n] / tp * 100, c = cnt[n] / e.tiles.length * 100, flag = p > 3 && (c < p * 0.6 ? '-' : c > p * 1.7 ? '+' : ' ') || ' ';
    return `${p.toFixed(0)}/${c.toFixed(0)}${flag}`.padStart(14);
  }).join(''));
}

