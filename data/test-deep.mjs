// Deep time, its lands, and pairs of climate and ecoregion (docs/BIOMES.md). Run: node data/test-deep.mjs
import assert from 'node:assert/strict';
const D = await import('../src/deep-time.ts'), { CLASSES } = await import('../src/biomes.ts'), L = await import('../src/land-look.ts');
assert.equal(D.STAGES[0].from, 4540); assert.equal(D.STAGES.at(-1).to, 0.0054);
D.STAGES.forEach((s, i) => { assert(s.from > s.to); if (i) assert.equal(s.from, D.STAGES[i - 1].to, 'no gap between stages'); });
for (const age of [4540, 3000, 700, 252, 66, 5, 0.021, 0.008]) assert(Math.abs(D.ageAt(D.positionOf(age)) - age) < age * 1e-3 + 1e-6, String(age));
assert.equal(D.stageOf(252).id, 'pangaea'); assert.equal(D.stageOf(4540).id, 'forming');
assert(D.recentClimate(0.021).warm < -6 && !D.recentClimate(0.021).humid); assert(D.recentClimate(0.008).humid);
const still = D.turnsAt(0); for (const p of D.PIECES) assert(Math.abs(Math.abs(still[p][0]) - 1) < 1e-6, `${p} stands where it is today`);
let last = D.turnsAt(0); for (let a = 1; a <= 634; a++) { const now = D.turnsAt(a); for (const p of D.PIECES) { const dot = Math.min(1, Math.abs(now[p].reduce((n, v, i) => n + v * last[p][i], 0))); assert((2 * Math.acos(dot) * 180) / Math.PI < 5, `${p} jumps at ${a}`); } last = now; }
assert.equal(D.pieceOf(51, 0), 'europe'); assert.equal(D.pieceOf(20, 77), 'india'); assert.equal(D.pieceOf(72, -40), 'greenland'); assert.equal(D.pieceOf(9, -75), 'southAmerica'); assert.equal(D.pieceOf(24, 45), 'africa');
const mask = D.cutLand((lng, lat) => Math.abs(lat) < 60 && Math.abs(lng) < 60);
for (const s of D.STAGES) { const px = new Uint8ClampedArray(32 * 32 * 4); D.paintEarth((s.from + s.to) / 2, mask, px, 32); for (let i = 3; i < px.length; i += 4) assert.equal(px[i], 255); }
for (const k of CLASSES) if (k) { const s = L.sealOf(k.code); assert(L.WARMTH[s.summer] && L.WARMTH[s.winter]); assert(L.sealText(k.code).length > 10); }
assert.deepEqual(L.sealOf('Csa'), { summer: 'hot', winter: 'cool', wet: [0, 2] }); assert.deepEqual(L.sealOf('Dwd').winter, 'bitter');
const B = await import('../src/biomes.ts'), G = await import('../src/deep-lands.ts');
{ const seen = new Set(); let n = 0; for (let e = 1; e <= 60; e++) for (const c of [1, 9, 10, 20, 31]) { seen.add(B.pairColour(c, e, (e % 6) / 5).join()); n++; } assert(seen.size > n * 0.9, 'pairs have colours of their own'); }
assert.equal(G.fullName(320, G.pairOf(5, 1)), 'Af – European coal swamp forests'); assert.equal(G.landName(270, G.pairOf(8, 10)), 'Indian Glossopteris forests');
{ const cells = new Uint16Array(256 * 256); D.paintEarth(320, D.cutLand(() => true), new Uint8ClampedArray(256 * 256 * 4), 256, cells); const names = G.landPlaces(320, cells, 256); assert(names.length > 8 && names.every((p) => Math.abs(p.ly) < 86 && Math.abs(p.lx) <= 180)); }
console.log('Deep time: all checks pass');
