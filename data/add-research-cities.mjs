// Narrow, repeatable metadata update from RECEIVED research; never rebuild board/population/borders.
// node data/add-research-cities.mjs (also runs at the end of a full hex build).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Board } from '../src/hex/board-data.ts';
import { tileOf } from '../src/hex/research.ts';
import { hexAt, hexDistance } from '../src/hex/grid.ts';

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const json = (p) => JSON.parse(readFileSync(resolve(repo, p), 'utf8'));
const buffer = (p) => { const b = readFileSync(resolve(repo, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };

export function updateResearchCities() {
  const store = json('data/research/tile-research.json'), meta = json('public/data/hex/meta.json');
  const labels = existsSync(resolve(repo, 'data/research/current-city-labels.json')) ? json('data/research/current-city-labels.json').labels : {};
  const props = json('public/data/polities-props.json');
  const board = new Board(buffer('public/data/hex/board.bin'), buffer('public/data/hex/owners.bin'), meta);
  const owners = new Map();
  const at = (year) => { if (!owners.has(year)) owners.set(year, board.ownersAt(year, props)); return owners.get(year); };
  const audit = [];
  for (const [qid, entry] of Object.entries(store.polities ?? {})) {
    for (const c of entry.where?.cities?.items ?? []) {
      if (c.display_city !== true) continue;
      if (!c.qid || !c.src || !c.scope || !Number.isInteger(c.to) || !c.populations?.length) throw Error(`Incomplete reviewed city ${c.name}`);
      const series = c.populations.slice().sort((a, b) => a.year - b.year);
      const start = series[0].year, end = c.to;
      const mine = new Set(Array.from(board.hexes, (h, s) => s).filter((s) => board.isLand(s) && props[at(end)[s]]?.q === qid));
      const s = tileOf(board, c, mine);
      if (s < 0 || hexDistance(board.hexes[s], hexAt(c.lng, c.lat)) > 1) throw Error(`No adjacent owned land for ${c.name}`);
      for (let y = start; y <= end; y++) if (props[at(y)[s]]?.q !== qid) throw Error(`Wrong owner for ${c.name} in ${y}`);
      const previous = meta.cities.find((old) => old.q === c.qid);
      if (previous && !previous.src?.startsWith('Wikidata ')) throw Error(`Refusing to overwrite unrelated city ${c.qid}`);
      const currentName = labels[c.qid]?.name || c.name;
      const city = { n: currentName, ...(currentName === c.name ? {} : { o: c.name }), c: props[at(end)[s]].n, lng: c.lng, lat: c.lat, h: board.hexes[s],
        p: series.flatMap((r) => [r.year, r.population / 1000]), q: c.qid, owner: qid, until: end, src: c.src + ' · source claim, unverified', scope: c.scope };
      if (previous) { city.polities = previous.polities; meta.cities[meta.cities.indexOf(previous)] = city; } else meta.cities.push(city);
      audit.push({ name: currentName, source_alias: currentName === c.name ? undefined : c.name, qid: c.qid, owner: qid, hex: city.h, point_hex: hexAt(c.lng, c.lat),
        first_observation: start, checked_owner_each_year_through: end, source: c.src, scope: c.scope });
    }
  }
  meta.sources.researchedCities = 'Dated Wikidata P1082/P585 city observations (CC0), Natural Earth coordinates (public domain); original replies/claims in data/research/city-expansion-source-audit.json and bulk-source-audit.json. Selected current names in current-city-labels.json (CC0). Administrative scopes vary; not uniform metropolitan populations.';
  writeFileSync(resolve(repo, 'public/data/hex/meta.json'), JSON.stringify(meta));
  writeFileSync(resolve(repo, 'data/research/city-placement-audit.json'), JSON.stringify(audit, null, 2) + '\n');
  console.log(JSON.stringify(audit.map(({ name, hex, owner }) => ({ name, hex, owner }))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) updateResearchCities();
