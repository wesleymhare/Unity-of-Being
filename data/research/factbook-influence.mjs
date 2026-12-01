/** Resolve dated Factbook government entries to a single owned land tile. Run from repo root. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Board } from '../../src/hex/board-data.ts';
import { hexAt } from '../../src/hex/grid.ts';

const raw = 'data/raw/factbook-capitals';
const json = path => JSON.parse(fs.readFileSync(path, 'utf8'));
function buffer(path) {
  const b = fs.readFileSync(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
const board = new Board(buffer('public/data/hex/board.bin'), buffer('public/data/hex/owners.bin'), json('public/data/hex/meta.json'));
const props = json('public/data/polities-props.json');
const store = json('data/research/tile-research.json');
const base = 'data/raw/low-hanging-fruit/natural-earth-';
const countries = json(base + 'countries.geojson').features;
const places = json(base + 'populated-places.geojson').features;
const norm = s => s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const names = new Map(), points = new Map();
function index(map, key, value) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}
for (const {properties:p} of countries) {
  for (const k of ['ADMIN','NAME','NAME_LONG','NAME_EN','NAME_CIAWF','FORMAL_EN']) {
    if (p[k] && p[k] !== '-99') index(names, norm(p[k]), p);
  }
}
for (const f of places) {
  const p = f.properties;
  for (const k of ['NAME','NAMEASCII','NAME_EN','NAMEALT','NAMEPAR','LS_NAME']) {
    if (p[k]) index(points,p.ADM0_A3 + '/' + norm(p[k]),f);
  }
}
const candidates = [], held = [];
for (const [year,id,header] of [
  [1990,14,/^Country:[ \t]+(.+?)\s*$/gm],
  [1995,571,/^@([^:\n]+):Government[ \t]*$/gm],
  [2002,6344,/^Government ([^\n]+?)[ \t]*\n(?=\s*Country name:)/gm],
]) {
  const bytes = fs.readFileSync(raw + '/' + year + '.txt');
  const hash = createHash('sha256').update(bytes).digest('hex');
  const source = bytes.toString('latin1').replaceAll('\r','');
  const headers = [...source.matchAll(header)];
  const owners = board.ownersAt(year,props);
  for (const [i,h] of headers.entries()) {
    const country = h[1].trim();
    const block = source.slice(h.index,headers[i+1]?.index ?? source.length);
    // Match exactly one single-line Capital field. Wrapped, qualified and multiple-capital
    // entries need individual review. Never extract another country's capital.
    const fields = [...block.matchAll(/^ *Capital:[ \t]+([^\n]+)\n(?=[ \t]*\n)/gm)];
    if (fields.length !== 1) continue;
    const capital = fields[0][1].trim();
    const cs = [...(names.get(norm(country)) ?? [])];
    const c = cs.length === 1 ? cs[0] : null;
    const result = c ? [...(points.get(c.ADM0_A3+'/'+norm(capital)) ?? [])] : [];
    if (!c || result.length !== 1) { held.push({country,year,capital,reason:'name or point join'}); continue; }
    const f = result[0], [lng,lat] = f.geometry.coordinates;
    const tile = hexAt(lng,lat), slot = board.slot[tile], owner = props[owners[slot]];
    if (!owner?.q || owner.q !== c.WIKIDATAID || slot < 0 || !board.isLand(slot)) {
      held.push({country,year,capital,reason:'unmatched owner at exact tile'}); continue;
    }
    const old = store.polities[owner.q]?.where?.influence?.items ?? [];
    if (old.some(r=>r.flags?.includes('capital') && (r.from ?? -Infinity)<=year && year<=(r.to ?? Infinity) && hexAt(r.lng,r.lat)===tile)) continue;
    candidates.push({country,capital,year,book:id,sha256:hash,qid:owner.q,name:owner.n,lng,lat,tile,
      ne_id:f.properties.NE_ID,line:source.slice(0,h.index+fields[0].index).split('\n').length});
  }
}
fs.writeFileSync(raw+'/candidates.json', JSON.stringify(candidates));
fs.writeFileSync(raw+'/held.json', JSON.stringify(held));
console.log('Checked exact owned land tiles:',candidates.length, 'Held joins:',held.length);
