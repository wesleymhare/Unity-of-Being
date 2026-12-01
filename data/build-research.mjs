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
const { eraAt } = await import(pathToFileURL(`${repo}/src/history-eras.ts`).href);
const buf = (f) => { const b = readFileSync(`${repo}/public/data/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const json = (f) => JSON.parse(readFileSync(`${repo}/public/data/${f}`, 'utf8'));

export const OUTPUT = `${repo}/public/data/hex/research.json`;

/** Keep country-level resource evidence in its published units. */
function bakeResources(input, records) {
  const kinds = { production_input: 'production', food_input: 'food', luxury_input: 'luxuries' };
  const units = { production: '% of GDP', food: 't grain/yr', luxuries: 't gold/yr' };
  const out = {};
  for (const row of input.rows) {
    const kind = kinds[row.category];
    const source = input.sources[row.source];
    const era = eraAt(row.year);
    const owners = records.filter(p => !p.g && p.q === row.qid && p.s <= row.year && row.year <= p.e);
    if (!kind || !source || !era || era.id !== row.era || owners.length !== 1 || !Number.isFinite(row.value) || row.value < 0) {
      throw new Error(`Invalid resource observation: ${row.qid}, ${row.year}, ${row.category}`);
    }
    const readings = ((out[row.qid] ??= {})[era.id] ??= {});
    const sourceRef = `${source.title} (${source.license}) · ${source.url}`;
    if (kind === 'food') {
      const reading = readings.food ??= { value: 0, unit: units.food, year: row.year,
        from: Math.max(era.start, owners[0].s), to: Math.min(era.end, owners[0].e), detail: sourceRef };
      if (reading.year !== row.year || row.unit !== 'thousand metric tonnes per marketing year') {
        throw new Error(`Incompatible grain observations for ${row.qid}, ${era.id}`);
      }
      reading.value += row.value * 1000;
      reading.detail += ` · ${row.commodity}: ${(row.value * 1000).toLocaleString('en-US')} t`;
      continue;
    }
    if (readings[kind]) throw new Error(`Repeated resource observation: ${row.qid}, ${era.id}, ${kind}`);
    const expectedUnit = kind === 'production' ? 'percent of GDP' : 'metric tonnes of contained gold per year';
    if (row.unit !== expectedUnit) throw new Error(`Unexpected unit for ${row.category}: ${row.unit}`);
    readings[kind] = { value: row.value, unit: units[kind], year: row.year,
      from: Math.max(era.start, owners[0].s), to: Math.min(era.end, owners[0].e),
      detail: `${row.commodity}${row.estimate ? ' (source estimate)' : ''} · ${sourceRef}` };
  }
  return out;
}

/** The app's research file, as text. */
export function bake() {
  const path = `${repo}/data/research/tile-research.json`;
  const store = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const board = new D.Board(buf('hex/board.bin'), buf('hex/owners.bin'), json('hex/meta.json'));
  const grids = new Map();
  const grid = (y) => { if (!grids.has(y)) grids.set(y, D.decodePopulation(buf(`hex/pop/${y}.bin`), board.size)); return grids.get(y); };
  const gridFor = (year) => { const [a, c, t] = D.bracket(board.meta.popYears, year); return D.blendPopulation(grid(a), grid(c), t); };
  const records = json('polities-props.json');
  const research = R.bakeResearch(store, board, records, gridFor);
  const resourcePath = `${repo}/data/research/resource-source-observations.json`;
  if (existsSync(resourcePath)) research.resources = bakeResources(JSON.parse(readFileSync(resourcePath, 'utf8')), records);
  return `${JSON.stringify(research)}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const text = bake();
  writeFileSync(OUTPUT, text);
  const out = JSON.parse(text), polities = Object.entries(out.polities);
  const tagged = Object.values(out.tags).reduce((a, t) => a + Object.keys(t).length, 0);
  console.log(`research.json: ${tagged} tier tags, ${Object.keys(out.rates).length} eras of rates, ${polities.length} researched polities`);
  for (const [qid, p] of polities) for (const [era, slot] of Object.entries(p.slots)) for (const w of slot.warnings) console.log(`  check ${p.name} (${qid}) ${era}: ${w}`);
}
