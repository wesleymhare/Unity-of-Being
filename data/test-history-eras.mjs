import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { HISTORY_ERAS, eraAt, eraLabel, markerPositions, parseYearInput } from '../src/history-eras.ts';
import { prepareEraPage } from '../src/era-page.ts';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const data = read('src/data/history-eras.json');
const source = readFileSync('../tpf GITHUB/lonesome-road.html', 'utf8');
const originalPage = readFileSync('../tpf GITHUB/lonesome-road.html');
const copiedPage = readFileSync('public/reference/lonesome-road/lonesome-road.html');
assert(originalPage.equals(copiedPage), 'era screen uses byte-for-byte original HTML');
const imported = read('public/reference/lonesome-road/import.json');
for (const [file, hash] of Object.entries(imported.files)) {
  assert.equal(createHash('sha256').update(readFileSync(`public/reference/lonesome-road/${file}`)).digest('hex'), hash, `original support asset ${file}`);
}
assert.equal(data.sourceHash, createHash('sha256').update(source).digest('hex'));
assert.equal(new Set(HISTORY_ERAS.map((e) => e.id)).size, 19);
for (const [i, era] of HISTORY_ERAS.entries()) {
  assert(era.start <= era.end);
  if (i) assert(HISTORY_ERAS[i - 1].end < era.start, 'no overlapping era ownership');
  if (era.origin === 'tab03') {
    assert(source.includes(JSON.stringify(era.stage.n)), 'title copied from owner source');
    assert(era.stage.w.length > 40, 'source narrative retained');
    assert(Array.isArray(era.stage.ev) && era.stage.ev.length, 'source event list retained');
  }
}
assert.equal(eraLabel(-3400), 'Copper age');
assert.equal(eraLabel(-3300), 'Bronze Age');
assert.equal(eraLabel(-1200), 'Iron Age');
assert.equal(eraLabel(150), 'Cosmopolitan empires');
assert.equal(eraLabel(1572), 'Renaissance');
assert.equal(eraLabel(1573), 'Early modern and Enlightenment');
for (const year of [1918, 1928]) assert.equal(eraLabel(year), 'Roaring 20s');
for (const year of [1995, 2000]) assert.equal(eraLabel(year), 'Era of optimism');
for (const year of [1918, 1995]) {
  const era = eraAt(year);
  assert(era.stage.w.length > 200 && era.stage.l.length > 50, 'owner era has substantive prose');
  assert(era.stage.ev.length >= 4 && era.stage.s && era.stage.r && era.stage.i, 'owner era has events and struggle cards');
}
assert.equal(eraLabel(2001), 'Digital globalization and now');
assert.equal(eraAt(1946), undefined, 'unassigned source year not silently filled');
for (const width of [280, 390, 768, 1440]) {
  const positions = markerPositions(-3400, 2026, width);
  assert.equal(positions.length, 16, 'all in-range era markers including partial Copper age');
  for (const a of positions) {
    assert(a.x >= 9 && a.x <= width - 9);
    assert.equal(a.lane, 0, 'every caret stays on the original chronology bar');
    const expectedX = 9 + ((Math.max(-3400, a.era.start) + 3400) / 5426) * (width - 18);
    assert(Math.abs(a.x - expectedX) < 1e-8, 'carets remain at true linear year positions');
  }
}
for (const [input, expected] of [['150', 150], ['-500', -500], ['500 BCE', -500], ['500 bc', -500], ['2026 CE', 2026], ['1,918', 1918], ['0', null], ['3401 BCE', null], ['2027', null], ['abc', null], ['3.5', null], ['-25 CE', null]]) {
  assert.equal(parseYearInput(input, -3400, 2026), expected, `typed year ${input}`);
}
const legacy = read('data/research/legacy-tech-before-history-eras-2026-11-27.json');
const stats = read('public/data/polity-stats.json');
let migrated = 0;
for (const [qid, entries] of Object.entries(legacy)) for (const old of entries) {
  const entry = stats[qid].tech.find((e) => e.y === old.y);
  assert.equal(entry.legacyTech, old.v, 'original tech research preserved');
  assert.equal(entry.v.split('·')[0].trim(), eraLabel(old.y)); migrated++;
}
const years = [-3400, -1200, 150, 1573, 1918, 1928, 1946, 1995, 2000, 2026];
const originalStages = HISTORY_ERAS.filter((e) => e.origin === 'tab03').map((e) => ({ ...e.stage }));
const postwarIndex = originalStages.findIndex((s) => s.n === 'Cold War, decolonization and the welfare state');
const native = { HS_STAGES: [...originalStages, ...['Technofeudalism', 'Age of Collapse', 'Second Belle Epoque'].map((n) => ({ n, fork: 1 }))],
  HS_ENV: originalStages.map((s) => s.n), HS_IM: originalStages.map(() => null), HS_PAST: { [postwarIndex]: ['preserved measure'] } };
prepareEraPage(native);
assert.equal(native.HS_STAGES.length, 19);
assert(native.HS_STAGES.every((s) => !s.fork), 'all three grey speculative eras removed');
const shiftedPostwar = native.HS_STAGES.findIndex((s) => s.n === 'Cold War, decolonization and the welfare state');
assert.deepEqual(native.HS_PAST[shiftedPostwar], ['preserved measure'], 'native progress indexes remain aligned');
assert.equal(native.HS_ENV[shiftedPostwar], 'Cold War, decolonization and the welfare state');
prepareEraPage(native);
assert.equal(native.HS_STAGES.length, 19, 'popup preparation does not duplicate new eras');
assert(native.HS_STAGES[native.HS_NOW].now, 'native present-era index updated');
const python = execFileSync('python', ['-c', "import sys,json;sys.path.insert(0,'data/research');from schema import calendar_era;print(json.dumps([calendar_era(y) for y in json.loads(sys.stdin.read())]))"], { input: JSON.stringify(years), encoding: 'utf8' });
assert.deepEqual(JSON.parse(python), years.map(eraLabel), 'Python research and browser share the same era scheme');
console.log(`19 eras, source provenance, boundaries/gap, 4 marker widths, ${migrated} migrations and Python/browser parity passed.`);
