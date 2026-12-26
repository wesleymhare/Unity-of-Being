/** Run with: node data/test-borders.mjs. Drawn and dealt countries (src/edit.ts, src/deal.ts), without a map. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanLands, exportBranch, importBranch, newBranch } from '../src/edit.ts';
import { deal, middle, roughen } from '../src/deal.ts';

// The same border bends the same way from both sides.
const a = [2.1, 48.3], b = [9.7, 44.1];
assert.deepEqual(roughen(a, b), roughen(b, a).reverse());

let seed = 7;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const coasts = JSON.parse(readFileSync(new URL('../public/data/land.geojson', import.meta.url), 'utf8'));
for (const [kind, least] of [['factions', 6], ['medieval', 35], ['cyberpunk', 20], ['tribes', 60]]) {
  const lands = deal(kind, coasts, [-15, 34, 45, 62], 1188, r);
  assert.ok(lands.length >= least, `${kind}: ${lands.length}`);
  assert.equal(new Set(lands.map((l) => l.n)).size, lands.length, 'every name is used once');
  assert.deepEqual(cleanLands(lands), lands, 'what is dealt is also what may be read back');
  for (const l of lands) assert.ok(middle(l.r).every(Number.isFinite));
}
// They go through a file and back, and nonsense does not.
const world = newBranch('Test', 'v');
world.lands = deal('factions', coasts, [-15, 34, 45, 62], 1188, r);
world.blank = true;
const back = importBranch(exportBranch(world), 'v');
assert.deepEqual(back.lands, world.lands);
assert.equal(back.blank, true);
assert.equal(cleanLands([{ n: 'x', c: 'red', y: 1, r: [[0, 0], [1, 1], [2, 0]] }, { n: 'y', c: '#112233', y: 1, r: [[0, 0], [1, NaN]] }]), undefined);
assert.equal(newBranch('Copy', 'v', world).lands.length, world.lands.length);
console.log('Drawn and dealt countries: all checks passed.');
