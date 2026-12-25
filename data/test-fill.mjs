/** The values to fill (src/tbd.ts, src/polity-fill.ts, docs/FILL-VALUES.md): `node data/test-fill.mjs`. */
import { readFileSync } from 'node:fs';
import { FILL_KEYS, TBD, tbdHtml } from '../src/tbd.ts';
import { fillPolityRows, polityStats } from '../src/polity-fill.ts';
import { statStripHtml, shortNumber } from '../src/stat-strip.ts';
import { eraAt } from '../src/history-eras.ts';
import { resourceAt } from '../src/resource-values.ts';
import { learnRows } from '../src/learn.ts';
import { initModes } from '../src/modes.ts';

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

const sourced = JSON.parse(read('public/data/hex/research.json'));
const usResources = resourceAt(sourced.resources, 'Q30', 1938);
check(usResources?.luxuries?.value === 161 && usResources.luxuries.year === 1938 && !usResources.production,
  'historical gold output is available without borrowing today\'s production share');
const canadaResources = resourceAt(sourced.resources, 'Q16', 2026);
check(canadaResources?.food?.value > 0 && canadaResources.food.year === 2024 && canadaResources.food.unit === 't grain/yr',
  'the tile card can read the dated national grain subtotal');
const historicalRows = fillPolityRows(sheet(), sourced, 'Q30', 1938);
check(polityStats(historicalRows, sourced, 'Q30', 1938).find((s) => s.label === 'Luxuries')?.value === '161 t gold/yr',
  'historical national resource values reach the existing polity strip');

const input = sheet(), empty = flat(fillPolityRows(input, null, 'Q142', 1500));
const open = ['Population', 'Wealth', 'Troops', 'Tech era', 'Production', 'Luxuries', 'Tier'];
check(open.every((l) => empty.get(l)?.value === TBD && empty.get(l)?.tbd), 'missing research figures read TBD');
check(empty.get('Tech era').value === TBD && empty.get('Government').value === 'monarchy', 'unreviewed technology is TBD; government facts are untouched');
check(!empty.has('GDP per person'), 'GDP per person is not displayed');
check(empty.get('Languages').value === '—', 'rows that research does not fill keep their dash');
check(![...empty.keys()].some((l) => /happ/i.test(l)), 'the polity panel lists no happiness');
check(input[1].rows[0].value === '—' && input[0].rows.length === 1, 'the sheet the game reads is not changed');

const era = eraAt(1500).id;
const research = {
  version: 1, tags: { [era]: { Q142: 'great' } }, rates: {},
  polities: { Q142: { name: 'France', slots: { [era]: { population: 16000000, tech: 'Renaissance', goldPerPerson: 20, troopsPerPerson: { land: 0.002 } } },
    places: { production: [{ what: 'Salt', size: 'major', place: 'Guerande', lat: 47.3, lng: -2.4 }] } } },
};
const done = flat(fillPolityRows(sheet(), research, 'Q142', 1500));
check(done.get('Population').value === '16,000,000' && done.get('Troops').value === '32,000 personnel', 'accepted research fills the population and total troop rows');
check(done.get('Tier').value === 'great' && done.get('Production').value === TBD && !done.has('GDP per person'), 'place names do not become production quantities or a displayed GDP/person');
check(done.get('Luxuries').value === TBD && done.get('Wealth').value === TBD, 'what research lacks stays TBD');

// The stat strip: every stat has a cell, TBD until filled; no happiness on the polity.
const strip = polityStats(fillPolityRows(sheet(), null, 'Q142', 1500), null, 'Q142', 1500);
const byLabel = new Map(strip.map((s) => [s.label, s]));
check(['People', 'Wealth', 'Tech era', 'Tier', 'Influence', 'Production', 'Luxuries', 'Troops'].every((l) => byLabel.has(l)), 'the polity strip has the requested stat cells');
check(strip.filter((s) => s.value === null).length === 8, 'all unvetted nonpopulation stats read TBD');
check(!byLabel.get('Troops').parts && !byLabel.has('Output per person'), 'troops are one number and GDP/person is absent');
check(!strip.some((s) => /happ/i.test(s.label)), 'the polity strip has no happiness');
const html = statStripHtml(strip);
check((html.match(/data-tbd=/g) ?? []).length === 8 && !html.includes('Renaissance'), 'the strip marks each unvetted value TBD');
const filledStrip = new Map(polityStats(fillPolityRows(sheet(), research, 'Q142', 1500), research, 'Q142', 1500).map((s) => [s.label, s]));
check(filledStrip.get('People').value === '16M' && filledStrip.get('Production').value === null && filledStrip.get('Troops').value === '32K' && !filledStrip.get('Troops').parts, 'research fills total troops without inventing resource quantities');

const oneTotal = structuredClone(research);
oneTotal.polities.Q142.slots[era].troopsTotal = 0;
delete oneTotal.polities.Q142.slots[era].population;
delete oneTotal.polities.Q142.slots[era].troopsPerPerson;
const zeroTroops = fillPolityRows(sheet(), oneTotal, 'Q142', 1500);
check(flat(zeroTroops).get('Troops').value === '0 personnel' && polityStats(zeroTroops, oneTotal, 'Q142', 1500).find((s) => s.label === 'Troops').value === '0', 'one era troop total fills the existing cells even without a researched population');
const importedSheet = sheet();
importedSheet[3].rows[0] = { label: 'Standing troops', value: 'about 12,000', number: 12000, source: 'Scoped troop source (AI-filled, unverified)', unverified: true, troopTotal: true };
const importedRows = fillPolityRows(importedSheet, null, 'Q142', 1500);
check(flat(importedRows).get('Troops').value === 'about 12,000' && flat(importedRows).get('Troops').unverified === true, 'validated figure totals fill TBD while keeping their unverified provenance');
delete importedSheet[3].rows[0].troopTotal;
check(flat(fillPolityRows(importedSheet, null, 'Q142', 1500)).get('Troops').value === TBD, 'untagged legacy military fallbacks remain withheld');
check(shortNumber(16e6) === '16M' && shortNumber(950000) === '950K' && shortNumber(1234) === '1,234' && shortNumber(1.25e9) === '1.3B', 'amounts are shortened');

const currentEra = eraAt(2022).id;
const annual = { version: 1, tags: {}, rates: {}, polities: { Q142: { name: 'France', places: {},
  slots: { [currentEra]: { year: 2022, src: 'Source fixture', warnings: [], goldTotal: 120000, wealthFrom: 2016, wealthTo: 2026 } } } } };
const annualRows = fillPolityRows(sheet(), annual, 'Q142', 2022);
check(flat(annualRows).get('Wealth').value === '120,000 kg gold-equivalent/year' && polityStats(annualRows, annual, 'Q142', 2022).find((s) => s.label === 'Wealth').value === '120K', 'annual source totals fill the polity wealth row and strip in the same unit as tiles');
check(flat(fillPolityRows(sheet(), annual, 'Q142', 2015)).get('Wealth').value === TBD && !flat(annualRows).has('GDP per person'), 'modern output is not projected onto older polities or displayed as GDP per person');
const reviewedInput = sheet();
reviewedInput[2].rows[0] = { label: 'Wealth', value: 'reviewed custom reading', unverified: false, source: 'Reviewed source' };
const reviewedRows = fillPolityRows(reviewedInput, annual, 'Q142', 2022);
check(flat(reviewedRows).get('Wealth').value === 'reviewed custom reading' && polityStats(reviewedRows, annual, 'Q142', 2022).find((s) => s.label === 'Wealth').value === 'reviewed custom reading', 'a reviewed existing wealth value stays protected and agrees with its strip');

// Population from the tiles (src/polity-population.ts): fills an empty row, never replaces a recorded one.
const { polityPeopleAt, polityTierAt } = await import('../src/polity-population.ts');
const popData = JSON.parse(read('public/data/hex/polity-pop.json'));
const fromTiles = polityPeopleAt(popData, 'Q142', 2025);
const tileRows = fillPolityRows(sheet(), null, 'Q142', 2025, fromTiles), tileRow = flat(tileRows).get('Population');
check(fromTiles > 5e7 && fromTiles < 9e7 && tileRow.value.startsWith('≈') && tileRow.number === fromTiles && !tileRow.tbd, `an empty population row takes the tile sum (France 2025: ${Math.round(fromTiles / 1e6)}M)`);
check(polityStats(tileRows, null, 'Q142', 2025).find((s) => s.label === 'People').value === shortNumber(fromTiles), 'the strip shows the same tile sum');
const recorded = sheet();
recorded[1].rows[0] = { label: 'Population', value: '16,000,000', number: 16e6 };
check(flat(fillPolityRows(recorded, null, 'Q142', 2025, fromTiles)).get('Population').value === '16,000,000', 'a recorded population is kept');
check(polityPeopleAt(popData, 'Q30', 1960) > 0 && polityPeopleAt(popData, 'Qnone', 1500) === undefined, 'tile sums blend between grid years');

const learnInput = [{ title: 'People', rows: [
  { label: 'Population', value: '100', number: 100, source: 'Maddison Project', figureYear: 1499, note: 'c. 1499 CE',
    alts: [{ text: '900', source: 'AI-filled' }, { text: '120', source: 'Wikidata' }] },
  { label: 'Languages', value: 'Latin', source: 'Wikidata / Wikipedia infobox' },
  { label: 'Grid population', value: '≈ 300', number: 300, source: 'HYDE 3.x population grid' },
  { label: 'AI total', value: '400', number: 400, source: 'Link (AI-filled, unverified)', unverified: true },
  { label: 'Standing troops', value: '2,000 personnel', number: 2000, source: 'World Bank', figureYear: 1499 },
] }, { title: 'Land and economy', rows: [
  { label: 'Wealth', value: '100 gold-equivalent', source: 'GDP conversion' },
  { label: 'Influence tier', value: 'Hegemon' },
  { label: 'Tech era', value: 'Renaissance' },
] }];
const historical = learnRows(learnInput);
const historyRows = flat(historical);
check(historyRows.get('Languages').value === 'Latin', 'Learn keeps the sourced facts');
check(['Population', 'Grid population', 'Standing troops'].every(label => !historyRows.has(label)), 'Learn shows no population or troops');
check(historyRows.get('AI total').value === '—', 'Learn blanks AI fills');
check(!historyRows.has('Wealth') && !historyRows.has('Influence tier') && !historyRows.has('Tech era') && historical.length === 1, 'Learn omits game values and the sections they leave empty');
check(learnInput[0].rows.length === 5, 'Learn does not mutate data used by the other modes');

// Exercise real mode transitions with a small DOM fixture; no desktop/browser control.
const oldDocument = globalThis.document, oldObserver = globalThis.MutationObserver;
let syncModes;
const buttons = new Map();
const button = id => {
  const listeners = [];
  const attrs = new Map([['aria-pressed', id === 'map-btn' ? 'true' : 'false']]);
  return { hidden: false, dataset: {}, append(node) { node.follows = id; }, getAttribute: name => attrs.get(name),
    setAttribute: (name, value) => attrs.set(name, value), addEventListener: (_, fn) => listeners.push(fn),
    click: () => { for (const listener of listeners) listener(); } };
};
// Owner, 24 Dec 2026: "move biomes back into learn". It was a separate mode for a few hours on 23 Dec.
const learnList = read('index.html').split('id="learn-slot"')[1].split('id="turns-slot"')[0];
for (const lens of ['polities', 'peoples', 'societies', 'ideologies', 'worldviews', 'biomes']) check(new RegExp(`data-lens="${lens}"(?![^>]*hidden)`).test(learnList), `Learn lists ${lens}`);
for (const id of ['learn-btn', 'biomes-btn', 'turns-btn', 'world-btn', 'grand-btn', 'street-btn', 'conquest-btn', 'edit-btn', 'way-edit', 'way-note', 'painted-build', 'map-btn', 'painted-btn', 'tiles-btn', 'view-switch', 'lens-menu', 'learn-slot', 'turns-slot']) buttons.set(id, button(id));
globalThis.document = { body: { dataset: {} }, getElementById: id => buttons.get(id), querySelectorAll: () => [] };
globalThis.MutationObserver = class { constructor(fn) { syncModes = fn; } observe() {} };
try {
  const el = id => buttons.get(id);
  const pressed = (id, on) => el(id).setAttribute('aria-pressed', String(on));
  const is = id => el(id).getAttribute('aria-pressed') === 'true';
  const view = name => { pressed('map-btn', name === 'map'); pressed('painted-btn', name === 'painted'); pressed('tiles-btn', name === 'tiles'); };
  for (const id of ['edit-btn', 'conquest-btn', 'painted-build']) el(id).addEventListener('click', () => pressed(id, !is(id)));
  for (const name of ['map', 'painted', 'tiles']) el(`${name}-btn`).addEventListener('click', () => view(name));
  let invalidated = 0;
  const modes = initModes(() => invalidated++);
  const lensBeside = id => !el('lens-menu').hidden && el('lens-menu').follows === id;
  check(modes.mode() === 'learn' && el('view-switch').hidden && modes.way() === 'look' && el('way-note').hidden && lensBeside('learn-slot'), 'Learn starts on the map with its lens menu, neither played nor edited');
  // Owner, 24 Dec 2026: "Get rid of play. Strategy will be the play mode"; "switch and pick up and edit any at any time".
  for (const [mode, id] of [['learn', 'learn-btn'], ['biomes', 'biomes-btn'], ['turns', 'turns-btn'], ['world', 'world-btn'], ['grand', 'grand-btn']]) {
    el(id).click();
    const rest = mode === 'grand' ? 'play' : 'look';
    check(modes.mode() === mode && modes.way() === rest && is('conquest-btn') === (mode === 'grand'), `${mode}: ${rest === 'play' ? 'the game starts with the mode' : 'opens to look at, with no game'}`);
    el('way-edit').click(); syncModes(); check(modes.mode() === mode && modes.way() === 'edit' && !is('conquest-btn') && is('edit-btn') && is('painted-build') === (mode === 'world'), `${mode}: Edit opens the editor, and a game waits`);
    check(el('way-note').hidden === (mode !== 'learn' && mode !== 'grand'), `${mode}: the not-history note shows in Learn and Strategy only`);
    el('way-edit').click(); syncModes(); check(modes.way() === rest && !is('edit-btn') && !is('painted-build') && is('conquest-btn') === (mode === 'grand'), `${mode}: pressing Edit again goes back`);
  }
  el('learn-btn').click(); el('way-edit').click();
  for (const id of ['biomes-btn', 'world-btn', 'turns-btn', 'grand-btn']) { el(id).click(); check(modes.way() === 'edit' && is('edit-btn') && !is('conquest-btn') && is('painted-build') === (id === 'world-btn'), `the editor stays open into ${id}`); }
  pressed('edit-btn', false); syncModes();
  check(is('conquest-btn') && modes.way() === 'play', 'shutting the editor in Strategy takes up the game');
  el('grand-btn').click();
  check(modes.mode() === 'grand' && is('map-btn') && el('view-switch').hidden && lensBeside('learn-slot') && el('painted-btn').hidden === false, 'Strategy sits on the map, with no lens menu or view switch (its map styles are chosen in src/skins.ts)');
  el('learn-btn').click(); invalidated = 0;
  el('turns-btn').click();
  check(modes.mode() === 'turns' && is('tiles-btn') && el('view-switch').hidden && lensBeside('turns-slot'), 'Tile mode opens the board with its own lens menu');
  el('grand-btn').click(); el('world-btn').click();
  check(modes.mode() === 'world' && !is('conquest-btn') && is('painted-btn') && el('view-switch').hidden && el('lens-menu').hidden, 'leaving Strategy puts the game on hold; Painted paints and has no lens menu');
  pressed('edit-btn', true); syncModes();
  el('learn-btn').click();
  check(modes.mode() === 'learn' && is('edit-btn') && is('map-btn') && lensBeside('learn-slot') && invalidated === 4, 'the editor follows to Learn, and each change closes the previous panel');
} finally { globalThis.document = oldDocument; globalThis.MutationObserver = oldObserver; }

console.log(failed ? `\n${failed} failed` : '\nall fill checks passed');
process.exit(failed ? 1 : 0);
