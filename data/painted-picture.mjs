// Pictures of the Painted view without a browser, from the app's own renderer (docs/PAINTED.md).
// Run: node data/painted-picture.mjs <out.png> <west> <south> <east> <north> <year> [width]
//      node data/painted-picture.mjs <out.png> towns [from] [to] [layout] | nature      sheets of the stamps
//      LOOK=<look>.<quiet|none|large>.<1|0>   look, names and roads (src/painted/looks.ts)
//      MARKS=<file.json> adds hand-painted marks (src/painted/marks.ts)
// Needs @napi-rs/canvas; set CANVAS_DIR to a node_modules folder that has it.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas, loadImage, GlobalFonts, Path2D, ImageData } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const root = join(import.meta.dirname, '..');
globalThis.OffscreenCanvas = function (w, h) { return createCanvas(w, h); };
Object.assign(globalThis, { Path2D, ImageData, createImageBitmap: (blob) => blob.arrayBuffer().then((b) => loadImage(Buffer.from(b))), fetch: async (path) => new Response(readFileSync(join(root, 'public', path))) });
GlobalFonts.registerFromPath(join(root, 'public/fonts/im-fell-english.woff2'), 'IM Fell');
GlobalFonts.registerFromPath(join(root, 'public/fonts/im-fell-english-italic.woff2'), 'IM Fell'); GlobalFonts.registerFromPath(join(root, 'public/fonts/almendra.woff2'), 'Almendra');
const { loadAtlas, mercX, mercY } = await import('../src/painted/geography.ts');
const { layoutTowns, paintGround, paintPlaces } = await import('../src/painted/render.ts');
const { LOOKS, makeAllStamps } = await import('../src/painted/variety.ts');
const { finish, LETTERING, readDress } = await import('../src/painted/looks.ts');
const { cleanMarks } = await import('../src/painted/marks.ts');
const [out, ...rest] = process.argv.slice(2), stamps = makeAllStamps(), save = (c) => writeFileSync(out, c.toBuffer('image/png'));

if (rest[0] === 'towns' || rest[0] === 'nature') {
  const sizes = ['post', 'hamlet', 'village', 'town', 'burg', 'city', 'great', 'mega', 'giga'], rows = rest[0] === 'towns' ? Object.keys(LOOKS).slice(Number(rest[1] ?? 0), Number(rest[2] ?? 99)).map((s) => [s, sizes.map((z) => stamps.more.town(s, z, rest[3] ?? 'round')[0])])
    : Object.entries({ ...stamps.more.peak, ...stamps.more.down, ...stamps.more.form, ...stamps.more.plant, ...stamps.more.sea, ...stamps.more.farm });
  const c = createCanvas(rest[0] === 'towns' ? 1060 : 1000, rows.length * 100 / (rest[0] === 'towns' ? 1 : 2) + 20), g = c.getContext('2d'); g.fillStyle = '#8f9c55'; g.fillRect(0, 0, 9999, 9999); g.font = '14px sans-serif';
  rows.forEach(([name, list], i) => { const two = rest[0] !== 'towns', y = (two ? i >> 1 : i) * 100 + 92; let x = two && i % 2 ? 506 : 6; g.fillStyle = '#1c220c'; g.fillText(name, x, y - 76); x += 74; for (const s of list.slice(0, two ? 6 : 9)) { const k = two ? Math.min(1.6, 100 / (s.img.width / 2), 88 / (s.img.height / 2)) : 1.12, w = (s.img.width / 2) * k, h = (s.img.height / 2) * k; if (x + w > (two && !(i % 2) ? 500 : c.width)) break; g.drawImage(s.img, x, y - h, w, h); x += w + 5; } });
  save(c);
} else {
  const [west, south, east, north, year, width = 1400] = rest.map(Number), atlas = await loadAtlas('/'), marks = process.env.MARKS ? cleanMarks(JSON.parse(readFileSync(process.env.MARKS, 'utf8'))) : undefined, geo = atlas.at(year, marks), world = (width * 360) / (east - west), left = mercX(west) * world, top = mercY(north) * world;
  const view = { world, left, top, width, height: Math.round(mercY(south) * world - top), unit: 1 }, dress = readDress(process.env.LOOK ?? ''), lay = (c) => { const g = c.getContext('2d'), p = g.getImageData(0, 0, c.width, c.height); finish(p.data, c.width, dress.look, left, top, 1); g.putImageData(p, 0, 0); }, began = performance.now(), ground = paintGround(geo, stamps, view), layout = layoutTowns(atlas.towns(year, marks), world, "Almendra, 'IM Fell'", 1, [], 1, LETTERING[dress.names]);
  lay(ground); ground.getContext('2d').drawImage(paintPlaces(geo, stamps, view, layout, { roads: dress.roads, names: dress.names !== 'none', strength: LETTERING[dress.names].strength, lit: dress.look === 'night', finish: lay, year }), 0, 0); save(ground);
  console.log(out, `${view.width} x ${view.height}`, `${((performance.now() - began) / 1000).toFixed(1)} s`);
}
