// Runtime-generated years and shared sheet values, independent of browser interaction.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'rolldown';

const dir = mkdtempSync(join(tmpdir(), 'unity-conquest-'));
await build({ input: 'src/game/starting-stats.ts', platform: 'node', output: { file: join(dir, 'stats.mjs'), format: 'esm' } });
const { fromRows } = await import(pathToFileURL(join(dir, 'stats.mjs')));
await build({ input: 'src/profile.ts', platform: 'node', output: { file: join(dir, 'profile.mjs'), format: 'esm' } });
const { buildSheet } = await import(pathToFileURL(join(dir, 'profile.mjs')));
const sheet = buildSheet({ year: 2000, data: null, wb: { population: new Map([[2000, 1234567]]), armed: new Map([[2000, 5432]]) },
  curated: { population: [{ y: 2000, v: '999', n: 999 }], army: [{ y: 2000, v: '17 standing troops', n: 17 }], wealth: [{ y: 2000, v: '7 t gold (treasury)', n: 7 }], tech: [{ y: 2000, v: 'Era of optimism · infantry' }] } }).flatMap((g) => g.rows);
const sheetStats = fromRows('Q1', 2000, sheet).stats.Q1;
assert.equal(sheetStats.population[0].n, 1234567, 'World Bank population takes precedence exactly as on sheet');
assert.equal(sheetStats.army[0].n, 17, 'curated army takes precedence over World Bank exactly as on sheet');
assert.equal(sheetStats.wealth[0].n, 7);
assert.equal(sheetStats.tech[0].v, 'Era of optimism', 'owner era category used');
const { World } = await import('../src/game/sim.ts');
const { makeScenario, tileAt, tileRing } = await import('../src/game/scenario.ts');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const grid = read('public/data/game/grid.json');
const shapes = read('public/data/polities.geojson');
const records = read('public/data/polities-props.json');
for (const year of [-3400, -231, 937, 1523, 1837, 2026]) {
  const { scenario, polities } = makeScenario(grid, year, records, shapes);
  assert(scenario.historical);
  assert.equal(scenario.year, year);
  assert(polities.length > 0);
  assert(polities.every((p) => !p.g && p.s <= year && p.e >= year));
  assert.equal(scenario.runs.filter((_, i) => i % 2).reduce((a, b) => a + b, 0), grid.width * grid.height);
  const w = new World(grid, scenario);
  assert(w.nations.some((n) => n.alive));
  assert(w.nations.every((n) => n.troops === 0 && n.population === 0 && n.wealth === 0));
  console.log(`Year ${year}: ${polities.length} polities, runtime map OK`);
}
for (const [lng, lat] of [[0, 0], [12, 42], [120, -5], [-100, 50]]) {
  const at = tileAt(grid, lng, lat), ring = tileRing(grid, at % grid.width, Math.floor(at / grid.width));
  const centre = [ring.slice(0, 4).reduce((s, p) => s + p[0], 0) / 4, ring.slice(0, 4).reduce((s, p) => s + p[1], 0) / 4];
  assert.equal(tileAt(grid, ...centre), at);
}
const rows = [
  { label: 'Population', value: '1 million', number: 1e6, source: 'World Bank' },
  { label: 'Standing troops', value: '17', number: 17 },
  { label: 'Wealth', value: '7 t (state revenue)', number: 7 },
  { label: 'Tech era', value: 'Revolutionary Era · infantry' },
];
const { stats, missing } = fromRows('Q1', 1837, rows);
assert.equal(missing.length, 0);
assert.equal(fromRows('Q1', 1837, [{ ...rows[0], note: 'today’s borders' }]).stats.Q1.population, undefined);
assert.equal(fromRows('Q1', 1837, [{ ...rows[0], number: undefined }]).stats.Q1.population, undefined);
assert.equal(fromRows('Q1', 1837, [{ ...rows[1], number: 0 }]).stats.Q1.army[0].n, 0);
const g = { width: 4, height: 2, cellKm2: 1, years: [], runs: [6, 8] };
const s = { historical: true, year: 1837, nations: [{ n: 'A', c: '#ff0000' }, { n: 'B', c: '#00ff00' }], parts: [{ n: 'A', q: 'Q1', nation: 0 }, { n: 'B', q: 'Q2', nation: 1 }], runs: [1, 4, 2, 4] };
const w = new World(g, s, stats);
assert.equal(w.nation(1).troops, 17, 'no minimum-army balance inflation');
assert.equal(w.nation(1).population, 1e6, 'no tile rounding in initial population');
assert.equal(w.nation(1).wealth, 7, 'no revenue multiplier');
assert.equal(w.nation(1).tech, 'Revolutionary Era');
assert.equal(w.income(w.nation(1)), 7 / 60, 'no size damping in historical income');
assert.equal(w.launch(1, 4, .5), 'missing-stats');
console.log('Shared sheet numbers, zero armies, no balance inflation, arbitrary years and coordinate round trips passed.');
