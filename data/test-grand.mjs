// Headless checks of Grand strategy (src/grand/grand.ts, docs/MODES.md "Grand strategy").
// Run from the repo root:   node data/test-grand.mjs   (npm run test:grand)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const G = await import(pathToFileURL(`${repo}/src/grand/grand.ts`).href);
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
const C = await import(pathToFileURL(`${repo}/src/hex/cities.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } else console.log('ok  ', what); };

const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json'));
const props = json('polities-props.json');
const YEAR = 1500;
const owners = board.ownersAt(YEAR, props);
const people = D.decodePopulation(buf(`hex/pop/${YEAR}.bin`), board.size);
const wealth = Float64Array.from(people, (p) => (p * 1000) / D.USD_PER_GOLD);
const groups = new Map();
for (let t = 0; t < board.size; t++) {
  const k = owners[t]; if (k < 0) continue;
  const p = props[k], key = p.q || p.n;
  if (!groups.has(key)) groups.set(key, { key, name: p.n, colour: p.c, tech: 'Renaissance', records: new Set() });
  groups.get(key).records.add(k);
}
const seeds = [...groups.values()].map((g) => ({ ...g, records: [...g.records] }));
const towns = C.citiesAt(json('hex/city-tiles.json'), YEAR).map((c) => ({ t: board.slot[c.h], name: c.name })).filter((c) => c.t >= 0);

const t0 = performance.now();
const game = new G.Grand(board, owners, seeds, people, wealth, towns, 3);
console.log(`set up in ${Math.round(performance.now() - t0)} ms`);
const land = [...Array(board.size).keys()].filter((t) => game.owner[t]);
check(land.every((t) => game.province[t] >= 0), 'every owned tile is in a province');
check(game.provinces.every((p) => new Set(p.tiles.map((t) => game.owner[t])).size === 1), 'no province crosses a border');
const sizes = game.provinces.map((p) => p.tiles.length).sort((a, b) => a - b), mean = land.length / game.provinces.length;
console.log(`${game.provinces.length} provinces, mean ${mean.toFixed(1)} tiles, median ${sizes[sizes.length >> 1]}, biggest ${sizes[sizes.length - 1]}`);
check(mean > 8 && mean < 22, 'provinces are about the right size');
check(game.provinces.filter((p) => p.name).length > 300, 'many take the name of a town');

// A strong attack takes whole provinces.
for (const n of game.nations) n.ai = false;
let a = 0, b = 0;
for (const n of game.nations) {
  if (game.countOf(n.id) < 80) continue;
  const other = [...game.neighboursOf(n.id)].find((m) => game.countOf(m) >= 80);
  if (other) { a = n.id; b = other; break; }
}
game.nation(b).troops = 1000; game.nation(a).troops = 100000;
const before = new Map(game.provinces.map((p, k) => [k, p.tiles.filter((t) => game.owner[t] === b).length]));
check(game.attack(a, b, 6000).ok, 'a front opens');
for (let i = 0; i < 600 && game.waves.length; i++) game.tick(0.1);
const touched = game.provinces.map((p, k) => ({ k, was: before.get(k), now: p.tiles.filter((t) => game.owner[t] === b).length })).filter((x) => x.was > 0 && x.now < x.was);
const whole = touched.filter((x) => x.now === 0).length;
console.log(`${touched.length} provinces touched, ${whole} taken whole`);
check(whole >= Math.max(1, touched.length - 2), 'the front finishes a province before moving on');

// The computer plays on.
const busy = new G.Grand(board, owners, seeds, people, wealth, towns, 9);
for (let i = 0; i < 900; i++) busy.tick(0.1);
check(busy.waves.length >= 0 && busy.log.length > 0, `computer nations act (${busy.log.length} events)`);

// One click, one province.
{
  const one = new G.Grand(board, owners, seeds, people, wealth, towns, 5);
  for (const n of one.nations) n.ai = false;
  one.nation(b).troops = 2000; one.nation(a).troops = 500000;
  const aim = one.front(a, b)[0], k = one.province[aim], price = one.priceOf(a, aim);
  one.attack(a, b, 400000, aim); one.setGoal(a, b, aim);
  for (let i = 0; i < 900 && one.waves.length; i++) one.tick(0.1);
  check(one.provinces[k].tiles.every((t) => one.owner[t] === a), 'a front sent for one province takes it');
  check(!one.waves.length && one.nation(a).troops > 300000, 'and goes home when it has');
  const spent = one.tilesOf(a).filter((t) => one.start[t] === b && one.province[t] !== k).length;
  check(spent < 12, `little else is taken on the way (${spent} tiles)`);
  check(price > 0 && Number.isFinite(price), 'its price is known beforehand');
}

if (failures) { console.log(`${failures} failed`); process.exit(1); }
console.log('all grand strategy checks passed');
