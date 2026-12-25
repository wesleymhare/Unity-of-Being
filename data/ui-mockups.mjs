// Mockups of other interfaces for the site, drawn as pictures over real map pictures (docs/mockups/). Not used by the site.
// Run: node data/ui-mockups.mjs [name]     after data/lens-mockups.mjs docs/mockups/learn     (CANVAS_DIR as in street-picture.mjs)
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const { createCanvas, loadImage, GlobalFonts } = createRequire(join(process.env.CANVAS_DIR ?? 'node_modules', 'x.js'))('@napi-rs/canvas');
const root = join(import.meta.dirname, '..'), at = (f) => join(root, 'docs/mockups', f);
GlobalFonts.registerFromPath(join(root, 'public/fonts/im-fell-english.woff2'), 'IM Fell');
const W = 1440, H = 900, PW = 390, PH = 844, UI = '"Segoe UI"', TAU = Math.PI * 2;
const MODES = [['Learn', 'book'], ['Tiles', 'hex'], ['Painted', 'brush'], ['Street', 'house'], ['Text', 'text']], LENSES = ['Polities', 'Peoples', 'Societies', 'Ideologies', 'Worldviews', 'Biomes'];
const PLACE = { name: 'Holy Roman Empire', when: '962 to 1806', facts: [['Governed as', 'Feudal monarchy'], ['Faith', 'Latin Christendom'], ['Capital', 'None fixed'], ['Ruler', 'Disputed, 1250']], note: 'A patchwork of princes, bishops and free cities under an elected emperor. Frederick II died in December 1250, and no one was widely accepted after him for a generation.' };
let g;
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const card = (x, y, w, h, r, fill, { edge, shadow, wide = 1 } = {}) => { g.save(); if (shadow) { g.shadowColor = shadow; g.shadowBlur = 24; g.shadowOffsetY = 7; } round(x, y, w, h, r); g.fillStyle = fill; g.fill(); g.restore(); if (edge) { round(x, y, w, h, r); g.strokeStyle = edge; g.lineWidth = wide; g.stroke(); } };
const text = (s, x, y, font, colour, align = 'left', space = 0) => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; g.letterSpacing = `${space}px`; g.fillText(s, x, y); g.letterSpacing = '0px'; };
const wrap = (s, x, y, w, line, font, colour) => { g.font = font; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = colour; let row = ''; for (const word of s.split(' ')) { if (row && g.measureText(`${row} ${word}`).width > w) { g.fillText(row, x, y); y += line; row = word; } else row = row ? `${row} ${word}` : word; } g.fillText(row, x, y); return y + line; };
const wide = (s, font) => { g.font = font; return g.measureText(s).width; };
function icon(name, x, y, s, colour, w = 1.8) {
  g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.strokeStyle = colour; g.fillStyle = colour; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  const line = (...p) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
  if (name === 'book') { line(0, -6, 0, 8); g.moveTo(0, -6); g.quadraticCurveTo(-5, -9, -10, -7); g.lineTo(-10, 7); g.quadraticCurveTo(-5, 5, 0, 8); g.quadraticCurveTo(5, 5, 10, 7); g.lineTo(10, -7); g.quadraticCurveTo(5, -9, 0, -6); }
  if (name === 'hex') { for (let i = 0; i < 6; i++) { const a = ((60 * i - 30) * Math.PI) / 180; g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); } g.closePath(); line(-4, 3, 0, -4, 4, 3); }
  if (name === 'brush') { line(9, -9, -1, 2); line(6, -10, 10, -6, 2, 4, -2, 0, 6, -10); g.moveTo(-2, 1); g.quadraticCurveTo(-8, 1, -8, 6); g.quadraticCurveTo(-8, 9, -11, 9); g.quadraticCurveTo(-2, 11, 1, 4); }
  if (name === 'flag') { line(-7, 10, -7, -10); line(-7, -9, 9, -7, 5, -3, 9, 1, -7, 0); }
  if (name === 'house') { line(-10, 0, 0, -9, 10, 0); line(-7, -2, -7, 9, 7, 9, 7, -2); line(-2, 9, -2, 3, 2, 3, 2, 9); }
  if (name === 'text') { line(-8, -8, 8, -8); line(0, -8, 0, 9); line(-3, 9, 3, 9); }
  if (name === 'play') { line(-5, -8, 8, 0, -5, 8, -5, -8); g.fill(); }
  if (name === 'edit') { line(-9, 9, -7, 3, 6, -10, 10, -6, -3, 7, -9, 9); }
  if (name === 'search') { g.arc(-2, -2, 6.5, 0, TAU); line(3, 3, 9, 9); }
  if (name === 'layers') { line(0, -9, 10, -3, 0, 3, -10, -3, 0, -9); line(-10, 2, 0, 8, 10, 2); }
  if (name === 'close') { line(-6, -6, 6, 6); line(6, -6, -6, 6); }
  if (name === 'help') { g.moveTo(-4, -4); g.bezierCurveTo(-4, -11, 6, -10, 4, -3); g.quadraticCurveTo(3, -1, 0, 0); g.lineTo(0, 3); g.moveTo(0, 8); g.lineTo(0, 8.1); }
  g.stroke(); g.restore();
}
/** A picture filling a box, centred on a point of it (0 to 1). */
const fill = (img, x, y, w, h, fx = 0.5, fy = 0.45, zoom = 1) => { const k = Math.max(w / img.width, h / img.height) * zoom, sw = w / k, sh = h / k, sx = Math.max(0, Math.min(img.width - sw, img.width * fx - sw / 2)), sy = Math.max(0, Math.min(img.height - sh, img.height * fy - sh / 2)); g.drawImage(img, sx, sy, sw, sh, x, y, w, h); };
const YEARS = [[-3400, '3400 BCE'], [-2000, '2000 BCE'], [-1000, '1000 BCE'], [1, '1 CE'], [500, '500'], [1000, '1000'], [1500, '1500'], [2026, '2026']], place = (y, x, w) => x + ((y + 3400) / 5426) * w;

const SKIN = {
  // 1. A printed atlas: the map is the page, everything else sits in its margins.
  plate: async (phone) => {
    const map = await loadImage(at('learn/polities-a.jpg')), ink = '#1f3a44', paper = '#f7f5ee', red = '#b3322c', w = phone ? PW : W, h = phone ? PH : H; g.fillStyle = paper; g.fillRect(0, 0, w, h);
    const m = phone ? [12, 104, PW - 24, 440] : [104, 74, W - 104 - 372, H - 74 - 118]; fill(map, ...m, 0.45, 0.42, phone ? 1.5 : 1.05); g.strokeStyle = ink; g.lineWidth = 1; g.strokeRect(...m); g.lineWidth = 3; g.strokeRect(m[0] - 5, m[1] - 5, m[2] + 10, m[3] + 10);
    text('Unity of Being', phone ? 14 : 24, phone ? 30 : 34, `${phone ? 25 : 30}px "IM Fell"`, ink); text('1250', phone ? PW - 14 : m[0] + m[2], phone ? 30 : 36, `${phone ? 32 : 42}px "IM Fell"`, red, 'right');
    if (!phone) text('High Middle Ages', m[0] + m[2] - 98, 40, '19px "IM Fell"', ink, 'right');
    // lens names as index tabs on the map's edge
    let x = phone ? 14 : 286; for (const [i, l] of LENSES.entries()) { const f = `${phone ? 15 : 18}px "IM Fell"`, tw = wide(l, f); if (phone && x + tw > PW - 10) break; if (!i) { g.fillStyle = ink; g.fillRect(x - 9, phone ? 67 : 43, tw + 18, phone ? 27 : 26); } text(l, x, phone ? 81 : 56, f, i ? ink : paper); x += tw + (phone ? 20 : 21); }
    if (phone) { MODES.forEach(([n, i], k) => { const mx = 39 + k * 78; icon(i, mx, PH - 44, 22, k ? ink : red); text(n, mx, PH - 20, '14px "IM Fell"', k ? ink : red, 'center'); }); g.fillStyle = ink; g.fillRect(12, PH - 68, PW - 24, 1); }
    else MODES.forEach(([n, i], k) => { const y = 118 + k * 76; if (!k) { g.fillStyle = red; g.fillRect(0, y - 32, 5, 64); } icon(i, 48, y - 9, 27, k ? ink : red); text(n, 48, y + 19, '17px "IM Fell"', k ? ink : red, 'center'); });
    if (!phone) for (const [k, [n, i]] of [['Play', 'play'], ['Edit', 'edit']].entries()) { const y = 560 + k * 52; card(14, y, 68, 40, 0, k ? paper : ink, { edge: ink }); icon(i, 31, y + 20, 13, k ? ink : paper); text(n, 45, y + 20, '17px "IM Fell"', k ? ink : paper); }
    const px = phone ? 16 : W - 338, py = phone ? 576 : 92; text(PLACE.name, px, py, `${phone ? 25 : 33}px "IM Fell"`, ink); text(PLACE.when, px, py + (phone ? 25 : 34), '18px "IM Fell"', red);
    if (!phone) { let y = wrap(PLACE.note, px, py + 76, 305, 25, '18px "IM Fell"', '#2b3438') + 14; for (const [a, b] of PLACE.facts) { g.fillStyle = 'rgba(31,58,68,.35)'; g.fillRect(px, y - 17, 305, 1); text(a, px, y + 3, '17px "IM Fell"', '#5c6d72'); text(b, px + 305, y + 3, '17px "IM Fell"', ink, 'right'); y += 38; } g.fillStyle = ink; g.fillRect(px, y - 10, 305, 1); text('Neighbours this year', px, y + 22, '20px "IM Fell"', ink); ['Kingdom of France', 'Kingdom of Hungary', 'Kingdom of Denmark'].forEach((n, k) => { g.fillStyle = ['#d0668c', '#6f83c4', '#93a544'][k]; g.fillRect(px, y + 48 + k * 31, 13, 13); text(n, px + 24, y + 55 + k * 31, '18px "IM Fell"', '#2b3438'); }); }
    else { wrap(PLACE.note.split('. ')[0] + '.', px, py + 58, PW - 32, 23, '17px "IM Fell"', '#2b3438'); }
    // the ruled scale
    const rx = phone ? 22 : 118, rw = phone ? PW - 44 : W - 236, ry = phone ? 736 : H - 62; g.fillStyle = ink; g.fillRect(rx, ry, rw, 1.5); for (let y = -3400; y <= 2026; y += 100) { const q = place(y, rx, rw), big = y % 500 === 0; if (phone && !big) continue; g.fillRect(q, ry - (big ? 13 : 6), 1, big ? 13 : 6); }
    for (const [y, l] of phone ? YEARS.filter((_, i) => [0, 3, 7].includes(i)) : YEARS) text(l, place(y, rx, rw), ry + 18, '16px "IM Fell"', ink, y === -3400 && phone ? 'left' : y === 2026 && phone ? 'right' : 'center'); const q = place(1250, rx, rw); g.beginPath(); g.moveTo(q, ry - 2); g.lineTo(q - 8, ry - 19); g.lineTo(q + 8, ry - 19); g.fillStyle = red; g.fill(); if (!phone) text('1250', q, ry - 32, '20px "IM Fell"', red, 'center');
  },
  // 2. Street's look for the whole site: white cards, round buttons, everything along the bottom.
  dock: async (phone) => {
    const map = await loadImage(at('learn/biomes-b.jpg')), ink = '#17405f', blue = '#1f8fe0', sun = '#ffd23e', w = phone ? PW : W, h = phone ? PH : H, sh = 'rgba(12,52,92,.32)'; fill(map, 0, 0, w, h, 0.42, 0.42, phone ? 1.3 : 1);
    if (!phone) { card(20, 18, 214, 48, 24, '#ffffff', { shadow: sh }); text('Unity of Being', 44, 42, `800 20px ${UI}`, ink); card(W - 330, 18, 310, 48, 24, '#ffffff', { shadow: sh }); icon('search', W - 304, 42, 20, '#5c7f98', 2.4); text('Find a place, ruler or year', W - 280, 42, `600 15px ${UI}`, '#5c7f98'); }
    const cx = phone ? 12 : W - 352, cy = phone ? 452 : 88, cw = phone ? PW - 24 : 332, ch = phone ? 158 : 388; card(cx, cy, cw, ch, 22, '#ffffff', { shadow: sh }); for (const [c, inset] of [['#e7a83b', 0], ['#1d1d22', 9]]) { g.beginPath(); g.moveTo(cx + 18 + inset, cy + 20 + inset); g.lineTo(cx + 58 - inset, cy + 20 + inset); g.lineTo(cx + 58 - inset, cy + 46); g.quadraticCurveTo(cx + 56 - inset, cy + 62 - inset, cx + 38, cy + 70 - inset * 1.3); g.quadraticCurveTo(cx + 20 + inset, cy + 62 - inset, cx + 18 + inset, cy + 46); g.closePath(); g.fillStyle = c; g.fill(); }
    text(PLACE.name, cx + 72, cy + 33, `800 20px ${UI}`, ink); text(PLACE.when, cx + 72, cy + 57, `600 14px ${UI}`, '#5c7f98'); let y = wrap(phone ? PLACE.note.split('. ')[0] + '.' : PLACE.note, cx + 18, cy + 92, cw - 36, 22, `15px ${UI}`, '#2f526b') + 10;
    if (!phone) for (const [a, b] of PLACE.facts) { card(cx + 14, y, cw - 28, 34, 12, '#eaf5fd'); text(a, cx + 28, y + 17, `600 14px ${UI}`, '#5c7f98'); text(b, cx + cw - 28, y + 17, `700 14px ${UI}`, ink, 'right'); y += 39; }
    // round mode buttons
    const n = MODES.length, step = phone ? 74 : 100, mx = w / 2 - ((n - 1) * step) / 2, my = phone ? PH - 62 : H - 136, r = phone ? 27 : 35, ring = ['#ffb02e', '#4cb26a', '#e4683e', '#4fb8f5', '#9a7bd6'];
    // time bar
    const bw = phone ? PW - 24 : 1000, bx = (w - bw) / 2, by = phone ? PH - 196 : H - 66; card(bx, by, bw, phone ? 88 : 50, 25, '#17508a', { shadow: sh }); text('1250', bx + 22, by + 25, `800 22px ${UI}`, '#ffffff'); if (!phone) text('High Middle Ages', bx + 86, by + 25, `600 14px ${UI}`, '#bfe0f7'); else text('High Middle Ages', bx + 82, by + 26, `600 14px ${UI}`, '#bfe0f7'); icon('play', bx + bw - 28, by + 25, 17, sun);
    const tx = phone ? bx + 22 : bx + 218, tw = phone ? bw - 44 : bw - 280, ty = phone ? by + 62 : by + 25; card(tx, ty - 4, tw, 8, 4, 'rgba(255,255,255,.25)'); const q = place(1250, tx, tw); card(tx, ty - 4, q - tx, 8, 4, sun); g.beginPath(); g.arc(q, ty, 11, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = sun; g.lineWidth = 4; g.stroke();
    MODES.forEach(([name, ic], i) => { const x = mx + i * step, up = i ? 0 : -6, R = i ? r : r + 4; g.save(); g.shadowColor = sh; g.shadowBlur = 14; g.shadowOffsetY = 5; g.beginPath(); g.arc(x, my + up, R, 0, TAU); g.fillStyle = i ? '#ffffff' : ring[i]; g.fill(); g.restore(); g.strokeStyle = ring[i]; g.lineWidth = 4.5; g.stroke(); icon(ic, x, my + up, R * 0.92, i ? ink : '#3f2b00', 2); g.strokeStyle = 'rgba(8,34,60,.75)'; g.lineWidth = 4; g.font = `800 14px ${UI}`; g.textAlign = 'center'; g.strokeText(name, x, my + r + 15); text(name, x, my + r + 15, `800 14px ${UI}`, '#ffffff', 'center'); });
    // Play and Edit, and the lens chips
    const sx = phone ? PW - 170 : mx + (n - 1) * step + 78, sy = phone ? 16 : my - 24; card(sx, sy, phone ? 158 : 178, 48, 24, '#ffffff', { shadow: sh }); card(sx + 4, sy + 4, phone ? 74 : 84, 40, 20, blue); icon('play', sx + 24, sy + 24, 14, '#fff'); text('Play', sx + 38, sy + 24, `800 15px ${UI}`, '#fff'); icon('edit', sx + (phone ? 98 : 110), sy + 24, 15, ink, 2.2); text('Edit', sx + (phone ? 112 : 126), sy + 24, `800 15px ${UI}`, ink);
    const lx = phone ? 12 : 20, ly = phone ? 16 : 88; if (phone) { card(lx, ly, 132, 48, 24, '#ffffff', { shadow: sh }); icon('layers', lx + 24, ly + 24, 19, ink, 2.2); text('Biomes', lx + 42, ly + 24, `800 15px ${UI}`, ink); } else { card(lx, ly, 160, 264, 22, '#ffffff', { shadow: sh }); LENSES.forEach((l, i) => { if (i === 5) card(lx + 8, ly + 8 + i * 42, 144, 38, 19, '#d3ecfa'); text(l, lx + 26, ly + 27 + i * 42, `700 15px ${UI}`, i === 5 ? blue : ink); }); }
  },
  // 3. A strategy game's screen: medallion for the year, orbs for the modes, dark panels like Tile mode's.
  command: async (phone) => {
    const map = await loadImage(at('learn/polities-b.jpg')), gold = '#e2c274', pale = '#f6ecd2', dark = '#122431', w = phone ? PW : W, h = phone ? PH : H; fill(map, 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
    const bar = g.createLinearGradient(0, 0, 0, 58); bar.addColorStop(0, '#1d3a4d'); bar.addColorStop(1, dark); g.fillStyle = bar; g.fillRect(0, 0, w, phone ? 50 : 54); g.fillStyle = gold; g.fillRect(0, phone ? 50 : 54, w, 2);
    if (!phone) { text('Unity of Being', 24, 27, '700 21px Georgia', gold); LENSES.forEach((l, i) => { const x = i < 3 ? 330 + i * 100 : W / 2 + 160 + (i - 3) * 112; text(l, x, 27, `${i ? 600 : 700} 15px ${UI}`, i ? 'rgba(246,236,210,.7)' : pale, 'center'); }); g.fillStyle = gold; g.fillRect(302, 47, 56, 3); text('68 realms', W - 70, 27, `600 14px ${UI}`, 'rgba(246,236,210,.7)', 'right'); icon('help', W - 32, 27, 19, gold, 2.2); } else { text('Polities', 16, 25, `700 16px ${UI}`, pale); icon('layers', 88, 25, 17, gold); icon('search', PW - 26, 25, 18, gold, 2.2); }
    // year medallion
    const mx = w / 2, my = phone ? 54 : 58, r = phone ? 41 : 54; for (const [k, c] of [[r + 5, '#0c1922'], [r + 3, gold], [r - 1, '#7a5f28'], [r - 3, '#1b394c']]) { g.beginPath(); g.arc(mx, my, k, 0, TAU); g.fillStyle = c; g.fill(); } text('1250', mx, my - 3, `700 ${phone ? 26 : 33}px Georgia`, pale, 'center'); text('CE', mx, my + (phone ? 17 : 24), `700 13px ${UI}`, gold, 'center');
    if (!phone) { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mx + s * 82, 27); g.lineTo(mx + s * 68, 18); g.lineTo(mx + s * 68, 36); g.fillStyle = gold; g.fill(); } }
    const panel = (x, y, pw, ph) => { card(x, y, pw, ph, 8, 'rgba(18,36,49,.95)', { shadow: 'rgba(0,0,0,.6)' }); round(x + 3, y + 3, pw - 6, ph - 6, 6); g.strokeStyle = gold; g.lineWidth = 1.2; g.stroke(); };
    const px = phone ? 12 : 20, py = phone ? 556 : 82, pw = phone ? PW - 24 : 330; panel(px, py, pw, phone ? 118 : 338); const head = g.createLinearGradient(px, 0, px + pw, 0); head.addColorStop(0, '#a07428'); head.addColorStop(1, 'rgba(160,116,40,.1)'); g.fillStyle = head; g.fillRect(px + 4, py + 4, pw - 8, 56); text(PLACE.name, px + 20, py + 25, '700 21px Georgia', '#fff7df'); text(PLACE.when, px + 20, py + 47, `600 13.5px ${UI}`, pale);
    let y = wrap(phone ? 'A patchwork of princes, bishops and free cities.' : PLACE.note, px + 20, py + 84, pw - 40, 22, `15px ${UI}`, '#dfe6e6') + 4; if (!phone) for (const [a, b] of PLACE.facts) { g.fillStyle = 'rgba(226,194,116,.22)'; g.fillRect(px + 20, y - 6, pw - 40, 1); text(a, px + 20, y + 12, `14px ${UI}`, '#a9bac2'); text(b, px + pw - 20, y + 12, `700 14px ${UI}`, pale, 'right'); y += 36; }
    // mode orbs
    const orb = (x, cy, rad, ic, on, name) => { g.beginPath(); g.arc(x, cy, rad + 3, 0, TAU); g.fillStyle = on ? gold : '#7a5f28'; g.fill(); const f = g.createRadialGradient(x - rad * 0.3, cy - rad * 0.4, 2, x, cy, rad); f.addColorStop(0, on ? '#4f86a6' : '#2c5268'); f.addColorStop(1, on ? '#1d4a66' : '#122a39'); g.beginPath(); g.arc(x, cy, rad, 0, TAU); g.fillStyle = f; g.fill(); icon(ic, x, cy, rad, on ? '#fff7df' : gold); if (name) { g.strokeStyle = 'rgba(6,14,20,.8)'; g.lineWidth = 4; g.font = `700 13px ${UI}`; g.textAlign = 'center'; g.strokeText(name, x, cy + rad + 15); text(name, x, cy + rad + 15, `700 13px ${UI}`, pale, 'center'); } };
    if (phone) { g.fillStyle = 'rgba(18,36,49,.96)'; g.fillRect(0, PH - 84, PW, 84); g.fillStyle = gold; g.fillRect(0, PH - 84, PW, 1.5); MODES.forEach(([n, i], k) => orb(39 + k * 78, PH - 50, 22, i, !k, n)); } else { MODES.forEach(([n, i], k) => orb(W - 440 + k * 78, H - 146, 26, i, !k, n)); const bx = W - 262, by = 84; for (const [k, [n, i]] of [['Play', 'play'], ['Edit', 'edit']].entries()) { panel(bx + k * 122, by, 114, 46); icon(i, bx + 28 + k * 122, by + 23, 15, gold, 2.2); text(n, bx + 46 + k * 122, by + 23, '700 17px Georgia', pale); } }
    if (phone) for (const [k, [n, i]] of [['Play', 'play'], ['Edit', 'edit']].entries()) { panel(k ? PW - 108 : 12, 66, 96, 42); icon(i, (k ? PW - 108 : 12) + 24, 87, 14, gold, 2.2); text(n, (k ? PW - 108 : 12) + 42, 87, '700 16px Georgia', pale); }
    // small map and the ages
    if (!phone) { panel(20, H - 236, 244, 152); g.save(); round(27, H - 229, 230, 138, 4); g.clip(); fill(map, 27, H - 229, 230, 138); g.restore(); g.strokeStyle = '#fff7df'; g.lineWidth = 1.6; g.strokeRect(74, H - 208, 120, 80); }
    const tx = phone ? 12 : 20, tw = w - tx * 2, ty = phone ? PH - 150 : H - 62; panel(tx, ty, tw, phone ? 54 : 46); const AGES = [['Ancient', -3400, -500, '#8a5a34'], ['Classical', -500, 500, '#8f3b3b'], ['Medieval', 500, 1450, '#3f6a4a'], ['Early modern', 1450, 1800, '#37598a'], ['Modern', 1800, 2026, '#6a4a86']], ix = tx + 10, iw = tw - 20; for (const [n, a, b, c] of AGES) { const x0 = place(a, ix, iw), x1 = place(b, ix, iw); g.fillStyle = c; g.fillRect(x0 + 1, ty + 9, x1 - x0 - 2, phone ? 36 : 28); if (wide(n, `700 13px ${UI}`) < x1 - x0 - 8) text(n, (x0 + x1) / 2, ty + (phone ? 27 : 23), `700 13px ${UI}`, 'rgba(255,247,223,.9)', 'center'); } const q = place(1250, ix, iw); g.beginPath(); g.moveTo(q, ty + 12); g.lineTo(q - 8, ty - 5); g.lineTo(q + 8, ty - 5); g.fillStyle = gold; g.fill(); g.fillRect(q - 1, ty + 8, 2, phone ? 38 : 30);
  },
  // 4. Almost nothing: the map, one box to ask in, and the year on the edge.
  quiet: async (phone) => {
    const map = await loadImage(at('learn/peoples-b.jpg')), ink = '#101417', hot = '#e5322d', w = phone ? PW : W, h = phone ? PH : H; fill(map, 0, 0, w, h, 0.42, 0.45, phone ? 1.4 : 1);
    const sx = phone ? 14 : 28, sw = phone ? PW - 28 : 430; card(sx, phone ? 14 : 26, sw, 56, 4, '#ffffff', { shadow: 'rgba(16,20,23,.25)' }); icon('search', sx + 28, phone ? 42 : 54, 20, ink, 2.4); text('Who ruled Sicily?', sx + 52, phone ? 42 : 54, `600 18px ${UI}`, ink); text('Learn', sx + sw - 18, phone ? 42 : 54, `700 15px ${UI}`, hot, 'right');
    const ry = phone ? 70 : 82, answers = [['Kingdom of Sicily', '1130 to 1816', true], ['Frederick II', 'King, died December 1250'], ['Sicilians', 'People']]; if (!phone) { card(sx, ry + 4, sw, 190, 4, '#ffffff', { shadow: 'rgba(16,20,23,.2)' }); answers.forEach(([a, b, on], i) => { const y = ry + 12 + i * 58; if (on) { g.fillStyle = '#f1f3f4'; g.fillRect(sx + 6, y, sw - 12, 56); g.fillStyle = hot; g.fillRect(sx + 6, y, 4, 56); } text(a, sx + 26, y + 19, `700 17px ${UI}`, ink); text(b, sx + 26, y + 41, `14px ${UI}`, '#59636b'); }); }
    // the year, huge, on the edge of the map
    if (!phone) { g.font = `800 104px ${UI}`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 14; g.letterSpacing = '-4px'; g.strokeText('1250', W - 108, H - 84); text('1250', W - 108, H - 84, `800 104px ${UI}`, ink, 'right', -4); const x = W - 30; g.fillStyle = ink; g.fillRect(x, 40, 2, H - 80); for (let y = -3400; y <= 2026; y += 200) { const q = 40 + ((y + 3400) / 5426) * (H - 80), big = y % 1000 === 0; g.fillRect(x - (big ? 14 : 7), q, big ? 14 : 7, 1.5); if (big) text(y < 0 ? `${-y} BCE` : y ? String(y) : '1 CE', x - 22, q, `600 13px ${UI}`, ink, 'right'); } const q = 40 + (4650 / 5426) * (H - 80); g.fillStyle = hot; g.beginPath(); g.arc(x + 1, q, 10, 0, TAU); g.fill(); }
    else { g.font = `800 74px ${UI}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 12; g.letterSpacing = '-3px'; g.strokeText('1250', 14, PH - 158); text('1250', 14, PH - 158, `800 74px ${UI}`, ink, 'left', -3); const x = 18, rw = PW - 36, y = PH - 100; g.fillStyle = ink; g.fillRect(x, y, rw, 2); for (let v = -3400; v <= 2026; v += 200) g.fillRect(place(v, x, rw), y - (v % 1000 ? 6 : 12), 1.5, v % 1000 ? 6 : 12); g.fillStyle = hot; g.beginPath(); g.arc(place(1250, x, rw), y + 1, 10, 0, TAU); g.fill(); }
    // modes as plain words
    const my = phone ? PH - 48 : H - 58, f = `700 ${phone ? 16 : 19}px ${UI}`; let x = phone ? 12 : 28; const total = MODES.reduce((s, [n]) => s + wide(n, f) + (phone ? 20 : 34), 0); card(x, my - 24, phone ? PW - 24 : total + 150, 50, 4, '#ffffff', { shadow: 'rgba(16,20,23,.2)' }); x += 18; MODES.forEach(([n], i) => { text(n, x, my, f, i ? ink : hot); if (!i) { g.fillStyle = hot; g.fillRect(x, my + 14, wide(n, f), 3); } x += wide(n, f) + (phone ? 20 : 34); }); if (!phone) { g.fillStyle = '#ccd2d6'; g.fillRect(x - 12, my - 14, 1.5, 28); text('Play', x + 10, my, f, ink); text('Edit', x + 72, my, f, ink); }
    if (phone) { card(14, 80, 142, 40, 4, '#ffffff', { shadow: 'rgba(16,20,23,.2)' }); text('Play', 34, 100, f, ink); text('Edit', 98, 100, f, ink); }
  },
};
// ---- Command × Dock (owner, 24 Dec 2026): Command's top bar holding the modes, its ages bar at the bottom, the maps as
// they are now, and three ways to lay out the rest, each with a chooser for the lens's style.
const G = { gold: '#e2c274', pale: '#f6ecd2', dark: '#122431', ink: '#17405f', blue: '#1f8fe0', soft: '#5c7f98', sh: 'rgba(12,52,92,.34)' };
const TOP = [['Learn', 'book'], ['Tiles', 'hex'], ['Painted', 'brush'], ['Street', 'house'], ['Strategy', 'flag'], ['Text', 'text']];
const STYLES = { Polities: [['Classic', 'polities-now'], ['Atlas', 'polities-a'], ['Painted', 'polities-b']], Peoples: [['Classic', 'peoples-now'], ['Watercolour', 'peoples-b']], Societies: [['Classic', 'societies-now'], ['Transit', 'societies-c']], Ideologies: [['Classic', 'ideologies-now'], ['Stained glass', 'ideologies-c']], Worldviews: [['Classic', 'worldviews-now'], ['Washes', 'worldviews-c']], Biomes: [['Classic', 'biomes-now']] };
const LENS_DOT = { Polities: '#d3a441', Peoples: '#5b86c9', Societies: '#a0589a', Ideologies: '#e4572e', Worldviews: '#4a7fb0', Biomes: '#5f9c3a' };
const pics = {}; const pic = async (n) => (pics[n] ??= await loadImage(at(`learn/${n}.jpg`)));
const panel = (x, y, pw, ph) => { card(x, y, pw, ph, 8, 'rgba(18,36,49,.95)', { shadow: 'rgba(0,0,0,.6)' }); round(x + 3, y + 3, pw - 6, ph - 6, 6); g.strokeStyle = G.gold; g.lineWidth = 1.2; g.stroke(); };
const ages = (w, h, phone) => { const tx = phone ? 10 : 20, tw = w - tx * 2, ty = phone ? h - 66 : h - 62; panel(tx, ty, tw, phone ? 54 : 46); const AGES = [['Ancient', -3400, -500, '#8a5a34'], ['Classical', -500, 500, '#8f3b3b'], ['Medieval', 500, 1450, '#3f6a4a'], ['Early modern', 1450, 1800, '#37598a'], ['Modern', 1800, 2026, '#6a4a86']], ix = tx + 10, iw = tw - 20; for (const [n, a0, b0, c] of AGES) { const x0 = place(a0, ix, iw), x1 = place(b0, ix, iw); g.fillStyle = c; g.fillRect(x0 + 1, ty + 9, x1 - x0 - 2, phone ? 36 : 28); if (wide(n, `700 13px ${UI}`) < x1 - x0 - 8) text(n, (x0 + x1) / 2, ty + (phone ? 27 : 23), `700 13px ${UI}`, 'rgba(255,247,223,.9)', 'center'); } const q = place(1250, ix, iw); g.beginPath(); g.moveTo(q, ty + 12); g.lineTo(q - 8, ty - 5); g.lineTo(q + 8, ty - 5); g.fillStyle = G.gold; g.fill(); g.fillRect(q - 1, ty + 8, 2, phone ? 38 : 30); };
/** Command's top bar, now holding the modes, with the year medallion in the middle. */
const topbar = (w, phone, on) => {
  const bar = g.createLinearGradient(0, 0, 0, 66); bar.addColorStop(0, '#1d3a4d'); bar.addColorStop(1, G.dark); const bh = phone ? 58 : 62; g.fillStyle = bar; g.fillRect(0, 0, w, bh); g.fillStyle = G.gold; g.fillRect(0, bh, w, 2);
  const spots = phone ? [36, 92, 148, 242, 298, 354] : [w / 2 - 388, w / 2 - 262, w / 2 - 136, w / 2 + 136, w / 2 + 262, w / 2 + 388];
  TOP.forEach(([n, i], k) => { const x = spots[k], sel = n === on; if (sel) { round(x - (phone ? 27 : 58), 6, phone ? 54 : 116, bh - 12, 9); g.fillStyle = 'rgba(226,194,116,.2)'; g.fill(); g.fillStyle = G.gold; g.fillRect(x - (phone ? 20 : 44), bh - 5, phone ? 40 : 88, 3); }
    const colour = sel ? '#fff7df' : 'rgba(246,236,210,.72)'; if (phone) { icon(i, x, 22, 18, colour, 2); text(n, x, 44, `${sel ? 700 : 600} 10.5px ${UI}`, colour, 'center'); } else { const f = `${sel ? 700 : 600} 15.5px ${UI}`, tw = wide(n, f); icon(i, x - tw / 2 - 5, bh / 2, 17, colour, 2); text(n, x + 12, bh / 2, f, colour, 'center'); } });
  if (!phone) { text('Unity of Being', 24, bh / 2, '700 21px Georgia', G.gold); icon('search', w - 74, bh / 2, 20, G.gold, 2.2); icon('help', w - 34, bh / 2, 19, G.gold, 2.2); }
  const mx = w / 2, my = phone ? 62 : 66, r = phone ? 30 : 48; for (const [k, c] of [[r + 5, '#0c1922'], [r + 3, G.gold], [r - 1, '#7a5f28'], [r - 3, '#1b394c']]) { g.beginPath(); g.arc(mx, my, k, 0, TAU); g.fillStyle = c; g.fill(); } text('1250', mx, my - (phone ? 2 : 4), `700 ${phone ? 18 : 29}px Georgia`, G.pale, 'center'); text('CE', mx, my + (phone ? 14 : 20), `700 ${phone ? 9 : 12}px ${UI}`, G.gold, 'center');
};
const thumb = async (name, x, y, w, h, label, on, dark) => { const img = await pic(name); card(x - 3, y - 3, w + 6, h + 6, 9, on ? (dark ? G.gold : G.blue) : (dark ? 'rgba(226,194,116,.25)' : '#d5e4ef')); g.save(); round(x, y, w, h, 6); g.clip(); fill(img, x, y, w, h, 0.32, 0.4, 1.6); g.restore(); text(label, x + w / 2, y + h + 15, `${on ? 700 : 600} 12.5px ${UI}`, dark ? G.pale : G.ink, 'center'); };
const playEdit = (x, y, big) => { const w = big ? 208 : 178, h = big ? 54 : 46; card(x, y, w, h, h / 2, '#ffffff', { shadow: G.sh }); card(x + 4, y + 4, w / 2 - 6, h - 8, h / 2 - 4, G.blue); icon('play', x + 28, y + h / 2, 14, '#fff'); text('Play', x + 44, y + h / 2, `800 15px ${UI}`, '#fff'); icon('edit', x + w / 2 + 22, y + h / 2, 15, G.ink, 2.4); text('Edit', x + w / 2 + 40, y + h / 2, `800 15px ${UI}`, G.ink); };
const placePanel = (x, y, pw, ph, phone) => { panel(x, y, pw, ph); const head = g.createLinearGradient(x, 0, x + pw, 0); head.addColorStop(0, '#a07428'); head.addColorStop(1, 'rgba(160,116,40,.1)'); g.fillStyle = head; g.fillRect(x + 4, y + 4, pw - 8, 56); text(PLACE.name, x + 18, y + 25, '700 20px Georgia', '#fff7df'); text(PLACE.when, x + 18, y + 47, `600 13px ${UI}`, G.pale); let yy = wrap(phone ? 'A patchwork of princes, bishops and free cities.' : PLACE.note, x + 18, y + 80, pw - 36, 21, `14px ${UI}`, '#dfe6e6') + 2; if (!phone) for (const [a1, b1] of PLACE.facts) { if (yy + 24 > y + ph) break; g.fillStyle = 'rgba(226,194,116,.22)'; g.fillRect(x + 18, yy - 6, pw - 36, 1); text(a1, x + 18, yy + 11, `13.5px ${UI}`, '#a9bac2'); text(b1, x + pw - 18, yy + 11, `700 13.5px ${UI}`, G.pale, 'right'); yy += 34; } };
const miniMap = async (x, y, lens) => { panel(x, y, 224, 144); g.save(); round(x + 7, y + 7, 210, 130, 4); g.clip(); fill(await pic(lens), x + 7, y + 7, 210, 130); g.restore(); g.strokeStyle = '#fff7df'; g.lineWidth = 1.6; g.strokeRect(x + 57, y + 28, 110, 74); };

/** A: the lenses in a white column, the style chooser under them, the place card on the right. */
SKIN['mix-column'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, lens = 'Polities'; fill(await pic('polities-now'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02); topbar(w, phone, 'Learn'); ages(w, h, phone);
  if (!phone) {
    card(20, 100, 246, 478, 22, '#ffffff', { shadow: G.sh }); text('Lens', 42, 128, `800 17px ${UI}`, G.ink);
    LENSES.forEach((l, i) => { const y = 150 + i * 44, on = l === lens; if (on) card(30, y, 226, 40, 14, '#e3f1fc'); g.beginPath(); g.arc(52, y + 20, 8, 0, TAU); g.fillStyle = LENS_DOT[l]; g.fill(); text(l, 72, y + 20, `${on ? 800 : 600} 15px ${UI}`, G.ink); if (on) text('›', 236, y + 19, `800 20px ${UI}`, G.blue, 'center'); });
    g.fillStyle = '#e3edf4'; g.fillRect(40, 424, 206, 1.5); text(`Style of ${lens}`, 42, 448, `800 14px ${UI}`, G.ink);
    for (const [i, [n, p]] of STYLES[lens].entries()) await thumb(p, 40 + i * 73, 466, 62, 62, n, i === 0, false);
    playEdit(W - 206, 98);
    placePanel(W - 350, 162, 330, 346, false);
    await miniMap(W - 244, H - 222, 'polities-now');
  } else {
    card(12, 100, 156, 44, 22, '#ffffff', { shadow: G.sh }); icon('layers', 36, 122, 18, G.ink, 2.2); text(lens, 56, 122, `800 15px ${UI}`, G.ink); g.strokeStyle = G.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(138, 119); g.lineTo(144, 125); g.lineTo(150, 119); g.stroke();
    card(12, 156, 90 * STYLES[lens].length - 6, 96, 16, '#ffffff', { shadow: G.sh });
    for (const [i, [n, p]] of STYLES[lens].entries()) await thumb(p, 24 + i * 86, 168, 66, 56, n, i === 0, false);
    playEdit(PW - 190, 100);
    placePanel(10, PH - 214, PW - 20, 136, true);
  }
};

/** B: the lenses as a shelf of round buttons over the ages, the style cards rising from the lit one. */
SKIN['mix-shelf'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, lens = 'Societies'; fill(await pic('societies-now'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02); topbar(w, phone, 'Learn'); ages(w, h, phone);
  const n = LENSES.length, step = phone ? 62 : 96, r = phone ? 23 : 30, x0 = w / 2 - ((n - 1) * step) / 2, y0 = phone ? h - 128 : h - 132;
  card(x0 - step / 2 - 4, y0 - r - 12, n * step + 8, r * 2 + 34, 24, 'rgba(255,255,255,.96)', { shadow: G.sh });
  let lit = 0;
  LENSES.forEach((l, i) => { const x = x0 + i * step, on = l === lens; if (on) lit = x; g.beginPath(); g.arc(x, y0 - 2, on ? r + 3 : r, 0, TAU); g.fillStyle = on ? G.gold : '#e6eef4'; g.fill(); g.beginPath(); g.arc(x, y0 - 2, on ? r - 2 : r - 6, 0, TAU); g.fillStyle = LENS_DOT[l]; g.fill(); text(l, x, y0 + r + 10, `${on ? 800 : 600} ${phone ? 9.5 : 13}px ${UI}`, G.ink, 'center'); });
  const cards = STYLES[lens], cw = phone ? 96 : 124, pw = cards.length * (cw + 12) + 12, px = Math.max(10, Math.min(w - pw - 10, lit - pw / 2)), py = y0 - r - (phone ? 134 : 154);
  card(px, py, pw, phone ? 108 : 128, 18, 'rgba(255,255,255,.97)', { shadow: G.sh }); g.beginPath(); g.moveTo(lit - 11, py + (phone ? 108 : 128)); g.lineTo(lit + 11, py + (phone ? 108 : 128)); g.lineTo(lit, py + (phone ? 120 : 140)); g.fillStyle = '#fff'; g.fill();
  for (const [i, [nm, p]] of cards.entries()) await thumb(p, px + 12 + i * (cw + 12), py + 14, cw, phone ? 68 : 84, nm, i === 0, false);
  if (!phone) {
    card(20, 100, 300, 48, 24, '#ffffff', { shadow: G.sh }); icon('search', 46, 124, 19, G.soft, 2.4); text('Find a place or people', 68, 124, `600 14.5px ${UI}`, G.soft);
    card(20, 164, 300, 250, 22, '#ffffff', { shadow: G.sh }); text(PLACE.name, 42, 196, `800 19px ${UI}`, G.ink); text(PLACE.when, 42, 220, `600 13px ${UI}`, G.soft);
    let yy = 248; for (const [a1, b1] of PLACE.facts) { card(34, yy, 272, 34, 12, '#eaf5fd'); text(a1, 48, yy + 17, `600 13.5px ${UI}`, G.soft); text(b1, 292, yy + 17, `700 13.5px ${UI}`, G.ink, 'right'); yy += 39; }
    playEdit(W - 198, 98);
  } else { playEdit(PW - 190, 100); card(12, 100, 156, 44, 22, '#ffffff', { shadow: G.sh }); icon('search', 36, 122, 18, G.soft, 2.4); text('Find', 56, 122, `700 14px ${UI}`, G.soft); }
};

/** C: one drawer on the right with tabs for lens, style and place; the left of the map stays clear. */
SKIN['mix-drawer'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, lens = 'Ideologies'; fill(await pic('ideologies-now'), 0, 0, w, h, 0.4, 0.42, phone ? 1.5 : 1.02); topbar(w, phone, 'Learn'); ages(w, h, phone);
  const px = phone ? 8 : W - 372, py = phone ? PH - 398 : 98, pw = phone ? PW - 16 : 352, ph = phone ? 324 : H - 98 - 78; panel(px, py, pw, ph);
  ['Lens', 'Style', 'Place'].forEach((t, i) => { const x = px + 14 + i * ((pw - 28) / 3), tw = (pw - 28) / 3 - 6, on = i === 0; card(x, py + 12, tw, 34, 9, on ? G.gold : 'rgba(226,194,116,.14)'); text(t, x + tw / 2, py + 29, `800 14px ${UI}`, on ? G.dark : G.pale, 'center'); });
  const cw = (pw - 28 - 16) / 3, chh = phone ? 46 : 62;
  for (const [i, l] of LENSES.entries()) { const x = px + 14 + (i % 3) * (cw + 8), y = py + 62 + Math.floor(i / 3) * (chh + 28); await thumb(STYLES[l][l === lens ? 0 : 0][1], x, y, cw, chh, l, l === lens, true); }
  const sy = py + 62 + 2 * (chh + 28) + 8; g.fillStyle = 'rgba(226,194,116,.3)'; g.fillRect(px + 16, sy, pw - 32, 1); text(`Style of ${lens}`, px + 18, sy + 18, '700 15px Georgia', G.gold);
  for (const [i, [nm, p]] of STYLES[lens].entries()) await thumb(p, px + 16 + i * (cw + 8), sy + 34, cw, phone ? 40 : 58, nm, i === 0, true);
  if (!phone) {
    const yy = sy + 126; g.fillStyle = 'rgba(226,194,116,.3)'; g.fillRect(px + 16, yy, pw - 32, 1); text(PLACE.name, px + 18, yy + 24, '700 18px Georgia', '#fff7df'); wrap(PLACE.note, px + 18, yy + 50, pw - 36, 19, `13px ${UI}`, '#c6d2d8');
    playEdit(20, H - 138, true); await miniMap(20, H - 296, 'ideologies-now');
  } else playEdit(PW - 190, 100);
};
// ---- Command × Dock, second round (owner, 24 Dec 2026): "dont mix dark blue and white like that again, jsut make a few new
// cool sleek UoB layouts". Each one keeps to a single colour family (no white cards on a navy bar). The lenses are round crops of
// their own map styles; the style of the lit lens sits right beside it. Styles listed first are the ones the owner picked.
const THEMES = {
  ember: { panel: 'rgba(30,24,20,.95)', edge: '#c98a3d', text: '#f4e8d4', mute: '#ab9a86', accent: '#e3a24c', onAccent: '#24180b', chip: 'rgba(227,162,76,.15)', topA: '#2b211a', topB: '#181310', topText: '#f4e8d4', sh: 'rgba(0,0,0,.55)', ages: ['#7a5230', '#8a4338', '#65653a', '#6b5a7a', '#4f6a66'], ageText: 'rgba(255,240,215,.92)' },
  parchment: { panel: '#f5ecd8', edge: '#a07f4b', text: '#2c2216', mute: '#7b6a52', accent: '#b4532f', onAccent: '#fff4e6', chip: 'rgba(160,127,75,.18)', topA: '#4a3524', topB: '#33241a', topText: '#f5ecd8', sh: 'rgba(60,40,20,.38)', ages: ['#d2ad7c', '#d0907f', '#a7b890', '#97adbf', '#b8a3c6'], ageText: '#2c2216' },
  moss: { panel: 'rgba(20,34,28,.95)', edge: '#b9a063', text: '#eef0e0', mute: '#9bb0a0', accent: '#c9b06a', onAccent: '#1a2316', chip: 'rgba(185,160,99,.16)', topA: '#1f3a2e', topB: '#142a21', topText: '#eef0e0', sh: 'rgba(0,0,0,.5)', ages: ['#6a5a3a', '#7a4a44', '#4b6a4a', '#46647a', '#6a5a7a'], ageText: 'rgba(245,247,230,.92)' },
  graphite: { panel: 'rgba(24,27,31,.84)', edge: 'rgba(255,255,255,.16)', text: '#eceff1', mute: '#98a3ab', accent: '#4fd1c5', onAccent: '#0d2422', chip: 'rgba(79,209,197,.15)', topA: '#1b1e22', topB: '#14161a', topText: '#eceff1', sh: 'rgba(0,0,0,.5)', ages: ['#3a4a52', '#46404f', '#3c5249', '#3b4d63', '#4f4660'], ageText: 'rgba(236,239,241,.9)' },
};
const STYLES2 = { Polities: [['Painted', 'polities-b'], ['Classic', 'polities-now'], ['Atlas', 'polities-a']], Peoples: [['Watercolour', 'peoples-b'], ['Classic', 'peoples-now']], Societies: [['Transit', 'societies-c'], ['Classic', 'societies-now']], Ideologies: [['Stained glass', 'ideologies-c'], ['Classic', 'ideologies-now']], Worldviews: [['Printed', 'ideologies-a'], ['Classic', 'worldviews-now']], Biomes: [['Classic', 'biomes-now']] };
let T = THEMES.ember;
const tPanel = (x, y, pw, ph, r = 16) => card(x, y, pw, ph, r, T.panel, { edge: T.edge, shadow: T.sh });
/** A lens as a round crop of its own map. */
const disc = async (lens, x, y, r, on, label, size = 11.5) => { const name = STYLES2[lens][0][1]; if (on) { g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fillStyle = T.accent; g.fill(); } g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); fill(await pic(name), x - r, y - r, r * 2, r * 2, 0.32, 0.4, 2.2); g.restore(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = on ? T.panel : T.edge; g.lineWidth = on ? 2 : 1.2; g.stroke(); if (label) text(label, x, y + r + 13, `${on ? 800 : 600} ${size}px ${UI}`, on ? T.accent : T.text, 'center'); };
const chip = (x, y, label, on, h = 30) => { const f = `${on ? 800 : 600} 13.5px ${UI}`, cw = wide(label, f) + 26; card(x, y, cw, h, h / 2, on ? T.accent : T.chip); text(label, x + cw / 2, y + h / 2, f, on ? T.onAccent : T.text, 'center'); return cw; };
const tThumb = async (name, x, y, w, h, label, on) => { const img = await pic(name); card(x - 3, y - 3, w + 6, h + 6, 9, on ? T.accent : T.chip); g.save(); round(x, y, w, h, 6); g.clip(); fill(img, x, y, w, h, 0.32, 0.4, 1.6); g.restore(); text(label, x + w / 2, y + h + 15, `${on ? 800 : 600} 12.5px ${UI}`, on ? T.accent : T.text, 'center'); };
const tPlay = (x, y, big) => { const w = big ? 208 : 178, h = big ? 54 : 46; card(x, y, w, h, h / 2, T.panel, { edge: T.edge, shadow: T.sh }); card(x + 4, y + 4, w / 2 - 6, h - 8, h / 2 - 4, T.accent); icon('play', x + 28, y + h / 2, 14, T.onAccent); text('Play', x + 44, y + h / 2, `800 15px ${UI}`, T.onAccent); icon('edit', x + w / 2 + 22, y + h / 2, 15, T.text, 2.4); text('Edit', x + w / 2 + 40, y + h / 2, `800 15px ${UI}`, T.text); };
const tAges = (w, h, phone, thin) => { const tx = phone ? 10 : 20, tw = w - tx * 2, bh = thin ? 34 : phone ? 54 : 46, ty = h - bh - (thin ? 12 : 16); tPanel(tx, ty, tw, bh, bh / 2); const ix = tx + 14, iw = tw - 28, ih = bh - 16; [['Ancient', -3400, -500], ['Classical', -500, 500], ['Medieval', 500, 1450], ['Early modern', 1450, 1800], ['Modern', 1800, 2026]].forEach(([n, a0, b0], k) => { const x0 = place(a0, ix, iw), x1 = place(b0, ix, iw); card(x0 + 1, ty + 8, x1 - x0 - 2, ih, ih / 2, T.ages[k]); if (wide(n, `700 12.5px ${UI}`) < x1 - x0 - 10) text(n, (x0 + x1) / 2, ty + 8 + ih / 2, `700 12.5px ${UI}`, T.ageText, 'center'); }); const q = place(1250, ix, iw); g.beginPath(); g.moveTo(q, ty + 9); g.lineTo(q - 7, ty - 6); g.lineTo(q + 7, ty - 6); g.closePath(); g.fillStyle = T.accent; g.fill(); g.fillRect(q - 1, ty + 6, 2, ih + 4); };
const tPlace = (x, y, pw, ph, phone) => { tPanel(x, y, pw, ph, 18); text(PLACE.name, x + 20, y + 30, '700 20px Georgia', T.text); text(PLACE.when, x + 20, y + 52, `600 13px ${UI}`, T.accent); g.fillStyle = T.edge; g.globalAlpha = 0.5; g.fillRect(x + 20, y + 66, pw - 40, 1); g.globalAlpha = 1; let yy = wrap(phone ? 'A patchwork of princes, bishops and free cities.' : PLACE.note, x + 20, y + 88, pw - 40, 20, `13.5px ${UI}`, T.mute) + 4; if (!phone) for (const [a1, b1] of PLACE.facts) { if (yy + 28 > y + ph) break; g.fillStyle = T.edge; g.globalAlpha = 0.25; g.fillRect(x + 20, yy - 8, pw - 40, 1); g.globalAlpha = 1; text(a1, x + 20, yy + 9, `13px ${UI}`, T.mute); text(b1, x + pw - 20, yy + 9, `700 13px ${UI}`, T.text, 'right'); yy += 32; } };
const tMini = async (x, y, name) => { tPanel(x, y, 224, 144, 14); g.save(); round(x + 7, y + 7, 210, 130, 8); g.clip(); fill(await pic(name), x + 7, y + 7, 210, 130); g.restore(); g.strokeStyle = T.accent; g.lineWidth = 2; g.strokeRect(x + 57, y + 28, 110, 74); };
/** Command's bar: modes as tabs either side of the year medallion. */
const tTop = (w, phone, on, title = true) => {
  const bh = phone ? 58 : 62, bar = g.createLinearGradient(0, 0, 0, bh); bar.addColorStop(0, T.topA); bar.addColorStop(1, T.topB); g.fillStyle = bar; g.fillRect(0, 0, w, bh); g.fillStyle = T.accent; g.fillRect(0, bh, w, 2);
  const spots = phone ? [36, 92, 148, 242, 298, 354] : [w / 2 - 388, w / 2 - 262, w / 2 - 136, w / 2 + 136, w / 2 + 262, w / 2 + 388];
  TOP.forEach(([n, i], k) => { const x = spots[k], sel = n === on, colour = sel ? T.topText : `${T.topText}b8`; if (sel) { round(x - (phone ? 27 : 58), 6, phone ? 54 : 116, bh - 12, 9); g.fillStyle = T.chip; g.fill(); g.fillStyle = T.accent; g.fillRect(x - (phone ? 20 : 44), bh - 5, phone ? 40 : 88, 3); }
    if (phone) { icon(i, x, 22, 18, colour, 2); text(n, x, 44, `${sel ? 700 : 600} 10.5px ${UI}`, colour, 'center'); } else { const f = `${sel ? 700 : 600} 15.5px ${UI}`, tw = wide(n, f); icon(i, x - tw / 2 - 5, bh / 2, 17, colour, 2); text(n, x + 12, bh / 2, f, colour, 'center'); } });
  if (!phone && title) { text('Unity of Being', 24, bh / 2, '700 21px Georgia', T.accent); icon('search', w - 74, bh / 2, 20, T.accent, 2.2); icon('help', w - 34, bh / 2, 19, T.accent, 2.2); }
  medallion(w / 2, phone ? 62 : 66, phone ? 30 : 48, phone);
};
const medallion = (mx, my, r, phone) => { for (const [k, c] of [[r + 5, T.topB], [r + 3, T.accent], [r - 1, T.edge], [r - 3, T.topA]]) { g.beginPath(); g.arc(mx, my, k, 0, TAU); g.fillStyle = c; g.fill(); } text('1250', mx, my - (phone ? 2 : 4), `700 ${phone ? 18 : 29}px Georgia`, T.topText, 'center'); text('CE', mx, my + (phone ? 14 : 20), `700 ${phone ? 9 : 12}px ${UI}`, T.accent, 'center'); };
const LENS_ICON = LENSES;

/** D, Ember: a rail of round lenses down the left; the lit one opens its styles beside it. */
SKIN['mix-ember'] = async (phone) => {
  T = THEMES.ember; const w = phone ? PW : W, h = phone ? PH : H, lens = 'Polities'; fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02); tTop(w, phone, 'Learn'); tAges(w, h, phone);
  if (!phone) {
    tPanel(18, 96, 88, 500, 44); for (const [i, l] of LENSES.entries()) await disc(l, 62, 142 + i * 80, 26, l === lens, l);
    const fx = 118; tPanel(fx, 100, 372, 134, 18); g.beginPath(); g.moveTo(fx, 126); g.lineTo(fx - 11, 142); g.lineTo(fx, 158); g.fillStyle = T.panel; g.fill(); text(`Style of ${lens}`, fx + 20, 122, `700 13px ${UI}`, T.mute);
    for (const [i, [n, p]] of STYLES2[lens].entries()) await tThumb(p, fx + 20 + i * 114, 138, 100, 62, n, i === 0);
    tPlay(W - 202, 98); tPlace(W - 352, 160, 332, 352); await tMini(W - 244, H - 226, 'polities-b');
  } else {
    tPanel(8, 98, PW - 16, 80, 38); for (const [i, l] of LENSES.entries()) await disc(l, 8 + ((PW - 16) / 12) * (2 * i + 1), 128, 20, l === lens, l, 9.5);
    tPanel(8, 188, PW - 16, 46, 23); text('Style', 24, 211, `700 12px ${UI}`, T.mute); let x = 68; for (const [i, [n]] of STYLES2[lens].entries()) x += chip(x, 196, n, i === 0) + 8;
    tPlay(PW - 190, PH - 300); tPlace(8, PH - 242, PW - 16, 160, true);
  }
};

/** E, Parchment: warm paper and one terracotta; a single dock pill holds the lenses and the style chips. */
SKIN['mix-parchment'] = async (phone) => {
  T = THEMES.parchment; const w = phone ? PW : W, h = phone ? PH : H, lens = 'Societies'; fill(await pic('societies-c'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02); tTop(w, phone, 'Learn'); tAges(w, h, phone);
  if (!phone) {
    tPanel(20, 98, 300, 48, 24); icon('search', 46, 122, 19, T.mute, 2.4); text('Find a place or people', 68, 122, `600 14.5px ${UI}`, T.mute);
    tPlace(20, 162, 300, 340); tPlay(W - 200, 98);
    const px = 270, py = H - 168, pw = W - 540; tPanel(px, py, pw, 86, 43);
    const step = 78; for (const [i, l] of LENSES.entries()) await disc(l, px + 56 + i * step, py + 33, 26, l === lens, l);
    const dx = px + 56 + 5 * step + 52; g.fillStyle = T.edge; g.globalAlpha = 0.5; g.fillRect(dx, py + 18, 1.5, 50); g.globalAlpha = 1; text('Style', dx + 22, py + 43, `700 12.5px ${UI}`, T.mute); let x = dx + 66; for (const [i, [n]] of STYLES2[lens].entries()) x += chip(x, py + 28, n, i === 0, 32) + 8;
  } else {
    tPanel(8, 98, 196, 44, 22); icon('search', 30, 120, 18, T.mute, 2.4); text('Find', 50, 120, `700 14px ${UI}`, T.mute); tPlay(PW - 190, 97);
    tPanel(8, 152, PW - 16, 54, 27); text(PLACE.name, 24, 172, '700 15px Georgia', T.text); text(PLACE.when, 24, 192, `600 11.5px ${UI}`, T.accent);
    tPanel(8, PH - 252, PW - 16, 82, 41); for (const [i, l] of LENSES.entries()) await disc(l, 8 + ((PW - 16) / 12) * (2 * i + 1), PH - 224, 20, l === lens, l, 9.5);
    tPanel(8, PH - 160, PW - 16, 46, 23); text('Style', 24, PH - 137, `700 12px ${UI}`, T.mute); let x = 68; for (const [i, [n]] of STYLES2[lens].entries()) x += chip(x, PH - 152, n, i === 0) + 8;
  }
};

/** F, Moss: one slim ribbon (modes left, year, lenses right), a style tab under it, the place on a sheet at the bottom. */
SKIN['mix-moss'] = async (phone) => {
  T = THEMES.moss; const w = phone ? PW : W, h = phone ? PH : H, lens = 'Peoples'; fill(await pic('peoples-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02); tAges(w, h, phone);
  if (!phone) {
    const bar = g.createLinearGradient(0, 0, 0, 62); bar.addColorStop(0, T.topA); bar.addColorStop(1, T.topB); g.fillStyle = bar; g.fillRect(0, 0, W, 62); g.fillStyle = T.accent; g.fillRect(0, 62, W, 2);
    let x = 18; for (const [n, i] of TOP) { const f = `${n === 'Learn' ? 700 : 600} 14.5px ${UI}`, tw = wide(n, f) + 40; if (n === 'Learn') { card(x, 10, tw, 42, 12, T.chip); g.fillStyle = T.accent; g.fillRect(x + 12, 49, tw - 24, 3); } icon(i, x + 16, 31, 16, n === 'Learn' ? T.topText : `${T.topText}b0`, 2); text(n, x + 28 + (tw - 40) / 2 + 2, 31, f, n === 'Learn' ? T.topText : `${T.topText}b0`, 'center'); x += tw + 2; }
    medallion(W / 2, 66, 48, false);
    let lx = W / 2 + 84; for (const l of LENSES) { const on = l === lens, f = `${on ? 800 : 600} 14px ${UI}`, tw = wide(l, f) + 26; if (on) card(lx, 14, tw, 34, 17, T.accent); text(l, lx + tw / 2, 31, f, on ? T.onAccent : `${T.topText}c8`, 'center'); lx += tw + 4; }
    let sx = W - 20; const row = STYLES2[lens]; const sw = 76 + row.reduce((a, [n]) => a + wide(n, `600 13.5px ${UI}`) + 34, 0); tPanel(W - sw - 20, 78, sw, 44, 22); text('Style', W - sw - 2, 100, `700 12.5px ${UI}`, T.mute); let cx = W - sw + 44; for (const [i, [n]] of row.entries()) cx += chip(cx, 85, n, i === 0, 30) + 8; void sx;
    tPanel(20, H - 258, 560, 178, 20); text(PLACE.name, 42, H - 226, '700 21px Georgia', T.text); text(PLACE.when, 42, H - 202, `600 13px ${UI}`, T.accent); wrap(PLACE.note, 42, H - 170, 250, 20, `13px ${UI}`, T.mute);
    PLACE.facts.forEach(([a1, b1], k) => { const fy = H - 228 + k * 34; g.fillStyle = T.edge; g.globalAlpha = 0.3; g.fillRect(320, fy - 12, 240, 1); g.globalAlpha = 1; text(a1, 320, fy + 5, `13px ${UI}`, T.mute); text(b1, 560, fy + 5, `700 13px ${UI}`, T.text, 'right'); });
    tPlay(W - 232, H - 140, true);
  } else {
    tTop(PW, true, 'Learn');
    tPanel(8, 98, PW - 16, 44, 22); let x = 22; for (const l of LENSES.slice(0, 4)) { const on = l === lens, f = `${on ? 800 : 600} 13px ${UI}`, tw = wide(l, f) + 22; if (on) card(x, 105, tw, 30, 15, T.accent); text(l, x + tw / 2, 120, f, on ? T.onAccent : T.text, 'center'); x += tw + 4; } text('›', PW - 24, 119, `800 20px ${UI}`, T.accent, 'center');
    tPanel(8, 150, 250, 42, 21); text('Style', 22, 171, `700 12px ${UI}`, T.mute); let cx = 62; for (const [i, [n]] of STYLES2[lens].entries()) cx += chip(cx, 156, n, i === 0, 30) + 6;
    tPlay(PW - 190, PH - 300); tPlace(8, PH - 242, PW - 16, 160, true);
  }
};

/** G, Graphite: glass panels. Modes in a dock down the left, a lens bar across the top with its styles under it. */
SKIN['mix-graphite'] = async (phone) => {
  T = THEMES.graphite; const w = phone ? PW : W, h = phone ? PH : H, lens = 'Polities'; fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  const year = (x, y) => { tPanel(x, y, 156, 56, 28); text('1250', x + 22, y + 28, '700 28px Georgia', T.text); text('CE', x + 100, y + 31, `700 13px ${UI}`, T.accent); };
  const lensBar = (x, y, bw, small) => { tPanel(x, y, bw, small ? 44 : 50, small ? 22 : 25); let lx = x + 8; const gap = small ? 3 : 4; for (const l of LENSES.slice(0, small ? 4 : 6)) { const on = l === lens, f = `${on ? 800 : 600} ${small ? 12.5 : 14}px ${UI}`, tw = wide(l, f) + (small ? 18 : 28); if (on) card(lx, y + 6, tw, small ? 32 : 38, small ? 16 : 19, T.accent); text(l, lx + tw / 2, y + (small ? 22 : 25), f, on ? T.onAccent : T.text, 'center'); lx += tw + gap; } };
  if (!phone) {
    year(16, 16); lensBar((W - 700) / 2, 16, 700, false);
    const row = STYLES2[lens], sw = 84 + row.reduce((a, [n]) => a + wide(n, `600 13.5px ${UI}`) + 34, 0); tPanel((W - sw) / 2, 76, sw, 42, 21); text('Style', (W - sw) / 2 + 20, 97, `700 12.5px ${UI}`, T.mute); let cx = (W - sw) / 2 + 64; for (const [i, [n]] of row.entries()) cx += chip(cx, 82, n, i === 0, 30) + 6;
    tPlay(W - 202, 16); icon('search', W - 232, 44, 20, T.mute, 2.2);
    tPanel(16, 96, 92, 6 * 66 + 18, 30); TOP.forEach(([n, i], k) => { const y = 112 + k * 66, on = n === 'Learn'; if (on) card(24, y - 6, 76, 58, 16, T.chip); if (on) { g.fillStyle = T.accent; g.fillRect(16, y + 6, 4, 30); } icon(i, 62, y + 12, 22, on ? T.accent : T.mute, 2); text(n, 62, y + 38, `${on ? 800 : 600} 11.5px ${UI}`, on ? T.text : T.mute, 'center'); });
    tPlace(W - 346, 96, 330, 346); await tMini(W - 244, H - 170 - 44, 'polities-b'); tAges(W, H, false, true);
  } else {
    year(8, 12); tPanel(PW - 134, 12, 126, 56, 28); icon('search', PW - 100, 40, 18, T.mute, 2.2); icon('help', PW - 52, 40, 18, T.mute, 2.2);
    lensBar(8, 76, PW - 16, true); tPanel(8, 128, 250, 42, 21); text('Style', 22, 149, `700 12px ${UI}`, T.mute); let cx = 62; for (const [i, [n]] of STYLES2[lens].entries()) cx += chip(cx, 134, n, i === 0, 30) + 6;
    tPlay(PW - 190, PH - 340); tPlace(8, PH - 282, PW - 16, 150, true);
    tPanel(8, PH - 124, PW - 16, 62, 31); TOP.forEach(([n, i], k) => { const x = 8 + ((PW - 16) / 12) * (2 * k + 1), on = n === 'Learn'; if (on) card(x - 25, PH - 118, 50, 50, 14, T.chip); icon(i, x, PH - 102, 18, on ? T.accent : T.mute, 2); text(n, x, PH - 78, `${on ? 800 : 600} 9.5px ${UI}`, on ? T.text : T.mute, 'center'); });
    tAges(PW, PH, true, true);
  }
};
// ---- Merged pick (owner, 24 Dec 2026): Command's colours; Graphite's floating pill top bar (modes either side of the centre
// circle, which now counts the changes made instead of the year); Ember's rail of round lenses on the left; the site's own
// bottom bar (play, speed, go to year, steps, the era scrubber, the year); every other element in Graphite's rounded glass shapes.
THEMES.final = { panel: 'rgba(18,36,49,.9)', edge: 'rgba(226,194,116,.42)', text: '#f6ecd2', mute: '#a9bac2', accent: '#e2c274', onAccent: '#122431', chip: 'rgba(226,194,116,.16)', topA: '#1d3a4d', topB: '#122431', topText: '#f6ecd2', sh: 'rgba(0,0,0,.55)', ages: ['#8a5a34', '#8f3b3b', '#3f6a4a', '#37598a', '#6a4a86'], ageText: 'rgba(255,247,223,.92)' };
/** The circle at the top centre: how many changes the owner has made this session. */
const changesCircle = (mx, my, r, n, phone) => { for (const [k, c] of [[r + 5, '#0c1922'], [r + 3, T.accent], [r - 1, '#7a5f28'], [r - 3, T.topA]]) { g.beginPath(); g.arc(mx, my, k, 0, TAU); g.fillStyle = c; g.fill(); } text(String(n), mx, my - (phone ? 3 : 6), `700 ${phone ? 22 : 32}px Georgia`, T.topText, 'center'); text('CHANGES', mx, my + (phone ? 14 : 20), `700 ${phone ? 7.5 : 10}px ${UI}`, T.accent, 'center', 1); };
const glassPill = (x, y, pw, ph) => card(x, y, pw, ph, ph / 2, T.panel, { edge: T.edge, shadow: T.sh });
SKIN['mix-final'] = async (phone) => {
  T = THEMES.final; const w = phone ? PW : W, h = phone ? PH : H, lens = 'Polities', fh = phone ? 108 : 116; fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  const MODE = (n, i, x, on) => { if (phone) { if (on) card(x - 24, 9, 48, 44, 14, T.accent); icon(i, x, 24, 17, on ? T.onAccent : T.text, 2); text(n, x, 43, `${on ? 800 : 600} 9.5px ${UI}`, on ? T.onAccent : T.mute, 'center'); } else { const f = `${on ? 800 : 600} 14.5px ${UI}`, tw = wide(n, f), bw = tw + 52; if (on) card(x - bw / 2, 17, bw, 40, 20, T.accent); icon(i, x - tw / 2 - 6, 37, 16, on ? T.onAccent : T.text, 2); text(n, x + 12, 37, f, on ? T.onAccent : T.text, 'center'); } };
  if (!phone) {
    glassPill(16, 12, 214, 50); text('Unity of Being', 123, 37, '700 20px Georgia', T.accent, 'center');
    glassPill(w / 2 - 470, 12, 940, 50); TOP.forEach(([n, i], k) => MODE(n, i, [w / 2 - 388, w / 2 - 262, w / 2 - 136, w / 2 + 136, w / 2 + 262, w / 2 + 388][k], n === 'Learn'));
    tPlay(w - 224, 14);
    changesCircle(w / 2, 46, 44, 7, false);
    // lens rail
    glassPill(18, 108, 88, 498); for (const [i, l] of LENSES.entries()) await disc(l, 62, 150 + i * 76, 25, l === lens, l);
    const fx = 118; card(fx, 112, 372, 134, 20, T.panel, { edge: T.edge, shadow: T.sh }); g.beginPath(); g.moveTo(fx, 134); g.lineTo(fx - 11, 150); g.lineTo(fx, 166); g.fillStyle = T.panel; g.fill(); text(`Style of ${lens}`, fx + 20, 134, `700 13px ${UI}`, T.mute);
    for (const [i, [n, p]] of STYLES2[lens].entries()) await tThumb(p, fx + 20 + i * 114, 148, 100, 62, n, i === 0);
    tPlace(w - 352, 112, 332, 340); await tMini(w - 244, h - fh - 160, 'polities-b');
  } else {
    glassPill(6, 8, w - 12, 52); TOP.forEach(([n, i], k) => MODE(n, i, [36, 92, 148, 242, 298, 354][k], n === 'Learn'));
    changesCircle(w / 2, 62, 30, 7, true);
    glassPill(6, 96, 64, 6 * 60 + 14); for (const [i, l] of LENSES.entries()) await disc(l, 38, 124 + i * 60, 19, l === lens, l, 9);
    const fx = 78; card(fx, 98, 178, 96, 18, T.panel, { edge: T.edge, shadow: T.sh }); g.beginPath(); g.moveTo(fx, 114); g.lineTo(fx - 9, 124); g.lineTo(fx, 134); g.fillStyle = T.panel; g.fill();
    for (const [i, [n, p]] of STYLES2[lens].entries()) await tThumb(p, fx + 12 + i * 56, 106, 48, 40, n, i === 0);
    tPlay(w - 190, h - fh - 220); tPlace(8, h - fh - 160, w - 16, 150, true);
  }
  realBar(w, h, phone);
};
// ---- The site's footer exactly (src/timeline-bar.ts and .css), drawn from its own era list, and three looks for layout H
// that drop the pill-and-glow habits (owner, 24 Dec 2026: "make it look less vibe coded like fonts, elements").
const HIST = JSON.parse(readFileSync(join(root, 'src/data/history-eras.json'), 'utf8')).eras;
const realBar = (w, h, phone) => {
  const fh = phone ? 108 : 116, fy = h - fh, px = phone ? 10 : 20, LINE = '#34414d', BR = '#d2ad64', LT = '#f0dca8', TXT = '#e8e2d2', MUTE = '#a7b0b8', SYS = UI, GEO = 'Georgia';
  g.save(); g.shadowColor = 'transparent';
  const bg = g.createLinearGradient(0, fy, 0, h); bg.addColorStop(0, 'rgba(22,29,36,.98)'); bg.addColorStop(1, 'rgba(16,22,28,.99)'); g.fillStyle = bg; g.fillRect(0, fy, w, fh); g.fillStyle = LINE; g.fillRect(0, fy, w, 1);
  // dock: play, two steps, the year and its era, two steps
  const cy = fy + (phone ? 25 : 27), mid = w / 2, yw = phone ? 100 : 232, bw = phone ? 28 : 38, bh = phone ? 30 : 34, bg2 = phone ? 3 : 5, gap = phone ? 4 : 8, gw = bw * 2 + bg2;
  g.beginPath(); g.arc(px + 20, cy, 20, 0, TAU); g.fillStyle = BR; g.fill(); g.strokeStyle = 'rgba(210,173,100,.55)'; g.lineWidth = 1; g.stroke(); icon('play', px + 21, cy, 12, '#1a130a');
  const stepAt = (x, s) => { card(x, cy - bh / 2, bw, bh, 8, '#1b252e', { edge: LINE }); text(s, x + bw / 2, cy - 1, `600 ${phone ? 15 : 18}px ${SYS}`, '#cfd6dc', 'center'); };
  const left = mid - yw / 2 - gap - gw, right = mid + yw / 2 + gap; stepAt(left, '«'); stepAt(left + bw + bg2, '‹'); stepAt(right, '›'); stepAt(right + bw + bg2, '»');
  text('1250 CE', mid, fy + (phone ? 19 : 20), `600 ${phone ? 21 : 26}px ${GEO}`, LT, 'center'); text('High Middle Ages', mid, fy + (phone ? 37 : 40), `600 ${phone ? 9.5 : 11.5}px ${SYS}`, BR, 'center', 0.3);
  // overview: every era to scale, the 500-year window and the year
  const oy = fy + (phone ? 50 : 53), ox = px + 32, ow = w - px - ox, MIN = -3400, MAX = 2026, span = MAX - MIN;
  g.save(); g.translate(px + 11, oy + 7); g.fillStyle = BR; g.beginPath(); g.moveTo(11, -10); g.lineTo(-11, 0); g.lineTo(11, 10); g.closePath(); g.globalAlpha = 0.55; g.fill(); g.restore();
  const eras = HIST.filter((e) => e.end >= MIN && e.start <= MAX); const parts = []; let cur = MIN; eras.forEach((e, i) => { const s = Math.max(MIN, e.start), t = Math.min(MAX, e.end); if (s > cur) parts.push([s - cur, '#222b33']); parts.push([t - s + 1, `hsl(${(i * 47 + 20) % 360}, 26%, 33%)`]); cur = t + 1; });
  const total = parts.reduce((a, p) => a + p[0], 0); g.save(); round(ox, oy + 2, ow, 10, 4); g.clip(); let x = ox; for (const [n, c] of parts) { g.fillStyle = c; g.fillRect(x, oy + 2, (n / total) * ow + 0.5, 10); x += (n / total) * ow; } g.restore(); round(ox, oy + 2, ow, 10, 4); g.strokeStyle = '#10161c'; g.lineWidth = 1; g.stroke();
  const w0 = 1000, win = 500; round(ox + ((w0 - MIN) / span) * ow, oy - 2, (win / span) * ow, 18, 4); g.strokeStyle = LT; g.lineWidth = 1.5; g.stroke();
  card(ox + ((1250 - MIN) / span) * ow - 5, oy - 2, 10, 18, 3, BR, { edge: '#1a130a', wide: 2 });
  // zoom strip: 500 years, a tick every 10, a label every 100
  const zy = fy + (phone ? 71 : 72), zh = phone ? 30 : 32, zx = px, zw = w - px * 2; card(zx, zy, zw, zh, 6, '#18212a', { edge: LINE });
  for (let y = w0; y <= w0 + win; y += 10) { const tx = zx + ((y - w0) / win) * zw, big = y % 100 === 0; g.fillStyle = big ? '#7a8893' : '#4d5b66'; g.fillRect(tx - 0.5, zy + zh - (big ? 10 : 5), 1, big ? 10 : 5); if (big && y > w0 && (y - w0) / win < 0.96 && !(phone && y % 200)) text(`${y} CE`, tx, zy + 11, `11px ${SYS}`, MUTE, 'center'); }
  const k = zx + zw / 2; g.fillStyle = LT; g.fillRect(k - 1.5, zy, 3, zh); g.beginPath(); g.roundRect(k - 6.5, zy, 13, 9, [0, 0, 7, 7]); g.fill();
  g.restore();
};

const C = { navy: '#10212d', navy2: '#172d3c', gold: '#d9b86c', goldDim: 'rgba(217,184,108,.42)', cream: '#f1e8d2', mute: '#a3b1b6', paper: '#efe6d0', ink: '#1c2a33' };
const box = (x, y, w, h, r, fillc, edge, lw = 1) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fillc; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } g.restore(); };
const rule = (x, y, w, c = C.goldDim, t = 1) => { g.fillStyle = c; g.fillRect(x, y, w, t); };
const shot = async (name, x, y, w, h, r = 0, zoom = 1.6) => { g.save(); round(x, y, w, h, r); g.clip(); fill(await pic(name), x, y, w, h, 0.32, 0.4, zoom); g.restore(); };
const STYLE_ROW = STYLES2.Polities;
/** Each look says its fonts, corner and how a panel is framed; the layout is the same as H. */
const LOOKS = {
  engraved: { head: '"Palatino Linotype"', body: '"Palatino Linotype"', r: 2, panel: (x, y, w, h) => { box(x, y, w, h, 2, C.navy, C.gold, 1); box(x + 4, y + 4, w - 8, h - 8, 0, 'rgba(0,0,0,0)', C.goldDim, 1); }, caps: true, lens: 'plates', icons: false },
  instrument: { head: '"Bahnschrift"', body: '"Bahnschrift"', r: 3, panel: (x, y, w, h) => box(x, y, w, h, 3, '#0f1d27', '#31485a', 1), caps: true, lens: 'rows', icons: false },
  editorial: { head: '"Sitka", "Sitka Text", Cambria', body: 'Corbel', r: 0, panel: (x, y, w, h) => { box(x, y, w, h, 0, C.paper); rule(x, y, w, C.gold, 3); }, caps: false, lens: 'index', icons: false, paper: true },
};
const refined = (key) => async (phone) => {
  const L = LOOKS[key], w = phone ? PW : W, h = phone ? PH : H, fh = phone ? 108 : 116, paper = !!L.paper, ink = paper ? C.ink : C.cream, soft = paper ? '#66737a' : C.mute, mark = paper ? '#8a6a22' : C.gold;
  const F = (size, weight = 400, head = false) => `${weight} ${size}px ${head ? L.head : L.body}`;
  const say = (s, x, y, size, colour, align = 'left', weight = 400, caps = false, head = false, space) => text(caps ? s.toUpperCase() : s, x, y, F(size, weight, head), colour, align, space ?? (caps ? 1.2 : 0));
  fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  // top bar: title, modes split round the circle, play and edit
  const th = phone ? 52 : 56, barC = paper ? C.paper : key === 'instrument' ? '#0f1d27' : C.navy;
  box(0, 0, w, th, 0, barC); rule(0, th, w, paper ? C.ink : C.gold, key === 'instrument' ? 1 : 2); if (key === 'engraved') rule(0, th - 4, w, C.goldDim);
  if (!phone) {
    say(paper ? 'Unity of Being' : 'Unity of Being', 24, 29, paper ? 25 : 22, paper ? C.ink : C.gold, 'left', 700, key === 'engraved', true, key === 'engraved' ? 2 : 0);
    const spots = [w / 2 - 364, w / 2 - 250, w / 2 - 136, w / 2 + 136, w / 2 + 250, w / 2 + 364];
    TOP.forEach(([n], i) => { const on = !i, x = spots[i]; if (on && key === 'instrument') box(x - 50, 8, 100, 40, 3, C.gold); say(n, x, 29, key === 'instrument' ? 14 : 16.5, on ? (key === 'instrument' ? C.navy : ink) : soft, 'center', on ? 700 : 400, L.caps); if (on && key !== 'instrument') rule(x - 30, th - (key === 'engraved' ? 10 : 6), 60, mark, 2); });
    const ex = w - 190; if (key === 'instrument') { box(ex, 12, 84, 32, 3, C.gold); box(ex + 85, 12, 84, 32, 3, 'rgba(0,0,0,0)', '#31485a'); } else { box(ex, 11, 170, 34, L.r, 'rgba(0,0,0,0)', paper ? C.ink : C.gold); rule(ex + 85, 11, 1, paper ? C.ink : C.gold, 34); }
    say('Play', ex + 42, 29, 15, key === 'instrument' ? C.navy : ink, 'center', 700, L.caps); say('Edit', ex + 127, 29, 15, ink, 'center', 400, L.caps);
  } else {
    TOP.forEach(([n], i) => { const x = [34, 90, 148, 242, 298, 356][i]; say(n, x, 27, 10.5, !i ? ink : soft, 'center', !i ? 700 : 400, L.caps, false, 0); if (!i) rule(x - 18, th - 7, 36, mark, 2); });
  }
  // the circle: changes made
  const cx = w / 2, cy = phone ? 56 : 52, cr = phone ? 30 : 42, ring = (r, c) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = c; g.fill(); };
  ring(cr + 3, paper ? C.ink : C.gold); ring(cr + 1, paper ? C.paper : C.navy2); if (key === 'engraved') { ring(cr - 4, C.goldDim); ring(cr - 5, C.navy2); for (let a = 0; a < 60; a++) { const t = (a / 60) * TAU; g.strokeStyle = C.goldDim; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(t) * (cr - 3), cy + Math.sin(t) * (cr - 3)); g.lineTo(cx + Math.cos(t) * cr, cy + Math.sin(t) * cr); g.stroke(); } }
  say('7', cx, cy - (phone ? 3 : 6), phone ? 23 : 32, ink, 'center', 700, false, true); say('changes', cx, cy + (phone ? 14 : 19), phone ? 8 : 10, mark, 'center', 700, true);
  // left: lenses
  if (!phone) {
    if (L.lens === 'plates') { L.panel(16, 108, 128, 510); for (const [i, l] of LENSES.entries()) { const y = 120 + i * 82, on = !i; await shot(STYLES2[l][0][1], 28, y, 104, 52, 0, 2); box(28, y, 104, 52, 0, 'rgba(0,0,0,0)', on ? C.gold : C.goldDim, on ? 2.5 : 1); say(l, 80, y + 66, 13, on ? C.gold : C.cream, 'center', on ? 700 : 400, true, false, 0.8); } }
    if (L.lens === 'rows') { L.panel(16, 72, 196, 6 * 46 + 36); say('Lens', 30, 90, 11.5, soft, 'left', 700, true); for (const [i, l] of LENSES.entries()) { const y = 104 + i * 46, on = !i; if (on) { box(20, y, 188, 44, 2, '#1d3342'); box(20, y, 3, 44, 0, C.gold); } await shot(STYLES2[l][0][1], 32, y + 8, 40, 28, 1, 2.2); say(l, 84, y + 23, 15, on ? C.cream : C.mute, 'left', on ? 700 : 400); say(String(i + 1), 196, y + 23, 11, '#647885', 'right'); if (i) rule(30, y - 1, 168, '#22394a'); } }
    if (L.lens === 'index') { L.panel(0, 58, 208, 6 * 44 + 22); for (const [i, l] of LENSES.entries()) { const y = 74 + i * 44, on = !i; if (on) box(0, y, 208, 42, 0, C.ink); await shot(STYLES2[l][0][1], 20, y + 9, 24, 24, 12, 2.4); say(l, 58, y + 22, 18, on ? C.cream : C.ink, 'left', on ? 700 : 400, false, true); if (!on && i > 1) rule(20, y - 1, 168, 'rgba(28,42,51,.18)'); } }
    // styles of the lit lens
    const sx = L.lens === 'plates' ? 154 : L.lens === 'rows' ? 222 : 0, sy = L.lens === 'plates' ? 108 : L.lens === 'rows' ? 72 : 58 + 6 * 44 + 34;
    if (L.lens !== 'index') { L.panel(sx, sy, 352, 122); say(`Style of polities`, sx + 16, sy + 19, 12, mark, 'left', 700, true); for (const [i, [n, p]] of STYLE_ROW.entries()) { const x = sx + 16 + i * 110; await shot(p, x, sy + 34, 100, 58, L.r ? 2 : 0); box(x, sy + 34, 100, 58, L.r ? 2 : 0, 'rgba(0,0,0,0)', !i ? mark : paper ? 'rgba(28,42,51,.3)' : '#31485a', !i ? 2 : 1); say(n, x + 50, sy + 106, 13, !i ? ink : soft, 'center', !i ? 700 : 400, L.caps, false, L.caps ? 0.6 : 0); } }
    else { L.panel(0, sy, 208, 112); say('Drawn as', 20, sy + 22, 14, mark, 'left', 700, false, true); for (const [i, [n]] of STYLE_ROW.entries()) { const y = sy + 46 + i * 22; g.beginPath(); g.arc(26, y, 5, 0, TAU); g.strokeStyle = C.ink; g.lineWidth = 1.2; g.stroke(); if (!i) { g.beginPath(); g.arc(26, y, 2.6, 0, TAU); g.fillStyle = C.ink; g.fill(); } say(n, 42, y + 1, 15, C.ink, 'left', !i ? 700 : 400); } }
    // place
    const pw = 320, plx = paper ? w - pw : w - pw - 20, ply = paper ? 58 : 108, ph = paper ? h - fh - 58 : 330; L.panel(plx, ply, pw, ph);
    say(PLACE.name, plx + 22, ply + 34, paper ? 25 : 20, ink, 'left', 700, key === 'engraved', true, key === 'engraved' ? 0.5 : 0); say(PLACE.when, plx + 22, ply + 58, 14, mark, 'left', 700); rule(plx + 22, ply + 74, pw - 44, paper ? C.ink : C.goldDim);
    let yy = wrap(PLACE.note, plx + 22, ply + 96, pw - 44, 20, F(14.5), paper ? '#33434d' : '#c9d3d6') + 8;
    for (const [a, b] of PLACE.facts) { rule(plx + 22, yy - 8, pw - 44, paper ? 'rgba(28,42,51,.22)' : '#26404f'); say(a, plx + 22, yy + 9, 13.5, soft); say(b, plx + pw - 22, yy + 9, 14, ink, 'right', 700); yy += 32; }
    if (!paper) { L.panel(w - 244, h - fh - 156, 224, 144); await shot('polities-b', w - 237, h - fh - 149, 210, 130, 0, 1); box(w - 187, h - fh - 128, 110, 74, 0, 'rgba(0,0,0,0)', C.cream, 1.4); }
  } else {
    L.panel(0, h - fh - 196, w, 196); const base = h - fh - 196;
    LENSES.forEach((l, i) => { const x = 8 + i * 63; say(l, x + 24, base + 66, L.caps ? 8 : 9.5, !i ? ink : soft, 'center', !i ? 700 : 400, L.caps, false, 0); });
    for (const [i, l] of LENSES.entries()) { const x = 12 + i * 63; await shot(STYLES2[l][0][1], x, base + 14, 48, 38, L.r ? 2 : 0, 2.2); box(x, base + 14, 48, 38, L.r ? 2 : 0, 'rgba(0,0,0,0)', !i ? mark : 'rgba(120,130,135,.4)', !i ? 2 : 1); }
    rule(16, base + 82, w - 32, paper ? 'rgba(28,42,51,.3)' : C.goldDim);
    STYLE_ROW.forEach(([n], i) => { const x = 24 + i * 86; say(n, x, base + 100, 13, !i ? ink : soft, 'left', !i ? 700 : 400, L.caps, false, 0.4); if (!i) rule(x, base + 111, wide(L.caps ? n.toUpperCase() : n, F(13, 700)), mark, 2); });
    say('Play', w - 76, base + 100, 14, ink, 'center', 700, L.caps); say('Edit', w - 30, base + 100, 14, soft, 'center', 400, L.caps);
    rule(16, base + 122, w - 32, paper ? 'rgba(28,42,51,.3)' : C.goldDim);
    say(PLACE.name, 20, base + 146, 18, ink, 'left', 700, key === 'engraved', true, 0); say(PLACE.when, 20, base + 170, 13, mark, 'left', 700);
  }
  realBar(w, h, phone);
};
SKIN['mix-engraved'] = refined('engraved');
SKIN['mix-instrument'] = refined('instrument');
SKIN['mix-editorial'] = refined('editorial');
// ---- Fifth round (owner, 24 Dec 2026: "a few more anti vibe code mockups"): the same layout and footer, Biomes in place of Text and
// one Edit button, since Play is gone. Each look is one idea carried through: a type specimen, a map drawer, a departures board.
const NEXT = [['Learn'], ['Tiles'], ['Painted'], ['Street'], ['Strategy'], ['Biomes']];
const FACTS = [['Governed as', 'Feudal monarchy'], ['Faith', 'Latin Christendom'], ['Capital', 'None fixed'], ['Ruler', 'Disputed, 1250']];
/** Darkens the map towards an edge, so that type can stand on it without a box. */
const dusk = (x, y, w, h, x1, y1, x2, y2, c, o) => { const s = g.createLinearGradient(x1, y1, x2, y2), [r, q, b] = c; s.addColorStop(0, `rgba(${r},${q},${b},${o})`); s.addColorStop(0.55, `rgba(${r},${q},${b},${o * 0.72})`); s.addColorStop(1, `rgba(${r},${q},${b},0)`); g.fillStyle = s; g.fillRect(x, y, w, h); };
const dial = (cx, cy, r, draw) => { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); draw(); g.restore(); };
// L. Bare: no boxes at all. Type in three sizes, hairlines, and the map running to every edge.
SKIN['mix-bare'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, fh = phone ? 108 : 116, SER = '"Sitka", "Sitka Text", Cambria', INK = '#f5eedb', DIM = 'rgba(245,238,219,.66)', HOT = '#f0b45a', D = [14, 17, 18];
  fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  dusk(0, 0, w, phone ? 130 : 150, 0, 0, 0, phone ? 130 : 150, D, 0.94); if (!phone) { dusk(0, 0, 420, h, 0, 0, 420, 0, D, 0.92); dusk(w - 520, 0, 520, h, w, 0, w - 520, 0, D, 0.95); } else dusk(0, h - fh - 330, w, 330, 0, h - fh, 0, h - fh - 330, D, 0.98);
  const cx = w / 2, cy = phone ? 66 : 54, r = phone ? 27 : 38;
  if (!phone) { text('Unity of Being', 32, 40, `700 27px ${SER}`, INK); NEXT.forEach(([n], i) => { const x = cx + [-330, -226, -118, 118, 226, 330][i]; text(n, x, 40, `${i ? 400 : 700} 17px ${SER}`, i ? DIM : INK, 'center'); if (!i) rule(x - 20, 56, 40, HOT, 2); }); text('Edit this world', w - 32, 40, `400 17px ${SER}`, INK, 'right'); rule(w - 32 - wide('Edit this world', `400 17px ${SER}`), 54, wide('Edit this world', `400 17px ${SER}`), DIM); }
  else NEXT.forEach(([n], i) => { const x = [32, 88, 146, 240, 298, 354][i]; text(n, x, 24, `${i ? 400 : 700} 12px ${SER}`, i ? DIM : INK, 'center'); if (!i) rule(x - 15, 35, 30, HOT, 2); });
  dial(cx, cy, r, () => { g.fillStyle = `rgba(${D},.9)`; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }); text('7', cx, cy - 4, `700 ${phone ? 22 : 31}px ${SER}`, INK, 'center'); text('changes', cx, cy + (phone ? 13 : 19), `400 ${phone ? 9.5 : 12}px ${SER}`, HOT, 'center');
  if (!phone) {
    LENSES.forEach((l, i) => { const y = 150 + i * 50; text(l, 32, y, `${i ? 400 : 700} ${i ? 24 : 34}px ${SER}`, i ? DIM : INK); if (!i) rule(0, y, 22, HOT, 3); });
    text('drawn as', 32, 470, `400 14px ${SER}`, HOT); STYLE_ROW.forEach(([n], i) => { text(n, 32, 498 + i * 27, `${i ? 400 : 700} 18px ${SER}`, i ? DIM : INK); });
    const px = w - 332; text('Holy Roman', px, 148, `700 39px ${SER}`, INK); text('Empire', px, 190, `700 39px ${SER}`, INK); text(PLACE.when, px, 226, `400 18px ${SER}`, HOT); let y = wrap(PLACE.note, px, 266, 296, 25, `400 17px ${SER}`, 'rgba(245,238,219,.9)') + 14; for (const [a, b] of FACTS) { rule(px, y - 14, 300, 'rgba(245,238,219,.25)'); text(a, px, y + 4, `400 15px ${SER}`, DIM); text(b, px + 300, y + 4, `700 15px ${SER}`, INK, 'right'); y += 36; }
  } else {
    const b = h - fh; let x = 18; for (const [i, l] of LENSES.entries()) { const f = `${i ? 400 : 700} 18px ${SER}`; if (x > PW - 20) break; text(l, x, b - 34, f, i ? DIM : INK); if (!i) rule(x, b - 18, wide(l, f), HOT, 2); x += wide(l, f) + 20; }
    text(PLACE.name, 18, b - 176, `700 28px ${SER}`, INK); text(PLACE.when, 18, b - 146, `400 15px ${SER}`, HOT); wrap(PLACE.note.split('. ')[0] + '.', 18, b - 116, PW - 40, 20, `400 14.5px ${SER}`, 'rgba(245,238,219,.9)');
  }
  realBar(w, h, phone);
};
// M. Map drawer: the lenses are the labelled fronts of a plan chest; the open drawer holds its styles.
SKIN['mix-drawers'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, fh = phone ? 108 : 116, F = '"Gill Sans MT", "Gill Sans", Candara', LAB = '"Palatino Linotype"', WOOD = '#3d2a1e', DARK = '#271a12', EDGE = '#5b402d', CARD = '#f0e4c8', INK = '#2c2018', BRASS = '#c39a4e';
  fill(await pic('polities-b'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  const wood = (x, y, ww, hh) => { box(x, y, ww, hh, 0, WOOD); g.save(); g.beginPath(); g.rect(x, y, ww, hh); g.clip(); for (let i = 0; i < hh; i += 5) { const n = Math.sin(i * 12.9 + x) * 43758.5, f = n - Math.floor(n); g.strokeStyle = f > 0.5 ? 'rgba(20,10,4,.2)' : 'rgba(224,170,110,.07)'; g.lineWidth = 1 + f; g.beginPath(); for (let q = x; q <= x + ww; q += 30) g.lineTo(q, y + i + Math.sin(q / 90 + f * 9) * 2.2); g.stroke(); } g.restore(); g.fillStyle = EDGE; g.fillRect(x, y, ww, 1.5); g.fillStyle = DARK; g.fillRect(x, y + hh - 2, ww, 2); };
  const label = (s, x, y, ww, hh, size, on) => { box(x - 4, y - 4, ww + 8, hh + 8, 2, on ? '#e0b863' : BRASS); g.fillStyle = DARK; for (const q of [x - 1.5, x + ww + 1.5]) { g.beginPath(); g.arc(q, y + hh / 2, 1.3, 0, TAU); g.fill(); } box(x, y, ww, hh, 0, on ? '#fff8e4' : CARD); text(s, x + ww / 2, y + hh / 2 + 1, `${on ? 700 : 400} ${size}px ${LAB}`, INK, 'center'); };
  wood(0, 0, w, phone ? 54 : 60); const cx = w / 2, cy = phone ? 58 : 54, r = phone ? 29 : 42;
  if (!phone) { text('Unity of Being', 24, 30, `700 23px ${LAB}`, CARD); NEXT.forEach(([n], i) => { const x = cx + [-346, -232, -120, 120, 232, 346][i]; if (!i) label(n, x - 40, 16, 80, 27, 16, true); else text(n, x, 30, `400 16px ${LAB}`, CARD, 'center'); }); label('Edit', w - 96, 16, 68, 27, 16); }
  else NEXT.forEach(([n], i) => { const x = [32, 88, 146, 242, 300, 356][i]; text(n, x, 24, `${i ? 400 : 700} 12px ${LAB}`, i ? CARD : '#f3cd7e', 'center'); if (!i) rule(x - 16, 36, 32, BRASS, 2); });
  dial(cx, cy, r + 5, () => { g.fillStyle = DARK; g.fill(); }); dial(cx, cy, r + 3, () => { g.fillStyle = BRASS; g.fill(); }); dial(cx, cy, r - 2, () => { g.fillStyle = CARD; g.fill(); }); text('7', cx, cy - 5, `700 ${phone ? 22 : 32}px ${LAB}`, INK, 'center'); text('changes', cx, cy + (phone ? 12 : 18), `400 ${phone ? 10 : 13}px ${LAB}`, '#7c5a24', 'center');
  if (!phone) {
    let y = 60; for (const [i, l] of LENSES.entries()) { const on = !i, hh = on ? 62 : 62; wood(0, y, on ? 226 : 206, hh); label(l, 38, y + 18, on ? 146 : 126, 26, 16.5, on); y += hh; if (on) { box(0, y, 226, 96, 0, '#e6d6b2'); g.fillStyle = 'rgba(39,26,18,.35)'; g.fillRect(0, y, 226, 5); for (const [k, [n, p]] of STYLE_ROW.entries()) { const x = 12 + k * 70; await shot(p, x, y + 16, 62, 46, 0, 2); box(x, y + 16, 62, 46, 0, 'rgba(0,0,0,0)', k ? '#8b7350' : '#a5402c', k ? 1 : 2.5); text(n, x + 31, y + 77, `${k ? 400 : 700} 14px ${LAB}`, INK, 'center'); } y += 96; } }
    const pw = 318, x = w - pw - 26; g.save(); g.shadowColor = 'rgba(20,10,4,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = CARD; g.fillRect(x, 96, pw, 356); g.restore(); rule(x + 20, 146, pw - 40, '#a5402c', 1); g.beginPath(); g.arc(x + pw / 2, 108, 4.5, 0, TAU); g.fillStyle = 'rgba(60,40,24,.55)'; g.fill();
    text(PLACE.name, x + 20, 131, `700 21px ${LAB}`, INK); text(PLACE.when, x + 20, 167, `400 16px ${LAB}`, '#a5402c'); let yy = wrap(PLACE.note, x + 20, 200, pw - 40, 21, `400 15px ${LAB}`, '#3c2d21') + 8; for (const [a, b] of FACTS) { text(a, x + 20, yy, `400 14.5px ${LAB}`, '#7a6247'); text(b, x + pw - 20, yy, `700 14.5px ${LAB}`, INK, 'right'); yy += 27; }
  } else {
    const b = h - fh; wood(0, b - 112, w, 112); LENSES.forEach((l, i) => label(l, 14 + (i % 3) * 124, b - 94 + Math.floor(i / 3) * 46, 114, 25, 14.5, !i)); box(0, b - 246, w, 134, 0, CARD); rule(18, b - 204, w - 36, '#a5402c'); text(PLACE.name, 18, b - 222, `700 21px ${LAB}`, INK); wrap(`${PLACE.when}. ${PLACE.note.split('. ')[0]}.`, 18, b - 184, w - 36, 21, `400 15px ${LAB}`, '#3c2d21');
  }
  realBar(w, h, phone);
};
// N. Departures board: a strict grid, one weight of type, black and signal yellow. Everything lines up on the same columns.
SKIN['mix-board'] = async (phone) => {
  const w = phone ? PW : W, h = phone ? PH : H, fh = phone ? 108 : 116, F = '"Franklin Gothic Medium", "Arial Narrow"', K = '#141414', K2 = '#1f1f1e', Y = '#f4c531', WH = '#f2f0e9', G = '#9b9a93', L = '#3a3a37';
  fill(await pic('polities-d'), 0, 0, w, h, 0.45, 0.42, phone ? 1.5 : 1.02);
  box(0, 0, w, phone ? 50 : 52, 0, K); const cx = w / 2, cy = phone ? 52 : 52, r = phone ? 28 : 40;
  if (!phone) { text('Unity of Being', 24, 27, `400 22px ${F}`, WH); NEXT.forEach(([n], i) => { const x = cx + [-350, -236, -122, 122, 236, 350][i]; if (!i) box(x - 48, 0, 96, 52, 0, Y); text(n, x, 27, `400 17px ${F}`, i ? WH : K, 'center'); }); box(w - 110, 0, 110, 52, 0, K2); rule(w - 110, 0, 1, L, 52); text('Edit', w - 55, 27, `400 17px ${F}`, Y, 'center'); }
  else NEXT.forEach(([n], i) => { const x = [32, 88, 146, 242, 300, 356][i]; if (!i) box(x - 27, 0, 54, 50, 0, Y); text(n, x, 26, `400 12.5px ${F}`, i ? WH : K, 'center'); });
  dial(cx, cy, r + 4, () => { g.fillStyle = K; g.fill(); }); dial(cx, cy, r, () => { g.fillStyle = Y; g.fill(); }); text('7', cx, cy - 6, `400 ${phone ? 25 : 36}px ${F}`, K, 'center'); text('changes', cx, cy + (phone ? 12 : 18), `400 ${phone ? 10 : 13}px ${F}`, K, 'center');
  if (!phone) {
    box(0, 52, 232, 36, 0, K); text('Map of', 24, 71, `400 13px ${F}`, G); text('drawn as', 128, 71, `400 13px ${F}`, G);
    for (const [i, l] of LENSES.entries()) { const y = 88 + i * 40, on = !i; box(0, y, 232, 40, 0, on ? Y : i % 2 ? K : K2); text(l, 24, y + 21, `400 17px ${F}`, on ? K : WH); text(['Wall map', 'Seeds', 'Transit', 'Glass', 'Printed', 'Climate'][i], 128, y + 21, `400 17px ${F}`, on ? K : G); g.beginPath(); g.moveTo(210, y + 16); g.lineTo(216, y + 23); g.lineTo(222, y + 16); g.strokeStyle = on ? K : G; g.lineWidth = 2; g.stroke(); }
    const pw = 332, x = w - pw; box(x, 52, pw, 66, 0, Y); text(PLACE.name, x + 24, 78, `400 25px ${F}`, K); text(PLACE.when, x + 24, 102, `400 15px ${F}`, K); FACTS.forEach(([a, b], i) => { const y = 118 + i * 38; box(x, y, pw, 38, 0, i % 2 ? K : K2); text(a, x + 24, y + 20, `400 14.5px ${F}`, G); text(b, x + 128, y + 20, `400 16px ${F}`, WH); }); box(x, 270, pw, 168, 0, K); wrap(PLACE.note, x + 24, 296, pw - 48, 22, `400 15px ${F}`, '#d6d4cb');
  } else {
    const b = h - fh; box(0, b - 214, w, 46, 0, Y); text(PLACE.name, 16, b - 190, `400 21px ${F}`, K); text(PLACE.when, w - 16, b - 190, `400 14px ${F}`, K, 'right'); box(0, b - 168, w, 72, 0, K); wrap(PLACE.note.split('. ')[0] + '.', 16, b - 142, w - 32, 21, `400 15px ${F}`, WH); LENSES.forEach((l, i) => { const x = (i % 3) * (w / 3), y = b - 96 + Math.floor(i / 3) * 48; box(x, y, w / 3, 48, 0, !i ? WH : i % 2 ? K2 : '#292927'); text(l, x + 16, y + 25, `400 16px ${F}`, i ? WH : K); });
  }
  realBar(w, h, phone);
};
const only = process.argv[2];
for (const [name, draw] of Object.entries(SKIN)) {
  if (only && only !== name) continue;
  const c = createCanvas(W + PW + 90, H + 60), k = c.getContext('2d'); k.fillStyle = '#d9dde0'; k.fillRect(0, 0, c.width, c.height);
  for (const phone of [false, true]) { const w = phone ? PW : W, h = phone ? PH : H, s = createCanvas(w, h); g = s.getContext('2d'); g.lineJoin = g.lineCap = 'round'; await draw(phone); k.save(); k.shadowColor = 'rgba(0,0,0,.35)'; k.shadowBlur = 26; k.shadowOffsetY = 8; const x = phone ? W + 60 : 30, y = phone ? 58 : 30; k.beginPath(); k.roundRect(x, y, w, h, phone ? 34 : 10); k.fillStyle = '#000'; k.fill(); k.shadowColor = 'transparent'; k.clip(); k.drawImage(s, x, y); k.restore(); }
  writeFileSync(at(`ui-${name}.jpg`), c.toBuffer('image/jpeg', 86)); console.log(name);
}
