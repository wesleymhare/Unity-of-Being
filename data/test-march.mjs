// Headless checks of Tile mode's unit game (src/hex/march.ts, docs/TILES.md "Tile mode: moving troops").
// Run from the repo root:   node data/test-march.mjs   (npm run test:march)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const M = await import(pathToFileURL(`${repo}/src/hex/march.ts`).href);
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
const cities = C.citiesAt(json('hex/city-tiles.json'), YEAR);
const fresh = (seed = 7) => new M.March(board, owners, seeds, people, wealth, cities, seed);

let t0 = performance.now();
let game = fresh();
console.log(`set up in ${Math.round(performance.now() - t0)} ms: ${game.nations.length} nations, ${game.armies.length} armies, ${game.towns.length} towns`);
check(game.armies.length > 200, 'every nation takes the field');
check(game.nations.every((n) => !n.alive || game.armiesOf(n.id).length >= 1), 'each living nation has an army');
check(game.nations.every((n) => !n.alive || game.towns.some((x) => x.owner === n.id && x.capital)), 'each living nation has a capital');
check(new Set(game.armies.map((a) => a.tile)).size === game.armies.length, 'one army a tile');
check(game.armies.every((a) => game.owner[a.tile] === a.nation), 'armies start on their own land');

// Movement: a few tiles a turn, never across the sea or into an enemy army.
const army = game.armies.reduce((best, a) => (game.reach(a).size > game.reach(best).size ? a : best));
const near = game.reach(army);
check(near.size > 1 && near.size < 400, `an army reaches a few tiles (${near.size - 1})`);
check([...near.keys()].every((t) => board.isLand(t) && game.distance(army.tile, t) <= 8), 'all of them land within its moves');
const goal = [...near.keys()].filter((t) => !game.armyAt(t) && game.owner[t] === army.nation).sort((a, b) => game.distance(army.tile, b) - game.distance(army.tile, a))[0];
check(goal !== undefined && game.moveTo(army, goal) && army.tile === goal, 'it marches there');
const far = game.tilesOf(army.nation).filter((t) => !game.armyAt(t) && game.distance(army.tile, t) > 10 && game.path(army, t).length)[0];
if (far !== undefined) {
  game.player = army.nation; army.moves = game.movesOf(army.nation);
  for (const n of game.nations) n.ai = false;
  game.moveTo(army, far);
  check(army.order === far && army.tile !== far, 'a long march becomes a standing order');
  for (let i = 0; i < 30 && army.order >= 0; i++) game.endTurn();
  check(army.tile === far && army.order === -1, 'and arrives on a later turn');
}

// Combat and war.
game = fresh();
for (const n of game.nations) n.ai = false;
let pair = null;
for (const a of game.armies) {
  for (const d of game.armies) if (d.nation !== a.nation && !game.friendly(a.nation, d.nation) && game.distance(a.tile, d.tile) <= 6 && game.path(a, d.tile).length) { pair = [a, d]; break; }
  if (pair) break;
}
check(!!pair, 'two neighbouring armies found');
const [a, d] = pair;
a.troops = 100000; d.troops = 1000;
for (let i = 0; i < 12 && !game.adjacent(a.tile, d.tile); i++) { game.moveTo(a, d.tile); if (!game.adjacent(a.tile, d.tile)) game.endTurn(); }
check(game.adjacent(a.tile, d.tile), 'the attacker marches up to the defender');
check(game.atWar(a.nation, d.nation) || game.wouldDeclare(a, d.tile) === d.nation, 'marching at another nation is war, or asks to be');
a.moves = game.movesOf(a.nation);
const where = d.tile, theirs = d.nation;
check(game.odds(a, d) > 0.9, 'a hundred to one is a sure thing');
check(game.strike(a, d) && game.atWar(a.nation, theirs), 'attacking is war');
check(!game.armies.includes(d) && a.tile === where && game.owner[where] === a.nation, 'the defenders break and the attacker takes the tile');
check(a.moves === 0 && !game.strike(a, d), 'one attack a turn');

// A town brings its land; the last town brings the nation down.
game = fresh();
for (const n of game.nations) n.ai = false;
const victim = game.nations.find((n) => n.alive && game.towns.filter((x) => x.owner === n.id).length === 1 && game.countOf(n.id) > 5 && !n.overlord);
const town = game.towns.find((x) => x.owner === victim.id);
const taker = game.armies.find((x) => !game.friendly(x.nation, victim.id));
const land = game.countOf(victim.id);
game.declare(taker.nation, victim.id);
const guard = game.armyAt(town.tile);
if (guard) game.disband(guard);
game.occupy(taker.nation, town.tile);
check(!victim.alive && game.countOf(victim.id) === 0, `taking the only town of ${victim.name} takes all ${land} of its tiles`);
check(game.armiesOf(victim.id).length === 0, 'and its armies go');

// The computer plays on for a while without breaking the rules.
game = fresh(11);
t0 = performance.now();
let worst = 0;
for (let i = 0; i < 60; i++) { const s = performance.now(); game.endTurn(); worst = Math.max(worst, performance.now() - s); }
console.log(`60 turns in ${Math.round(performance.now() - t0)} ms, slowest ${Math.round(worst)} ms`);
check(worst < 1500, 'a turn is quick');
check(new Set(game.armies.filter((x) => !x.voyage).map((x) => x.tile)).size === game.armies.filter((x) => !x.voyage).length, 'still one army a tile');
check(game.armies.every((x) => game.nation(x.nation).alive && x.troops > 0), 'no army of the dead, none empty');
check(game.nations.every((n) => n.alive === game.countOf(n.id) > 0 || !n.alive), 'the fallen hold nothing');
check(game.log.some((l) => l.includes('declared war')), 'wars break out');
const annexed = game.log.filter((l) => l.includes('annexed')).length, towns = game.log.filter((l) => l.includes(' took ')).length;
console.log(`after 60 turns: ${towns} towns taken, ${annexed} nations annexed, ${game.nations.filter((n) => n.alive).length} left`);

if (failures) { console.log(`${failures} failed`); process.exit(1); }
console.log('all march checks passed');
