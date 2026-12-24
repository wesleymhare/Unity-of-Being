// Checks Street mode's town rules and models (docs/STREET.md). Run: node data/test-street.mjs
import assert from 'node:assert/strict';
import { ITEMS, SITES, item } from '../src/street/catalog.ts';
import { MODELS, model } from '../src/street/models.ts';
import { GRAIN, NAMES, surfaces } from '../src/street/surface.ts';
import { ROAD, SIZE, Town, WATER, BRIDGE, GRASS, standing } from '../src/street/town.ts';

const line = (x0, x1, y) => Array.from({ length: x1 - x0 + 1 }, (_, i) => ({ x: x0 + i, y }));
const blank = () => { const t = new Town('temperate', 3); t.free = true; return t; };
const state = (t) => JSON.stringify({ ...JSON.parse(t.save()), next: 0 });

// Every thing on the toolbar has its models, of the right size, with sound geometry.
for (const it of ITEMS) for (const [list, size] of [[it.models, it.size], [it.big ?? [], 2]]) for (const m of list) assert.equal(MODELS[m]?.size, size, `${it.id}: ${m}`);
for (const name of Object.keys(MODELS)) {
  const s = model(name), n = s.position.length;
  for (let i = 2; i < n; i += 3) assert.ok(s.tex[i] >= 0 && s.tex[i] < NAMES.length, `${name}: no such surface`);
  assert.ok(n && n % 9 === 0 && s.normal.length === n && s.colour.length === n && s.tex.length === n, name);
  assert.ok([...s.position, ...s.normal, ...s.tex].every(Number.isFinite), `${name}: a broken corner`);
  assert.ok(s.colour.every((c) => c >= 0 && c <= 1), `${name}: a broken colour`);
  const half = MODELS[name].size / 2 + 0.2;
  for (let i = 0; i < n; i += 3) assert.ok(Math.abs(s.position[i]) <= half && Math.abs(s.position[i + 2]) <= half && s.position[i + 1] > -0.05, `${name} stands outside its lot`);
}

assert.equal(surfaces().length, NAMES.length * GRAIN * GRAIN * 4);
// Zones grow only near a street, and on nothing else.
{
  const t = blank();
  t.use('road', line(5, 25, 10)); t.use('houses', [...line(5, 25, 11), ...line(5, 25, 12), ...line(5, 25, 13), ...line(5, 25, 20)]);
  for (const [id, x] of [['windmill', 30], ['windmill', 32], ['waterTower', 34], ['waterTower', 36]]) t.use(id, [{ x, y: 30 }]);
  t.use('offices', line(5, 25, 9)); t.use('shops', line(5, 25, 8));
  for (let i = 0; i < 400; i++) t.step();
  const homes = [...t.buildings.values()].filter((b) => b.item === 'houses');
  assert.ok(homes.length > 10, `only ${homes.length} houses grew`);
  assert.ok(homes.every((b) => b.y === 11 || b.y === 12), 'a house grew away from the street');
  assert.ok(homes.every((b) => b.turn === 2), 'houses south of a street face north');
  assert.ok(t.totals().people > 40 && t.totals().jobs > 0);
}
// Without power a town stops growing.
{
  const t = blank();
  t.use('road', line(2, 60, 10)); for (const y of [8, 9, 11, 12]) t.use('houses', line(2, 60, y));
  for (let i = 0; i < 400; i++) t.step();
  assert.ok(t.totals().people <= 90, `${t.totals().people} people without power`);
  assert.match(t.advice(), /power/);
}
// Things do not overlap; streets bridge water; bulldozing puts the water back.
{
  const t = blank();
  assert.equal(t.use('school', [{ x: 10, y: 10 }]).done, 1);
  assert.equal(t.use('police', [{ x: 11, y: 11 }]).done, 0);
  assert.equal(t.use('road', line(8, 13, 11)).done, 4);
  assert.equal(t.use('school', [{ x: SIZE - 1, y: 4 }]).done, 0);
  t.use('water', line(20, 24, 5)); t.use('road', line(18, 26, 5));
  assert.equal(t.ground[5 * SIZE + 22], BRIDGE); assert.equal(t.ground[5 * SIZE + 18], ROAD);
  t.use('bulldoze', line(18, 26, 5));
  assert.equal(t.ground[5 * SIZE + 22], WATER); assert.equal(t.ground[5 * SIZE + 18], GRASS);
}
// Money runs out, and undo gives it back with the land as it was.
{
  const t = Town.wild('temperate', 9); t.money = 3000;
  assert.equal(t.use('school', [{ x: 20, y: 40 }]).done + t.use('school', [{ x: 25, y: 40 }]).done, 1);
  const was = Town.wild('northern', 5), before = state(was);
  for (const [id, tiles] of [['road', line(4, 30, 20)], ['houses', line(4, 30, 21)], ['water', line(4, 30, 22)], ['clinic', [{ x: 12, y: 24 }]]]) {
    const start = state(was), old = was.before(id, tiles); old.cost = was.use(id, tiles).cost;
    assert.notEqual(state(was), start); was.undo(old); 
    assert.deepEqual(sorted(state(was)), sorted(start), `undo ${id}`);
  }
  assert.deepEqual(sorted(state(was)), sorted(before));
  const t2 = blank(); t2.use('school', [{ x: 10, y: 10 }]);
  const old = t2.before('bulldoze', [{ x: 11, y: 11 }]); t2.use('bulldoze', [{ x: 11, y: 11 }]);
  assert.equal(t2.buildings.size, 0); t2.undo(old); assert.equal(t2.buildingAt(10, 11)?.item, 'school');
}
function sorted(text) { const s = JSON.parse(text); s.trees.sort((a, b) => a[0] - b[0]); return s; }

// Every site makes a town that works, saves and opens again; bad files are refused.
for (const site of Object.keys(SITES)) {
  const t = Town.sample(site, 4), n = t.totals();
  assert.ok(n.people > 800 && n.approval >= 50 && n.power[0] <= n.power[1] && n.water[0] <= n.water[1] && n.income > 0, `${site}: ${JSON.stringify(n)}`);
  const again = Town.load(t.save());
  assert.deepEqual(standing(again), standing(t)); assert.deepEqual(again.totals(), n);
  assert.ok(standing(t).every((s) => MODELS[s.model]));
  const covered = new Set(); for (const b of t.buildings.values()) for (let y = 0; y < b.size; y++) for (let x = 0; x < b.size; x++) { const k = `${b.x + x},${b.y + y}`; assert.ok(!covered.has(k), 'two buildings on one tile'); covered.add(k); }
}
for (const bad of ['', '{}', '{"v":1,"site":"moon"}', JSON.stringify({ ...JSON.parse(blank().save()), ground: 'x' })]) assert.throws(() => Town.load(bad));
assert.equal(item('road').name, 'Street');
console.log(`street: ${ITEMS.length} things, ${Object.keys(MODELS).length} models, ${Object.keys(SITES).length} sites pass`);
