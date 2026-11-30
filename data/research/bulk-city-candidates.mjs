// Locate a bounded source-research batch using the established board/coastal placement rules.
import { readFileSync, writeFileSync } from 'node:fs';
import { Board, cityPopulation } from '../../src/hex/board-data.ts';
import { hexDistance } from '../../src/hex/grid.ts';
import { tileOf } from '../../src/hex/research.ts';
const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
const buf = (p) => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const meta = j('public/data/hex/meta.json'), props = j('public/data/polities-props.json');
const board = new Board(buf('public/data/hex/board.bin'), buf('public/data/hex/owners.bin'), meta), own = board.ownersAt(2026, props);
const active = new Set(props.filter((p) => p.s <= 2026 && p.e >= 2026 && !p.g).map((p) => p.q));
const countries = new Map(j('data/raw/low-hanging-fruit/natural-earth-countries.geojson').features.map((f) => [f.properties.ADM0_A3, f.properties]));
const mines = new Map();
for (let s = 0; s < board.size; s++) { const q = props[own[s]]?.q; if (q && board.isLand(s)) { if (!mines.has(q)) mines.set(q, new Set()); mines.get(q).add(s); } }
const existing = meta.cities.filter((c) => cityPopulation(c, 2026));
const points = j('data/raw/low-hanging-fruit/natural-earth-populated-places.geojson').features.map((f) => {
  const p = f.properties, country = countries.get(p.ADM0_A3), [lng, lat] = f.geometry.coordinates;
  return { name: p.NAME_EN || p.NAME, qid: p.WIKIDATAID, country_qid: country?.WIKIDATAID, country: p.ADM0NAME,
    lng, lat, capital_rank_only: p.ADM0CAP === 1, population_rank_only: p.POP_MAX || 0, source_id: p.NE_ID };
}).filter((p) => p.qid && active.has(p.country_qid) && (p.capital_rank_only || p.population_rank_only >= 80000))
  .sort((a, b) => Number(b.capital_rank_only) - Number(a.capital_rank_only) || b.population_rank_only - a.population_rank_only || a.name.localeCompare(b.name));
const chosen = [], perCountry = new Map();
for (const p of points) {
  if ((perCountry.get(p.country_qid) || 0) >= 3) continue;
  const s = tileOf(board, p, mines.get(p.country_qid) || new Set());
  if (s < 0) continue;
  const h = board.hexes[s];
  if (existing.some((c) => hexDistance(h, c.h) < 4) || chosen.some((c) => hexDistance(h, c.hex) < 4)) continue;
  chosen.push({ ...p, hex: h });
  perCountry.set(p.country_qid, (perCountry.get(p.country_qid) || 0) + 1);
  if (chosen.length >= 120) break;
}
writeFileSync('data/research/bulk-city-candidates.json', JSON.stringify(chosen, null, 2) + '\n');
console.log(JSON.stringify({ candidates: chosen.length, countries: perCountry.size, sample: chosen.slice(0, 12).map((p) => p.name) }));
