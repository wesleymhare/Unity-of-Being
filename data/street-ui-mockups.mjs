// Mockups of Street mode's bars (owner, 24 Dec 2026: "make the streets mode UI look more like the sims 4 ... cities skylines
// bottom bars", then "i emant sims 4 lol not simcity"). Pictures only: nothing here is used by the site (docs/STREET.md).
// Layouts after The Sims 4 (Maxis, EA) and Cities: Skylines II (Colossal Order, Paradox); every icon and picture is ours.
// Run: CANVAS_DIR=<node_modules with @napi-rs/canvas> node data/street-ui-mockups.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { createCanvas, loadImage } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const W = 1280, H = 800, BAR = 56, TAU = Math.PI * 2;
const OUT = 'docs/mockups/street', CACHE = join(tmpdir(), 'uob-street-ui');
mkdirSync(OUT, { recursive: true }); mkdirSync(CACHE, { recursive: true });

/** A picture from the app's own renderer, made once. `name` is a model, or `town` for the backdrop. */
async function pic(name) {
  const file = join(CACHE, `${name}.png`);
  if (!existsSync(file)) {
    const args = name === 'town' ? [file, 'temperate'] : [file, 'models', name];
    const env = name === 'town' ? process.env : { ...process.env, CUTOUT: '1', PEDS: '0', AT: '1,1,4.6,0.62' };
    execFileSync(process.execPath, ['data/street-picture.mjs', ...args], { env, stdio: 'ignore' });
  }
  return loadImage(file);
}
/** The part of a cut-out that is not empty. */
const boxes = new Map();
function bounds(im) {
  if (!boxes.has(im)) {
    const c = createCanvas(im.width, im.height), q = c.getContext('2d'); q.drawImage(im, 0, 0);
    const d = q.getImageData(0, 0, im.width, im.height).data;
    let x0 = im.width, y0 = im.height, x1 = 0, y1 = 0;
    for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    boxes.set(im, [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
  }
  return boxes.get(im);
}
const MODELS = ['house0', 'house1', 'house2', 'house3', 'house4', 'house5', 'house6', 'house7', 'row1', 'flats2', 'shop0', 'office0', 'workshop0', 'townHall', 'school', 'library', 'clinic', 'fireHouse', 'police', 'church', 'powerHouse', 'waterTower', 'recycling', 'garden', 'playground', 'court', 'ballpark', 'plaza', 'truck', 'statue'];
const art = {};
for (const m of MODELS) art[m] = await pic(m);
const town = await pic('town');

let g;
const fit = (name, x, y, w, h) => { const im = art[name], [sx, sy, sw, sh] = bounds(im), k = Math.min(w / sw, h / sh); g.drawImage(im, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k), sw * k, sh * k); };
const path = (pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const box = (x, y, w, h, r, fill, stroke, lw = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const card = (x, y, w, h, r, fill, stroke) => { g.save(); g.shadowColor = 'rgba(10,20,30,.32)'; g.shadowBlur = 12; g.shadowOffsetY = 3; box(x, y, w, h, r, fill); g.restore(); if (stroke) box(x, y, w, h, r, null, stroke); };
const disc = (x, y, r, fill, stroke, lw = 1) => { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const text = (s, x, y, font, colour, align = 'left') => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); return g.measureText(s).width; };
const bar = (x, y, w, h, part, colour, back) => { box(x, y, w, h, h / 2, back); box(x, y, Math.max(h, w * part), h, h / 2, colour); };

/** Flat icons drawn in a 24-unit square about (x, y). */
function icon(name, x, y, size, colour) {
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 24, size / 24);
  g.fillStyle = g.strokeStyle = colour; g.lineWidth = 2.2; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (...p) => { path(p, false); g.stroke(); }, solid = (...p) => { path(p); g.fill(); }, dot = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }, ring = (cx, cy, r, a = 0, b = TAU) => { g.beginPath(); g.arc(cx, cy, r, a, b); g.stroke(); };
  const I = {
    road: () => { solid([8, 2], [16, 2], [21, 22], [3, 22]); g.globalCompositeOperation = 'destination-out'; g.fillRect(11, 5, 2, 4); g.fillRect(11, 12, 2, 4); g.fillRect(11, 19, 2, 3); g.globalCompositeOperation = 'source-over'; },
    home: () => { solid([2, 11], [12, 2], [22, 11], [19, 11], [19, 22], [14, 22], [14, 15], [10, 15], [10, 22], [5, 22], [5, 11]); },
    service: () => { solid([2, 8], [12, 2], [22, 8]); for (const i of [4, 10, 16]) g.fillRect(i, 10, 4, 9); g.fillRect(2, 20, 20, 3); },
    bolt: () => solid([14, 1], [4, 14], [11, 14], [9, 23], [20, 9], [13, 9]),
    drop: () => { g.beginPath(); g.moveTo(12, 2); g.bezierCurveTo(20, 12, 21, 22, 12, 22); g.bezierCurveTo(3, 22, 4, 12, 12, 2); g.fill(); },
    park: () => { dot(9, 9, 6); dot(16, 11, 5); g.fillRect(8, 12, 3, 10); g.fillRect(15, 14, 2.5, 8); },
    art: () => { line([12, 4], [12, 20]); ring(8, 9, 4, Math.PI, TAU); ring(16, 9, 4, Math.PI, TAU); line([3, 16], [3, 20], [21, 20], [21, 16]); },
    farm: () => { solid([3, 11], [7, 4], [17, 4], [21, 11], [21, 22], [3, 22]); g.globalCompositeOperation = 'destination-out'; g.fillRect(9, 13, 6, 9); g.globalCompositeOperation = 'source-over'; },
    leaf: () => { g.beginPath(); g.moveTo(4, 20); g.bezierCurveTo(2, 7, 12, 3, 21, 3); g.bezierCurveTo(21, 14, 15, 22, 4, 20); g.fill(); line([3, 22], [8, 16]); },
    hill: () => solid([1, 21], [8, 8], [12, 14], [16, 6], [23, 21]),
    dozer: () => { g.fillRect(3, 8, 10, 8); g.fillRect(9, 4, 5, 6); line([15, 12], [20, 12], [20, 19]); line([18, 20], [23, 20]); ring(6, 19, 2.5); ring(12, 19, 2.5); },
    hammer: () => { line([5, 20], [14, 11]); solid([11, 4], [15, 2], [22, 9], [20, 13], [16, 11], [13, 8]); },
    eye: () => { g.beginPath(); g.moveTo(2, 12); g.quadraticCurveTo(12, 2, 22, 12); g.quadraticCurveTo(12, 22, 2, 12); g.stroke(); dot(12, 12, 3.6); },
    map: () => line([2, 5], [8, 3], [16, 6], [22, 4], [22, 19], [16, 21], [8, 18], [2, 20], [2, 5]) || line([8, 3], [8, 18]) || line([16, 6], [16, 21]),
    left: () => { ring(12, 13, 8, Math.PI * 1.15, Math.PI * 2.75); solid([2, 6], [9, 8], [4, 13]); },
    right: () => { ring(12, 13, 8, Math.PI * 0.25, Math.PI * 1.85); solid([22, 6], [15, 8], [20, 13]); },
    plus: () => { line([12, 5], [12, 19]); line([5, 12], [19, 12]); },
    minus: () => line([5, 12], [19, 12]),
    pause: () => { g.fillRect(6, 4, 4, 16); g.fillRect(14, 4, 4, 16); },
    play: () => solid([7, 4], [20, 12], [7, 20]),
    fast: () => { solid([3, 5], [12, 12], [3, 19]); solid([12, 5], [21, 12], [12, 19]); },
    faster: () => { solid([1, 6], [8, 12], [1, 18]); solid([8, 6], [15, 12], [8, 18]); solid([15, 6], [22, 12], [15, 18]); },
    move: () => { line([12, 3], [12, 21]); line([3, 12], [21, 12]); for (const [a, b, c] of [[[9, 6], [12, 3], [15, 6]], [[9, 18], [12, 21], [15, 18]], [[6, 9], [3, 12], [6, 15]], [[18, 9], [21, 12], [18, 15]]]) line(a, b, c); },
    copy: () => { g.strokeRect(8, 8, 12, 12); line([4, 16], [4, 4], [16, 4]); },
    undo: () => { line([9, 5], [4, 10], [9, 15]); g.beginPath(); g.moveTo(4, 10); g.lineTo(14, 10); g.bezierCurveTo(21, 10, 21, 20, 13, 20); g.stroke(); },
    redo: () => { line([15, 5], [20, 10], [15, 15]); g.beginPath(); g.moveTo(20, 10); g.lineTo(10, 10); g.bezierCurveTo(3, 10, 3, 20, 11, 20); g.stroke(); },
    search: () => { ring(10, 10, 6); line([15, 15], [21, 21]); },
    people: () => { dot(8, 8, 4); dot(17, 9, 3.2); g.beginPath(); g.arc(8, 22, 7, Math.PI, TAU); g.fill(); g.beginPath(); g.arc(18, 21, 5, Math.PI, TAU); g.fill(); },
    coin: () => { ring(12, 12, 9); line([12, 7], [12, 17]); line([9, 9.5], [15, 9.5]); line([9, 14.5], [15, 14.5]); },
    face: () => { ring(12, 12, 9.5); dot(8.5, 9.5, 1.5); dot(15.5, 9.5, 1.5); ring(12, 12, 5, 0.25, Math.PI - 0.25); },
    bell: () => { g.beginPath(); g.moveTo(5, 17); g.quadraticCurveTo(7, 15, 7, 9); g.bezierCurveTo(8, 2, 16, 2, 17, 9); g.quadraticCurveTo(17, 15, 19, 17); g.closePath(); g.fill(); dot(12, 20, 2.4); },
    book: () => { line([12, 6], [12, 20]); g.beginPath(); g.moveTo(12, 6); g.quadraticCurveTo(7, 2, 2, 5); g.lineTo(2, 19); g.quadraticCurveTo(7, 16, 12, 20); g.quadraticCurveTo(17, 16, 22, 19); g.lineTo(22, 5); g.quadraticCurveTo(17, 2, 12, 6); g.stroke(); },
    gift: () => { g.strokeRect(4, 10, 16, 11); line([3, 10], [21, 10]); line([12, 10], [12, 21]); ring(9, 7, 2.6); ring(15, 7, 2.6); },
    menu: () => { for (const i of [6, 12, 18]) line([4, i], [20, i]); },
    bars: () => { g.fillRect(3, 13, 4, 8); g.fillRect(10, 7, 4, 14); g.fillRect(17, 3, 4, 18); },
    sun: () => { dot(12, 12, 4.5); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; line([12 + Math.cos(a) * 7.5, 12 + Math.sin(a) * 7.5], [12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10]); } },
    close: () => { line([6, 6], [18, 18]); line([18, 6], [6, 18]); },
    down: () => solid([6, 9], [18, 9], [12, 16]),
    prev: () => line([15, 4], [7, 12], [15, 20]),
    next: () => line([9, 4], [17, 12], [9, 20]),
  };
  I[name]();
  g.restore();
}

const SITKA = '"Sitka", "Sitka Text", Cambria';
/** The site's own top bar, for scale. */
function topbar() {
  g.fillStyle = '#0e1112'; g.fillRect(0, 0, W, BAR);
  text('Unity of Being', 24, 28, `700 23px ${SITKA}`, '#f5eedb');
  for (const [n, x] of [['Learn', 383], ['Tiles', 465], ['Painted', 553], ['Street', 737], ['Strategy', 835], ['Biomes', 933]]) {
    const on = n === 'Street', w = text(n, x, 28, `${on ? 700 : 400} 17px ${SITKA}`, on ? '#f5eedb' : 'rgba(245,238,219,.68)', 'center');
    if (on) { g.fillStyle = '#f0b45a'; g.fillRect(x - w / 2, 43, w, 2); }
  }
  disc(640, 28, 24, '#0e1112', '#f5eedb', 1.2); text('0', 640, 23, `700 18px ${SITKA}`, '#f5eedb', 'center'); text('changes', 640, 38, `400 9px ${SITKA}`, '#f0b45a', 'center');
  text('Edit this world', 1220, 28, `400 16px ${SITKA}`, '#f5eedb', 'right');
}
const backdrop = () => g.drawImage(town, 0, 0, town.width, town.height, -22, BAR, 1324, H - BAR);

// ---- The Sims 4 ----------------------------------------------------------------------------------------------------
const UI = '"Segoe UI"', INK = '#34414c', SOFT = '#71808c', PAPER = '#f4f7f9', EDGE = '#cfd9e0', SKY = '#dbeaf3', TEAL = '#1e8f9e', GREEN = '#3f9e3a', PLUMB = '#62c23a';
const round = (x, y, r, name, on) => { g.save(); g.shadowColor = 'rgba(10,20,30,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 2; disc(x, y, r, on ? TEAL : PAPER); g.restore(); disc(x, y, r, null, on ? '#ffffff' : EDGE, on ? 2 : 1); icon(name, x, y, r * 1.15, on ? '#ffffff' : INK); };

function simsTop(mode) {
  ['eye', 'hammer'].forEach((n, i) => round(1040 + i * 46, 90, 20, n, (mode === 'watch') === (n === 'eye')));
  ['map', 'left', 'right', 'plus', 'minus'].forEach((n, i) => round(1145 + i * 30, 90, 13.5, n));
}

function simsBuild() {
  backdrop(); topbar(); simsTop('build');
  card(14, 70, 190, 38, 19, PAPER); disc(34, 89, 11, TEAL); text('i', 34, 89, `700 15px ${UI}`, '#fff', 'center'); text('Marlow', 54, 89, `600 17px ${UI}`, INK);
  // Hand tools hang from the top, under the changes circle's side.
  card(448, BAR - 10, 176, 56, 14, PAPER); ['move', 'dozer', 'copy', 'undo', 'redo'].forEach((n, i) => { const x = 466 + i * 35; if (n === 'move') disc(x, 78, 15, SKY); icon(n, x, 78, 19, i > 2 ? SOFT : INK); });

  const top = 604;
  card(-10, top, W + 20, H - top + 10, 16, PAPER, EDGE);
  // Left: search, then the categories set out on a drawing of a house.
  box(14, top + 12, 200, 28, 14, '#ffffff', EDGE); icon('search', 30, top + 26, 15, SOFT); text('Search', 46, top + 26, `400 13px ${UI}`, SOFT);
  g.strokeStyle = '#b9c8d3'; g.lineWidth = 2; g.lineJoin = 'round';
  path([[78, top + 108], [160, top + 58], [242, top + 108]], false); g.stroke(); g.strokeRect(92, top + 108, 136, 62); g.strokeRect(146, top + 134, 28, 36); g.strokeRect(108, top + 120, 24, 22); g.strokeRect(190, top + 120, 24, 22); g.strokeRect(194, top + 66, 16, 24);
  path([[20, top + 170], [300, top + 170]], false); g.stroke();
  for (const [n, label, x, y, colour] of [['bolt', 'Utilities', 204, 60, '#e2a414'], ['home', 'Zones', 160, 102, '#4a9a46'], ['service', 'Services', 160, 152, '#3f7fc4'], ['art', 'City art', 264, 112, '#c25f86'], ['park', 'Parks', 56, 112, '#2f9b76'],
    ['leaf', 'Nature', 36, 148, '#5c9a2e'], ['farm', 'Farm', 74, 148, '#b0782c'], ['road', 'Roads', 250, 170, '#5b6873'], ['hill', 'Terrain', 290, 160, '#8a7358'], ['dozer', 'Bulldoze', 290, 66, '#c2503c']]) {
    const on = n === 'service';
    disc(x, top + y, 17, on ? colour : '#ffffff', on ? '#ffffff' : colour, 2); icon(n, x, top + y, 19, on ? '#ffffff' : colour);
    if (on) text(label, x, top + y + 27, `600 10.5px ${UI}`, INK, 'center');
  }
  icon('coin', 24, H - 11, 18, GREEN); text('140,520', 38, H - 11, `700 16px ${UI}`, GREEN);
  g.fillStyle = EDGE; g.fillRect(322, top + 10, 1, H - top - 20);

  // Right: what there is to build, as white tiles.
  box(336, top + 12, 154, 28, 6, '#ffffff', EDGE); text('All buildings', 348, top + 26, `600 13px ${UI}`, INK); icon('down', 476, top + 27, 13, SOFT);
  box(498, top + 12, 112, 28, 6, '#ffffff', EDGE); text('Modern', 510, top + 26, `400 13px ${UI}`, INK); icon('down', 596, top + 27, 13, SOFT);
  let x = 850;
  for (const [n, label, part, value] of [['bolt', 'Power', 1024 / 1160, '1,024 / 1,160'], ['drop', 'Water', 781 / 960, '781 / 960']]) { icon(n, x, top + 26, 16, SOFT); text(label, x + 12, top + 19, `600 10.5px ${UI}`, SOFT); text(value, x + 112, top + 19, `400 10.5px ${UI}`, SOFT, 'right'); bar(x + 12, top + 29, 100, 7, part, PLUMB, '#dde5ea'); x += 144; }
  [['Homes', 0.8, PLUMB], ['Shops', 0.5, '#48a7dd'], ['Work', 0.2, '#e8b530']].forEach(([label, v, c], i) => { const bx = 1146 + i * 42; box(bx + 12, top + 10, 10, 24, 3, '#dde5ea'); box(bx + 12, top + 34 - 24 * v, 10, 24 * v, 3, c); text(label, bx + 17, top + 42, `400 9.5px ${UI}`, SOFT, 'center'); });
  const tiles = ['house1', 'row1', 'flats2', 'shop0', 'office0', 'workshop0', 'townHall', 'school', 'library', 'clinic', 'fireHouse', 'police', 'church', 'powerHouse', 'waterTower', 'recycling', 'garden', 'playground', 'court', 'ballpark', 'plaza', 'truck'];
  const TW = 79, TH = 69;
  tiles.forEach((n, i) => {
    const tx = 340 + (i % 11) * 83, ty = top + 52 + Math.floor(i / 11) * 73, on = n === 'school';
    box(tx, ty, TW, TH, 7, on ? '#e9f7e4' : '#ffffff', on ? PLUMB : EDGE, on ? 3 : 1); fit(n, tx + 6, ty + 6, TW - 12, TH - 12);
    disc(tx + 9, ty + 9, 6, '#7bb4d6'); text('i', tx + 9, ty + 9, `700 9px ${UI}`, '#fff', 'center');
  });
  icon('next', 1262, top + 124, 18, SOFT);
  // The card that comes up over the tile under the pointer.
  card(834, top - 112, 310, 100, 10, PAPER, EDGE); fit('school', 844, top - 100, 84, 74);
  text('College', 940, top - 90, `700 16px ${UI}`, INK); icon('coin', 948, top - 68, 15, GREEN); text('2,600', 960, top - 68, `700 14px ${UI}`, GREEN); text('45 a day to run', 1014, top - 68, `400 11.5px ${UI}`, SOFT);
  text('Courses for homes nearby.', 940, top - 46, `400 12px ${UI}`, INK); text('24 jobs  ·  reaches 13 squares', 940, top - 28, `400 11.5px ${UI}`, SOFT);
  path([[950, top - 12], [960, top - 2], [970, top - 12]]); g.fillStyle = PAPER; g.fill();
}

function simsWatch() {
  backdrop(); topbar(); simsTop('watch');
  // Requests, where The Sims keeps its goals.
  card(14, 70, 246, 126, 10, PAPER); box(14, 70, 246, 30, [10, 10, 0, 0], SKY); text('Asked of the town', 28, 85, `700 13px ${UI}`, INK);
  [['home', 'More homes', '4 / 6'], ['park', 'A park by the college', '0 / 1'], ['drop', 'Spare water for summer', '1 / 1']].forEach(([n, s, v], i) => { const y = 118 + i * 27; icon(n, 30, y, 16, TEAL); text(s, 46, y, `400 12.5px ${UI}`, INK); text(v, 248, y, `700 12px ${UI}`, i === 2 ? GREEN : SOFT, 'right'); });

  // Bottom left: the town where a Sim's picture would be, in the colour of its mood.
  card(12, 640, 132, 112, [14, 66, 14, 14], '#bfe3a8'); fit('townHall', 30, 652, 102, 92);
  box(12, 658, 24, 94, [0, 8, 8, 0], '#4a9a3c'); g.save(); g.translate(24, 705); g.rotate(-Math.PI / 2); text('CONTENT 88%', 0, 0, `700 11px ${UI}`, '#fff', 'center'); g.restore();
  [['people', '#3f7fc4'], ['leaf', '#4a9a46'], ['coin', '#e2a414'], ['face', '#c25f86']].forEach(([n, c], i) => { const x = 152 + i * 36; card(x, 718, 32, 32, 7, c); icon(n, x + 16, 734, 19, '#fff'); });
  card(12, 758, 288, 32, 16, PAPER); icon('coin', 32, 774, 17, GREEN); text('140,520', 46, 774, `700 15px ${UI}`, GREEN); text('+1,240', 116, 774, `600 11.5px ${UI}`, SOFT); icon('people', 196, 774, 17, INK); text('2,865', 210, 774, `700 15px ${UI}`, INK);

  // Bottom centre: the clock.
  text('Spring, day 16', 640, 706, `700 14px ${UI}`, '#ffffff', 'center');
  g.save(); g.shadowColor = '#000a'; g.shadowBlur = 6; text('Spring, day 16', 640, 706, `700 14px ${UI}`, '#ffffff', 'center'); g.restore();
  card(538, 718, 204, 40, 20, PAPER);
  ['pause', 'play', 'fast', 'faster'].forEach((n, i) => { const x = 566 + i * 49; if (n === 'play') disc(x, 738, 15, PLUMB); icon(n, x, 738, 17, n === 'play' ? '#fff' : INK); });
  card(552, 762, 176, 28, 14, '#e6eef3'); icon('sun', 572, 776, 17, '#d99a12'); text('Wed  3:00 pm', 650, 776, `700 13px ${UI}`, INK, 'center'); icon('down', 714, 777, 11, SOFT);

  // Bottom right: needs, with the tabs under them.
  card(944, 612, 324, 138, 12, PAPER);
  [['bolt', 'Power', 0.88], ['drop', 'Water', 0.81], ['home', 'Homes wanted', 0.8], ['service', 'Services', 0.72], ['coin', 'Shops wanted', 0.5], ['face', 'Mood', 0.88], ['dozer', 'Work wanted', 0.2], ['park', 'Green', 0.64]].forEach(([n, label, v], i) => {
    const x = 958 + (i % 2) * 158, y = 628 + Math.floor(i / 2) * 31;
    text(label, x, y - 1, `600 11px ${UI}`, INK); icon(n, x + 7, y + 13, 13, SOFT); bar(x + 20, y + 9, 118, 9, v, v > 0.6 ? PLUMB : v > 0.35 ? '#e8b530' : '#dd6a4f', '#d9e2e8');
  });
  ['bars', 'bell', 'service', 'book', 'map', 'gift', 'menu'].forEach((n, i) => { const x = 966 + i * 46; round(x, 773, 18, n, i === 0); if (n === 'bell') { disc(x + 13, 760, 8, '#dd5b3c'); text('2', x + 13, 760, `700 10px ${UI}`, '#fff', 'center'); } });
}

// ---- Cities: Skylines II -------------------------------------------------------------------------------------------
const NUM = 'Bahnschrift', CH = 'rgba(31,33,36,.95)', CH2 = 'rgba(44,47,51,.97)', LIT = '#eef0f2', MID = '#a7adb3', PICK = '#52c0f0';
function skylines() {
  backdrop(); topbar();
  // The panel of what can be built, over the tool row, with its tool options beside it.
  const px = 300, py = 560, pw = 760;
  card(px, py, pw, 152, 8, CH2); box(px, py, pw, 34, [8, 8, 0, 0], CH);
  let x = px + 8;
  for (const [n, on] of [['Houses', 1], ['Row houses'], ['Apartments'], ['Shops'], ['Offices'], ['Industry']]) { g.font = `400 14px ${NUM}`; const w = g.measureText(n).width + 28; if (on) box(x, py + 4, w, 30, [5, 5, 0, 0], CH2); text(n, x + w / 2, py + 19, `400 14px ${NUM}`, on ? PICK : MID, 'center'); x += w + 4; }
  icon('close', px + pw - 18, py + 17, 15, LIT);
  ['house0', 'house1', 'house2', 'house3', 'house4', 'house5', 'house6', 'house7'].forEach((n, i) => { const tx = px + 12 + i * 93, ty = py + 46, on = i === 1; box(tx, ty, 86, 82, 5, on ? 'rgba(82,192,240,.28)' : 'rgba(255,255,255,.07)', on ? PICK : null, 2); fit(n, tx + 6, ty + 6, 74, 70); });
  text('Houses  ·  20 a square  ·  4 homes  ·  power 1, water 1', px + 14, py + 140, `400 12.5px ${NUM}`, MID);
  card(52, py + 4, 236, 148, 8, CH2);
  [['Tool mode', ['road', 'copy', 'hill']], ['Fill a block', ['plus', 'minus']], ['Age', []]].forEach(([label, icons], i) => { const y = py + 30 + i * 40; text(label, 66, y, `400 13px ${NUM}`, MID); icons.forEach((n, j) => { box(160 + j * 36, y - 14, 30, 28, 4, j === 0 ? PICK : 'rgba(255,255,255,.09)'); icon(n, 175 + j * 36, y, 17, j === 0 ? '#10242e' : LIT); }); });
  box(160, py + 96, 114, 28, 4, 'rgba(255,255,255,.09)'); text('Modern', 170, py + 110, `400 13px ${NUM}`, LIT); icon('down', 260, py + 111, 12, LIT);

  // Tool row.
  g.fillStyle = CH; g.fillRect(0, 718, W, 48); g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(0, 765, W, 1);
  disc(28, 742, 16, '#3c8f45'); text('3', 28, 743, `700 16px ${NUM}`, '#fff', 'center'); text('Small town', 52, 734, `400 13px ${NUM}`, LIT); bar(52, 746, 90, 6, 0.62, '#5fcf6a', '#ffffff22');
  [[0.8, '#5fcf6a'], [0.5, '#4db2ee'], [0.2, '#efc23c']].forEach(([v, c], i) => bar(164, 729 + i * 10, 92, 6, v, c, '#ffffff1f'));
  const cats = [['road', '#c9ced3'], ['home', '#6fd46c'], ['service', '#6db1f2'], ['bolt', '#f4c13c'], ['park', '#4fd0a0'], ['art', '#ef8fb4'], ['farm', '#e0a45a'], ['leaf', '#94d158'], ['hill', '#c4a883'], ['dozer', '#f0745c']];
  cats.forEach(([n, c], i) => { const cx = 424 + i * 48, on = n === 'home'; if (on) { box(cx - 21, 720, 42, 43, 6, 'rgba(82,192,240,.3)'); g.fillStyle = PICK; g.fillRect(cx - 16, 718, 32, 3); } icon(n, cx, 742, 25, c); });
  ['map', 'bolt', 'drop', 'face', 'service', 'book', 'gift', 'menu'].forEach((n, i) => { const cx = 988 + i * 38; icon(n, cx, 742, 20, LIT); if (n === 'service') { disc(cx + 10, 731, 7, '#f0745c'); text('2', cx + 10, 731, `700 10px ${NUM}`, '#fff', 'center'); } });
  // Clock and figures.
  g.fillStyle = 'rgba(22,24,26,.97)'; g.fillRect(0, 766, W, 34);
  ['pause', 'play', 'fast', 'faster'].forEach((n, i) => { const cx = 24 + i * 30; if (n === 'play') box(cx - 13, 771, 26, 24, 4, PICK); icon(n, cx, 783, 14, n === 'play' ? '#10242e' : LIT); });
  text('Spring, day 16', 148, 783, `400 14px ${NUM}`, LIT); text('3:00 pm', 260, 783, `700 15px ${NUM}`, LIT); bar(332, 780, 130, 6, 0.6, '#f4c13c', '#ffffff22'); disc(410, 783, 7, LIT);
  icon('sun', 556, 783, 17, '#f4c13c'); text('Marlow', 640, 783, `700 16px ${NUM}`, LIT, 'center');
  icon('people', 962, 783, 16, MID); text('2,865', 978, 783, `700 15px ${NUM}`, LIT); text('+12', 1030, 783, `400 12px ${NUM}`, '#6fd46c');
  icon('coin', 1102, 783, 16, MID); text('140,520', 1118, 783, `700 15px ${NUM}`, LIT); text('+1,240', 1188, 783, `400 12px ${NUM}`, '#6fd46c');
  ['left', 'right', 'plus', 'minus'].forEach((n, i) => { card(1232, 560 + i * 36, 32, 32, 6, CH); icon(n, 1248, 576 + i * 36, 17, LIT); });
}

for (const [name, draw] of [['sims-build', simsBuild], ['sims-watch', simsWatch], ['skylines', skylines]]) {
  const canvas = createCanvas(W, H);
  g = canvas.getContext('2d');
  draw();
  writeFileSync(`${OUT}/${name}.jpg`, canvas.toBuffer('image/jpeg', 90));
  console.log(name);
}
