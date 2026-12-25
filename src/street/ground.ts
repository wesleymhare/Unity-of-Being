/**
 * Paints the ground of a town, one square of CHUNK tiles at a time: meadow, sand and water with soft shores,
 * lots, zones, streets with kerbs and crossings. Uses the Painted view's noise. Needs only a 2D canvas.
 */
import { ageOf, type Age } from './ages.ts';
import { fbm, hash, mix, noise, smooth, type RGB } from '../painted/noise.ts';
import { item, zoneItem, type Site } from './catalog.ts';
import { model } from './models.ts';
import { BRIDGE, ROAD, SAND, SIZE, WATER, standing, type Town } from './town.ts';

export const CHUNK = 16;
type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

const EARTH: Record<Site, [RGB, RGB, RGB]> = {
  temperate: [[108, 152, 62], [156, 184, 78], [76, 126, 62]], mediterranean: [[168, 164, 78], [208, 186, 104], [126, 140, 70]],
  tropical: [[94, 148, 62], [150, 174, 72], [58, 118, 66]], desert: [[222, 178, 112], [238, 204, 146], [200, 144, 92]],
  northern: [[214, 224, 228], [238, 243, 243], [168, 190, 186]], autumn: [[160, 148, 66], [200, 164, 78], [130, 122, 60]],
};
const LOTS = { lawn: '#86ab50', pave: '#d8c9a6', concrete: '#bdb8a8' };

/** How each age lays its streets (ages.ts): the walk beside the way, its slabs to a tile, the way itself, and the stones on it. */
interface Street { edge: string; walk: string; slab: number; way: [grow: number, colour: string][]; lay?: (g: G, x: number, y: number, on: (u: number, v: number, a?: number) => boolean, link: boolean[], flat: boolean, straight: boolean) => void }
const ruts = (g: G, x: number, y: number, link: boolean[], colour: string, wide: number): void => {
  g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = 'butt';
  for (const q of [-0.09, 0.09]) for (const [k, dx, dy] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) if (link[k]) { g.beginPath(); g.moveTo(x + 0.5 + dy * q, y + 0.5 + dx * q); g.lineTo(x + 0.5 + dy * q + dx * 0.5, y + 0.5 + dx * q + dy * 0.5); g.stroke(); }
  g.lineCap = 'round';
};
const STREETS: Record<Age['street'], Street> = {
  asphalt: { edge: 'rgba(70,84,90,.35)', walk: '#cfc4ac', slab: 5, way: [[0.034, '#e8dfc9'], [0.008, '#59564f'], [0, '#7b766d']] },
  // Great many-sided stones, with the marks of cartwheels, and stepping stones where people cross.
  flags: { edge: 'rgba(96,80,54,.4)', walk: '#dccda8', slab: 4, way: [[0.04, '#efe5cb'], [0.008, '#7d7058'], [0, '#8f8470']], lay: (g, x, y, on, link) => {
    const n = 6, p = (i: number, j: number): [number, number] => [(i + (hash(x * n + i, y * n + j, 401) - 0.5) * 0.55) / n, (j + (hash(x * n + i, y * n + j, 402) - 0.5) * 0.55) / n];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!on((i + 0.5) / n, (j + 0.5) / n, 0.15)) continue; const tone = hash(x * n + i, y * n + j, 403), c = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], mx = (i + 0.5) / n, my = (j + 0.5) / n; g.fillStyle = ['#b7ad99', '#a69c88', '#c4baa6', '#aca496', '#b9ab90'][Math.floor(tone * 5)]; g.beginPath(); c.forEach(([u, v], k) => { const a = x + u + (mx - u) * 0.12, b = y + v + (my - v) * 0.12; if (k) g.lineTo(a, b); else g.moveTo(a, b); }); g.closePath(); g.fill(); }
    ruts(g, x, y, link, 'rgba(84,72,54,.3)', 0.03);
    if (link.filter(Boolean).length >= 3) for (const [k, dx, dy] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) if (link[k]) for (const q of [-0.2, 0, 0.2]) { const a = x + 0.5 + dx * 0.42 + dy * q, b = y + 0.5 + dy * 0.42 + dx * q; g.fillStyle = 'rgba(60,48,34,.35)'; g.beginPath(); g.ellipse(a + 0.012, b + 0.014, dx ? 0.05 : 0.062, dx ? 0.062 : 0.05, 0, 0, 7); g.fill(); g.fillStyle = '#e4d9bf'; g.beginPath(); g.ellipse(a, b, dx ? 0.045 : 0.058, dx ? 0.058 : 0.045, 0, 0, 7); g.fill(); }
  } },
  dirt: { edge: '', walk: '#b5955f', slab: 0, way: [[0.05, 'rgba(150,116,72,.35)'], [0.02, 'rgba(150,116,72,.5)'], [0, '#a2804f']], lay: (g, x, y, on, link) => {
    for (let k = 0; k < 26; k++) { const u = hash(x, y, 410 + k), v = hash(x, y, 440 + k), tone = hash(x, y, 470 + k); if (!on(u, v, 0.1)) continue; if (tone > 0.72) { g.strokeStyle = 'rgba(232,206,128,.75)'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(x + u, y + v); g.lineTo(x + u + (hash(x, y, 500 + k) - 0.5) * 0.1, y + v + 0.03); g.stroke(); } else { g.fillStyle = tone < 0.3 ? 'rgba(98,72,42,.28)' : tone < 0.6 ? 'rgba(206,176,122,.35)' : '#bcb09a'; g.beginPath(); g.ellipse(x + u, y + v, tone < 0.6 ? 0.07 : 0.014, tone < 0.6 ? 0.035 : 0.011, u * 3, 0, 7); g.fill(); } }
    ruts(g, x, y, link, 'rgba(92,66,38,.42)', 0.045); ruts(g, x, y, link, 'rgba(78,54,30,.3)', 0.018);
    if (hash(x, y, 520) < 0.1) { const u = 0.4 + hash(x, y, 521) * 0.2; g.fillStyle = 'rgba(92,72,48,.6)'; g.beginPath(); g.ellipse(x + u, y + 0.5, 0.13, 0.08, u, 0, 7); g.fill(); g.fillStyle = 'rgba(158,196,204,.85)'; g.beginPath(); g.ellipse(x + u, y + 0.5, 0.105, 0.06, u, 0, 7); g.fill(); }
  } },
  cobble: { edge: 'rgba(80,62,50,.4)', walk: '#c79a7c', slab: 9, way: [[0.03, '#ded2bc'], [0.006, '#5d564e'], [0, '#6f675d']], lay: (g, x, y, on, link, flat) => {
    const n = 11; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + (j % 2 ? 0.75 : 0.25)) / n, v = (j + 0.5) / n; if (!on(u, v)) continue; const tone = hash(x * n + i, y * n + j, 404), gutter = Math.abs((flat ? v : u) - 0.5) < 0.05; g.fillStyle = gutter ? '#8c8478' : ['#a89e8f', '#989083', '#b6ab99', '#a3937f', '#8f8a82'][Math.floor(tone * 5)]; g.beginPath(); g.ellipse(x + u, y + v, 0.04, 0.034, tone * 3, 0, 7); g.fill(); }
  } },
  setts: { edge: 'rgba(60,64,70,.4)', walk: '#c2bcae', slab: 4, way: [[0.034, '#ddd7c8'], [0.008, '#474a50'], [0, '#5b5d61']], lay: (g, x, y, on, _link, flat) => {
    const n = 8, m = 13; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = (i + (j % 2 ? 0.75 : 0.25)) / n, q = (j + 0.5) / m, [u, v] = flat ? [q, p] : [p, q]; if (!on(u, v, kerbed)) continue; const tone = hash(x * n + i, y * m + j, 405), w = 0.1, h = 0.058; g.fillStyle = ['#8a8c90', '#7c7f86', '#96948e', '#84807a', '#8f939a'][Math.floor(tone * 5)]; g.fillRect(x + u - (flat ? h : w) / 2, y + v - (flat ? w : h) / 2, flat ? h : w, flat ? w : h); }
  } },
};
const kerbed = 0.2;

const bases = new WeakMap<Town, Map<number, { sign: string; canvas: Canvas }>>();

function paintBase(t: Town, cx: number, cy: number, make: (size: number) => Canvas): Canvas {
  const fine = 16, n = CHUNK * fine, small = make(n), sg = small.getContext('2d') as G, img = sg.createImageData(n, n);
  const [low, high, deep] = EARTH[t.site];
  const land = (x: number, y: number): number => { const g0 = t.ground[Math.max(0, Math.min(SIZE - 1, y)) * SIZE + Math.max(0, Math.min(SIZE - 1, x))]; return g0; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = cx * CHUNK + (i + 0.5) / fine, y = cy * CHUNK + (j + 0.5) / fine;
    // How wet and how sandy a spot is, blended from the four nearest tiles, so that shores curve.
    const bx = Math.floor(x - 0.5), by = Math.floor(y - 0.5), fx = smooth(0, 1, x - 0.5 - bx), fy = smooth(0, 1, y - 0.5 - by);
    let wet = 0, sand = 0;
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) { const k = land(bx + dx, by + dy); if (k === WATER || k === BRIDGE) wet += w; else if (k === SAND) sand += w; }
    wet += (fbm(x / 1.3, y / 1.3, 71) - 0.5) * 0.34;
    const grain = noise(x * 4, y * 4, 5) - 0.5;
    let c = mix(low, high, smooth(0.32, 0.7, fbm(x / 7, y / 7, 3)));
    c = mix(c, deep, smooth(0.55, 0.75, fbm(x / 2.6, y / 2.6, 9)) * 0.55);
    if (t.trees.has(Math.floor(y) * SIZE + Math.floor(x))) c = mix(c, deep, 0.5);
    // Bare earth shows through in places.
    c = mix(c, [178, 142, 92], smooth(0.64, 0.8, fbm(x / 3.4, y / 3.4, 29)) * (t.site === 'northern' ? 0.15 : 0.5));
    c = mix(c, [226, 196, 138], Math.max(smooth(0.35, 0.6, sand), smooth(0.36, 0.44, wet)));
    if (wet > 0.5) c = wet < 0.545 ? [226, 238, 230] : mix([108, 176, 178], [46, 104, 142], smooth(0.55, 1.05, wet + (fbm(x / 1.8, y / 1.8, 15) - 0.5) * 0.25));
    const light = 1 + grain * (wet > 0.5 ? 0.02 : 0.045), at = (j * n + i) * 4;
    img.data[at] = c[0] * light; img.data[at + 1] = c[1] * light; img.data[at + 2] = c[2] * light; img.data[at + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  return small;
}

/** `px` is canvas pixels to a tile; `make` creates a blank canvas for the soft base. */
export function paintGround(g: G, t: Town, cx: number, cy: number, px: number, make: (size: number) => Canvas): void {
  // The soft base is slow to paint and changes only with the land itself, so each square keeps its own.
  let kept = bases.get(t);
  if (!kept) bases.set(t, (kept = new Map()));
  let sign = '';
  for (let y = cy * CHUNK - 1; y <= (cy + 1) * CHUNK; y++) for (let x = cx * CHUNK - 1; x <= (cx + 1) * CHUNK; x++) { const i = Math.max(0, Math.min(SIZE - 1, y)) * SIZE + Math.max(0, Math.min(SIZE - 1, x)), g0 = t.ground[i]; sign += (g0 === ROAD ? 0 : g0) * 2 + (t.trees.has(i) ? 1 : 0); }
  const old = kept.get(cy * 100 + cx), base = old?.sign === sign ? old.canvas : paintBase(t, cx, cy, make);
  kept.set(cy * 100 + cx, { sign, canvas: base });
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(base as CanvasImageSource, 0, 0, CHUNK * px, CHUNK * px);
  g.setTransform(px, 0, 0, px, -cx * CHUNK * px, -cy * CHUNK * px); g.lineCap = 'round'; g.lineJoin = 'round';
  // Tufts and brush dabs.
  for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    const wet = t.isWater(x, y);
    for (let k = 0; k < (wet ? 1 : 7); k++) {
      const px0 = x + hash(x, y, 80 + k * 3), py0 = y + hash(x, y, 81 + k * 3), tone = hash(x, y, 82 + k * 3);
      if (wet) { if (tone < 0.4) { g.strokeStyle = 'rgba(214,234,232,.5)'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(px0 - 0.12, py0); g.quadraticCurveTo(px0, py0 - 0.05, px0 + 0.12, py0); g.stroke(); } continue; }
      g.strokeStyle = tone < 0.5 ? 'rgba(52,92,44,.22)' : 'rgba(236,226,130,.26)'; g.lineWidth = 0.03;
      g.beginPath(); g.moveTo(px0, py0); g.lineTo(px0 + 0.03, py0 - 0.08); g.moveTo(px0 + 0.05, py0); g.lineTo(px0 + 0.1, py0 - 0.06); g.stroke();
    }
  }
  // Frost in winter and fallen leaves in autumn, on open ground.
  const season = t.civic.season(t);
  if ((season === 'Winter' && t.site !== 'northern') || season === 'Autumn') for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    if (t.isWater(x, y)) continue;
    if (season === 'Winter') { g.fillStyle = 'rgba(238,244,250,.8)'; g.fillRect(x, y, 1.001, 1.001); }
    else { g.fillStyle = 'rgba(214,150,60,.16)'; g.fillRect(x, y, 1.001, 1.001); if (hash(x, y, 440) < 0.5) for (let k = 0; k < 6; k++) { g.fillStyle = ['#d9782f', '#e8a83a', '#b4492a'][k % 3]; g.beginPath(); g.ellipse(x + hash(x, y, 441 + k), y + hash(x, y, 451 + k), 0.03, 0.018, k, 0, 7); g.fill(); } }
  }
  const x0 = cx * CHUNK, y0 = cy * CHUNK, each = (draw: (x: number, y: number) => void): void => { for (let y = Math.max(0, y0 - 1); y <= Math.min(SIZE - 1, y0 + CHUNK); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(SIZE - 1, x0 + CHUNK); x++) draw(x, y); };
  each((x, y) => {
    const b = t.buildingAt(x, y), z = t.zone[y * SIZE + x];
    if (b && b.x === x && b.y === y) {
      const lot = item(b.item).lot;
      if (lot !== 'none') { g.fillStyle = (t.site === 'northern' || season === 'Winter') && lot === 'lawn' ? '#e6ecec' : t.site === 'desert' && lot === 'lawn' ? '#dcb67c' : LOTS[lot]; g.beginPath(); g.roundRect(x + 0.015, y + 0.015, b.size - 0.03, b.size - 0.03, 0.07); g.fill(); g.strokeStyle = 'rgba(66,54,36,.32)'; g.lineWidth = 0.022; g.stroke(); }
    } else if (b && b.size === 2 && (b.x === x - 1 || b.y === y - 1)) { /* Painted with the corner tile. */ }
    else if (z) { g.fillStyle = zoneItem(z).colour!; g.globalAlpha = 0.62; g.fillRect(x + 0.03, y + 0.03, 0.94, 0.94); g.globalAlpha = 1; g.setLineDash([0.12, 0.1]); g.strokeStyle = 'rgba(250,246,232,.85)'; g.lineWidth = 0.03; g.strokeRect(x + 0.07, y + 0.07, 0.86, 0.86); g.setLineDash([]); }
  });
  // ---- Streets: pavement, then the roadway, then what is laid or painted on it ----
  const links = (x: number, y: number): boolean[] => [t.isRoad(x, y - 1), t.isRoad(x + 1, y), t.isRoad(x, y + 1), t.isRoad(x - 1, y)];
  const road = (x: number, y: number): boolean => t.isRoad(x, y), laidAt = (x: number, y: number): (typeof STREETS)[keyof typeof STREETS] => STREETS[ageOf(t.styleOn(x, y))?.street ?? 'asphalt'];
  each((x, y) => {
    if (!road(x, y)) return;
    const laid = laidAt(x, y), bridge = t.ground[y * SIZE + x] === BRIDGE;
    if (laid.edge) { g.fillStyle = laid.edge; g.fillRect(x - 0.022, y - 0.022, 1.044, 1.044); }
    g.fillStyle = bridge ? '#c0925c' : laid.walk; g.fillRect(x, y, 1.001, 1.001);
  });
  each((x, y) => {
    if (!road(x, y)) return;
    const laid = laidAt(x, y);
    if (!laid.slab) {
      // Trodden earth: a ragged edge of grass, and stones.
      for (let k = 0; k < 14; k++) { const u = hash(x, y, 300 + k), v = hash(x, y, 330 + k), tone = hash(x, y, 360 + k); g.fillStyle = tone < 0.4 ? 'rgba(122,92,56,.3)' : tone < 0.8 ? 'rgba(226,196,146,.32)' : 'rgba(110,142,70,.55)'; g.beginPath(); g.ellipse(x + u, y + v, 0.03 + tone * 0.05, 0.02 + tone * 0.03, u * 3, 0, 7); g.fill(); }
      return;
    }
    const n = laid.slab; g.strokeStyle = 'rgba(92,78,56,.34)'; g.lineWidth = 0.014;
    for (let k = 0; k < n; k++) { g.beginPath(); g.moveTo(x + k / n, y); g.lineTo(x + k / n, y + 1); g.moveTo(x, y + k / n); g.lineTo(x + 1, y + k / n); g.stroke(); }
  });
  const kerb = 0.17;
  for (let k = 0; k < 4; k++) each((x, y) => {
    const way = road(x, y) ? laidAt(x, y).way[k] : undefined; if (!way) return;
    const [grow, colour] = way;
    const [up, right, down, left] = links(x, y), a = kerb - grow;
    g.fillStyle = colour; g.beginPath(); g.roundRect(x + a, y + a, 1 - a * 2, 1 - a * 2, up || right || down || left ? 0 : 0.2); g.fill();
    // Corners bend round at junctions.
    for (const [p, q, meets] of [[0, 0, up && left], [1, 0, up && right], [1, 1, down && right], [0, 1, down && left]] as const) if (meets) { const sx = p ? -1 : 1, sy = q ? -1 : 1, px1 = x + p + sx * a, py1 = y + q + sy * a, r1 = 0.1; g.beginPath(); g.moveTo(px1 + sx * 0.002, py1 + sy * 0.002); g.lineTo(px1 - sx * r1, py1 + sy * 0.002); g.quadraticCurveTo(px1, py1, px1 + sx * 0.002, py1 - sy * r1); g.closePath(); g.fill(); }
    if (up) g.fillRect(x + a, y - 0.002, 1 - a * 2, a + 0.004); if (down) g.fillRect(x + a, y + 1 - a - 0.002, 1 - a * 2, a + 0.004);
    if (left) g.fillRect(x - 0.002, y + a, a + 0.004, 1 - a * 2); if (right) g.fillRect(x + 1 - a - 0.002, y + a, a + 0.004, 1 - a * 2);
  });
  each((x, y) => {
    if (!road(x, y)) return;
    const laid = laidAt(x, y), link = links(x, y), many = link.filter(Boolean).length, flat = link[1] || link[3], straight = many <= 2 && ((link[0] && link[2]) || (link[1] && link[3]) || many < 2);
    if (laid.lay) {
      const on = (u: number, v: number, a = kerb + 0.012): boolean => (u > a && u < 1 - a && v > a && v < 1 - a) || (v > a && v < 1 - a && ((u <= a && link[3]) || (u >= 1 - a && link[1]))) || (u > a && u < 1 - a && ((v <= a && link[0]) || (v >= 1 - a && link[2])));
      laid.lay(g, x, y, on, link, flat, straight); return;
    }
    if (straight) {
      g.strokeStyle = 'rgba(240,196,92,.92)'; g.lineWidth = 0.026; g.setLineDash([0.17, 0.16]); g.beginPath();
      if (flat) { g.moveTo(x + 0.08, y + 0.5); g.lineTo(x + 0.96, y + 0.5); } else { g.moveTo(x + 0.5, y + 0.08); g.lineTo(x + 0.5, y + 0.96); } g.stroke(); g.setLineDash([]);
    }
    if (many >= 3) {
      // Zebra crossings where a street leaves the junction.
      g.fillStyle = 'rgba(244,238,222,.92)';
      for (let k = 0; k < 6; k++) {
        const p = kerb + 0.055 + k * 0.103;
        if (link[0] && links(x, y - 1).filter(Boolean).length < 3) g.fillRect(x + p, y + 0.02, 0.055, 0.125); if (link[2] && links(x, y + 1).filter(Boolean).length < 3) g.fillRect(x + p, y + 0.855, 0.055, 0.125);
        if (link[3] && links(x - 1, y).filter(Boolean).length < 3) g.fillRect(x + 0.02, y + p, 0.125, 0.055); if (link[1] && links(x + 1, y).filter(Boolean).length < 3) g.fillRect(x + 0.855, y + p, 0.125, 0.055);
      }
    }
  });
  // ---- Soft shade where things stand ----
  for (const s of standing(t, { storey: 0, low: false, roofs: false })) {
    if (s.y) continue;
    if (s.x < x0 - 2 || s.z < y0 - 2 || s.x > x0 + CHUNK + 2 || s.z > y0 + CHUNK + 2) continue;
    const c = Math.cos(s.turn), q = Math.sin(s.turn), square = Math.abs(c) < 0.1;
    for (const f of model(s.model).feet) {
      const mx = s.x + (f.x * c + f.z * q) * s.scale, mz = s.z + (f.z * c - f.x * q) * s.scale, w = (square ? f.d : f.w) * s.scale, d = (square ? f.w : f.d) * s.scale, far = Math.min(0.11, Math.min(w, d) * 0.55);
      g.fillStyle = f.soft ? 'rgba(34,44,40,.07)' : 'rgba(40,30,28,.15)';
      for (let k = 1; k <= 4; k++) { const e = f.soft ? -w * 0.32 + (k / 4) * w * 0.42 : (k / 4) * far; g.beginPath(); if (f.soft) g.ellipse(mx, mz, w / 2 + e, d / 2 + e, 0, 0, 7); else g.roundRect(mx - w / 2 - e, mz - d / 2 - e, w + e * 2, d + e * 2, e); g.fill(); }
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
