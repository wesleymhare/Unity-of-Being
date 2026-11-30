/** Happiness rules (src/hex/happiness.ts) and its field in branch files: `node data/test-happiness.mjs`. */
import { happinessBar, indexHappiness, tileHappiness } from '../src/hex/happiness.ts';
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

check(happinessBar(null).includes('data-tbd="happiness"') && happinessBar(62.4).includes('62%'), 'the bar shows TBD or the figure');

const clean = cleanTileEdits(undefined, undefined, { 7: { v: 140, y: 1500 }, bad: { v: 1, y: 1 }, 8: { v: 'x', y: 1 } });
check(JSON.stringify(clean.happiness) === '{"7":{"v":100,"y":1500}}', 'import keeps valid entries only, within 0 to 100');
const branch = newBranch('t', '1');
branch.happiness = moods;
check(importBranch(exportBranch(branch), '1').happiness?.['7']?.v === 80, 'a branch file carries happiness');
check(newBranch('copy', '1', branch).happiness?.['7']?.v === 80, 'a copied world keeps happiness');

console.log(failed ? `\n${failed} failed` : '\nall happiness checks passed');
process.exit(failed ? 1 : 0);
