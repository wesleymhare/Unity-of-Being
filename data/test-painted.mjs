// The Painted view's painter pool (src/painted/pool.ts): a worker that dies or goes silent must not leave
// the map unpainted for good. Run: node data/test-painted.mjs
import { createPool } from '../src/painted/pool.ts';

let failed = 0;
const check = (ok, what) => { if (!ok) { failed++; console.error('FAIL', what); } };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
console.error = ((log) => (...args) => { if (args[0] !== 'Painting worker:') log(...args); })(console.error);

/** Stand-in workers. `act` says what the n-th one does with a tile: 'paint', 'silent' or 'die'. */
function painters(act) {
  const made = [];
  const create = () => {
    const n = made.length;
    const worker = {
      jobs: [], stopped: false, onmessage: null, onerror: null,
      terminate() { this.stopped = true; },
      postMessage(message) {
        if (message.type !== 'paint') return;
        this.jobs.push(message.job.id);
        setTimeout(() => {
          if (this.stopped) return;
          if (act(n) === 'paint') this.onmessage({ data: { id: message.job.id, bitmap: `tile ${message.job.id}` } });
          if (act(n) === 'die') this.onerror({ message: 'gone' });
        }, 2);
      },
    };
    made.push(worker);
    return worker;
  };
  return { made, create };
}
const job = { kind: 'ground', year: 1290, z: 5, x: 16, y: 11, density: 1 };
const settle = (promise) => promise.then((value) => ({ value }), (error) => ({ error }));
const run = (act, options = {}) => {
  const workers = painters(act);
  return { ...workers, pool: createPool({ count: 1, create: workers.create, base: '/', changed: () => {}, stallMs: 30, ...options }) };
};
const ask = (pool, signal = new AbortController().signal) => settle(pool.paint(job, signal));

{
  const { pool, made } = run(() => 'paint', { count: 2 });
  const done = await Promise.all([ask(pool), ask(pool), ask(pool)]);
  check(done.every((d) => d.value) && made.length === 2 && made[0].jobs.length === 2 && !pool.busy() && !pool.broken(), 'tiles are shared out and painted');
}
for (const fault of ['die', 'silent']) {
  const { pool, made } = run((n) => (n ? 'paint' : fault));
  const done = await Promise.all([ask(pool), ask(pool)]);
  check(done.every((d) => d.value) && made.length === 2 && made[0].stopped && made[1].jobs.length === 2 && !pool.broken(), `a worker that goes ${fault} is replaced and its tiles are painted`);
}
{
  let ok = false;
  const { pool, made } = run(() => (ok ? 'paint' : 'die'));
  const lost = await ask(pool);
  await wait(80);
  check(lost.error && pool.broken() && !pool.busy() && made.length === 3, 'a painter that cannot start is given up after two restarts, not retried endlessly');
  ok = true;
  check((await ask(pool)).value && !pool.broken(), 'a later tile starts a fresh painter');
}
{
  const { pool, made } = run(() => 'silent');
  const stop = new AbortController(), tile = ask(pool, stop.signal);
  stop.abort();
  const done = await tile;
  await wait(80);
  check(done.error?.name === 'AbortError' && !pool.busy() && made.length === 1, 'a cancelled tile is dropped and its worker left alone');
}
{
  // Town looks (src/painted/variety.ts): a known look for every place and year, and the broad rules hold.
  const { cityStyle, STYLES } = await import('../src/painted/variety.ts');
  let all = true; const seen = new Set();
  for (let lng = -180; lng < 180; lng += 3) for (let lat = -56; lat < 72; lat += 3) for (const year of [-3000, -500, 100, 700, 1200, 1500, 1750, 1900, 2020]) for (const pop of [5000, 60000, 2000000]) { const s = cityStyle(lng, lat, year, pop); seen.add(s); if (!STYLES[s]) all = false; }
  check(all && seen.size === Object.keys(STYLES).length, 'every place and year has a town look, and every look is used');
  for (const [place, lng, lat, year, want] of [['Rome', 12.5, 41.9, 100, 'classical'], ['Rome', 12.5, 41.9, 1500, 'west'], ['Baghdad', 44.4, 33.3, 900, 'islamic'], ['Ur', 46.1, 31, -2100, 'mud'], ['Memphis', 31.2, 29.8, -2500, 'nile'], ['Kaifeng', 114.3, 34.8, 1100, 'eastasia'], ['Kyoto', 135.7, 35, 1600, 'eastasia'], ['Delhi', 77.2, 28.6, 1400, 'southasia'], ['Angkor', 103.9, 13.4, 1200, 'seasia'], ['Tenochtitlan', -99.1, 19.4, 1500, 'meso'], ['Mexico City', -99.1, 19.4, 1700, 'colonial'], ['Cusco', -72, -13.5, 1450, 'andes'], ['Timbuktu', -3, 16.8, 1400, 'african'], ['Karakorum', 102.8, 47.2, 1240, 'steppe'], ['Birka', 17.5, 59.3, 900, 'nordic'], ['Novgorod', 31.3, 58.5, 1200, 'rus'], ['Paris', 2.35, 48.86, 1300, 'west'], ['London', -0.1, 51.5, 1880, 'industrial'], ['Tokyo', 139.7, 35.7, 2020, 'modern']]) check(cityStyle(lng, lat, year, 150000 * (year > 1800 ? 20 : 1)) === want, `${place} in ${year} looks ${cityStyle(lng, lat, year, 150000)}, not ${want}`);
}
{
  // New looks, shapes, grounds and landmarks (docs/PAINTED.md, "More peoples, places and grounds").
  const { LOOKS } = await import('../src/painted/variety.ts'), { cityLook, cityShape, wayside } = await import('../src/painted/places.ts');
  const { FANTASY, CULTURES, LOOK_NAMES } = await import('../src/painted/cultures.ts'), { LANDMARKS, WONDERS } = await import('../src/painted/landmarks.ts');
  const { GROUNDS, spotAt } = await import('../src/painted/grounds.ts'), { SHAPES, SIZES, cleanMarks, thin, touching, withMarks } = await import('../src/painted/marks.ts');
  const seen = new Set(), bad = new Set(), grounds = new Set();
  for (let lng = -179; lng < 180; lng += 1.5) for (let lat = -56; lat < 72; lat += 1.5) {
    const spot = spotAt(lng, lat); if (spot) grounds.add(spot);
    for (const year of [-3000, -1500, -500, 100, 700, 1200, 1500, 1750, 1900, 1935, 1960, 2020]) for (const pop of [5000, 60000, 2000000]) {
      const s = cityLook(lng, lat, year, pop); seen.add(s); if (!LOOKS[s]) bad.add(s);
      const w = wayside(s, year, 200, 0.4, 0.5); if (w && !LANDMARKS[w]) bad.add(w);
      if (!SHAPES.includes(cityShape(s, 'city', year, 0.3, { height: 300, water: false }))) bad.add(`shape of ${s}`);
    }
  }
  check(!bad.size, `unknown looks or pictures: ${[...bad]}`);
  const unused = Object.keys(CULTURES).filter((s) => !FANTASY.includes(s) && !seen.has(s));
  check(!unused.length, `looks no real town gets: ${unused}`);
  check(!FANTASY.some((s) => seen.has(s)), 'invented peoples are only set down by hand');
  check(Object.keys(LOOKS).every((s) => LOOK_NAMES[s]), 'every look has a name to show');
  check([...grounds].every((g) => GROUNDS[g]?.real === 1), 'only real grounds are placed by themselves');
  check(WONDERS.every(([, picture, lng, lat, from, until]) => LANDMARKS[picture] && Math.abs(lng) <= 180 && Math.abs(lat) < 80 && (until === undefined || until > from)), 'every wonder has a picture, a place and years in order');

  // What people paint: rubbish is dropped, good marks survive, and the brushes change the country under them.
  const good = [{ k: 'land', r: 0.004, p: [-34, 40, -30, 40] }, { k: 'relief', g: 'peaks', r: 0.001, p: [-32, 40] }, { k: 'ground', g: 'xfey', r: 0.001, p: [-33.5, 40] }, { k: 'river', p: [-32, 40, -32, 39] }, { k: 'town', g: 'elven', z: SIZES[3], p: [-33, 40], t: 'Test' }, { k: 'stamp', g: 'dragon', s: 1, p: [-31, 40], y: 1400 }, { k: 'name', t: 'Sea', s: 1, a: 0, p: [-36, 40] }];
  const kept = cleanMarks([null, 5, { k: 'land' }, { k: 'land', r: 1, p: [NaN, 2] }, { k: 'town', g: 'constructor', z: 'town', p: [0, 0] }, { k: 'stamp', g: 'toString', p: [0, 0] }, { k: 'ground', g: '__proto__', r: 0.01, p: [0, 0] }, { k: 'name', t: '  ', p: [0, 0] }, { k: 'river', p: [0, 0] }, ...good]);
  check(kept.length === good.length && kept.every((m, i) => m.k === good[i].k), `marks are checked on the way in: ${kept.map((m) => m.k)}`);
  check(cleanMarks('x').length === 0, 'marks that are not a list are dropped');
  const line = thin([0, 0, 1, 0.001, 2, 0, 3, 5], 0.01); check(line.join() === '0,0,2,0,3,5', `a stroke keeps its corners: ${line}`);
  const X = (lng) => (lng + 180) / 360;
  check(touching(kept, X(-34), 0, X(-33), 1, 0).includes(0) && touching(kept, X(100), 0, X(101), 1, 0.001).length === 0, 'only marks near a tile repaint it');
  void withMarks;
}
console.log(failed ? `${failed} painted checks failed` : 'painted checks passed');
process.exit(failed ? 1 : 0);
