// Headless checks of the Tiles board data and rules (docs/TILES.md).
// Run from the repo root:   node data/test-tiles.mjs   (npm run test:tiles)
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const repo = process.cwd();
const G = await import(pathToFileURL(`${repo}/src/hex/grid.ts`).href);
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } else console.log('ok  ', what); };

// Grid: a point maps back to the hex whose centre it is, and neighbours are mutual.
let roundTrip = true, mutual = true;
for (let i = 0; i < G.CELLS; i += 997) {
  const [lng, lat] = G.centerLngLat(i);
  if (G.hexAt(lng, lat) !== i) roundTrip = false;
  G.neighbours(i, (j) => { let back = false; G.neighbours(j, (k) => { if (k === i) back = true; }); if (!back) mutual = false; });
}
check(roundTrip, 'hex centres round-trip through hexAt');
check(mutual, 'neighbours are mutual (including across the date line)');

const meta = json('hex/meta.json');
const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), meta);
const props = json('polities-props.json');
check(board.size > 80000 && board.size < 90000, `board has a plausible number of hexes (${board.size})`);
const land = (lng, lat) => { const s = board.slot[G.hexAt(lng, lat)]; return s >= 0 && board.isLand(s); };
check(!land(15.5, 43.0), 'the middle of the Adriatic is sea');
check(!land(1.4, 51.1), 'owner-reported Dover Channel bridge is sea');
const connected = new Set([G.hexAt(-1, 52)]), frontier = [...connected];
for (let i = 0; i < frontier.length; i++) G.neighbours(frontier[i], (h) => {
  const s = board.slot[h]; if (s >= 0 && board.isLand(s) && !connected.has(h)) { connected.add(h); frontier.push(h); }
});
check(!connected.has(G.hexAt(2.35, 48.86)), 'England has no land path to France across the tile board');
check(land(12.5, 41.9) && land(-74.0, 40.7) && land(116.4, 39.9), 'Rome, New York and Beijing are land');

// Ownership.
const owner = (year, lng, lat) => props[board.ownersAt(year, props)[board.slot[G.hexAt(lng, lat)]]]?.n;
check(owner(150, 12.5, 41.9) === 'Roman Empire', `Rome in 150 CE is held by the Roman Empire (${owner(150, 12.5, 41.9)})`);
check(/United States/.test(owner(2000, -98, 39) ?? ''), `Kansas in 2000 is held by the United States (${owner(2000, -98, 39)})`);

// Yields stay in range.
let yieldsOk = true;
const food = new Uint8Array(board.size);
for (let s = 0; s < board.size; s++) { const y = D.landYields(board, s); food[s] = y.food; if (y.food < 0 || y.food > 6 || y.production < 0 || y.production > 4) yieldsOk = false; }
check(yieldsOk, 'food 0..6 and production 0..4 everywhere');

// Population grids: present, world totals plausible, blending stays between the two years.
check(Array.isArray(meta.popYears) && meta.popYears.length >= 30, `population years listed (${meta.popYears?.length})`);
const grid = (y) => D.decodePopulation(buf(`hex/pop/${y}.bin`), board.size);
const total = (a) => a.reduce((s, v) => s + v, 0) / 1e6;
const expect = { 1500: [400, 520], 1900: [1500, 1800], 2000: [5900, 6300] };
for (const [y, [lo, hi]] of Object.entries(expect)) {
  const t = total(grid(Number(y)));
  check(t >= lo && t <= hi, `world population ${y} within ${lo}-${hi} M (${t.toFixed(0)} M)`);
}
const a = grid(1500), c = grid(1600), mid = total(D.blendPopulation(a, c, 0.5));
check(mid > Math.min(total(a), total(c)) * 0.97 && mid < Math.max(total(a), total(c)) * 1.03, `1550 blend lies between 1500 and 1600 (${mid.toFixed(0)} M)`);
check(JSON.stringify(D.bracket(meta.popYears, 1550)) === JSON.stringify([1500, 1600, 0.5]), 'bracket(1550) = 1500..1600 at 0.5');

// Economy from the grid: Rome's tile holds at least its recorded city.
const econ = D.economyAt(board, 150, json('maddison.json'), food, D.blendPopulation(grid(100), grid(200), 0.5));
const rome = board.slot[G.hexAt(12.49, 41.89)];
check(econ.people[rome] >= 700e3, `Rome's tile in 150 CE has at least its city (${Math.round(econ.people[rome] / 1e3)}K)`);
check(econ.gold.every((g, i) => g >= 0 && Math.abs(g - econ.gdp[i] / D.USD_PER_GOLD) < 1e-6), 'gold is each tile\'s output in kg of gold');
const empire = (() => { const own = board.ownersAt(150, props); let kg = 0; for (let s = 0; s < board.size; s++) if (props[own[s]]?.n === 'Roman Empire') kg += econ.gold[s]; return kg / 1000; })();
check(empire > 800 && empire < 3000, `Roman Empire gold in 150 CE sums to ${empire.toFixed(0)} t (polity sheet ~1,500 t)`);

// Cities and wonders.
check(meta.cities.length > 1500, `cities loaded (${meta.cities.length})`);
const giza = meta.wonders.find((w) => w.q === 'Q37200');
check(giza && D.wonderStands(giza, -2000) && !D.wonderStands(giza, -3000), 'the Great Pyramid stands from its building date');
check(existsSync(`${repo}/public/data/hex/pop/2025.bin`), 'latest population grid present');

// Research on tiles: a polity's tiles sum to its totals, shared along the population map. Made-up
// figures, never saved.
const R = await import(pathToFileURL(`${repo}/src/hex/research.ts`).href);
const near = (a, b) => Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * 1e-9);
const add = (list, v) => list.reduce((s, i) => s + v[i], 0);

const plain = R.share([1, 3], [0, 0], 100), floored = R.share([1, 3, 0], [60, 0, 0], 100), over = R.share([1, 3], [80, 70], 100);
check(near(plain.values[0], 25) && near(plain.values[1], 75), 'a total is shared in proportion to the weights');
check(floored.values[0] === 60 && near(floored.values[1], 40) && floored.values[2] === 0 && !floored.exceeded, 'a researched place keeps its figure and the rest follow the weights');
check(over.exceeded && over.values[0] === 80 && over.values[1] === 70, 'places above the total are kept and flagged');

const record = (year, name) => props.find((p) => p.n === name && p.s <= year && year <= p.e);
const rome150 = record(150, 'Roman Empire'), era = (await import(pathToFileURL(`${repo}/src/history-eras.ts`).href)).eraAt(150);
const gridFor = (y) => { const [x, z, t] = D.bracket(meta.popYears, y); return D.blendPopulation(grid(x), grid(z), t); };
const own150 = board.ownersAt(150, props), g150 = gridFor(150);
const tilesOf = (owners, qid) => { const out = []; for (let s = 0; s < board.size; s++) if (owners[s] >= 0 && board.isLand(s) && props[owners[s]].q === qid) out.push(s); return out; };
const romeTiles = tilesOf(own150, rome150.q), romeGrid = add(romeTiles, g150);
const other = [...new Set(own150)].filter((k) => k >= 0 && props[k].q && props[k].q !== rome150.q)
  .map((k) => [props[k].q, tilesOf(own150, props[k].q).length]).sort((x, z) => z[1] - x[1])[0][0];
const where = (items) => ({ items, src: 'made up' });
const store = {
  tags: { [era.id]: { [other]: { tier: 'minor' } } },
  rates: { [era.id]: { minor: { gdp_per_person_2011usd: 1500, troops_per_1000: 4, tech_lag: 1 } } },
  polities: { [rome150.q]: { name: 'Roman Empire',
    slots: { [era.id]: { year: 150, conf: 'low', src: 'made up', scope: 'test', population: Math.round(romeGrid * 1.1), tech: 'High axial age',
      troops: { land: 300000, navy: 40000 }, gdp_per_person_2011usd: 2000 } },
    where: {
      cities: where([{ name: 'Rome', lat: 41.89, lng: 12.49, capital: true, populations: [{ year: 150, population: 1100000 }] }]),
      garrisons: where([{ place: 'Londinium', lat: 51.51, lng: -0.1, type: 'land', year: 150, troops: 20000 }]),
      production: where([{ what: 'grain', place: 'Alexandria', lat: 31.2, lng: 29.9, size: 'major' }]),
    } } },
};
const baked = R.bakeResearch(store, board, props, gridFor), slot = baked.polities[rome150.q].slots[era.id];
check(near(slot.factor, store.polities[rome150.q].slots[era.id].population / romeGrid) && slot.warnings.length === 0, 'baking measures the researched people against the map in the slot year');
const mad = json('maddison.json'), base = D.economyAt(board, 150, mad, food, g150);
const found = R.applyResearch(board, 150, props, base, g150, baked), mine = found.research.polities.get(rome150.q);
check(near(add(romeTiles, found.people), slot.population) && near(mine.people, slot.population), 'its tiles sum to the researched population');
check(near(add(romeTiles, found.gold), (2000 * slot.population) / D.USD_PER_GOLD) && near(add(romeTiles, found.gdp), 2000 * slot.population),
  'its tiles sum to the researched output per person, in the same gold as the estimate');
check(near(add(romeTiles, found.research.arms.land), 300000) && near(add(romeTiles, found.research.arms.navy), 40000)
  && near(add(romeTiles, found.research.troops), 340000), 'its tiles sum to the researched troops, by arm');
check(found.people[rome] >= 1100000, `the researched city is never below its figure (${Math.round(found.people[rome])})`);
const london = board.slot[G.hexAt(-0.1, 51.51)];
check(found.research.arms.land[london] >= 20000, 'a garrison stays on its tile');

// New totals are not classified as a legacy service and need no separate population observation.
const totalStore = structuredClone(store), totalRaw = totalStore.polities[rome150.q].slots[era.id];
totalRaw.troops = 500000;
delete totalRaw.population;
delete totalStore.polities[rome150.q].where.garrisons.items[0].type;
const totalBaked = R.bakeResearch(totalStore, board, props, gridFor);
const totalEconomy = R.tileEconomy(board, 150, props, mad, food, g150, totalBaked);
const totalReport = totalEconomy.research.polities.get(rome150.q);
check(totalBaked.polities[rome150.q].slots[era.id].troopsTotal === 500000 && near(totalReport.troops, 500000), 'a single total fills troops and conserves its tile sum without a population-source requirement');
check(Object.keys(totalReport.arms).length === 0 && totalEconomy.research.troops[london] >= 20000, 'untyped garrisons stay placed without assigning the total to an invented force type');
const separatelyDated = structuredClone(totalStore);
separatelyDated.polities[rome150.q].slots[era.id].troops_year = 160;
const datedBaked = R.bakeResearch(separatelyDated, board, props, gridFor);
const dated = R.tileEconomy(board, 160, props, mad, food, gridFor(160), datedBaked);
check(datedBaked.polities[rome150.q].slots[era.id].year === 150 && near(dated.research.polities.get(rome150.q).troops, 500000), 'troops keep their own reference year without redating the other era values');
const zeroStore = structuredClone(totalStore);
zeroStore.polities[rome150.q].slots[era.id].troops = 0;
zeroStore.polities[rome150.q].where.garrisons.items = [];
const zero = R.tileEconomy(board, 150, props, mad, food, g150, R.bakeResearch(zeroStore, board, props, gridFor));
check(zero.research.polities.get(rome150.q).troopsFrom === 'research' && zero.research.polities.get(rome150.q).troops === 0, 'a sourced zero total is known rather than silently changed to TBD');
check(found.research.places.get(board.slot[G.hexAt(29.9, 31.2)])?.some((l) => l.includes('grain')) === true, 'a researched product shows on its tile');
const plainTiles = romeTiles.filter((s) => found.people[s] > base.people[s] && g150[s] > 0 && s !== rome);
const ratios = plainTiles.slice(0, 500).map((s) => found.people[s] / g150[s]);
check(ratios.length > 100 && Math.max(...ratios) - Math.min(...ratios) < 1e-6, 'unresearched tiles follow the population map');
const otherTiles = tilesOf(own150, other), tiered = found.research.polities.get(other);
check(tiered.peopleFrom === 'grid' && otherTiles.every((s) => found.people[s] === base.people[s]), 'a tier never changes population');
check(near(add(otherTiles, found.gold), add(otherTiles, found.people) * 1500 / D.USD_PER_GOLD) && near(add(otherTiles, found.research.troops), add(otherTiles, found.people) * 4 / 1000), 'a tier sets wealth and troops per person');
const outside = base.people.findIndex((v, s) => v > 0 && own150[s] < 0);
check(found.people[outside] === base.people[outside] && found.gold[outside] === base.gold[outside] && base.people !== found.people, 'other tiles are untouched and the estimate is not rewritten');

// Another year of the same era keeps the figures per person.
const year2 = era.start <= 120 ? 120 : 160, g2 = gridFor(year2), tiles2 = tilesOf(board.ownersAt(year2, props), rome150.q);
const later = R.applyResearch(board, year2, props, D.economyAt(board, year2, mad, food, g2), g2, baked).research.polities.get(rome150.q);
check(later.tiles === tiles2.length && near(later.people, slot.factor * add(tiles2, g2)) && near(later.troops / later.people, 340000 / slot.population), `in ${year2} the same era keeps people to the map and troops per person`);

// Research above the map's figure: flagged. Cities above the total: flagged, others get none.
const small = structuredClone(store);
small.polities[rome150.q].slots[era.id].population = 900000;
const thin = R.bakeResearch(small, board, props, gridFor);
const short = R.applyResearch(board, 150, props, base, g150, thin).research.polities.get(rome150.q);
check(thin.polities[rome150.q].slots[era.id].warnings.some((w) => w.includes('different land')) && short.warnings.some((w) => w.includes('Cities on its land hold more')), 'a total the map or the cities contradict is flagged');
check(R.applyResearch(board, 150, props, base, g150, R.bakeResearch({}, board, props, gridFor)).research === null
  && R.tileEconomy(board, 150, props, mad, food, null, baked).research === null, 'without research or a grid the estimate stands alone');

const B = await import(pathToFileURL(`${repo}/data/build-research.mjs`).href);
check(readFileSync(B.OUTPUT, 'utf8').replace(/\r\n/g, '\n') === B.bake(), 'public/data/hex/research.json matches the research store (else run data/build-research.mjs)');

// Names are locators, not terrain edits or year-specific settlements.
const named = json('hex/names.json');
check(Object.entries(named.names).every(([h, n]) => board.slot[Number(h)] >= 0 && typeof n === 'string' && n.trim() && !n.startsWith('Near ')), 'tile names use supported places or honest locators, no nearest-place guesses');
check(/^Paris(?: ·|$)/.test(named.names[G.hexAt(2.35, 48.86)]) && /^Berlin(?: ·|$)/.test(named.names[G.hexAt(13.4, 52.52)]), 'known urban tiles retain their geographical names, disambiguated where necessary');
check(Object.keys(named.names).length === board.size && new Set(Object.values(named.names).map((n) => n.normalize('NFKC').toUpperCase())).size === board.size, 'every tile has a unique title, including after uppercase display');
check(named.names[G.hexAt(-65, -5)] !== 'Amazon basin' && !named.names[G.hexAt(1.4, 51.1)], 'broad region guesses remain withheld and the removed Channel tile has no label');
const nameAudit = JSON.parse(readFileSync(`${repo}/data/research/tile-names-audit.json`, 'utf8'));
check(nameAudit.named_settlements >= 24000 && nameAudit.methods.geonames_settlement_in_tile > 18000 && named.attribution.includes('GeoNames'), 'the larger gazetteer adds exact-tile names with attribution');

const C = await import(pathToFileURL(`${repo}/src/hex/cities.ts`).href);
check(meta.cities.every((c) => Array.isArray(c.polities)), 'all cities carry polygon membership for historical ownership checks');
const audit = JSON.parse(readFileSync(`${repo}/data/research/city-ownership-audit.json`, 'utf8'));
check(Object.entries(audit.sha256).every(([p, hash]) => createHash('sha256').update(readFileSync(`${repo}/${p}`)).digest('hex') === hash), 'city ownership metadata matches the current polygon sources');
const tiles = JSON.parse(readFileSync(`${repo}/public/data/hex/city-tiles.json`, 'utf8'));
const { HISTORY_ERAS } = await import(pathToFileURL(`${repo}/src/history-eras.ts`).href).catch(() => ({ HISTORY_ERAS: JSON.parse(readFileSync(`${repo}/src/data/history-eras.json`, 'utf8')).eras }));
check(JSON.stringify(tiles.eras.map((e) => e.id)) === JSON.stringify(HISTORY_ERAS.map((e) => e.id)), 'every history era has its own city tile set');
let onLand = true, oneEach = true, spaced = true;
for (const era of tiles.eras) {
  const used = new Map();
  for (const [i, great] of era.tiles) {
    const h = tiles.cities[i][1], s = board.slot[h];
    if (s < 0 || !board.isLand(s)) onLand = false;
    if (used.has(h)) oneEach = false;
    // Great cities, and cities with a recorded figure of C.BIG_FIGURE or more, may stand beside another city.
    const mid = Math.round((era.from + era.to) / 2), rec = tiles.cities[i][4];
    used.set(h, great === 1 || (rec >= 0 && (D.cityPopulation(meta.cities[rec], Math.max(-5000, mid))?.value ?? 0) >= C.BIG_FIGURE));
  }
  for (const [h, free] of used) G.neighbours(h, (j) => { if (used.has(j) && !free && !used.get(j)) spaced = false; });
}
check(onLand && oneEach, 'every city tile is land and holds one city');
check(spaced, 'city tiles are never side by side unless one is a great or very large city');
check(C.minDistanceAt(G.hexAt(0, 0)) === 2 && C.minDistanceAt(G.hexAt(10, 50)) === 3 && C.minDistanceAt(G.hexAt(10, 62)) === 4, 'ordinary cities keep about the same distance in km at every latitude');
const at = (y) => C.citiesAt(tiles, y).map((c) => c.name);
check(['Rome', 'Cairo', 'London', 'Delhi', 'Beijing'].every((n) => at(1500).includes(n)), 'well-known cities are city tiles in 1500');
check(['New York', 'Tokyo', 'Sydney', 'Lagos', 'Lima'].every((n) => at(2026).includes(n)), 'well-known cities are city tiles now');
check(JSON.stringify(at(1350)) === JSON.stringify(at(1572)), 'the city set is the same all through an era');
check(at(2026).length > 2000 && at(1500).length > 900 && at(-200000).length === 0, 'far more city tiles than before, none before there were towns');
// Gaps and crowding (docs/TILES.md, "City gaps and crowding"): measured on the era's own population grid.
{
  const { measure, GAP_KM } = await import(pathToFileURL(`${repo}/data/audit-cities-gaps.mjs`).href);
  const hexOfSlot = new Int32Array(board.size);
  for (let h = 0; h < board.slot.length; h++) if (board.slot[h] >= 0) hexOfSlot[board.slot[h]] = h;
  const stats = (id) => {
    const era = tiles.eras.find((e) => e.id === id), mid = Math.round((era.from + era.to) / 2);
    const y = meta.popYears.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
    const grid = D.decodePopulation(buf(`hex/pop/${y}.bin`), board.size);
    const { dist, owner } = measure(board, grid, era.tiles.map(([i]) => tiles.cities[i][1]), era.tiles.map(([i]) => i));
    let total = 0, far = 0;
    const served = new Map();
    for (let s = 0; s < board.size; s++) {
      const p = grid[s]; if (!p) continue;
      const h = hexOfSlot[s], km = dist[h] * 62.5 * Math.cos((G.centerLngLat(h)[1] * Math.PI) / 180);
      total += p; if (km > GAP_KM) far += p;
      served.set(owner[h], (served.get(owner[h]) ?? 0) + p);
    }
    const redundant = era.tiles.filter(([i, great]) => !great && (served.get(i) ?? 0) < (total / era.tiles.length) * 0.15).length;
    return { far: far / total, redundant: redundant / era.tiles.length };
  };
  const [e2026, e1500, e1000, ePre] = ['history-45', 'history-39', 'history-37', 'history-35'].map(stats);
  check(e2026.far < 0.01 && e1500.far < 0.03 && e1000.far < 0.04, 'from 843 CE under 4% of the people live more than 250 km from a city tile');
  check(ePre.far < 0.25, 'in 600-337 BCE under a quarter of the people live more than 250 km from a city tile (hand-listed sites only)');
  check(e2026.redundant < 0.15, 'in 2026 under 15% of ordinary towns serve almost nobody');
}
let owned = true, coastal = 0;
for (const year of [-2000, 100, 750, 1500, 1800, 1950, 2020]) {
  const before = board.ownersAt(year, props), after = C.applyCityOwners(tiles, board, year, props, Int32Array.from(before));
  for (const c of C.citiesAt(tiles, year)) {
    const i = tiles.cities.findIndex((x) => x[1] === c.h && x[0] === c.name), s = board.slot[c.h];
    const active = tiles.cities[i][5].filter((k) => props[k].s <= year && props[k].e >= year).sort((a, b) => props[a].sz - props[b].sz || b - a);
    if (active.length && after[s] !== active[0]) owned = false;
    if (!active.length && before[s] < 0 && after[s] >= 0) coastal++;
  }
}
check(owned, 'every city inside a border belongs to the polity at its own position');
const now = C.applyCityOwners(tiles, board, 2020, props, board.ownersAt(2020, props));
const ownerOf = (n) => props[now[board.slot[C.citiesAt(tiles, 2020).find((c) => c.name === n).h]]]?.n;
check(['Algiers', 'Valencia', 'San Francisco', 'Buenos Aires', 'Alexandria'].every((n) => ownerOf(n)) && coastal > 100, `coast cities are no longer unowned (${coastal} given the polity beside them)`);
const { build } = await import(pathToFileURL(`${repo}/data/build-city-tiles.mjs`).href);
check(JSON.stringify(build().data) === JSON.stringify(tiles), 'city-tiles.json matches its inputs');
const city = (n) => meta.cities.find((c) => c.n === n);
check(!D.cityPopulation(city('Ao'), 1500) && D.cityPopulation(city('Ao'), -1200)?.held && D.cityPopulation(city('Ao'), 1975)?.value > 1e6, 'no city is invented between an ancient figure and a modern one');
check(D.cityPopulation(city('London'), 800)?.value > 0, 'a gap that ends before 1800 is still bridged');
const added = meta.cities.filter((c) => c.src?.startsWith('Wikidata '));
const sourceAudit = JSON.parse(readFileSync(`${repo}/data/research/bulk-source-audit.json`, 'utf8'));
const expectedAdditions = 4 + sourceAudit.reduce((n, a) => n + a.cities.length, 0);
check(added.length === expectedAdditions && added.every((c) => !D.cityPopulation(c, c.p[0] - 1) && !D.cityPopulation(c, 2027)), 'all added cities appear only within their source date bounds');
check(C.cityTiles([{ name: 'A', h: G.hexAt(179.9, 0), great: false, pop: 2, near: 0, founded: 0 }, { name: 'B', h: G.hexAt(-179.9, 0), great: false, pop: 1, near: 0, founded: 0 }]).length === 1, 'city spacing wraps across the date line');
const modernBaked = JSON.parse(B.bake());
const modern = R.tileEconomy(board, 2022, props, mad, food, gridFor(2022), modernBaked);
let wealthConserves = true, wealthCoverage = 0, unplacedWealth = 0;
for (const a of sourceAudit.filter((a) => a.wealth)) {
  const total = modern.research.polities.get(a.qid), expected = a.wealth.wealth_total_2011usd / D.USD_PER_GOLD;
  if (!total || total.goldFrom !== 'research') {
    const entry = modernBaked.polities[a.qid];
    if (!entry.slots[modern.research.era.id]?.warnings.some((w) => w.includes('no people on its land'))) wealthConserves = false;
    unplacedWealth++;
  } else if (Math.abs(total.gold - expected) > expected * 1e-10) wealthConserves = false;
  if (total?.goldFrom === 'research') wealthCoverage += total.tiles;
}
check(wealthConserves && wealthCoverage > 10000 && unplacedWealth < 10, 'mapped annual output totals reconcile to tile sums; unmapped small states are explicitly flagged');
const firstWealth = sourceAudit.find((a) => a.wealth), modernEra = modern.research.era.id;
const sourceSlot = modern.research.polities.get(firstWealth.qid).slot;
check(R.wealthTotalAt(sourceSlot, 2015) === undefined && R.wealthTotalAt(sourceSlot, 2016) > 0 && R.wealthTotalAt(sourceSlot, 2027) === undefined, 'modern annual output anchors respect their explicit bounds');
check(Object.values(modernBaked.polities).flatMap((p) => Object.values(p.slots)).filter((s) => s.goldTotal !== undefined).every((s) => s.population === undefined), 'wealth source populations do not replace population grid totals');
check(sourceAudit.filter((a) => a.wealth).every((a) => Math.abs(a.wealth.wealth_total_2011usd - a.wealth.gdppc_2011usd * a.wealth.population_thousands * 1000) < 1), 'annual output anchors use the documented source quantities and thousands-to-people conversion');
check(meta.cities.find((c) => c.q === 'Q1520')?.n === 'Astana', 'the expanded city batch uses the reviewed current name Astana');

console.log(failures ? `\n${failures} check(s) failed` : '\nall tiles checks passed');
process.exit(failures ? 1 : 0);
