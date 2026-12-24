// Mockups of other interfaces for the site, drawn as pictures over real map pictures (docs/mockups/). Not used by the site.
// Run: node data/ui-mockups.mjs [name]     after data/lens-mockups.mjs docs/mockups/learn     (CANVAS_DIR as in street-picture.mjs)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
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
const only = process.argv[2];
for (const [name, draw] of Object.entries(SKIN)) {
  if (only && only !== name) continue;
  const c = createCanvas(W + PW + 90, H + 60), k = c.getContext('2d'); k.fillStyle = '#d9dde0'; k.fillRect(0, 0, c.width, c.height);
  for (const phone of [false, true]) { const w = phone ? PW : W, h = phone ? PH : H, s = createCanvas(w, h); g = s.getContext('2d'); g.lineJoin = g.lineCap = 'round'; await draw(phone); k.save(); k.shadowColor = 'rgba(0,0,0,.35)'; k.shadowBlur = 26; k.shadowOffsetY = 8; const x = phone ? W + 60 : 30, y = phone ? 58 : 30; k.beginPath(); k.roundRect(x, y, w, h, phone ? 34 : 10); k.fillStyle = '#000'; k.fill(); k.shadowColor = 'transparent'; k.clip(); k.drawImage(s, x, y); k.restore(); }
  writeFileSync(at(`ui-${name}.jpg`), c.toBuffer('image/jpeg', 86)); console.log(name);
}
