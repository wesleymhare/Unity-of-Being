// Pictures of deep time without a browser (docs/BIOMES.md). Run: node data/deep-picture.mjs <out.jpg> [ages in millions of years...]
// CANVAS_DIR as in street-picture.mjs.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const D = await import('../src/deep-time.ts'), b = readFileSync(join(import.meta.dirname, '..', 'public/data/koppen.bin')), W = b.readUInt16LE(0), H = b.readUInt16LE(2), grid = new Uint8Array(W * H);
for (let i = 4, at = 0; i + 3 <= b.length && at < grid.length; i += 3) { const run = b[i + 1] | (b[i + 2] << 8); grid.fill(b[i], at, at + run); at += run; }
const mask = D.cutLand((lng, lat) => grid[Math.min(H - 1, Math.floor((90 - lat) * 12)) * W + Math.min(W - 1, Math.floor((lng + 180) * 12))] > 0);
const [out, ...ages] = process.argv.slice(2), list = ages.length ? ages.map(Number) : D.STAGES.slice(0, 13).map((s) => (s.from + s.to) / 2);
const size = 460, across = 4, c = createCanvas(across * (size + 10) + 10, Math.ceil(list.length / across) * (size - 60) + 10), g = c.getContext('2d'); g.fillStyle = '#101418'; g.fillRect(0, 0, c.width, c.height); g.font = '15px sans-serif';
list.forEach((age, i) => {
  const p = createCanvas(size, size), k = p.getContext('2d'), data = k.createImageData(size, size), began = performance.now();
  D.paintEarth(age, mask, data.data, size); if (!i) console.log(`${Math.round(performance.now() - began)} ms`); k.putImageData(data, 0, 0);
  const x = 10 + (i % across) * (size + 10), y = 32 + Math.floor(i / across) * (size - 60); g.drawImage(p, 0, 48, size, size - 98, x, y, size, size - 98); g.fillStyle = '#e8e2d2'; g.fillText(`${D.stageOf(age).name}: ${D.ageText(age)}`, x, y - 8);
});
writeFileSync(out, c.toBuffer('image/jpeg', 88));
