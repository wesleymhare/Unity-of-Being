// People per polity per population grid year: the grid summed over the tiles each polity holds.
//   node data/build-polity-population.mjs   -> public/data/hex/polity-pop.json   (src/polity-population.ts)
// Rerun after the population grids, polity shapes or city tiles change.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Board, decodePopulation } from '../src/hex/board-data.ts';
import { applyCityOwners } from '../src/hex/cities.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => JSON.parse(readFileSync(`${root}/${p}`, 'utf8'));
const buf = (p) => { const b = readFileSync(`${root}/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

export function build() {
  const meta = read('public/data/hex/meta.json'), props = read('public/data/polities-props.json');
  const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), meta);
  const cityTiles = read('public/data/hex/city-tiles.json');
  board.cityOwners = (year, records, out) => applyCityOwners(cityTiles, board, year, records, out);
  const years = meta.popYears, q = {};
  years.forEach((year, i) => {
    const grid = decodePopulation(buf(`public/data/hex/pop/${year}.bin`), board.size), owners = board.ownersAt(year, props);
    for (let s = 0; s < board.size; s++) {
      const id = props[owners[s]]?.q;
      if (!id || !grid[s]) continue;
      (q[id] ??= new Array(years.length).fill(0))[i] += grid[s];
    }
  });
  for (const row of Object.values(q)) row.forEach((v, i) => { row[i] = Math.round(v); });
  return { years, q };
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, '\\').toLowerCase()) {
  const data = build();
  writeFileSync(`${root}/public/data/hex/polity-pop.json`, `${JSON.stringify(data)}\n`);
  console.log(`${Object.keys(data.q).length} polities, ${data.years.length} grid years`);
}
