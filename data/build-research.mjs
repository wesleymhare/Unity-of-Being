// Bakes the tile research (data/research/tile-research.json) into public/data/hex/research.json, the file
// the app loads. Run after replies are accepted (receive.py does it) or after the polity shapes or
// population grids change:   node data/build-research.mjs   (npm run data:research)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const D = await import(pathToFileURL(`${repo}/src/hex/board-data.ts`).href);
const R = await import(pathToFileURL(`${repo}/src/hex/research.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));

export const OUTPUT = `${repo}/public/data/hex/research.json`;

/** The app's research file, as text. */
export function bake() {
  const path = `${repo}/data/research/tile-research.json`;
  const store = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json'));
  const grids = new Map();
  const grid = (y) => { if (!grids.has(y)) grids.set(y, D.decodePopulation(buf(`hex/pop/${y}.bin`), board.size)); return grids.get(y); };
  const gridFor = (year) => { const [a, c, t] = D.bracket(board.meta.popYears, year); return D.blendPopulation(grid(a), grid(c), t); };
  return `${JSON.stringify(R.bakeResearch(store, board, json('polities-props.json'), gridFor))}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = bake();
  writeFileSync(OUTPUT, text);
  const out = JSON.parse(text), polities = Object.entries(out.polities);
  const tagged = Object.values(out.tags).reduce((a, t) => a + Object.keys(t).length, 0);
  console.log(`research.json: ${tagged} tier tags, ${Object.keys(out.rates).length} eras of rates, ${polities.length} researched polities`);
  for (const [qid, p] of polities) for (const [era, slot] of Object.entries(p.slots)) for (const w of slot.warnings) console.log(`  check ${p.name} (${qid}) ${era}: ${w}`);
}
