// Moved borders (src/pulls.ts): the land between the old and the new border changes hands whole, with no gap and no overlap.
import assert from 'node:assert/strict';
import polygonClipping from 'polygon-clipping';
import { corners, reshape, stretch } from '../src/pulls.ts';
import { cleanFacts, cleanPulls } from '../src/edit.ts';
import { merged, withFact } from '../src/facts.ts';

const area = (m) => m.reduce((s, p) => s + p.reduce((t, r, i) => { let a = 0; for (let k = 0; k + 1 < r.length; k++) a += r[k][0] * r[k + 1][1] - r[k + 1][0] * r[k][1]; return t + (i ? -1 : 1) * Math.abs(a / 2); }, 0), 0);
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-3, `${what}: ${a} and ${b}`);
const west = [[0, 0], [10, 0], [10, 2], [10, 5], [10, 8], [10, 10], [0, 10]], east = [[[[10, 0], [20, 0], [20, 10], [10, 10], [10, 8], [10, 5], [10, 2], [10, 0]]]];
const next = stretch(west, 3, 1, 5, [13, 5]);
assert.deepEqual(next[3], [13, 5]); assert.deepEqual(next[1], [10, 0]); assert.deepEqual(next[5], [10, 10]);
near(next[2][0], 11.2, 'the stretch between follows');
const closed = [[[...west, west[0]]]], won = polygonClipping.difference([[[...next, next[0]]]], closed).map((p) => ({ o: 'W', y: 1700, r: p[0].slice(0, -1) }));
const a = reshape('W', closed, won), b = reshape('E', east, won);
near(area(a) + area(b), 200, 'nothing is lost'); near(area(a), 115, 'the west gains'); near(area(polygonClipping.intersection(a, b)), 0, 'no overlap');
assert.ok(corners(west.map(([x, y]) => [x * 40, y * 40]), 9, 26).length <= 5, 'points on a straight line get no circle');
assert.equal(cleanPulls([{ o: 'W', y: 1700, r: [[0, 0], [1, 1]] }, { o: '', y: 1, r: west }, null]), undefined);
assert.equal(cleanPulls(won).length, won.length);
assert.deepEqual(cleanFacts([['Ruler', 'Ana'], ['', 'x'], [1, 2]]), [['Ruler', 'Ana']]);
const base = [{ label: 'Capital', value: 'Paris' }, { label: 'Army', value: '5' }];
assert.deepEqual(merged(base, withFact(withFact([], 'Capital', 'Lyon'), 'Army', '')).map((r) => r.value), ['Lyon']);
assert.deepEqual(withFact([['Capital', 'Lyon']], 'Capital', null), []);
console.log('pulls: moved borders and info boxes pass');
