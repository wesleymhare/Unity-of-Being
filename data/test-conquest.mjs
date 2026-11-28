// Headless checks of the hex Conquest rules (src/hex/conquest.ts, docs/TILES.md "Conquest").
// Run from the repo root:   node data/test-conquest.mjs   (npm run test:conquest-hex)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const C = await import(pathToFileURL(`${repo}/src/hex/conquest.ts`).href);
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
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
const fresh = () => new C.Campaign(board, owners, seeds, people, wealth, 7);
const id = (camp, name) => camp.nations.find((n) => n.name === name)?.id;

// Tech table.
check(Math.abs(C.techMult('Depression and World War II') / C.techMult('The Long 19th Century') - 1.8) < 0.01, 'a Depression-era soldier ≈ 1.8 Belle Époque soldiers');
check(C.techMult('Depression and World War II') / C.techMult('Iron Age') >= 19, 'and ≈ 20 Iron Age soldiers');

let camp = fresh();
check(camp.nations.length > 100, `nations in ${YEAR}: ${camp.nations.length}`);
// Two land neighbours of some size.
let a = 0, b = 0;
for (const n of camp.nations) {
  if (camp.tilesOf(n.id).length < 30) continue;
  const other = [...camp.neighboursOf(n.id)].find((m) => camp.tilesOf(m).length >= 30);
  if (other) { a = n.id; b = other; break; }
}
check(a && b, `found neighbours: ${camp.nation(a)?.name} and ${camp.nation(b)?.name}`);
const setTroops = (c, x, y, ratio) => { c.nation(y).troops = 1000; c.nation(x).troops = (1000 * c.nation(y).mult * ratio) / c.nation(x).mult; };

check(camp.attack(a, b, 10).reason === 'Declare war first', 'attacking without declaring war is refused');
camp.declare(a, b);
setTroops(camp, a, b, 0.9);
let r = camp.attack(a, b, camp.nation(a).troops);
check(!r.ok && r.taken.length === 0 && camp.nation(a).troops < 1e-6, 'R = 0.9 fails, takes nothing and loses all committed troops');

camp = fresh(); camp.declare(a, b); setTroops(camp, a, b, 1.0001);
const before = camp.tilesOf(b).length;
r = camp.attack(a, b, camp.nation(a).troops);
check(r.ok && r.taken.length === 1 && Math.abs(r.core - 0.51) < 0.001, `the narrowest win takes exactly 1 tile at 51% core (${r.taken.length}, ${(r.core * 100).toFixed(1)}%)`);
check(camp.owner[r.taken[0]] === a && camp.tilesOf(b).length === before - 1, 'the taken tile changes hands whole');
camp = fresh(); camp.declare(a, b); setTroops(camp, a, b, 1.05);
r = camp.attack(a, b, camp.nation(a).troops);
check(r.ok && r.taken.length === Math.round(0.025 * before), `R = 1.05 takes 2.5% of their tiles (${r.taken.length} of ${before})`);

camp = fresh(); camp.declare(a, b); setTroops(camp, a, b, 2);
const half = camp.tilesOf(b).length;
r = camp.attack(a, b, camp.nation(a).troops);
check(r.ok && Math.abs(r.taken.length - Math.round(half / 2)) <= 1 && Math.abs(r.core - 0.755) < 0.01, `R = 2 takes half the tiles at 75.5% core (${r.taken.length}/${half})`);

camp = fresh(); camp.declare(a, b); setTroops(camp, a, b, 3.2);
r = camp.attack(a, b, camp.nation(a).troops);
check(r.annexed && r.core === 1 && !camp.nation(b).alive && camp.tilesOf(b).length === 0, 'R ≥ 3 annexes every tile at 100% core');

// Sea landing: two coastal nations with no shared border.
camp = fresh();
let x = 0, y = 0, landing = -1;
outer: for (const n of camp.nations) {
  if (camp.tilesOf(n.id).length < 20 || !camp.hasCoast(n.id)) continue;
  for (const m of camp.nations) {
    if (m.id === n.id || camp.tilesOf(m.id).length < 20 || !camp.hasCoast(m.id) || camp.front(n.id, m.id).length) continue;
    x = n.id; y = m.id; landing = camp.tilesOf(m.id).find((t) => board.coastal[t]); break outer;
  }
}
camp.declare(x, y); setTroops(camp, x, y, 1.5);
check(camp.attack(x, y, camp.nation(x).troops).reason?.startsWith('No shared border'), `no border, no landing tile: refused (${camp.nation(x).name} vs ${camp.nation(y).name})`);
r = camp.attack(x, y, camp.nation(x).troops, landing);
check(r.ok && r.taken.includes(landing), 'a sea landing on a coastal tile takes that tile first');

// Time: core grows, wealth accrues, and a second of game time stays fast with every nation thinking.
camp = fresh(); camp.player = a; for (const n of camp.nations) n.ai = false;
camp.declare(a, b); setTroops(camp, a, b, 1.0001); r = camp.attack(a, b, camp.nation(a).troops);
const t0 = performance.now();
for (let i = 0; i < 100; i++) camp.tick(0.1);
const ms = (performance.now() - t0) / 10;
const busy = fresh(); const t1 = performance.now(); for (let i = 0; i < 100; i++) busy.tick(0.1); const aiMs = (performance.now() - t1) / 10;
check(Math.abs(camp.core[r.taken[0]] - (r.core + 0.1)) < 0.005, `core rises 10 points over 10 s (${(r.core * 100).toFixed(0)}% → ${(camp.core[r.taken[0]] * 100).toFixed(0)}%)`);
check(camp.nation(a).treasury > 0, 'treasury accrues');
check(ms < 60 && aiMs < 60, `one game second of ticks: ${ms.toFixed(1)} ms; with every computer nation thinking ${aiMs.toFixed(1)} ms`);

console.log(failures ? `\n${failures} check(s) failed` : '\nall conquest checks passed');
process.exit(failures ? 1 : 0);
