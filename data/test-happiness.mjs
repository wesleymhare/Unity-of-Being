/** Happiness rules (src/hex/happiness.ts) and its field in branch files: `node data/test-happiness.mjs`. */
import { BASE_HAPPINESS, averageHappiness, tileHappiness } from '../src/hex/happiness.ts';
import { cleanTileEdits, exportBranch, importBranch, newBranch } from '../src/edit.ts';

let failed = 0;
const check = (ok, name) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed++; };

check(BASE_HAPPINESS === 50 && tileHappiness(undefined, 7, 1500) === 50, 'every tile starts at 50%');
const moods = { 7: { v: 80, y: 1500 } };
check(tileHappiness(moods, 7, 1499) === 50 && tileHappiness(moods, 7, 1500) === 80, 'a set tile counts from its year on');
const of = (s) => [80, 50, 20][s];
check(averageHappiness([0, 1], [300, 100, 0], of) === 72.5, 'a polity average is weighted by people');
check(averageHappiness([1, 2], [0, 0, 0], of) === 35, 'empty land falls back to a plain average');
check(averageHappiness([], null, of) === 50, 'no tiles reads 50%');

const clean = cleanTileEdits(undefined, undefined, { 7: { v: 140, y: 1500 }, bad: { v: 1, y: 1 }, 8: { v: 'x', y: 1 } });
check(JSON.stringify(clean.happiness) === '{"7":{"v":100,"y":1500}}', 'import keeps valid entries only, within 0 to 100');
const branch = newBranch('t', '1');
branch.happiness = moods;
check(importBranch(exportBranch(branch), '1').happiness?.['7']?.v === 80, 'a branch file carries happiness');
check(newBranch('copy', '1', branch).happiness?.['7']?.v === 80, 'a copied world keeps happiness');

console.log(failed ? `\n${failed} failed` : '\nall happiness checks passed');
process.exit(failed ? 1 : 0);
