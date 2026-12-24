// Headless checks of Tile mode's resources and yields (src/hex/deposits.ts, yields.ts; docs/YIELDS.md).
// Run from the repo root:   node data/test-yields.mjs [year]   (a year also prints its largest armies)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd(), load = (f) => import(pathToFileURL(`${repo}/${f}`).href);
const G = await load('src/hex/grid.ts'), B = await load('src/hex/board-data.ts'), C = await load('src/hex/cities.ts');
const D = await load('src/hex/deposits.ts'), Y = await load('src/hex/yields.ts'), { eraAt } = await load('src/history-eras.ts');
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } else console.log('ok  ', what); };

const meta = json('hex/meta.json'), board = new B.Board(buf('hex/board.bin'), buf('hex/owners.bin'), meta), props = json('polities-props.json'), tiles = json('hex/city-tiles.json');
board.cityOwners = (year, records, out) => C.applyCityOwners(tiles, board, year, records, out);
const food = new Uint8Array(board.size), production = new Uint8Array(board.size);
for (let s = 0; s < board.size; s++) { const y = B.landYields(board, s); food[s] = y.food; production[s] = y.production; }
const slot = (lng, lat) => board.slot[G.hexAt(lng, lat)];

// ---- Resources
let bad = [], lost = [], places = 0;
for (const d of D.DEPOSITS) for (const p of D.placesOf(d)) {
  places++;
  if (![p.lat, p.lng, p.reach, p.from].every((v) => Number.isFinite(v) || v === -Infinity) || Math.abs(p.lat) > 75 || Math.abs(p.lng) > 180 || p.reach < 1 || p.reach > 8 || p.from > p.to) bad.push(`${d.id} ${p.name}`);
}
check(!bad.length, `${D.DEPOSITS.length} resources with ${places} written places read cleanly ${bad.join(', ')}`);
check(new Set(D.DEPOSITS.map((d) => d.id)).size === D.DEPOSITS.length, 'resource names are unique');
const placed = D.layDeposits(board), named = new Set(placed.filter((p) => p.place).map((p) => `${D.DEPOSITS[p.kind].id} ${p.place}`));
for (const d of D.DEPOSITS) for (const p of D.placesOf(d)) if (!named.has(`${d.id} ${p.name}`)) lost.push(`${d.id} ${p.name}`);
check(!lost.length, `every written place finds a land tile ${lost.join(', ')}`);
check(placed.every((p) => board.isLand(p.s)), 'no resource lies on a lake');
const kindsIn = (year) => new Set([...D.depositsAt(placed, year).values()].map((f) => D.DEPOSITS[f.kind].id));
check(!kindsIn(-500).has('coal') && !kindsIn(1800).has('oil') && !kindsIn(1900).has('uranium') && kindsIn(2000).has('oil'), 'a resource appears only once it can be used');
const near = (year, id, lng, lat) => { const at = D.depositsAt(placed, year), list = [G.hexAt(lng, lat)]; G.neighbours(list[0], (j) => list.push(j)); G.neighbours(list[0], (j) => G.neighbours(j, (k) => list.push(k))); return list.some((h) => D.DEPOSITS[at.get(board.slot[h])?.kind]?.id === id); };
check(!near(1400, 'silver', -65.7, -19.6) && near(1600, 'silver', -65.7, -19.6), 'Potosi has silver in 1600 and not in 1400');
check(!near(1500, 'coffee', -47.5, -22.3) && near(1900, 'coffee', -47.5, -22.3), 'coffee reaches Sao Paulo in the 1800s');

// ---- Yields
const grid = (y) => B.decodePopulation(buf(`hex/pop/${y}.bin`), board.size);
const peopleIn = (year) => { const [a, c, t] = B.bracket(meta.popYears, year); return B.blendPopulation(grid(a), grid(c), t); };
export function world(year) {
  const people = peopleIn(year), owners = board.ownersAt(year, props), ids = new Map(), names = [''], holder = new Int32Array(board.size);
  for (let s = 0; s < board.size; s++) if (owners[s] >= 0) { const p = props[owners[s]], key = p.q || p.n; if (!ids.has(key)) { ids.set(key, names.length); names.push(p.n); } holder[s] = ids.get(key); }
  const cities = C.citiesAt(tiles, year).map((c) => ({ s: board.slot[c.h], people: people[board.slot[c.h]] ?? 0, great: c.great }));
  return { people, holder, names, y: Y.tileYields(board, { year, strength: eraAt(year)?.strength ?? 1, people, food, production, holder, cities, deposits: D.depositsAt(placed, year) }) };
}
const WORLD_ARMIES = { [-500]: [0.2, 2], 150: [0.6, 3], 1500: [0.8, 5], 1800: [3, 12], 1900: [6, 20], 1943: [40, 90], 2020: [18, 40] };
for (const [year, [lo, hi]] of Object.entries(WORLD_ARMIES)) {
  const w = world(Number(year)), { y } = w, all = y.troops.reduce((a, v) => a + v, 0) / 1e6;
  check(all >= lo && all <= hi, `armies in ${year}: ${all.toFixed(1)} million, expected ${lo} to ${hi}`);
  let ok = true;
  for (let s = 0; s < board.size; s++) for (const v of [y.food[s], y.production[s], y.luxuries[s], y.influence[s], y.troops[s]]) if (!Number.isFinite(v) || v < 0) ok = false;
  check(ok && y.influence.every((v) => v <= 1), `yields in ${year} are finite, never negative, influence at most 1`);
  const sums = new Map(); for (let s = 0; s < board.size; s++) if (w.holder[s]) sums.set(w.holder[s], (sums.get(w.holder[s]) ?? 0) + y.troops[s]);
  check([...y.holders].every(([k, h]) => Math.abs(h.troops - sums.get(k)) < 1e-6 * Math.max(1, h.troops)), `every army in ${year} is the sum of its tiles`);
}
const rome = world(150), at = slot(12.49, 41.89), far = slot(8, 33.5);
check(rome.y.influence[at] > 0.95 && rome.y.influence[at] > rome.y.influence[far], 'influence is strongest at the great city');
const id = rome.holder[at], army = rome.y.holders.get(id);
check(rome.names[id] === 'Roman Empire' && army.troops > 250e3 && army.troops < 900e3, `the Roman army in 150 CE comes to ${Math.round(army.troops / 1e3)}K`);
check(army.tier.tier >= 4, `Rome is a ${army.tier.name}`);
const known = Y.tileYields(board, { year: 150, strength: 1, people: rome.people, food, production, holder: rome.holder, cities: [], deposits: new Map(), armies: new Map([[id, 400000]]) });
check(Math.abs(known.holders.get(id).troops - 400000) < 1 && !known.holders.get(id).estimated, 'a known army keeps its size');
const start = performance.now(); world(1900);
check(performance.now() - start < 2500, `a year takes ${Math.round(performance.now() - start)} ms with its files`);

const show = process.argv[2];
if (show) {
  const w = world(Number(show));
  for (const [k, h] of [...w.y.holders].sort((a, c) => c[1].troops - a[1].troops).slice(0, 14)) console.log(w.names[k].padEnd(34), h.tier.name.padEnd(12), `${(h.people / 1e6).toFixed(1)}M people`, `${Math.round(h.troops / 1e3)}K troops`, `food ${Math.round(h.food)}`, `prod ${Math.round(h.production)}`, `lux ${Math.round(h.luxuries)}`, [...h.resources].map(([r, c]) => `${D.DEPOSITS[r].id}${c}`).join(' '));
}
console.log(failures ? `\n${failures} check(s) failed` : '\nall yield checks passed');
process.exit(failures ? 1 : 0);
