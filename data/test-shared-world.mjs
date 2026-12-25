// One world for every mode (src/shared-world.ts, docs/MODES.md "One world").   node data/test-shared-world.mjs
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const repo = process.cwd(), load = (f) => import(pathToFileURL(`${repo}/${f}`).href);
const W = await load('src/shared-world.ts'), E = await load('src/edit.ts'), G = await load('src/grand/grand.ts'), M = await load('src/hex/march.ts'), D = await load('src/hex/board-data.ts'), K = await load('src/hex/keeper.ts');
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) failures++; console.log(ok ? 'ok  ' : 'FAIL', what); };

const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json')), props = json('polities-props.json'), YEAR = 1500;
const people = D.decodePopulation(buf(`hex/pop/${YEAR}.bin`), board.size), wealth = Float64Array.from(people, (p) => p / 1000);
function setUp(Game, branch) {
  const b = W.boundedBoard(board, branch?.bounds), owners = W.layTiles(b, YEAR, props, branch?.tiles, b.ownersAt(YEAR, props));
  if (branch?.bounds?.area) for (let t = 0; t < b.size; t++) if (!b.isLand(t)) owners[t] = -1;
  const groups = new Map();
  owners.forEach((k) => { if (k < 0) return; const p = props[k], key = p.q || p.n; (groups.get(key) ?? groups.set(key, { key, name: p.n, colour: p.c, tech: 'Renaissance', records: [] }).get(key)); const g = groups.get(key); if (!g.records.includes(k)) g.records.push(k); });
  return new Game(b, owners, [...groups.values()], people.slice(), wealth.slice(), [], 3);
}
for (const [name, Game] of [['fronts', G.Grand], ['armies', M.March]]) {
  const game = setUp(Game, null), france = game.nations.find((n) => n.name === 'Kingdom of France'), other = [...game.neighboursOf(france.id)][0];
  let store = null, shown = null;
  const keeper = K.createKeeper({ branch: () => shown, keep: (id, _n, tiles) => { store = shown = { id: 'w1', tiles }; return id || 'w1'; }, showWorld: (id) => (shown = id ? store : null) });
  keeper.begin();
  check(keeper.save(game, 'x', YEAR) === '', `${name}: nothing won, nothing written`);
  const won = game.front(france.id, other).slice(0, 5);
  for (const t of won) game.settle(t, france.id);
  keeper.save(game, 'France', YEAR);
  check(Object.keys(store.tiles).length === 5 && Object.values(store.tiles).every((e) => e.o === france.key), `${name}: five won tiles are written into the world`);
  const own = W.layTiles(board, YEAR, props, store.tiles, board.ownersAt(YEAR, props));
  check(won.every((t) => (props[own[t]].q || props[own[t]].n) === france.key), `${name}: another mode sees them as French`);
  // Edited in another mode: one goes back to history, one of theirs is given to France.
  const hex = (t) => String(board.hexes[t]), gift = game.tilesOf(other).find((t) => !won.includes(t));
  delete store.tiles[hex(won[0])]; store.tiles[hex(gift)] = { o: france.key, y: YEAR };
  check(keeper.load(game, YEAR) === 2 && game.owner[won[0]] === other && game.owner[gift] === france.id, `${name}: the game takes both edits in`);
  check(keeper.load(game, YEAR) === 0, `${name}: and only once`);
  // A city built up in Street, on a game that is on hold.
  const spot = game.tilesOf(france.id).reduce((a, t) => (game.people[t] > game.people[a] ? t : a)), souls = game.people[spot], all = game.effectivePeople(france.id);
  store.towns = { 'Paris, 1500': { n: 'Paris', h: board.hexes[spot], y: YEAR, f: 2, mood: 80, lng: 2, lat: 48 }, 'Paris, 1900': { n: 'Paris', h: board.hexes[spot], y: 1900, f: 5, mood: 80, lng: 2, lat: 48 } };
  keeper.load(game, YEAR);
  check(Math.abs(game.people[spot] - souls * 2) < 1e-6 && Math.abs(game.effectivePeople(france.id) - all - souls * game.core[spot]) < 1, `${name}: a city built up in Street has its people in the game, and a later one does not yet`);
  keeper.load(game, YEAR);
  check(Math.abs(game.people[spot] - souls * 2) < 1e-6, `${name}: and only once`);
  // Won land lost again goes back to its first owner in the world too.
  game.settle(won[1], other); keeper.save(game, 'France', YEAR);
  check(store.tiles[hex(won[1])].o === game.nation(other).key, `${name}: land lost again is written back`);
}
// A world kept to a place and time.
const area = [[-12, 35], [30, 35], [30, 62], [-12, 62]], bounds = E.cleanBounds({ area, from: 1400, to: 1600 });
check(bounds.area.length === 4 && bounds.from === 1400 && bounds.to === 1600, 'limits are kept');
check(W.inside(area, 2, 48) && !W.inside(area, 100, 30) && W.inside(undefined, 100, 30) && W.inside(area, 362, 48), 'Paris is inside, China is not');
check(E.cleanBounds({ area: [[1, 2]], from: -9e9, to: 9e9 }) === undefined && E.cleanBounds('x') === undefined, 'bad limits are dropped');
const small = setUp(G.Grand, { bounds });
check(small.nations.some((n) => n.name === 'Kingdom of France' && n.alive) && !small.nations.some((n) => /Ming/.test(n.name)), 'a game in it has France and no Ming');
const start = small.nations.find((n) => n.name === 'Kingdom of France'); start.troops = 1e7;
for (const n of small.nations) n.ai = false;
for (const d of small.neighboursOf(start.id)) small.attack(start.id, d, 1e6);
small.attack(start.id, 0, 1e6);
for (let i = 0; i < 600; i++) small.tick(0.1);
check(small.tilesOf(start.id).every((t) => small.board.isLand(t)), 'and nothing outside it can be taken');
const branch = { ...E.newBranch('A', '1'), towns: { 'Paris, 1900': { n: 'Paris', h: 5, y: 1900, f: 99, mood: 80, lng: 2, lat: 48 }, bad: { n: 1 } }, bounds, warmer: 2, ops: { 'France|1|2': { rule: 'absolutism', faith: 'latin' } } }, back = E.importBranch(E.exportBranch(branch), '1');
check(JSON.stringify(back.bounds) === JSON.stringify(bounds) && back.warmer === 2 && back.ops['France|1|2'].faith === 'latin', 'limits, climate, government and faith survive a file');
const copy = E.newBranch('B', '1', branch); copy.bounds.from = 0;
check(back.towns['Paris, 1900'].f === E.TOWN_MOST && !back.towns.bad, 'a Street city survives a file, within its limits');
check(branch.bounds.from === 1400, 'a copy has limits of its own');
console.log(failures ? `${failures} failed` : 'all shared world checks passed');
process.exit(failures ? 1 : 0);
