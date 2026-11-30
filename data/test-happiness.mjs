/** Happiness rules (src/hex/happiness.ts) and its field in branch files: `node data/test-happiness.mjs`. */
import { averageHappiness, happinessBar, indexHappiness, tileHappiness } from '../src/hex/happiness.ts';
import { hexAt } from '../src/hex/grid.ts';
import { cleanTileEdits, exportBranch, importBranch, newBranch } from '../src/edit.ts';

let failed = 0;
const check = (ok, name) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed++; };

check(tileHappiness(undefined, 7, 1500) === null, 'a tile with no figure is TBD');
const moods = { 7: { v: 80, y: 1500 } };
check(tileHappiness(moods, 7, 1499) === null && tileHappiness(moods, 7, 1500) === 80, 'a set tile counts from its year on');

const paris = hexAt(2.35, 48.86);
const filled = indexHappiness([
  { lat: 48.86, lng: 2.35, v: 40 },
  { lat: 48.86, lng: 2.35, v: 70, from: 1600, to: 1700 },
  { lat: 48.86, lng: 2.35, v: 140 }, { lat: 48.86, v: 10 }, null,
]);
check(filled.size === 1 && filled.get(paris)?.length === 2, 'only valid filled entries are indexed, on their hex');
check(tileHappiness(undefined, paris, 1500, filled) === 40 && tileHappiness(undefined, paris, 1650, filled) === 70
  && tileHappiness(undefined, paris, 1701, filled) === 40, 'the filled figure follows its years, latest start first');
check(tileHappiness({ [paris]: { v: 5, y: 1600 } }, paris, 1650, filled) === 5, 'an edit-mode figure comes first');

const of = (s) => [80, 50, 20, null][s];
check(averageHappiness([0, 1], [300, 100, 0, 0], of).value === 72.5, 'a polity average is weighted by people');
check(averageHappiness([1, 2], [0, 0, 0, 0], of).value === 35, 'empty land falls back to a plain average');
const part = averageHappiness([0, 3], [100, 900, 0, 900], of);
check(part.value === 80 && part.filled === 1 && part.total === 2, 'unfilled tiles are left out and counted');
check(averageHappiness([3], null, of).value === null && averageHappiness([], null, of).value === null, 'no figures reads TBD');
check(happinessBar(null).includes('data-tbd="happiness"') && happinessBar(62.4).includes('62%'), 'the bar shows TBD or the figure');

const clean = cleanTileEdits(undefined, undefined, { 7: { v: 140, y: 1500 }, bad: { v: 1, y: 1 }, 8: { v: 'x', y: 1 } });
check(JSON.stringify(clean.happiness) === '{"7":{"v":100,"y":1500}}', 'import keeps valid entries only, within 0 to 100');
const branch = newBranch('t', '1');
branch.happiness = moods;
check(importBranch(exportBranch(branch), '1').happiness?.['7']?.v === 80, 'a branch file carries happiness');
check(newBranch('copy', '1', branch).happiness?.['7']?.v === 80, 'a copied world keeps happiness');

console.log(failed ? `\n${failed} failed` : '\nall happiness checks passed');
process.exit(failed ? 1 : 0);
