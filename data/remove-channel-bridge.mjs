// Targeted correction: remove only the owner's sea hex; preserve all other board/population records.
import { readFileSync, writeFileSync } from 'node:fs';
import { Board } from '../src/hex/board-data.ts';
import { centerLngLat, neighbours } from '../src/hex/grid.ts';
const read = p => JSON.parse(readFileSync(p,'utf8'));
const raw = p => { const b=readFileSync(p); return b.buffer.slice(b.byteOffset,b.byteOffset+b.length); };
const dir='public/data/hex/', meta=read(dir+'meta.json');
const oldBytes=readFileSync(dir+'board.bin'), board=new Board(raw(dir+'board.bin'),raw(dir+'owners.bin'),meta);
const sea=new Set(read('data/hex-sea-overrides.json').hexes), keep=Array.from(board.hexes,(h,s)=>sea.has(h)?-1:s).filter(s=>s>=0);
if(keep.length===board.size){ console.log('Channel correction already applied.'); process.exit(0); }
const out=Buffer.alloc(12+keep.length*12); oldBytes.copy(out,0,0,12); out.writeUInt32LE(keep.length,8);
for(const [s,old] of keep.entries()){
  out.writeUInt32LE(board.hexes[old],12+s*4);
  oldBytes.copy(out,12+keep.length*4+s*8,12+board.size*4+old*8,12+board.size*4+old*8+8);
}
const props=read('public/data/polities-props.json'), lists=[], byList=new Map(), ids=[];
for(let k=0;k<props.length;k++){
  const hs=Array.from(board.hexesOf(k)).filter(h=>!sea.has(h));
  if(!hs.length){ids.push(-1);continue;}
  const bytes=[]; const vint=v=>{while(v>=128){bytes.push((v&127)|128);v>>>=7;}bytes.push(v);};let prev=0;
  for(let i=0;i<hs.length;){let j=i+1;while(j<hs.length&&hs[j]===hs[j-1]+1)j++;vint(hs[i]-prev);vint(j-i);prev=hs[j-1]+1;i=j;}
  const b=Buffer.from(bytes),key=b.toString('base64');if(!byList.has(key)){byList.set(key,lists.length);lists.push(b);}ids.push(byList.get(key));
}
const owners=Buffer.alloc(12+ids.length*4+lists.reduce((n,b)=>n+4+b.length,0));owners.write('OWN1');owners.writeUInt32LE(ids.length,4);owners.writeUInt32LE(lists.length,8);
ids.forEach((v,i)=>owners.writeInt32LE(v,12+i*4));let o=12+ids.length*4;for(const b of lists){owners.writeUInt32LE(b.length,o);b.copy(owners,o+4);o+=4+b.length;}
for(const y of meta.popYears){
  const p=dir+`pop/${y}.bin`,old=readFileSync(p);if(old.readUInt32LE(8)!==board.size)throw Error('Population alignment mismatch');
  const b=Buffer.alloc(12+keep.length*2);old.copy(b,0,0,12);b.writeUInt32LE(keep.length,8);keep.forEach((s,i)=>b.writeUInt16LE(old.readUInt16LE(12+s*2),12+i*2));writeFileSync(p,b);
}
for(const c of meta.cities)if(sea.has(c.h)){
  const near=[];neighbours(c.h,h=>{const s=board.slot[h];if(s>=0&&!sea.has(h)&&board.isLand(s))near.push(h);});
  const distance=h=>{const [x,y]=centerLngLat(h);return ((x-c.lng)*Math.cos(c.lat*Math.PI/180))**2+(y-c.lat)**2;};
  if(!near.length)throw Error('No coastal land for '+c.n);c.h=near.sort((a,b)=>distance(a)-distance(b))[0];console.log('Kept coastal city on land:',c.n,c.h);
}
writeFileSync(dir+'board.bin',out);writeFileSync(dir+'owners.bin',owners);writeFileSync(dir+'meta.json',JSON.stringify(meta));
console.log(`Removed ${board.size-keep.length} sea hex; other terrain records and population codes preserved.`);
