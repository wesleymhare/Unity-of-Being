// A picture of Biomes mode without a browser (docs/BIOMES.md): land by what grows there, with the weather seals.
// Run: node data/biome-picture.mjs <out.jpg> [year] [west,north,degrees] [climate]. CANVAS_DIR as in street-picture.mjs.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const { BiomeModel, CLASSES } = await import('../src/biomes.ts'), { drawSeal } = await import('../src/land-look.ts');
const read = (n) => { const b = readFileSync(join(import.meta.dirname, '..', 'public/data', n)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const [out, year = '150', box = '-180,75,360', look = 'cover'] = process.argv.slice(2), [west, north, wide] = box.split(',').map(Number);
const model = new BiomeModel(read('koppen.bin'), read('ecoregions.bin'), JSON.parse(Buffer.from(read('ecoregions.json')).toString()));
model.update(Number(year)); model.draw(look === 'climate' ? 'climate' : 'cover');
const S = 2048, W = 1400, H = 860, Y = (lat) => (0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)) * S, sx = ((west + 180) / 360) * S, sw = (wide / 360) * S, k = W / sw;
const c = createCanvas(W, H), g = c.getContext('2d'); g.fillStyle = '#2f4756'; g.fillRect(0, 0, W, H); g.drawImage(model.canvas, sx, Y(north), sw, H / k, 0, 0, W, H);
const taken = [], zoom = Math.log2((W / wide) * 360 / 512), r = 24 * 1.55 / 2 * Math.min(1.15, 0.55 + Math.max(0, zoom - 1) * 0.1); g.textAlign = 'center'; g.font = '11px Georgia';
for (const p of model.patches().sort((a, b) => b.sz - a.sz)) {
  if (p.sz < 0.25) break;
  const x = (((p.lx + 180) / 360) * S - sx) * k, y = (Y(p.ly) - Y(north)) * k; if (x < 0 || y < 0 || x > W || y > H || taken.some(([a, b]) => Math.abs(a - x) < r * 3.2 && Math.abs(b - y) < r * 3.2)) continue;
  taken.push([x, y]); drawSeal(g, CLASSES[p.cls].code, x, y, r);
}
writeFileSync(out, c.toBuffer('image/jpeg', 88)); console.log(`${taken.length} seals`);
