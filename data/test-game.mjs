// Headless checks of the strategy game rules and a balance report (docs/GAME.md).
// Run from the repo root:   node data/test-game.mjs
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const { World, TICK } = await import(pathToFileURL(`${repo}/src/game/sim.ts`).href);
const read = (f) => JSON.parse(readFileSync(`${repo}/public/data/game/${f}`));
const grid = read('grid.json');
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } };

function audit(w, label) {
  const counts = new Map();
  for (let i = 0; i < w.owner.length; i++) {
    const o = w.owner[i];
    if (!o) continue;
    counts.set(o, (counts.get(o) ?? 0) + 1);
    if (w.terrain[i] <= 0) { check(false, `${label}: water owned`); break; }
  }
  for (const n of w.nations) {
    check((counts.get(n.id) ?? 0) === n.tiles.size, `${label}: tile count ${n.name}`);
    check(Number.isFinite(n.troops) && n.troops >= 0, `${label}: troops ${n.name} ${n.troops}`);
    check(Number.isFinite(n.gold) && n.gold >= -1e-9, `${label}: gold ${n.name} ${n.gold}`);
    check(n.alive === n.tiles.size > 0, `${label}: alive flag ${n.name}`);
    for (const i of n.border) { if (w.owner[i] !== n.id) { check(false, `${label}: stale border ${n.name}`); break; } }
  }
}

for (const year of grid.years) {
  const w = new World(grid, read(`${year}.json`), {}, 7);
  const start = w.nations.filter((n) => n.alive).length;
  const t0 = performance.now();
  let worst = 0;
  for (let s = 0; s < 6000; s++) { // ten minutes of game time
    const a = performance.now();
    w.step();
    worst = Math.max(worst, performance.now() - a);
    w.changed.length = 0;
    w.news.length = 0;
  }
  audit(w, year);
  const alive = w.nations.filter((n) => n.alive).sort((a, b) => b.tiles.size - a.tiles.size);
  const claimed = alive.reduce((n, x) => n + x.tiles.size, 0);
  console.log(`${year}: nations ${start} -> ${alive.length}, land claimed ${(100 * claimed / w.landTiles).toFixed(0)}%, `
    + `top ${alive.slice(0, 3).map((n) => `${n.name} ${(100 * n.tiles.size / w.landTiles).toFixed(1)}%`).join(', ')}; `
    + `${((performance.now() - t0) / 6000).toFixed(2)} ms/tick, worst ${worst.toFixed(0)} ms`);
}

// A scripted player: expand, then hit the weakest neighbour, sail when landlocked out.
for (const [year, name, difficulty] of [[1444, 'Ming', 'normal'], [1444, 'England', 'normal'], [1, 'Roman', 'easy'], [1914, 'Kingdom of Sweden', 'hard'], [1815, 'United States', 'normal']]) {
  const w = new World(grid, read(`${year}.json`), {}, 3);
  const me = w.nations.find((n) => n.name.includes(name));
  if (!me) { console.log('no nation', name, w.nations.slice(0, 20).map((n) => n.name).join('|')); continue; }
  w.player = me.id;
  w.difficulty = difficulty;
  const startTiles = me.tiles.size;
  const results = {};
  let s = 0;
  for (; s < 12000 && !w.winner; s++) {
    if (s % 40 === 0 && me.troops > w.capacity(me) * 0.45 && !w.attacks.some((a) => a.attacker === me.id)) {
      const around = [...w.bordering(me.id)].sort((a, b) => (a ? w.nation(a).troops : 0) - (b ? w.nation(b).troops : 0));
      let tile = -1;
      if (around.length) {
        for (const i of me.border) { w.neighbours(i, (j) => { if (tile < 0 && w.terrain[j] > 0 && w.owner[j] === around[0]) tile = j; }); if (tile >= 0) break; }
      }
      if (tile < 0) tile = [...Array(200)].map((_, k) => (k * 7919 + s) % w.owner.length).find((i) => w.terrain[i] > 0 && w.owner[i] !== me.id) ?? -1;
      if (tile >= 0) { const r = w.launch(me.id, tile, 0.5); results[r] = (results[r] ?? 0) + 1; }
    }
    if (s % 100 === 0) w.hire(me.id);
    w.step();
    w.changed.length = 0;
    w.news.length = 0;
  }
  audit(w, `${name} ${year}`);
  console.log(`${me.name} ${year} ${difficulty}: ${startTiles} -> ${me.tiles.size} tiles (${(100 * me.tiles.size / w.landTiles).toFixed(1)}%) after ${(s * TICK / 60).toFixed(1)} min, ${w.winner ?? 'running'}`, JSON.stringify(results));
}

// Boats, forts, retreat and annexation on a small hand-made world.
{
  const width = 12, height = 5;
  const row = [1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1].map((v) => v * 6);
  const toRuns = (a) => a.flatMap((v) => [v, 1]);
  const g = { width, height, cellKm2: 1, years: [1000], runs: toRuns(Array(height).fill(row).flat()) };
  const owners = Array(height).fill([1, 1, 1, 0, 0, 0, 2, 2, 2, 0, 0, 0]).flat();
  const sc = { year: 1000, nations: [{ n: 'A', c: '#ff0000' }, { n: 'B', c: '#00ff00' }], parts: [{ n: 'A', q: 'Q1', nation: 0 }, { n: 'B', q: 'Q2', nation: 1 }], runs: toRuns(owners) };
  const w = new World(g, sc, { Q1: { army: [{ y: 1000, v: '', n: 5e7 }], tech: [{ y: 1000, v: 'Gunpowder · infantry' }] } }, 1);
  w.player = 1;
  w.goal = 1;
  const [a, b] = w.nations;
  check(a.tech === 'The Iron Century' && a.researched.has('army'), 'researched figures used');
  check(w.launch(1, 3, 0.5) === 'water', 'water refused');
  check(w.launch(1, 0, 0.5) === 'own', 'own refused');
  check(w.launch(1, 6, 0.8) === 'boat', 'boat sent over water');
  b.think = 1e9;
  a.gold = 1e12;
  check(w.buildFort(1, 0) && !w.buildFort(1, 1), 'fort built once per area');
  for (let s = 0; s < 400 && !w.winner; s++) { w.step(); b.think = 1e9; }
  audit(w, 'toy');
  check(!b.alive && w.winner === 'won', `toy conquest (B tiles ${b.tiles.size}, winner ${w.winner})`);
  const w2 = new World(g, sc, {}, 2);
  w2.player = 1;
  check(w2.launch(1, 6, 0.5) === 'boat', 'second boat');
  for (let s = 0; s < 3; s++) w2.step();
  const w3 = new World({ ...g, runs: toRuns(Array(height).fill(Array(12).fill(6)).flat()) }, sc, {}, 2);
  w3.player = 1;
  check(w3.launch(1, 4, 0.5) === 'attack', 'land attack on connected unclaimed land');
  const before = w3.nation(1).troops;
  const attack = w3.attacks[0];
  w3.retreat(attack);
  check(w3.nation(1).troops > before && !w3.attacks.length, 'retreat returns troops');
}
console.log(failures ? `${failures} FAILURES` : 'all checks passed');
process.exit(failures ? 1 : 0);
