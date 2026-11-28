// Headless checks of how occupied land is drawn on the regular map (src/hex/occupation.ts).
// Run from the repo root:   node data/test-occupation.mjs   (npm run test:occupation)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const repo = process.cwd();
const O = await import(pathToFileURL(`${repo}/src/hex/occupation.ts`).href);
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));
let failures = 0;
const check = (ok, what) => { if (!ok) { failures++; console.log('FAIL', what); } else console.log('ok  ', what); };

const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json'));
const props = json('polities-props.json');
const owners = board.ownersAt(1500, props);
const shapeOf = async (k) => json(`polity-shapes/${Math.floor(k / 150)}.json`)[k % 150]?.coordinates;
const area = (multi) => multi.reduce((sum, polygon) => sum + polygon.reduce((a, ring, i) => {
  let s = 0;
  for (let j = 0; j + 1 < ring.length; j++) s += ring[j][0] * ring[j + 1][1] - ring[j + 1][0] * ring[j][1];
  return a + (i ? -1 : 1) * Math.abs(s) / 2;
}, 0), 0);

// The 1500 record that covers the Low Countries.
const held = new Map();
for (let s = 0; s < owners.length; s++) if (owners[s] >= 0) held.set(owners[s], [...(held.get(owners[s]) ?? []), s]);
const k = [...held.keys()].find((i) => props[i].n === 'Habsburg Monarchy');
const slots = held.get(k);
console.log(`     ${props[k].n}: ${slots.length} tiles`);
const france = [...held.keys()].find((i) => props[i].n === 'Kingdom of France');
const home = (key) => (key === 'fr' ? [france] : []);
const run = async (list, core = 1) => O.occupationPatches(board, owners, new Map(list.map((s) => [s, { key: 'fr', colour: '#00f', core }])), props, shapeOf, home);
const draw = async (list) => (await run(list, 0.7)).patches;

const whole = await draw(slots);
const shape = await shapeOf(k);
const real = area(typeof shape[0][0][0] === 'number' ? [shape] : shape);
check(whole.length === 1 && Math.abs(area(whole[0].geometry.coordinates) - real) < real * 0.35, 'full occupation recolours the real shape');
const occupied = await run(slots, 0.7);
check(!occupied.hidden.length && !occupied.gone.length, 'full occupation keeps the old borders and name');
const joined = await run(slots, 1);
const frShape = await shapeOf(france);
const frArea = area(typeof frShape[0][0][0] === 'number' ? [frShape] : frShape);
check(joined.gone.join() === String(k) && joined.hidden.includes(k) && joined.hidden.includes(france), 'annexation removes the old record and redraws the owner');
check(joined.patches.length === 1 && joined.patches[0].properties.k === france && area(joined.patches[0].geometry.coordinates) > (frArea + real) * 0.85,
  'one merged shape of both lands, clickable as the owner');
check((await run(slots.slice(1), 1)).gone.length === 0, 'one tile short is not an annexation');
check((await run(slots.filter((s) => board.isLand(s)), 1)).gone.join() === String(k), 'taking every land tile annexes; lake tiles cannot change hands');
for (const n of [1, 5, Math.floor(slots.length / 2), slots.length - 1]) {
  const part = await draw(slots.slice(0, n));
  const size = part.length ? area(part[0].geometry.coordinates) : 0;
  check(part.length === 1 && size > 0 && size <= real * 1.001, `${n} tile(s): one patch inside the real borders (${((100 * size) / real).toFixed(0)}% of it)`);
}
const a = await draw(slots.slice(0, 8)), b = await draw(slots.slice(0, 8));
check(JSON.stringify(a) === JSON.stringify(b), 'a front keeps its shape between redraws');
check(a[0].geometry.coordinates.every((p) => p.every((r) => r.length > 12)), 'no bare hexagons');
check((await draw([])).length === 0, 'no changes, no patches');

// Every record taken in part, in several years, must draw without falling back.
let errors = 0;
const log = console.error;
for (const year of [-500, 200, 900, 1500, 1800, 1914, 2000]) {
  const at = board.ownersAt(year, props), lands = new Map();
  for (let s = 0; s < at.length; s++) if (at[s] >= 0) lands.set(at[s], [...(lands.get(at[s]) ?? []), s]);
  const [biggest] = [...lands].sort((a, b) => b[1].length - a[1].length)[0];
  errors = 0;
  console.error = () => { errors++; };
  for (const [record, list] of lands) {
    for (const [part, core] of [[1, 0.7], [Math.ceil(list.length / 2), 0.7], [list.length, 1]]) {
      if (record === biggest) continue;
      await O.occupationPatches(board, at, new Map(list.slice(0, part).map((s) => [s, { key: 'big', colour: '#00f', core }])), props, shapeOf, () => [biggest]);
    }
  }
  console.error = log;
  check(errors === 0, `${year}: ${lands.size} polities draw cleanly when taken (${errors} fallbacks)`);
}

console.log(failures ? `${failures} failed` : 'all passed');
process.exit(failures ? 1 : 0);
