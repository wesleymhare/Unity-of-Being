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
console.log(failed ? `${failed} painted checks failed` : 'painted checks passed');
process.exit(failed ? 1 : 0);
