// Checks Street mode's town rules and models (docs/STREET.md). Run: node data/test-street.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ITEMS, SITES, item } from '../src/street/catalog.ts';
import { MODELS, model } from '../src/street/models.ts';
import { GRAIN, NAMES, surfaces } from '../src/street/surface.ts';
import { AGES, ageOf } from '../src/street/ages.ts';
import { dressed, offered, role } from '../src/street/catalog.ts';
import { Crowd, NEEDS, looksFor } from '../src/street/crowd.ts';
import { LAMPS } from '../src/street/moving.ts';
import { PLANS, copied, laid, turned } from '../src/street/rooms.ts';
import { spanOf } from '../src/street/pieces.ts';
import { parse, GRID } from '../src/street/made.ts';
import { Traffic } from '../src/street/traffic.ts';
import { daylight, LOOK } from '../src/street/look.ts';
import { PACKS } from '../src/street/packs.ts';
import { bounce, Peds, swing, WALK } from '../src/street/peds.ts';
import { HAND, known } from '../src/street/pieces.ts';
import { demo } from './street-demo.mjs';
import { ROAD, SIZE, Town, WATER, BRIDGE, GRASS, standing } from '../src/street/town.ts';

const line = (x0, x1, y) => Array.from({ length: x1 - x0 + 1 }, (_, i) => ({ x: x0 + i, y }));
const blank = () => { const t = new Town('temperate', 3); t.free = true; return t; };
const state = (t) => JSON.stringify({ ...JSON.parse(t.save()), next: 0 });

// Every thing on the toolbar has its models, of the right size, with sound geometry.
assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length, 'two things share a name');
for (const it of ITEMS) for (const [list, size] of [[it.models, it.size], [it.big ?? [], 2], ...Object.values(it.styled ?? {}).flatMap((l) => [[l.models, it.size], [l.big ?? [], 2]])]) for (const m of list) assert.equal(MODELS[m]?.size, size, `${it.id}: ${m}`);
for (const name of Object.keys(MODELS)) {
  const s = model(name), n = s.position.length;
  for (let i = 2; i < n; i += 3) assert.ok(s.tex[i] >= 0 && Math.floor(s.tex[i] + 0.5) < NAMES.length, `${name}: no such surface`);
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
// Every age has its own homes, shops and landmarks, with today's figures; its town works, and a whole town can move from age to age.
for (const age of AGES) {
  const t = Town.sample('temperate', 4, age.id), n = t.totals(), items = [...t.buildings.values()].map((b) => item(b.item));
  assert.ok(n.people > 800 && n.approval >= 50 && n.income > 0 && t.name === age.town, `${age.id}: ${JSON.stringify(n)}`);
  assert.ok(items.some((i) => i.age === age.id) && items.every((i) => !i.age || i.age === age.id) && standing(t).some((s) => s.model === age.lamp && LAMPS.test(s.model)));
  assert.ok([...t.buildings.values()].every((b) => dressed(item(b.item), age.id).models.concat(dressed(item(b.item), age.id).big ?? []).includes(b.model)), `${age.id}: a building of another age`);
  assert.deepEqual(standing(Town.load(t.save())), standing(t));
  for (const [today, { id }] of Object.entries(age.things)) { const a = item(today), b = item(id); assert.ok(b.size === a.size && b.cost === a.cost && b.serves === a.serves && role(b) === today && offered(b, age.id) && !offered(a, age.id) && !offered(b, '') && offered(b, '', true), id); }
  const m = Town.sample('temperate', 4), was = m.totals(); m.retell(age.id); assert.deepEqual(m.totals(), was); assert.ok([...m.buildings.values()].every((b) => MODELS[b.model].size === b.size && (item(b.item).zone || !(b.item in age.things)))); m.retell(''); assert.ok([...m.buildings.values()].every((b) => !item(b.item).age)); assert.deepEqual(m.totals(), was);
}
{
  const t = Town.sample('temperate', 4);
  for (const kind of ['mood', 'learning', 'health', 'safety', 'fun', 'smoke', 'streets']) { const s = t.survey(kind); assert.ok(s.length === SIZE * SIZE && s.every((v) => v === -1 || (v >= 0 && v <= 1.0001)) && s.some((v) => v > 0.3), kind); }
}
// Ready-made rooms: sound pieces that stay in their box, however they are turned, and copies that come back the same.
for (const p of PLANS) for (let q = 0; q < 4; q++) {
  const r = turned(p, q), t = blank(), taken = new Map();
  for (const [key, value] of r.edits) { const k = parse(key), v = value.split('|'), [w, d] = k.kind === 'i' ? spanOf(v[0], Number(v[1])) : k.kind === 'r' ? [Number(v[1]), Number(v[2])] : [1, 1]; assert.ok(known(k.kind, value), `${p.id}: ${value}`); assert.ok(k.x >= 0 && k.y >= 0 && k.x + w <= r.w && k.y + d <= r.d, `${p.id} ${q}: ${key} ${value} leaves the box`); if (k.kind === 'i' && !['rug', 'pergola'].includes(v[0])) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { const c = `${k.storey}:${k.x + x}:${k.y + y}`; assert.ok(!taken.has(c), `${p.id}: ${v[0]} stands in the ${taken.get(c)}`); taken.set(c, v[0]); } }
  assert.ok(t.build(laid(r, 80, 80, 0, (s, x, y, side) => t.made.wall(`w:${s}:${x}:${y}:${side}`) ?? `w:${s}:${x}:${y}:${side}`)));
  const back = copied(t.made.all, 80, 80, r.w, r.d, 0, 'mine'); assert.deepEqual(new Map(back.edits), new Map(r.edits)); assert.deepEqual(new Map(turned(p, 4).edits), new Map(p.edits));
}
// Hand-built things: every piece draws, saves, opens again and undoes; walls are found from both sides.
for (const h of HAND) { const s = model(h.model); assert.ok(s.position.length && [...s.position, ...s.normal].every(Number.isFinite), h.id); if (h.pack) assert.ok(PACKS.some((p) => p.id === h.pack)); }
for (const style of ['', 'east', 'japan']) {
  const t = demo(style), again = Town.load(t.save());
  assert.ok(t.made.all.size > 300); assert.deepEqual(new Map(again.made.all), new Map(t.made.all)); assert.deepEqual(standing(again), standing(t));
  for (const s of standing(t)) assert.ok(MODELS[s.model] || model(s.model).position.length, s.model);
  assert.ok(standing(t, { storey: 0, low: true, roofs: false }).every((s) => !s.y && !s.model.startsWith('roof')));
}
{
  const t = blank(), was = state(t), old = t.build([['w:0:80:80:0', 'brick|wall'], ['f:0:80:80', 'oak'], ['i:1:80:80', 'bed|1'], ['r:3:80:80', 'red|4|4']]);
  assert.equal(t.made.wall('w:0:80:79:2'), 'w:0:80:80:0'); assert.equal(t.use('school', [{ x: 9, y: 9 }]).done, 0);
  assert.equal(Town.load(t.save()).made.all.size, 4); t.undo(old); assert.deepEqual(sorted(state(t)), sorted(was));
  t.use('road', line(8, 12, 10)); assert.equal(t.build([['f:0:80:80', 'oak']]), null); assert.equal(t.wallKey(0, 80, 88, 0), 'w:0:80:88:0'); assert.equal(t.wallKey(0, 80, 80, 0), 'w:0:80:79:2');
  const bad = JSON.parse(t.save()); bad.made = [['w:9:1:1:1', 'brick|wall'], ['f:0:8:8', '<b>'], ['i:0:8:8', 'bed|9'], ['f:0:9999:8', 'oak'], [1, 2], ['r:1:8:8', 'red|900|2']]; assert.equal(Town.load(JSON.stringify(bad)).made.all.size, 0);
  assert.ok(!known('i', 'constructor|1'));
}
// The peds: each stands on the ground in every pose, and the crowd keeps to land, streets and lots.
{
  const b = readFileSync('public/data/street/peds.bin'), peds = new Peds(JSON.parse(readFileSync('public/data/street/peds.json', 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  assert.ok(peds.pack.peds.length >= 48 && peds.pack.poses.length === 18);
  peds.pack.peds.forEach((p, look) => { for (const pose of peds.pack.poses) { const s = peds.shape(look, pose), ys = s.position.filter((_, i) => i % 3 === 1), low = Math.min(...ys), high = Math.max(...ys); assert.ok(low > -0.024 && low < 0.004 && high > (pose === 'l' ? 0.02 : 0.08) && high < 0.21, `${p.names[0]} ${pose}: ${low} to ${high}`); assert.ok(s.index.every((i) => i < p.corners) && s.uv.every((v) => v >= 0 && v <= 1)); } });
  const t = Town.sample('temperate', 4), c = new Crowd(t, peds.pack.peds, 90); let wet = 0, astray = 0, seen = 0, most = 0;
  for (let i = 0; i < 6000; i++) { c.step(0.05, 14); if (i % 20 === 0) for (const f of c.figures()) { const x = Math.floor(f.x), y = Math.floor(f.z); seen++; if (t.ground[y * SIZE + x] === WATER) wet++; if (!t.isRoad(x, y) && !t.cover[y * SIZE + x]) astray++; } most = Math.max(most, c.figures().length); }
  assert.ok(most > 40 && most <= 90 && wet === 0 && astray / seen < 0.02, `${most} out, ${wet} wet, ${astray} astray of ${seen}`);
  assert.ok(c.peds.every((p) => !peds.pack.peds[p.look].pack && !peds.pack.peds[p.look].era)); const one = c.peds[0]; assert.ok(c.send(one.id, 28.5, 32.5)); for (let i = 0; i < 9000 && one.path.length; i++) c.step(0.05, 14); assert.ok(Math.hypot(one.x - 28.5, one.z - 32.5) < 0.1);
  for (const age of ['', 'east', ...AGES.map((a) => a.id)]) assert.ok(looksFor(peds.pack.peds, age).length >= 5, age);
  // They use the furniture of a house built by hand, going in by its door.
  {
    const h = Town.sample('temperate', 4), r = turned(PLANS.find((p) => p.id === 'cottage'), 0); let lot = null; for (let y = 1; y < SIZE - 3 && !lot; y++) for (let x = 1; x < SIZE - 3 && !lot; x++) if ([0, 1].every((j) => [0, 1].every((i) => h.open(x + i, y + j))) && h.nearRoad(x, y)) lot = [x, y];
    assert.ok(h.build(laid(r, lot[0] * GRID + 2, lot[1] * GRID + 2, 0, (s, x, y, side) => `w:${s}:${x}:${y}:${side}`))); const d = new Crowd(h, peds.pack.peds, 60), did = new Set(); for (let i = 0; i < 24000; i++) { d.step(0.05, 14); if (i % 40 === 0) for (const p of d.peds) if (p.place.startsWith('i:') && p.there) did.add(p.act); }
    assert.ok(did.size >= 2, `only ${[...did]} at home`); assert.ok(d.peds.every((p) => NEEDS.every((n) => p.needs[n] >= 0 && p.needs[n] <= 1)));
  }
  // Traffic keeps to the streets, never stands for long, and belongs to its age.
  for (const age of ['', 'east', ...AGES.map((a) => a.id)]) { const m = Town.sample('temperate', 4, age), v = new Traffic(m, looksFor(peds.pack.peds, age)); let off = 0, n = 0; for (let i = 0; i < 6000; i++) { v.step(0.05, 14, []); if (i % 20 === 0) for (const r of v.rides) { n++; if (!m.isRoad(Math.floor(r.x), Math.floor(r.z))) off++; assert.ok(r.held < 30, `${r.model} is stuck`); } } assert.ok(n > 1000 && off === 0, `${age}: ${off} of ${n} off the road`); for (const mover of v.movers()) assert.ok(MODELS[mover.model], mover.model); m.use('bulldoze', line(0, 63, 32)); for (let i = 0; i < 200; i++) v.step(0.05, 14, []); assert.ok(v.rides.every((r) => m.isRoad(r.tx, r.ty) || r.leaving)); }
  assert.ok(c.size(3) < c.size(14) / 3); t.use('bulldoze', [...line(0, 63, 32), ...line(0, 63, 26)]); for (let i = 0; i < 500; i++) c.step(0.05, 14);
}
assert.equal(daylight(15).paper, LOOK.paper); assert.equal(daylight(15).lamps, 0); assert.equal(daylight(23).lamps, 1);
for (const bad of ['', '{}', '{"v":1,"site":"moon"}', JSON.stringify({ ...JSON.parse(blank().save()), ground: 'x' })]) assert.throws(() => Town.load(bad));
assert.equal(item('road').name, 'Street');
// Springy hair and clothes: lag on setting off, stay small, settle after stopping, and never tear when someone steps out of a door.
{
  let s = swing(undefined, 1, 1, 0, 0), x = 1, most = 0; const dt = 1 / 30;
  for (let i = 0; i < 4; i++) s = swing(s, (x += 0.12 * dt), 1, 0, dt); assert.ok(s.ox < -0.001, `hair leads: ${s.ox}`);
  for (let i = 0; i < 90; i++) { s = swing(s, (x += 0.12 * dt), 1, i * 0.05, dt); most = Math.max(most, Math.hypot(s.ox, s.oz)); } assert.ok(most <= 0.0141);
  s = swing(s, x, 1, s.turn, dt); s = swing(s, x, 1, s.turn, dt); assert.ok(s.ox > 0.001, `hair does not swing on: ${s.ox}`);
  for (let i = 0; i < 90; i++) s = swing(s, x, 1, s.turn, dt); assert.ok(Math.hypot(s.ox, s.oz) < 0.0005, 'never settles');
  assert.equal(swing(s, x + 3, 1, 0, dt).ox, 0); assert.ok(Number.isFinite(swing(s, x, 1, 0, 0).ox));
  for (let i = 0; i < WALK; i++) assert.ok(Math.hypot(...bounce(i)) < 0.04);
}
// ---- The town hall, the seasons and towns on the map (docs/STREET.md) ----
{
  const { Civic, EVENTS, LAWS, PLEA_KINDS, RANKS, pleaNow, pleaText, SEASON_DAYS } = await import('../src/street/civic.ts'), { inSeason } = await import('../src/street/town.ts');
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
  const t = Town.sample('temperate', 4); assert.equal(t.civic.rank, -1, 'a finished town has not met its hall yet');
  t.step(); assert.ok(t.civic.rank > 0); assert.equal(t.civic.news.length, 0, 'no prize for a town that was already large');
  let seen = 0, pleas = new Set(), asked = 0; for (let d = 0; d < 700; d++) { t.step(); for (const p of t.civic.pleas) { pleas.add(p.kind); assert.ok(pleaText(p).length > 10 && Number.isFinite(pleaNow(p, t))); asked++; } if (t.civic.event) { seen++; const e = t.civic.happening(); assert.ok(!e.ages || e.ages.includes('')); t.civic.choose(t, d % 2); assert.equal(t.civic.event, null); } }
  assert.ok(seen >= 8, `only ${seen} events in 700 days`); assert.ok(pleas.size >= 2 && asked, [...pleas].join()); assert.ok(t.civic.pleas.length <= 3 && t.civic.diary.length <= 80);
  const before = t.totals(), fair = before.income; t.civic.setTax(2); assert.ok(t.totals().income > fair && t.totals().approval <= before.approval); t.civic.setTax(1); t.civic.toggle('lessons'); assert.ok(t.totals().income < fair); t.civic.toggle('thrift'); assert.ok(t.totals().power[0] < before.power[0]);
  const again = Town.load(t.save()); assert.deepEqual(again.civic.save(), t.civic.save()); assert.deepEqual(again.totals(), t.totals());
  const odd = JSON.parse(t.save()); odd.civic = { rank: 'x', tax: 9, laws: ['nope'], pleas: [{ kind: 'nope' }], event: 'nope', moods: [3], diary: [[1, 5]] }; const safe = Town.load(JSON.stringify(odd)).civic; assert.ok(safe.tax === 2 && !safe.laws.size && !safe.pleas.length && !safe.event && !safe.diary.length);
  delete odd.civic; assert.ok(Town.load(JSON.stringify(odd)).civic instanceof Civic, 'towns saved before the hall still open');
  const wild = Town.wild('temperate', 5); wild.step(); const money = wild.money; assert.equal(wild.civic.name(), RANKS[0][1]); assert.ok(money > 0);
  wild.day = SEASON_DAYS * 2; assert.equal(wild.civic.season(wild), 'Autumn'); assert.equal(inSeason('leaf', 'Autumn', 1), 'autumn'); assert.equal(inSeason('palm', 'Winter', 1), 'palm'); assert.equal(new Civic().season(Town.wild('tropical', 1)), 'Summer');
  for (const s of ['Spring', 'Summer', 'Autumn', 'Winter']) for (const k of ['leaf', 'birch', 'pine', 'blossom', 'cypress']) assert.ok(MODELS[`${inSeason(k, s, 7)}0`], `${k} in ${s}`);
  assert.ok(LAWS.length && PLEA_KINDS.length);
  const { classes, siteFor, styleAt } = await import('../src/street/places.ts'), raw = readFileSync(new URL('../public/data/koppen.bin', import.meta.url)), land = classes(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), { CLASSES } = await import('../src/biomes.ts');
  const siteAt = (lng, lat) => siteFor(CLASSES[land[Math.floor((90 - lat) * 12) * 4320 + Math.floor((lng + 180) * 12)]]?.code);
  assert.equal(land.length, 4320 * 2160); assert.equal(siteAt(31.2, 29.9), 'desert', 'Cairo'); assert.equal(siteAt(12.6, 41.9), 'mediterranean', 'Rome'); assert.equal(siteAt(-0.2, 51.5), 'temperate', 'London'); assert.equal(siteAt(-60, -3), 'tropical', 'Manaus');
  assert.deepEqual([-2000, 800, 1650, 1890, 2020].map(styleAt), ['ancient', 'medieval', 'early', 'industrial', '']);
}
// The level card's cheat sheet: every bar has words, and everything people ask for sits on a bar.
{
  const { sheets, ladder, ROWS, ASKED_AT } = await import('../src/street/cheat.ts'), { PLEA_KINDS } = await import('../src/street/civic.ts');
  const t = Town.wild('temperate', 5);
  for (let i = 0; i < 40; i++) t.step();
  const all = sheets(t);
  assert.deepEqual(all.map((s) => s.id), [...ROWS]);
  for (const s of all) assert.ok(s.level >= 0 && s.level <= 1 && s.name && s.now && s.how.length && s.why, s.id);
  for (const kind of PLEA_KINDS) assert.ok(ASKED_AT[kind], `no bar for ${kind}`);
  const l = ladder(t); assert.ok(l.todo && l.part >= 0 && l.part <= 1 && l.steps.length === 7);
}
// The house maker: every piece of furniture has a room, a model and, painted, a model of its own.
{
  const { HAND: pieces, ROOMS, SWATCHES, inRoom, paintable, known: ok, spanOf: span } = await import('../src/street/pieces.ts'), { GRID: g, SPAN: spans, Made } = await import('../src/street/made.ts');
  for (const h of pieces.filter((p) => p.tab === 'Furniture')) assert.ok(ROOMS.some((r) => inRoom(h.value, r)), `${h.value} is in no room`);
  for (const h of pieces.filter((p) => p.tab === 'Furniture' || p.tab === 'Garden')) {
    const [w, d] = span(h.value, 0), s = model(h.model);
    assert.ok(s.position.length, h.value);
    for (let i = 0; i < s.position.length; i += 3) assert.ok(h.tab === 'Garden' || (Math.abs(s.position[i]) <= w / g / 2 + 0.012 && Math.abs(s.position[i + 2]) <= d / g / 2 + 0.012), `${h.value} is wider than its squares`);
    if (paintable(h.value)) assert.notDeepEqual(model(`${h.model}:7`).colour, s.colour, `${h.value} does not take paint`);
  }
  assert.ok(ok('i', 'sofa|1') && ok('i', `sofa|1|${SWATCHES.length}`) && !ok('i', 'sofa|1|0') && !ok('i', `sofa|1|${SWATCHES.length + 1}`));
  const made = new Made(); made.set('i:0:8:8', 'sofa|0|6');
  assert.equal(made.standing()[0].model, 'thing:sofa:6'); assert.ok(spans.pooltable);
  const turnedSofa = turned({ id: 'x', name: 'x', note: '', w: 2, d: 1, edits: [['i:0:0:0', 'sofa|0|6']] }, 1); assert.equal(turnedSofa.edits[0][1], 'sofa|1|6', 'paint survives a turn');
}
// People with each other, and with what is put down for them.
{
  const { SOCIALS, bondName } = await import('../src/street/crowd.ts'), bin = readFileSync('public/data/street/peds.bin'), cast = new Peds(JSON.parse(readFileSync('public/data/street/peds.json', 'utf8')), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)).pack.peds;
  const t = Town.sample('temperate', 4), c = new Crowd(t, cast, 40);
  for (let i = 0; i < 300; i++) c.step(0.1, 14);
  const [a, o] = c.peds.filter((p) => !p.indoors), beside = () => { for (const [p, x] of [[a, 28.5], [o, 28.62]]) Object.assign(p, { x, z: 32.5, path: [], wait: 30, indoors: false, act: 'stand' }); };
  for (const what of Object.keys(SOCIALS)) {
    beside(); const was = a.bonds.get(o.id) ?? 0; assert.ok(c.together(a.id, o.id, what), what);
    for (let i = 0; i < 80 && a.with; i++) c.step(0.05, 14);
    assert.ok(!a.with && a.goal.includes(o.name), `${what}: ${a.goal}`);
    if (Math.abs(was) < 0.6) assert.ok(SOCIALS[what].bond > 0 ? a.bonds.get(o.id) > was : a.bonds.get(o.id) < was, `${what} changes how they stand`);
  }
  assert.equal(bondName(0.7), 'Good friend'); assert.equal(bondName(-0.5), 'Rival');
  const free = []; for (let y = 24; y < 44 && !free.length; y++) for (let x = 14; x < 44 && !free.length; x++) if (t.open(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => t.isRoad(x + dx, y + dy))) free.push([x, y]);
  const [fx, fy] = free[0], key = `i:0:${fx * 8 + 3}:${fy * 8 + 3}`; assert.ok(t.build([[key, 'sofa|0']]));
  const near = c.peds.find((p) => !p.indoors); Object.assign(near, { x: fx + 0.5, z: fy + 0.5, path: [], sent: false, with: null, place: '' });
  assert.ok(c.notice(key), 'someone tries the new sofa'); assert.ok(c.peds.some((p) => p.place === key));
  assert.ok(!c.notice('w:0:0:0:0'));
}
// Land that builds itself, themed areas, and cities as large as the map says.
{
  const { STATS, cityTown, develop, reachOf } = await import('../src/street/plan.ts'), { worldPeople } = await import('../src/street/places.ts'), { STYLE_IDS } = await import('../src/street/town.ts');
  const box = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push({ x, y }); return out; };
  // All of a town but the order its trees are listed in and the next building's number.
  const kept = (t) => { const o = JSON.parse(t.save()); o.trees.sort((a, b) => a[0] - b[0]); o.buildings?.sort((a, b) => a.id - b.id); delete o.next; return JSON.stringify(o); };
  for (const stat of STATS) {
    const t = Town.wild('temperate', 5), whole = kept(t), money = t.money; let got;
    const was = t.change(() => { got = develop(t, stat, box(16, 12, 30, 24)); }); was.cost = got.cost;
    assert.ok(got.done && !got.why && got.cost === money - t.money, `${stat}: ${JSON.stringify(got)}`);
    const roads = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (t.isRoad(x, y)) roads.push(y * 64 + x);
    const seen = new Set([roads[0]]), next = [roads[0]]; while (next.length) { const i = next.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i % 64) + dx, y = (i >> 6) + dy, j = y * 64 + x; if (t.isRoad(x, y) && !seen.has(j)) { seen.add(j); next.push(j); } } }
    assert.equal(seen.size, roads.length, `${stat}: every street is joined to the town`);
    for (let d = 0; d < 9; d++) t.step(true);
    const n = t.planned(); if (stat !== 'food') assert.ok(n.power[1] >= n.power[0] && n.water[1] >= n.water[0], `${stat}: power and water`);
    const back = Town.wild('temperate', 5); back.change(() => develop(back, stat, box(16, 12, 30, 24)));
    const u = Town.wild('temperate', 5); let c; const w = u.change(() => { c = develop(u, stat, box(16, 12, 30, 24)); }); w.cost = c.cost; u.undo(w); assert.ok(kept(u) === whole, `${stat}: undo puts all of it back`);
  }
  const poor = Town.wild('temperate', 5); poor.money = 900; assert.equal(develop(poor, 'mixed', box(16, 12, 30, 24)).why, 'Not enough money'); assert.ok(poor.money >= 0);
  assert.ok(develop(poor, 'homes', [{ x: -3, y: 2 }]).why);
  // Themes: only the painted part changes, later growth follows, and it is saved and undone.
  const t = Town.sample('temperate', 4), before = t.save(), far = [...t.buildings.values()].filter((b) => b.x > 30).map((b) => b.model).join();
  const was = t.change(() => { assert.ok(t.theme('medieval', box(12, 21, 24, 44)) > 100); });
  assert.equal(t.styleOn(15, 30), 'medieval'); assert.equal(t.styleOn(36, 30), ''); assert.equal([...t.buildings.values()].filter((b) => b.x > 30).map((b) => b.model).join(), far);
  assert.ok([...t.buildings.values()].some((b) => b.model.startsWith('medieval'))); assert.equal(Town.load(t.save()).styleOn(15, 30), 'medieval'); assert.equal(Town.load(t.save()).buildings.size, t.buildings.size);
  t.undo(was); assert.ok(kept(t) === kept(Town.load(before))); assert.equal(t.theme('nope', box(1, 1, 3, 3)), 0); t.theme('east', box(12, 21, 38, 44)); assert.equal(t.mostly(), 'east'); t.retell('ancient'); assert.equal(t.styleOn(15, 30), 'ancient');
  assert.equal(STYLE_IDS.length, new Set(STYLE_IDS).size); assert.ok(STYLE_IDS.length < 9, 'a tile keeps its theme as one digit');
  { const m = Town.wild('temperate', 5); m.style = 'medieval'; develop(m, 'mixed', box(16, 12, 30, 24)); m.theme('east', box(0, 0, 63, 63)); assert.ok(![...m.buildings.values()].some((b) => ['waterTower', 'windmill', 'powerHouse'].includes(b.item)), 'an old town keeps its own wells and mills under a pack'); }
  { const s = Town.wild('temperate', 5); develop(s, 'homes', box(16, 14, 24, 18)); assert.ok([...s.buildings.values()].some((b) => b.item === 'garden'), 'a small area gets a garden too'); }
  // Cities: larger on the map, larger here; all served, none half built.
  let last = 0;
  for (const [people, style] of [[2000, 'medieval'], [40000, 'early'], [300000, 'industrial'], [3e6, ''], [2e7, '']]) {
    const c = cityTown('temperate', 77, style, people, 'X', ['harbour', 'market', 'campus']), n = c.totals(), p = c.planned();
    assert.ok(n.people > last, `${people}: ${n.people} against ${last}`); last = n.people; assert.ok(p.power[1] >= p.power[0] && p.water[1] >= p.water[0], `${people}: supplied`);
    assert.ok(![...c.buildings.values()].some((b) => b.left) && c.world === people && Town.load(c.save()).world === people); assert.equal(cityTown('temperate', 77, style, people, 'X', ['harbour', 'market', 'campus']).save() === c.save(), true, 'the same city every time');
  }
  assert.ok(reachOf(10) >= 6 && reachOf(1e9) <= 29); assert.ok(worldPeople(80) === 80 && worldPeople(7000) > 1e6 && worldPeople(1e9) <= 1e9);
}
// A city founded in Street is a city on the map.
{
  const { citiesAt, citiesWith } = await import('../src/hex/cities.ts'), { cleanTowns } = await import('../src/edit.ts'), { layTowns } = await import('../src/shared-world.ts'), { townsWith } = await import('../src/painted/marks.ts');
  const data = JSON.parse(readFileSync('public/data/hex/city-tiles.json', 'utf8')), real = citiesAt(data, 1180), towns = cleanTowns({ 'New, 1180': { n: 'New', h: 5, y: 1180, f: 1, mood: 60, lng: 1, lat: 46, p: 4000, s: 'east' }, 'Old, 1180': { n: 'Old', h: real[0].h, y: 1180, f: 2, mood: 60, lng: 1, lat: 46 } });
  assert.deepEqual([towns['New, 1180'].p, towns['New, 1180'].s, towns['Old, 1180'].p], [4000, 'east', undefined]); assert.equal(citiesWith(data, 1180, towns).length, real.length + 1); assert.equal(citiesWith(data, 1170, towns).length, citiesAt(data, 1170).length);
  const people = Float64Array.of(1000, 500), wealth = Float64Array.of(10, 10); layTowns({ slot: { 5: 0, [real[0].h]: 1 } }, 1200, towns, people, wealth); assert.deepEqual([...people, ...wealth], [5000, 1000, 50, 20]);
  const at = { k: 'town', p: [2, 48], y: 1100, g: 'west', z: 'town', t: 'Here', over: true }, there = { name: 'Here', x: (2 + 180) / 360, y: 0, pop: 1000 }; there.y = townsWith([], {}, [at], 1180)[0].y;
  const out = townsWith([there], {}, [{ ...at, n: 2 }], 1180); assert.deepEqual([out.length, out[0].pop], [1, 2000]); assert.equal(townsWith([there], {}, [{ ...at, n: 2 }], 1000)[0].pop, 1000);
}
console.log(`street: ${ITEMS.length} things, ${HAND.length} pieces, ${Object.keys(MODELS).length} models, ${Object.keys(SITES).length} sites, ${AGES.length} ages, ${PLANS.length} rooms pass`);
