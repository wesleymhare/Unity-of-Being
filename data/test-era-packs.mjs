/** Era packs fill the fixed slots of data/era-packs/frame.json: `node data/test-era-packs.mjs`. */
import { readdirSync, readFileSync } from 'node:fs';

let failed = 0;
const check = (ok, name) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) failed++; };
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const frame = read('./era-packs/frame.json');
const eras = JSON.stringify(read('../src/data/history-eras.json'));
const slots = (list) => list.map((item) => item.slot).join();

for (const file of readdirSync(new URL('./era-packs/', import.meta.url)).filter((f) => f.endsWith('.json') && f !== 'frame.json')) {
  const pack = read(`./era-packs/${file}`);
  check(eras.includes(`"${pack.era}"`), `${file}: era "${pack.era}" is in the history list`);
  for (const kind of ['missions', 'units', 'buildings']) {
    check(Object.keys(pack[kind]).join() === slots(frame[kind]), `${file}: ${kind} fill the frame's slots in order`);
  }
  check(Object.values(pack.missions).every((m) => ['name', ...frame.results].every((key) => typeof m[key] === 'string')), `${file}: every mission has a name and the three results`);
}

console.log(failed ? `\n${failed} failed` : '\nall era pack checks passed');
process.exit(failed ? 1 : 0);
