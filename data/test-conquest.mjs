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

const run = (c, seconds) => { for (let i = 0; i < seconds * 10; i++) c.tick(0.1); };
const quiet = () => { const c = fresh(); for (const n of c.nations) n.ai = false; return c; };
const finish = (c) => { for (let i = 0; i < 6000 && (c.waves.length || c.fleets.length); i++) c.tick(0.1); };

camp = quiet();
const before = camp.tilesOf(b).length, mine = camp.tilesOf(a).length;
setTroops(camp, a, b, 0.3);
let r = camp.attack(a, b, camp.nation(a).troops);
check(r.ok && camp.nation(a).war.has(b) && camp.nation(b).war.has(a), 'attacking is war, with no declaration first');
check(camp.tilesOf(b).length === before && camp.nation(a).troops < 1e-6, 'the troops leave at once and the front has not moved yet');
camp.tick(0.1);
const early = before - camp.tilesOf(b).length;
finish(camp);
const taken = before - camp.tilesOf(b).length;
check(early < taken && taken > 0 && taken < before, `a small army advances tile by tile and runs out (${early} at first, ${taken} of ${before})`);
check(camp.tilesOf(a).length === mine + taken && camp.tilesOf(a).some((t) => camp.core[t] < 1), 'taken tiles change hands below full core');

camp = quiet(); setTroops(camp, a, b, 40); camp.nation(b).ratio = 0; // no regrowth, so the sizes stay as set
camp.attack(a, b, camp.nation(a).troops); finish(camp);
check(!camp.nation(b).alive && camp.countOf(b) === 0 && camp.waves.length === 0, 'a far stronger army annexes the whole nation');
check(camp.nation(a).troops > 0, 'and the troops left over come home');

camp = quiet(); camp.nation(a).troops = 1000; camp.attack(a, b, 800); camp.retreat(a, b);
check(Math.abs(camp.nation(a).troops - 800) < 1e-6 && !camp.waves.length, 'calling an attack back loses a quarter of it');

camp = quiet(); camp.nation(a).mult = camp.nation(b).mult = 1; camp.nation(a).troops = 1000; camp.nation(b).troops = 1000;
camp.attack(a, b, 700); camp.attack(b, a, 500);
check(camp.waves.length === 1 && camp.waves[0].att === a && Math.abs(camp.waves[0].troops - 200) < 1e-6, 'opposing fronts cancel each other');

// Open land.
camp = quiet();
const settler = camp.nations.find((n) => camp.front(n.id, 0).length > 5 && camp.countOf(n.id) > 10);
const had = camp.countOf(settler.id), price = camp.cost(settler.id, 0, camp.front(settler.id, 0)[0]);
check(camp.attack(settler.id, 0, settler.troops / 2).ok, `${settler.name} sets out into open land (about ${price.toFixed(0)} troops a tile)`);
finish(camp);
check(camp.countOf(settler.id) > had && settler.war.size === 0, `open land is taken without a war (${had} → ${camp.countOf(settler.id)} tiles)`);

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
camp = quiet(); setTroops(camp, x, y, 20);
check(camp.attack(x, y, 10).reason?.startsWith('No shared border'), `no border: no attack overland (${camp.nation(x).name} vs ${camp.nation(y).name})`);
const sent = camp.sail(x, y, camp.nation(x).troops / 2, landing);
check(sent.ok && camp.owner[landing] === y, 'a fleet leaves with its troops and takes nothing yet');
check(sent.fleet.path.length > 1 && sent.fleet.path.at(-1) === board.hexes[landing] && camp.owner[board.slot[sent.fleet.path[0]]] === x, `it routes from the home coast to the landing (${sent.fleet.path.length} hexes)`);
while (camp.fleets.length) camp.tick(0.1);
check(camp.owner[landing] === x, 'on arrival the beach falls');
const beach = camp.countOf(x);
run(camp, 10);
check(camp.countOf(x) > beach, 'and the front spreads inland from it');
camp = quiet(); camp.sail(x, y, camp.nation(x).troops / 2, landing); camp.peace(x, y);
while (camp.fleets.length) camp.tick(0.1);
check(camp.owner[landing] === y, 'peace turns a fleet back');

// Time: core grows, wealth accrues, totals stay right, and ticks stay fast with every nation at work.
camp = quiet(); setTroops(camp, a, b, 0.3); camp.attack(a, b, camp.nation(a).troops); finish(camp);
const tile = camp.tilesOf(a).find((t) => camp.core[t] < 0.6), from = camp.core[tile];
run(camp, 10);
check(Math.abs(camp.core[tile] - (from + 0.1)) < 0.005, `core rises 10 points over 10 s (${(from * 100).toFixed(0)}% → ${(camp.core[tile] * 100).toFixed(0)}%)`);
check(camp.nation(a).treasury > 0, 'treasury accrues');
const busy = fresh(); run(busy, 40);
const t1 = performance.now(); run(busy, 10); const aiMs = (performance.now() - t1) / 10;
const sum = busy.nations.reduce((s, n) => s + busy.countOf(n.id), 0), owned = busy.owner.reduce((s, o) => s + (o ? 1 : 0), 0);
check(sum === owned, `tile totals match the board after a busy game (${owned} tiles, ${busy.waves.length} fronts moving)`);
check(aiMs < 120, `one game second with every computer nation at work: ${aiMs.toFixed(1)} ms`);

// Puppets: members of a headed realm answer to its head; leagues of equals stay independent.
const P = await import(pathToFileURL(`${repo}/src/hex/puppets.ts`).href);
const heads = P.overlords(YEAR, props);
const idOfName = (n) => { const p = props.find((q) => !q.g && q.n === n && q.s <= YEAR && q.e >= YEAR); return p && (p.q || p.n); };
check(heads.get(idOfName('County of Foix')) === idOfName('Kingdom of France'), `County of Foix is France's puppet in ${YEAR} (${heads.size} puppets that year)`);
check(![...heads.values()].some((v) => heads.has(v)), 'no puppet of a puppet');
check(P.overlords(-600, props).size === 0, 'a league of equals (Spring and Autumn states) has no puppets in 600 BCE');
const withHeads = seeds.map((s) => ({ ...s, overlord: heads.get(s.key) }));
camp = new C.Campaign(board, owners, withHeads, people, wealth, 7);
const head = id(camp, 'Kingdom of France'), vassal = camp.nations.find((n) => n.overlord === head);
const foe = camp.nations.find((n) => !n.overlord && n.id !== head && camp.tilesOf(n.id).length > 100 && camp.front(n.id, head).length);
check(!!vassal && !!foe, `France has a puppet: ${vassal?.name}`);
camp.declare(head, vassal.id);
check(!camp.nation(head).war.has(vassal.id), 'no war between an overlord and its puppet');
camp.declare(foe.id, vassal.id);
check(camp.nation(foe.id).war.has(head) && camp.nation(head).war.has(foe.id), 'declaring on a puppet brings in the overlord');
camp.peace(foe.id, head);
check(!camp.nation(foe.id).war.has(vassal.id), 'peace covers the puppet');
for (const n of camp.nations) n.ai = false;
camp.declare(foe.id, head); setTroops(camp, foe.id, head, 400);
camp.attack(foe.id, head, camp.nation(foe.id).troops);
for (let i = 0; i < 6000 && camp.waves.length; i++) camp.tick(0.1);
// France's lands not touching the foe's border are beyond one front: land on what is left.
for (let k = 0; k < 40 && camp.nation(head).alive; k++) {
  const left = camp.tilesOf(head), shore = left.find((t) => board.coastal[t]);
  camp.nation(head).troops = 0; camp.nation(foe.id).troops = 1e7;
  if (!camp.attack(foe.id, head, 1e6).ok && !(shore !== undefined && camp.sail(foe.id, head, 1e6, shore).ok)) break;
  for (let i = 0; i < 6000 && (camp.waves.length || camp.fleets.length); i++) camp.tick(0.1);
}
check(!camp.nation(head).alive && vassal.overlord === 0 && vassal.war.size === 0, 'annexing the overlord frees the puppet');

console.log(failures ? `\n${failures} check(s) failed` : '\nall conquest checks passed');
process.exit(failures ? 1 : 0);
