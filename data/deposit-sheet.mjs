// A picture of every resource medal. Run: node data/deposit-sheet.mjs <out.png>   (CANVAS_DIR as in street-picture.mjs)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas, Path2D } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
globalThis.document = { createElement: () => createCanvas(1, 1) };
globalThis.Path2D = Path2D;
const { depositImage } = await import('../src/hex/deposit-art.ts'), { DEPOSITS } = await import('../src/hex/deposits.ts');
const sheet = createCanvas(12 * 110, Math.ceil(DEPOSITS.length / 12) * 120), g = sheet.getContext('2d');
g.fillStyle = '#7f9a5c'; g.fillRect(0, 0, sheet.width, sheet.height); g.font = '14px sans-serif'; g.textAlign = 'center';
DEPOSITS.forEach((d, i) => {
  const m = depositImage(`r:${d.id}`), c = createCanvas(m.width, m.height), k = c.getContext('2d'), p = k.createImageData(m.width, m.height), x = (i % 12) * 110 + 55, y = Math.floor(i / 12) * 120 + 50;
  p.data.set(m.data); k.putImageData(p, 0, 0); g.drawImage(c, x - 40, y - 40, 80, 80); g.fillStyle = '#fff'; g.fillText(d.name, x, y + 58);
});
writeFileSync(process.argv[2], sheet.toBuffer('image/png'));
