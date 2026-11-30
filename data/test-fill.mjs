/** The values to fill (src/tbd.ts, src/polity-fill.ts, docs/FILL-VALUES.md): `node data/test-fill.mjs`. */
import { readFileSync } from 'node:fs';
import { FILL_KEYS, TBD, tbdHtml } from '../src/tbd.ts';
import { fillPolityRows, polityStats } from '../src/polity-fill.ts';
import { statStripHtml, shortNumber } from '../src/stat-strip.ts';
import { eraAt } from '../src/history-eras.ts';

let failed = 0;
const check = (ok, name) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed++; };
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const listed = [...read('docs/FILL-VALUES.md').matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]);
check(listed.join() === FILL_KEYS.join(), 'docs/FILL-VALUES.md lists every fill key once, in order');
const sources = ['src/polity-fill.ts', 'src/hex/tiles.ts', 'src/hex/happiness.ts', 'src/stat-strip.ts'].map(read).join('\n');
const unused = FILL_KEYS.filter((key) => !sources.includes(`'${key}'`));
check(!unused.length, `every fill key is shown somewhere${unused.length ? `: ${unused.join(', ')}` : ''}`);
check(tbdHtml('control') === '<span class="tbd" data-tbd="control">TBD</span>', 'a TBD mark names its value');
check(Array.isArray(JSON.parse(read('public/data/hex/happiness.json'))), 'the happiness file is a list');

// The sheet rows research fills must still be labelled this way in src/profile.ts.
const profile = read('src/profile.ts');
for (const label of ['Government', 'Land and economy', 'Population', 'Wealth', 'Standing troops', 'Tech era']) {
  check(profile.includes(`'${label}'`), `the polity sheet still has "${label}"`);
}

const row = (label, value = '—') => ({ label, value });
const sheet = () => [
  { title: 'Government', rows: [row('Government', 'monarchy')] },
  { title: 'People', rows: [row('Population'), row('Languages')] },
  { title: 'Land and economy', rows: [row('Wealth'), row('Currency')] },
  { title: 'Military', rows: [row('Standing troops'), row('Tech era', 'Renaissance')] },
];
const flat = (groups) => new Map(groups.flatMap((g) => g.rows).map((r) => [r.label, r]));

const input = sheet(), empty = flat(fillPolityRows(input, null, 'Q142', 1500));
const open = ['Population', 'Wealth', 'Standing troops', 'GDP per person', 'Production resources', 'Luxury resources', 'Tier'];
check(open.every((l) => empty.get(l)?.value === TBD && empty.get(l)?.tbd), 'missing research figures read TBD');
check(empty.get('Tech era').value === 'Renaissance' && empty.get('Government').value === 'monarchy', 'figures on record stay as they are');
check(empty.get('Languages').value === '—', 'rows that research does not fill keep their dash');
check(![...empty.keys()].some((l) => /happ/i.test(l)), 'the polity panel lists no happiness');
check(input[1].rows[0].value === '—' && input[0].rows.length === 1, 'the sheet the game reads is not changed');

const era = eraAt(1500).id;
const research = {
  version: 1, tags: { [era]: { Q142: 'great' } }, rates: {},
  polities: { Q142: { name: 'France', slots: { [era]: { population: 16000000, goldPerPerson: 20, troopsPerPerson: { land: 0.002 } } },
    places: { production: [{ what: 'Salt', size: 'major', place: 'Guerande', lat: 47.3, lng: -2.4 }] } } },
};
const done = flat(fillPolityRows(sheet(), research, 'Q142', 1500));
check(done.get('Population').value === '16,000,000' && done.get('Standing troops').value === '32,000 personnel', 'accepted research fills the rows');
check(done.get('Tier').value === 'great' && done.get('Production resources').value.includes('Salt') && done.get('GDP per person').value.includes('2011 dollars'), 'tier, resources and output fill too');
check(done.get('Luxury resources').value === TBD && done.get('Wealth').value === TBD, 'what research lacks stays TBD');

// The stat strip: every stat has a cell, TBD until filled; no happiness on the polity.
const strip = polityStats(fillPolityRows(sheet(), null, 'Q142', 1500), null, 'Q142', 1500);
const byLabel = new Map(strip.map((s) => [s.label, s]));
check(['People', 'Wealth', 'Output per person', 'Tech era', 'Tier', 'Influence', 'Resources', 'Luxuries', 'Standing troops'].every((l) => byLabel.has(l)), 'the polity strip has a cell for every stat');
check(strip.filter((s) => s.value === null).length === 8 && byLabel.get('Tech era').value === 'Renaissance', 'unfilled stats read TBD, recorded ones show');
check(byLabel.get('Standing troops').parts.map((p) => p.label).join() === 'Land,Cavalry,Navy,Air' && byLabel.get('Standing troops').parts.every((p) => p.value === null), 'troops have a TBD cell per type');
check(!strip.some((s) => /happ/i.test(s.label)), 'the polity strip has no happiness');
const html = statStripHtml(strip);
check((html.match(/data-tbd=/g) ?? []).length === 12 && html.includes('Renaissance'), 'the strip marks each open value TBD');
const filledStrip = new Map(polityStats(fillPolityRows(sheet(), research, 'Q142', 1500), research, 'Q142', 1500).map((s) => [s.label, s]));
check(filledStrip.get('People').value === '16M' && filledStrip.get('Resources').value === 'Salt' && filledStrip.get('Standing troops').value === '32K' && filledStrip.get('Standing troops').parts[0].value === '32K'
  && filledStrip.get('Standing troops').parts[1].value === 'None', 'research fills the strip');
check(shortNumber(16e6) === '16M' && shortNumber(950000) === '950K' && shortNumber(1234) === '1,234' && shortNumber(1.25e9) === '1.3B', 'amounts are shortened');

console.log(failed ? `\n${failed} failed` : '\nall fill checks passed');
process.exit(failed ? 1 : 0);
