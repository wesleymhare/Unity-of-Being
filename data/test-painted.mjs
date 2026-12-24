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
console.log(failed ? `${failed} painted checks failed` : 'painted checks passed');
process.exit(failed ? 1 : 0);
