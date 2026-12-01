/** Add dated Wikidata capital statements to the Factbook candidates. Run from repo root. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { Board } from '../../src/hex/board-data.ts';
import { hexAt } from '../../src/hex/grid.ts';
import { eraAt } from '../../src/history-eras.ts';
const raw = 'data/raw/factbook-capitals/';
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const id = uri => uri.split('/').at(-1);
const yearOf = v => Number(v.match(/^(-?\d+)-/)[1]);
function bin(p) {
  const b = fs.readFileSync(p);
  return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
}
const board = new Board(bin('public/data/hex/board.bin'),bin('public/data/hex/owners.bin'),read('public/data/hex/meta.json'));
const props = read('public/data/polities-props.json');
const existing = read('data/research/tile-research.json').polities;
const facts = read(raw+'candidates.json');
const points = new Map();
function add(q,p) {
  if (!points.has(q)) points.set(q,[]);
  points.get(q).push(p);
}
for (const f of read('data/raw/low-hanging-fruit/natural-earth-populated-places.geojson').features) {
  const p=f.properties;
  if (p.WIKIDATAID) add(p.WIKIDATAID,{place:p.NAME_EN || p.NAME,lng:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],coord:'Natural Earth NE_ID '+p.NE_ID});
}
for (const file of fs.readdirSync(raw).filter(f=>/^coord\d+\.json$/.test(f))) {
  for (const b of read(raw+file).results.bindings) {
    if (b.cityLabel.value.startsWith('Q') && /^Q\d+$/.test(b.cityLabel.value)) continue;
    add(id(b.city.value),{place:b.cityLabel.value,lat:Number(b.lat.value),lng:Number(b.lng.value),coord:b.st.value});
  }
}
const scopes = new Map();
const normalized = s => s?.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
for (const file of fs.readdirSync(raw).filter(f=>/^scope\d+\.json$/.test(f))) {
  for (const b of read(raw+file).results.bindings) {
    const scope=scopes.get(b.st.value) ?? {names:new Set(),qualified:false};
    scope.names.add(normalized(b.subjectLabel.value));
    if (b.article) scope.names.add(normalized(decodeURIComponent(id(b.article.value))));
    if (b.extra) scope.qualified=true;
    scopes.set(b.st.value,scope);
  }
}
const observations=[], tiles=new Map();
for (const file of fs.readdirSync(raw).filter(f=>/^wd\d+\.json$/.test(f))) {
  const hash=createHash('sha256').update(fs.readFileSync(raw+file)).digest('hex');
  for (const b of read(raw+file).results.bindings) {
    const qid=id(b.country.value), city=id(b.city.value), pts=points.get(city);
    if (pts?.length!==1) continue;
    const p=pts[0], tile=hexAt(p.lng,p.lat), s=board.slot[tile];
    if (s<0 || !board.isLand(s)) continue;
    const scope=scopes.get(b.st.value);
    if (!scope || scope.qualified || qid==='Q12548') continue; // Itinerant Holy Roman court.
    const start=yearOf(b.start.value);
    if (start===0 || start>2026 || (b.end && Number(b.ep?.value)<9)) continue;
    const end=b.end ? yearOf(b.end.value) : undefined;
    // Open historical claims establish the accession year alone. Extend preferred
    // open claims only to an independently observed matching capital.
    const corroborated=[...facts.filter(f=>f.qid===qid && f.tile===tile).map(f=>f.year),
      ...(existing[qid]?.where?.influence?.items ?? []).filter(i=>i.flags.includes('capital') && hexAt(i.lng,i.lat)===tile).map(i=>i.to).filter(Number.isInteger)];
    if (start<0 && (!end || end>=0)) continue;
    const last=end!==undefined ? end-(end<0?2:1) : b.rank.value.endsWith('PreferredRank') ? Math.max(start,...corroborated) : start;
    const first=end!==undefined || last>start ? start+(start<0?2:1) : start;
    if (last<first || last>2026) continue;
    if (!tiles.has(tile)) tiles.set(tile,[]);
    observations.push({qid,city,...p,tile,first,last,statement:b.st.value,sha256:hash});
  }
}
// Same smallest-active-shape rule and stable tie order as Board.ownersAt.
for (const p of props.filter(p=>!p.g).sort((a,b)=>b.sz-a.sz)) {
  for (const h of board.hexesOf(p.k)) if (tiles.has(h)) tiles.get(h).push(p);
}
const added=[], claimed=new Set();
for (const r of observations) {
  let segment;
  const shapes=tiles.get(r.tile);
  for (let y=r.first;y<=r.last;y++) {
    const owner=shapes.findLast(p=>p.s<=y && p.e>=y);
    const era=eraAt(y)?.id;
    const key=r.qid+'/'+r.tile+'/'+y;
    const old=existing[r.qid]?.where?.influence?.items ?? [];
    const conflict=observations.some(o=>o.qid===r.qid && o.city!==r.city && o.first<=y && y<=o.last)
      || facts.some(f=>f.qid===r.qid && f.year===y && f.tile!==r.tile);
    const names=scopes.get(r.statement).names;
    if (!era || owner?.q!==r.qid || !(names.has(normalized(owner.n)) || names.has(normalized(owner.w))) || conflict || claimed.has(key) || old.some(i=>i.flags.includes('capital') && (i.from??-Infinity)<=y && y<=(i.to??Infinity))) {segment=undefined;continue;}
    claimed.add(key);
    if (segment?.era===era && segment.to===y-1) segment.to=y;
    else {segment={...r,era,from:y,to:y,name:owner.n};added.push(segment);}
  }
}
for (const f of facts) {
  const overlap=added.find(r=>r.qid===f.qid && r.tile===f.tile && r.from<=f.year && f.year<=r.to);
  if (overlap) (overlap.factbook??=[]).push(f);
  else added.push({...f,from:f.year,to:f.year,era:eraAt(f.year).id,place:f.capital});
}
fs.writeFileSync(raw+'verified.json',JSON.stringify(added));
console.log('Dated influence records:',added.length,'polities:',new Set(added.map(r=>r.qid)).size);
