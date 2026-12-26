/** Eras of a world, its link, and two copies put together: node data/test-worlds.mjs */
import assert from 'node:assert/strict';
import { REAL, changeEra, dropEra, splitEra } from '../src/eras.ts';
import { cleanEras, newBranch } from '../src/edit.ts';
import { conflicts, mergeInto, pack, read } from '../src/share.ts';
const whole = (l) => l.every((e, i) => e.s <= e.e && (!i || e.s === l[i - 1].e + 1));
assert(REAL.length > 5 && cleanEras(REAL).length === REAL.length, 'history\'s own eras pass the check');
for (let i = 0; i < REAL.length; i++) for (const [s, e] of [[-4000, 1900], [REAL[i].s, REAL[i].e + 90], [1200, 1210]]) { const l = changeEra(REAL, i, { ...REAL[i], n: 'X', s, e }); assert(whole(l) && l[0].s === REAL[0].s && l.at(-1).e === REAL.at(-1).e, `${i} ${s} ${e}`); }
const two = splitEra(REAL, 1700); assert(whole(two) && two.length === REAL.length + 1);
for (let i = 0; i < two.length; i++) assert(whole(dropEra(two, i)));
const a = newBranch('Mine', 'v'), b = newBranch('Theirs', 'v');
a.ops['5'] = { name: 'Gaul' }; b.ops['5'] = { name: 'Franks', colour: '#112233' }; b.ops['6'] = { name: 'Iberia' }; b.eras = two;
const back = await read(`https://x.test/#w=${await pack(b)}`, 'v');
assert.deepEqual([back.name, back.ops['6'].name, back.eras.length, back.id !== b.id], ['Theirs', 'Iberia', two.length, true]);
assert.equal(conflicts(a, back), 1);
const c = structuredClone(a); mergeInto(c, back, false); assert.deepEqual([c.ops['5'].name, c.ops['5'].colour, c.ops['6'].name, c.eras.length], ['Gaul', '#112233', 'Iberia', two.length]);
mergeInto(a, back, true); assert.equal(a.ops['5'].name, 'Franks');
await assert.rejects(read('https://x.test/#w=AAAA', 'v'));
console.log('worlds: ok');
