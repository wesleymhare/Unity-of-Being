// Headless checks of the Tiles board data and rules (docs/TILES.md).
// Run from the repo root:   node data/test-tiles.mjs   (npm run test:tiles)
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const G = await import(pathToFileURL(`${repo}/src/hex/grid.ts`).href);
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } else console.log('ok  ', what); };

// Grid: a point maps back to the hex whose centre it is, and neighbours are mutual.
let roundTrip = true, mutual = true;
for (let i = 0; i < G.CELLS; i += 997) {
  const [lng, lat] = G.centerLngLat(i);
  if (G.hexAt(lng, lat) !== i) roundTrip = false;
  G.neighbours(i, (j) => { let back = false; G.neighbours(j, (k) => { if (k === i) back = true; }); if (!back) mutual = false; });
}
check(roundTrip, 'hex centres round-trip through hexAt');
check(mutual, 'neighbours are mutual (including across the date line)');

const meta = json('hex/meta.json');
const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), meta);
const props = json('polities-props.json');
check(board.size > 80000 && board.size < 90000, `board has a plausible number of hexes (${board.size})`);
const land = (lng, lat) => { const s = board.slot[G.hexAt(lng, lat)]; return s >= 0 && board.isLand(s); };
check(!land(15.5, 43.0), 'the middle of the Adriatic is sea');
check(land(12.5, 41.9) && land(-74.0, 40.7) && land(116.4, 39.9), 'Rome, New York and Beijing are land');

// Ownership.
const owner = (year, lng, lat) => props[board.ownersAt(year, props)[board.slot[G.hexAt(lng, lat)]]]?.n;
check(owner(150, 12.5, 41.9) === 'Roman Empire', `Rome in 150 CE is held by the Roman Empire (${owner(150, 12.5, 41.9)})`);
check(/United States/.test(owner(2000, -98, 39) ?? ''), `Kansas in 2000 is held by the United States (${owner(2000, -98, 39)})`);

// Yields stay in range.
let yieldsOk = true;
const food = new Uint8Array(board.size);
for (let s = 0; s < board.size; s++) { const y = D.landYields(board, s); food[s] = y.food; if (y.food < 0 || y.food > 6 || y.production < 0 || y.production > 4) yieldsOk = false; }
check(yieldsOk, 'food 0..6 and production 0..4 everywhere');

// Population grids: present, world totals plausible, blending stays between the two years.
check(Array.isArray(meta.popYears) && meta.popYears.length >= 30, `population years listed (${meta.popYears?.length})`);
const grid = (y) => D.decodePopulation(buf(`hex/pop/${y}.bin`), board.size);
const total = (a) => a.reduce((s, v) => s + v, 0) / 1e6;
const expect = { 1500: [400, 520], 1900: [1500, 1800], 2000: [5900, 6300] };
for (const [y, [lo, hi]] of Object.entries(expect)) {
  const t = total(grid(Number(y)));
  check(t >= lo && t <= hi, `world population ${y} within ${lo}-${hi} M (${t.toFixed(0)} M)`);
}
const a = grid(1500), c = grid(1600), mid = total(D.blendPopulation(a, c, 0.5));
check(mid > Math.min(total(a), total(c)) * 0.97 && mid < Math.max(total(a), total(c)) * 1.03, `1550 blend lies between 1500 and 1600 (${mid.toFixed(0)} M)`);
check(JSON.stringify(D.bracket(meta.popYears, 1550)) === JSON.stringify([1500, 1600, 0.5]), 'bracket(1550) = 1500..1600 at 0.5');

// Economy from the grid: Rome's tile holds at least its recorded city.
const econ = D.economyAt(board, 150, json('maddison.json'), food, D.blendPopulation(grid(100), grid(200), 0.5));
const rome = board.slot[G.hexAt(12.49, 41.89)];
check(econ.people[rome] >= 700e3, `Rome's tile in 150 CE has at least its city (${Math.round(econ.people[rome] / 1e3)}K)`);
check(econ.gold.every((g, i) => g >= 0 && Math.abs(g - econ.gdp[i] / D.USD_PER_GOLD) < 1e-6), 'gold is each tile\'s output in kg of gold');
const empire = (() => { const own = board.ownersAt(150, props); let kg = 0; for (let s = 0; s < board.size; s++) if (props[own[s]]?.n === 'Roman Empire') kg += econ.gold[s]; return kg / 1000; })();
check(empire > 800 && empire < 3000, `Roman Empire gold in 150 CE sums to ${empire.toFixed(0)} t (polity sheet ~1,500 t)`);

// Cities and wonders.
check(meta.cities.length > 1500, `cities loaded (${meta.cities.length})`);
const giza = meta.wonders.find((w) => w.q === 'Q37200');
check(giza && D.wonderStands(giza, -2000) && !D.wonderStands(giza, -3000), 'the Great Pyramid stands from its building date');
check(existsSync(`${repo}/public/data/hex/pop/2025.bin`), 'latest population grid present');

console.log(failures ? `\n${failures} check(s) failed` : '\nall tiles checks passed');
process.exit(failures ? 1 : 0);
