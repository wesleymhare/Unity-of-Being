/**
 * The first painting, kept as a look of its own ("Storybook"; owner, 25 Dec 2026: "old painted was nice stylistically just a bit
 * jumbled ... save all the tile styles"). Denser country than render.ts: patchwork ground, single trees over the plains, more hills,
 * farms and wayside buildings. Which towns show and where names go is render.ts's, so the lettering is as calm here as there.
 */
import { mercX, mercY } from './geography.ts';
import { WATERS } from './waters.ts';
import { clamp, fbm, hash, mix, noise, seeded, smooth, type RGB } from './noise.ts';
import { earthTones, writeName, type Geography, type Layout, type Line, type Placed, type PlaceOptions, type View } from './render.ts';
import { SUPER, type Stamp } from './stamps.ts';
import { GROUNDS } from './grounds.ts';
import { landmark } from './landmarks.ts';
import { cityShape, wayside } from './places.ts';
import { highPlain, mountainForm, snowAt } from './ranges.ts';
import { boatLook, downLook, farmLook, growth, peakLook, redLand, steady, firstTreeLook as treeLook, type AllStamps as Stamps, type ShapeName, type SizeName, type StyleName } from './variety.ts';

type G = OffscreenCanvasRenderingContext2D;
/** How far outside a picture things are still painted, so that nothing is cut at a tile edge. */
const PAD = 120;

/**
 * `readBack` is only for a canvas whose pixels are read. It keeps the canvas in main memory, and every stamp
 * drawn on such a canvas is then fetched back from the graphics card: one ground tile took 3 to 5 seconds that
 * way and under 1 second without (30 Nov 2026).
 */
const canvas = (w: number, h: number, readBack = false): [OffscreenCanvas, G] => {
  const c = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  return [c, c.getContext('2d', { willReadFrequently: readBack })!];
};
interface Box { x: number; y: number; w: number; h: number }

/** Lines near the box, in design pixels, with a hand-drawn wobble. */
function trace(lines: Line[], view: View, box: Box, step: number, amp: number, closed: boolean): Path2D {
  const W = view.world, path = new Path2D(), reach = 30;
  const x0 = box.x - reach, y0 = box.y - reach, x1 = box.x + box.w + reach, y1 = box.y + box.h + reach;
  for (const line of lines) {
    for (const turn of [-1, 0, 1]) {
      if ((line.x1 + turn) * W < x0 || (line.x0 + turn) * W > x1 || line.y1 * W < y0 || line.y0 * W > y1) continue;
      const p = line.pts, n = p.length / 2, last = closed ? n : n - 1;
      const point = (x: number, y: number, first: boolean): void => {
        const wx = x + (fbm(x / 15, y / 15, 31) - 0.5) * amp * 2, wy = y + (fbm(x / 15, y / 15, 57) - 0.5) * amp * 2;
        if (first) path.moveTo(wx, wy); else path.lineTo(wx, wy);
      };
      for (let i = 0; i < last; i++) {
        const ax = (p[i * 2] + turn) * W, ay = p[i * 2 + 1] * W, k = (i + 1) % n;
        const bx = (p[k * 2] + turn) * W, by = p[k * 2 + 1] * W;
        const near = Math.max(ax, bx) >= x0 && Math.min(ax, bx) <= x1 && Math.max(ay, by) >= y0 && Math.min(ay, by) <= y1;
        const parts = near ? Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step)) : 1;
        for (let s = 0; s < parts; s++) point(ax + ((bx - ax) * s) / parts, ay + ((by - ay) * s) / parts, i === 0 && s === 0);
      }
      if (closed) path.closePath();
      else point((p[(n - 1) * 2] + turn) * W, p[(n - 1) * 2 + 1] * W, false);
    }
  }
  return path;
}

/** A soft picture computed on a coarse grid that is fixed to the world, then enlarged. */
function wash(g: G, box: Box, cell: number, colour: (x: number, y: number) => RGB): void {
  const i0 = Math.floor(box.x / cell) - 1, j0 = Math.floor(box.y / cell) - 1;
  const nx = Math.ceil(box.w / cell) + 3, ny = Math.ceil(box.h / cell) + 3;
  const [small, sg] = canvas(nx, ny), img = sg.createImageData(nx, ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = colour((i0 + i + 0.5) * cell, (j0 + j + 0.5) * cell), at = (j * nx + i) * 4;
    img.data[at] = c[0]; img.data[at + 1] = c[1]; img.data[at + 2] = c[2]; img.data[at + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(small, i0 * cell, j0 * cell, nx * cell, ny * cell);
}

/** Points on a jittered grid fixed to the world. */
function scatter(box: Box, spacing: number, salt: number, each: (x: number, y: number, r: (n: number) => number) => void): void {
  const j1 = Math.ceil((box.y + box.h) / spacing), i1 = Math.ceil((box.x + box.w) / spacing);
  for (let j = Math.floor(box.y / spacing) - 1; j <= j1; j++) {
    for (let i = Math.floor(box.x / spacing) - 1; i <= i1; i++) {
      const x = (i + (j & 1) * 0.5 + (hash(i, j, salt) - 0.5) * 0.85) * spacing;
      const y = (j + (hash(i, j, salt + 1) - 0.5) * 0.85) * spacing;
      each(x, y, (n) => hash(i, j, salt + 2 + n));
    }
  }
}

interface Put { s: Stamp; x: number; y: number; k: number; flip: boolean }
function put(g: G, { s, x, y, k, flip }: Put): void {
  const w = (s.img.width / SUPER) * k, h = (s.img.height / SUPER) * k;
  if (!flip) { g.drawImage(s.img, x - s.ax * k, y - s.ay * k, w, h); return; }
  g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(s.img, -s.ax * k, -s.ay * k, w, h); g.restore();
}
const pick = (list: Stamp[], v: number): Stamp => list[Math.floor(v * list.length) % list.length];

// ---- Ground colours -------------------------------------------------------------------------------------
/** A third colour that comes and goes in broad patches over the two above, for more variety within one climate. */
function patchTone(code: string, lng: number, lat: number): [RGB, number] {
  if (GROUNDS[code]) return GROUNDS[code].patch;
  if (code.startsWith('BW')) return redLand(lng, lat) ? [[204, 120, 72], 0.7] : [[226, 192, 128], 0.45];
  if (code.startsWith('BS')) return redLand(lng, lat) ? [[194, 122, 74], 0.5] : [[214, 184, 96], 0.5];
  if (code === 'Af' || code === 'Am') return [[44, 96, 52], 0.55];
  if (code === 'Aw' || code === 'As') return [[204, 172, 78], 0.5];
  if (code.startsWith('Cs')) return [[186, 136, 84], 0.4];
  if (code === 'ET') return [[142, 104, 76], 0.45];
  if (code === 'EF') return [[202, 220, 230], 0.6];
  if (code.startsWith('D')) return code === 'Dfa' || code === 'Dfb' ? [[172, 158, 74], 0.4] : [[72, 100, 74], 0.5];
  return [[124, 158, 66], 0.5];
}
const warmDry = (code: string): boolean => code.startsWith('Cs') || code.startsWith('BS') || code.startsWith('BW');

export function storyGround(geo: Geography, stamps: Stamps, view: View): OffscreenCanvas {
  const W = view.world, u = view.unit;
  const box: Box = { x: view.left - PAD, y: view.top - PAD, w: view.width + PAD * 2, h: view.height + PAD * 2 };
  const [full, g] = canvas(box.w * u, box.h * u);
  const world = (c: G): void => { c.setTransform(u, 0, 0, u, -box.x * u, -box.y * u); c.lineJoin = 'round'; c.lineCap = 'round'; };
  world(g);

  const height = (x: number, y: number): number => geo.height(x / W, y / W);
  const climate = (x: number, y: number): string => geo.climate(x / W, y / W);
  const lngAt = (x: number): number => { const t = x / W; return (t - Math.floor(t)) * 360 - 180; };
  const more = stamps.more;
  const coast = trace(geo.land, view, box, 4.5, 2.8, true);
  const lakes = trace(geo.lakes, view, box, 4, 2, true);
  const rivers = trace(geo.rivers, view, box, 6, 6.5, false);

  // ---- Sea -------------------------------------------------------------------------------------------
  wash(g, box, 4, (x, y) => {
    const broad = fbm(x / 210, y / 210, 3), cloud = fbm(x / 62, y / 62, 5), grain = noise(x / 7, y / 7, 4) - 0.5;
    const c = mix([84, 111, 115], [112, 142, 143], smooth(0.22, 0.8, broad * 0.7 + cloud * 0.3));
    return [c[0] + grain * 7, c[1] + grain * 7, c[2] + grain * 7];
  });
  for (const [width, alpha] of [[76, 0.045], [56, 0.06], [40, 0.08], [28, 0.1], [17, 0.13], [9, 0.18]]) {
    g.strokeStyle = `rgba(168,206,200,${alpha})`; g.lineWidth = width; g.stroke(coast);
  }
  // Thin pale rings echoing the shore.
  const [ring, rg] = canvas(box.w * u, box.h * u);
  for (const [reach, alpha] of [[5.5, 0.75], [10.5, 0.55], [16, 0.38], [22.5, 0.22]]) {
    rg.setTransform(1, 0, 0, 1, 0, 0); rg.clearRect(0, 0, ring.width, ring.height); world(rg);
    rg.globalCompositeOperation = 'source-over'; rg.strokeStyle = `rgba(196,222,214,${alpha})`; rg.lineWidth = reach * 2 + 1.5; rg.stroke(coast);
    rg.globalCompositeOperation = 'destination-out'; rg.strokeStyle = '#000'; rg.lineWidth = reach * 2 - 0.9; rg.stroke(coast);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ring, 0, 0); world(g);
  }

  // ---- Land ------------------------------------------------------------------------------------------
  /** Woods grow in patches, thicker on slopes and in cool wet climates. */
  const woodiness = (x: number, y: number, h: number, code: string): number =>
    fbm(x / 74, y / 74, 83) * 0.75 + fbm(x / 24, y / 24, 87) * 0.25 + smooth(200, 900, h) * 0.13 +
    (code.startsWith('BW') ? -0.6 : warmDry(code) ? -0.07 : code.startsWith('D') || code === 'Af' ? 0.08 : code === 'ET' || code === 'EF' ? -0.2 : GROUNDS[code]?.wood ?? 0) + (geo.woods?.(x / W, y / W) ?? 0);

  const [earth, eg] = canvas(box.w * u, box.h * u);
  world(eg);
  wash(eg, box, 2.5, (x, y) => {
    // Warp the lookups so that climate edges wander and blend instead of following the data grid.
    const wx = x + (fbm(x / 60, y / 60, 11) - 0.5) * 70, wy = y + (fbm(x / 60, y / 60, 17) - 0.5) * 70;
    const mixNoise = smooth(0.3, 0.72, fbm(x / 90, y / 90, 23));
    let r = 0, gg = 0, b = 0;
    const code = climate(wx, wy);
    for (const [dx, dy] of [[0, 0], [-19, 8], [15, -16], [9, 18]]) {
      const [a, z] = earthTones(climate(wx + dx, wy + dy));
      r += a[0] + (z[0] - a[0]) * mixNoise; gg += a[1] + (z[1] - a[1]) * mixNoise; b += a[2] + (z[2] - a[2]) * mixNoise;
    }
    let c: RGB = [r / 4, gg / 4, b / 4];
    const [tone, most] = patchTone(code, lngAt(x) + (fbm(x / 80, y / 80, 443) - 0.5) * 16, geo.latitude(wy / W) + (fbm(x / 80, y / 80, 449) - 0.5) * 10);
    c = mix(c, tone, smooth(0.5, 0.74, fbm(x / 118, y / 118, 431)) * most);
    const h = height(x, y) * (0.84 + 0.32 * fbm(x / 38, y / 38, 7));
    const own = GROUNDS[code], dry = code.startsWith('BW') || !!own;
    c = mix(c, own ? own.tones[1] : [178, 146, 82], smooth(0.6, 0.8, fbm(x / 150, y / 150, 29)) * (dry ? 0.2 : 0.5));
    c = mix(c, [190, 190, 96], smooth(0.62, 0.84, fbm(x / 46, y / 46, 33)) * (dry ? 0 : 0.45));
    c = mix(c, own ? [own.tones[0][0] * 0.66, own.tones[0][1] * 0.7, own.tones[0][2] * 0.66] : [62, 80, 34], own && !own.trees.length ? 0 : smooth(0.59, 0.76, woodiness(x, y, h, code)) * 0.62);
    // Patches of bare ochre earth break up the green.
    c = mix(c, [156, 118, 60], smooth(0.66, 0.84, fbm(x / 64, y / 64, 47)) * (own ? 0 : dry ? 0.25 : 0.55));
    if (!own) c = mix(c, dry ? [168, 124, 78] : [126, 108, 68], smooth(450, 1300, h));
    c = mix(c, own?.peak ? own.peak.foot : [128, 112, 94], smooth(1300, 2300, h));
    const snow = snowAt(lngAt(x), geo.latitude(y / W));
    c = mix(c, [220, 224, 224], smooth(snow - 380, snow + 220, h + (fbm(x / 26, y / 26, 37) - 0.5) * 900));
    const slope = height(x - 7, y - 7) - height(x + 7, y + 7);
    const light = 1 + clamp(-slope / 1300, -0.22, 0.22) + (fbm(x / 10, y / 10, 41) - 0.5) * 0.2 + (noise(x / 3.4, y / 3.4, 43) - 0.5) * 0.09;
    return [c[0] * light, c[1] * light, c[2] * light];
  });
  // Brush dabs.
  scatter(box, 7, 700, (x, y, r) => {
    eg.fillStyle = r(0) < 0.58 ? `rgba(34,40,8,${0.07 + r(1) * 0.15})` : `rgba(240,226,150,${0.06 + r(1) * 0.13})`;
    eg.beginPath(); eg.ellipse(x, y, 0.8 + r(2) * 2.2, 0.6 + r(3) * 1.1, -0.4, 0, 7); eg.fill();
  });
  // Sandy edge inside the shore.
  eg.strokeStyle = 'rgba(206,188,128,.45)'; eg.lineWidth = 11; eg.stroke(coast);
  eg.strokeStyle = 'rgba(226,209,150,.75)'; eg.lineWidth = 4.2; eg.stroke(coast);
  g.save(); g.clip(coast, 'evenodd'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(earth, 0, 0); g.restore(); world(g);
  g.strokeStyle = 'rgba(58,60,46,.85)'; g.lineWidth = 1.25; g.stroke(coast);

  // ---- Rivers and lakes ------------------------------------------------------------------------------
  g.save(); g.clip(coast, 'evenodd');
  for (const [width, colour] of [[7.6, 'rgba(60,66,34,.5)'], [5.2, '#7ea2a2'], [2.6, '#8fb3b0']] as const) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(rivers); }
  g.strokeStyle = 'rgba(54,56,32,.75)'; g.lineWidth = 3.6; g.stroke(lakes);
  g.fillStyle = '#759a9c'; g.fill(lakes, 'evenodd');
  g.save(); g.clip(lakes, 'evenodd');
  for (const [width, colour] of [[13, 'rgba(196,222,214,.32)'], [8, '#759a9c'], [4.5, 'rgba(196,222,214,.65)'], [2, '#759a9c']] as const) { g.strokeStyle = colour; g.lineWidth = width; g.stroke(lakes); }
  g.restore();
  g.restore();

  // ---- Scenery ---------------------------------------------------------------------------------------
  // A one-sample-per-design-pixel mask of dry land away from water.
  const [mask, mg] = canvas(box.w, box.h, true);
  mg.translate(-box.x, -box.y); mg.lineJoin = 'round'; mg.lineCap = 'round';
  mg.fillStyle = '#fff'; mg.fill(coast, 'evenodd');
  mg.strokeStyle = '#000'; mg.lineWidth = 7; mg.stroke(coast);
  mg.fillStyle = '#000'; mg.fill(lakes, 'evenodd'); mg.lineWidth = 7; mg.stroke(lakes); mg.lineWidth = 9; mg.stroke(rivers);
  const dots = mg.getImageData(0, 0, mask.width, mask.height).data;
  const dry = (x: number, y: number): boolean => {
    const i = Math.floor(x - box.x), j = Math.floor(y - box.y);
    return i >= 0 && j >= 0 && i < mask.width && j < mask.height && dots[(j * mask.width + i) * 4] > 160;
  };
  const inside = (margin: number): Box => ({ x: view.left - margin, y: view.top - margin, w: view.width + margin * 2, h: view.height + margin * 2 });
  const puts: Put[] = [];
  const taken = new Set<number>();
  const cell = (x: number, y: number): number => Math.floor(y / 7) * 100003 + Math.floor(x / 7);
  const block = (x: number, y: number, r: number): void => { for (let dy = -r; dy <= r * 0.45; dy += 7) for (let dx = -r; dx <= r; dx += 7) taken.add(cell(x + dx, y + dy)); };

  for (const v of geo.volcanoes) {
    const x = v.x * W, y = v.y * W;
    if (x < box.x || y < box.y || x > box.x + box.w || y > box.y + box.h) continue;
    puts.push({ s: v.look === undefined ? stamps.volcano : more.form.quiet[v.look], x, y: y + 5, k: v.size, flip: false });
    block(x, y, 36 * v.size);
  }
  // Mountains: coloured by the country they stand in, white above the snow line, a few giants.
  scatter(inside(110), 28, 100, (x, y, r) => {
    if (!dry(x, y) || geo.cleared?.(x / W, y / W)) return;
    const h = height(x, y);
    if (h < 450) return;
    let lo = h, hi = h;
    for (const [dx, dy] of [[17, 0], [-17, 0], [0, 17], [0, -17], [12, 12], [-12, -12]]) { const n = height(x + dx, y + dy); if (n < lo) lo = n; if (n > hi) hi = n; }
    const rough = hi - lo;
    if (h < 760 && rough < 360) return;
    if (highPlain(height, x, y, h) > 0.3 + r(9) * 0.5) return;
    if (h < 1500 && rough < 230 && r(5) < 0.8) return; // High plateaus are mostly open ground.
    const snow = snowAt(lngAt(x), geo.latitude(y / W)), v = h + (r(1) - 0.5) * 620, code = climate(x, y);
    const kind = code === 'EF' || v > snow + 80 ? 'snow' : v > snow - 850 ? 'alpine' : warmDry(code) ? 'brown' : h > 1500 ? (r(6) < 0.6 ? 'brown' : 'green') : r(6) < 0.25 ? 'brown' : 'green';
    const giant = r(4) < 0.12 && h > 1400;
    let k = (0.6 + smooth(700, 2900, h) * 0.55 + (r(0) - 0.5) * 0.3) * (giant ? 1.4 : 1);
    if (!dry(x - 26 * k, y) || !dry(x + 26 * k, y)) k *= 0.62;
    const lng = lngAt(x), lat = geo.latitude(y / W), look = peakLook(kind, code, lng, lat, x, y, r);
    // Table mountains in red dry country, stone towers in the south of China.
    const form = kind === 'brown' && redLand(lng, lat) && h < 2300 && r(12) < 0.42 ? more.form.mesa : h < 1500 && lng > 103 && lng < 113 && lat > 19 && lat < 27 && r(12) < 0.5 ? more.form.karst : null;
    const coat = kind === 'snow' ? null : more.coat(code, 'peak'), own = coat || form ? null : mountainForm(kind, code, lng, lat, h, r, r);
    puts.push({ s: pick(coat ?? form ?? (own ? more.range[own] : null) ?? (look ? more.peak[look] : stamps.mountain[kind]), r(2)), x, y: y + 3, k, flip: !form && r(3) < 0.22 });
    block(x, y, 18 * k);
  });
  scatter(inside(70), 19, 200, (x, y, r) => {
    if (!dry(x, y) || taken.has(cell(x, y)) || geo.cleared?.(x / W, y / W)) return;
    const h = height(x, y);
    const rough = Math.abs(height(x + 13, y) - height(x - 13, y)) + Math.abs(height(x, y + 13) - height(x, y - 13));
    const code = climate(x, y), arid = code.startsWith('BW');
    if (rough < 120 && !(arid && r(4) < 0.06)) return;
    if (r(0) > smooth(90, 480, rough) * 0.85 && !arid) return;
    const kind = h > snowAt(lngAt(x), geo.latitude(y / W)) - 650 || code === 'EF' ? 'snow' : arid ? (r(5) < 0.55 ? 'sand' : 'brown') : code.startsWith('BS') || (code.startsWith('Cs') && r(5) < 0.65) ? 'brown' : 'green';
    const lng = lngAt(x), lat = geo.latitude(y / W), look = downLook(kind, code, lng, lat, x, y, r), mesa = kind === 'brown' && redLand(lng, lat) && r(12) < 0.14;
    puts.push({ s: pick((kind === 'snow' ? null : more.coat(code, 'hill')) ?? (mesa ? more.form.mesa : look ? more.down[look] : stamps.hill[kind]), r(1)), x, y, k: (0.7 + r(2) * 0.5) * (mesa ? 0.7 : 1), flip: !mesa && r(3) < 0.3 });
    block(x, y, 7);
  });
  scatter(inside(24), 6.6, 300, (x, y, r) => {
    if (!dry(x, y) || geo.cleared?.(x / W, y / W)) return;
    const covered = taken.has(cell(x, y));
    if (covered && r(7) < 0.78) return;
    const h = height(x, y);
    const code = climate(x, y), snow = snowAt(lngAt(x), geo.latitude(y / W));
    if (h > snow - 250 && r(8) < 0.9) return;
    if (code === 'EF') return;
    const lng = lngAt(x), lat = geo.latitude(y / W);
    const own = GROUNDS[code];
    if (own) {
      const all = (name: string): Stamp[] => (name in more.wild ? more.wild[name as keyof typeof more.wild] : name in more.plant ? more.plant[name as keyof typeof more.plant] : (stamps as unknown as Record<string, Stamp[]>)[name]);
      const thick = woodiness(x, y, h, code), tree = own.trees.length > 0 && r(0) < (thick > 0.635 ? 0.9 : thick > 0.56 ? 0.36 : 0.08), v = r(5);
      const found = (tree ? own.trees : own.small).find(([, share]) => (tree ? r(12) : v) < share);
      if (found && (tree || !covered)) puts.push({ s: pick(all(found[0]), r(2)), x, y, k: (tree ? 0.85 : 0.8) + r(3) * 0.4, flip: r(4) < 0.5 });
      return;
    }
    // Green edges along water: reeds on low ground, date palms where a river crosses the desert.
    if (h < 260 && !covered && r(14) < 0.3 && (!dry(x + 7, y) || !dry(x - 7, y) || !dry(x, y + 7) || !dry(x, y - 7)) && lat < 62) {
      if (code.startsWith('BW')) { puts.push({ s: pick(more.plant.date, r(2)), x, y, k: 0.75 + r(3) * 0.3, flip: r(4) < 0.5 }); return; }
      if (r(15) < 0.4) { puts.push({ s: pick(more.plant.reeds, r(2)), x, y, k: 0.7 + r(3) * 0.4, flip: r(4) < 0.5 }); return; }
    }
    const wood = woodiness(x, y, h, code), arid = code.startsWith('BW'), dryish = warmDry(code);
    if (arid) {
      if (r(5) < 0.012) puts.push({ s: pick(stamps.dune, r(2)), x, y, k: 0.8 + r(3) * 0.7, flip: r(4) < 0.5 });
      else if (r(5) < 0.016) puts.push({ s: pick(stamps.rock, r(2)), x, y, k: 0.7 + r(3) * 0.5, flip: false });
      else if (r(5) < 0.0172) puts.push({ s: pick(stamps.palm, r(2)), x, y, k: 0.9, flip: false });
      else if (r(5) < 0.0184) puts.push({ s: pick(more.form.oasis, r(2)), x, y, k: 0.8 + r(3) * 0.3, flip: r(4) < 0.5 });
      else { const small = growth(code, lng, lat, r); if (small && !covered) puts.push({ s: pick(more.plant[small], r(2)), x, y, k: 0.7 + r(3) * 0.35, flip: r(4) < 0.5 }); }
      return;
    }
    const dense = wood > 0.635;
    // Outside the woods, single trees are sprinkled over the plains.
    const chance = dense ? 0.9 : code === 'ET' ? 0.02 : wood > 0.56 ? 0.34 : dryish ? 0.06 : 0.085;
    if (r(0) > chance) {
      if ((code === 'ET' || code.startsWith('BS')) && r(5) < 0.012) puts.push({ s: pick(stamps.rock, r(2)), x, y, k: 0.6 + r(3) * 0.4, flip: false });
      else { const small = growth(code, lng, lat, r); if (small && !covered) puts.push({ s: pick(more.plant[small], r(2)), x, y, k: 0.75 + r(3) * 0.4, flip: r(4) < 0.5 }); }
      return;
    }
    const cold = code === 'ET' || code === 'Dfc' || code === 'Dsc' || code === 'Dwc';
    let list = stamps.pine;
    if (h > snow - 700 || (cold && geo.latitude(y / W) > 62)) list = stamps.snowPine;
    else if (code.startsWith('Cs')) list = r(1) < 0.2 ? stamps.cypress : r(1) < 0.68 ? stamps.scrub : stamps.pine;
    else if (dryish) list = stamps.scrub;
    else if (code.startsWith('A')) list = r(1) < 0.08 ? stamps.palm : stamps.leaf;
    else if (!cold && h < 800) list = noise(x / 120, y / 120, 91) + (r(1) - 0.5) * 0.35 > 0.5 ? stamps.leaf : stamps.pine;
    const other = list === stamps.snowPine ? null : treeLook(code, lng, lat, h, x, y, r);
    puts.push({ s: pick(other ? more.plant[other] : list, r(2)), x, y, k: (dense ? 0.95 : 0.8) + r(3) * 0.36, flip: r(4) < 0.5 });
  });
  // On the sea: ice near the poles, reefs in warm shallows, rocks and the odd whale.
  scatter(inside(50), 44, 900, (x, y, r) => {
    const deep = (d: number): boolean => ([[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d * 0.7, d * 0.7], [-d * 0.7, -d * 0.7], [d * 0.7, -d * 0.7], [-d * 0.7, d * 0.7]] as const).every(([dx, dy]) => !dry(x + dx, y + dy) && height(x + dx, y + dy) <= 0);
    const lat = geo.latitude(y / W), cold = lat > 70 || lat < -60, v = r(0);
    if (Math.abs(lat) > 84 || !deep(18)) return;
    const s = cold ? (v < 0.2 ? more.sea.iceberg : v < 0.42 ? more.sea.floes : null) : Math.abs(lat) < 26 && v < 0.3 && !deep(44) ? more.sea.reef : v > 0.995 && deep(44) ? more.sea.whale : v > 0.955 && !deep(44) ? more.sea.skerry : null;
    if (s) puts.push({ s: pick(s, r(1)), x, y, k: 0.75 + r(2) * 0.45, flip: r(3) < 0.5 });
  });
  puts.sort((a, b) => a.y - b.y);
  for (const p of puts) put(g, p);

  const [out, og] = canvas(view.width * u, view.height * u);
  og.drawImage(full, -PAD * u, -PAD * u);
  return out;
}

// ---- Places ---------------------------------------------------------------------------------------------
const WATER_FONT = "'IM Fell', 'Palatino Linotype', Georgia, serif";

/** How much larger than painted a settlement is drawn. */
const TOWN_SCALE = 1.18;

export function storyPlaces(geo: Geography, stamps: Stamps, view: View, layout: Layout, options: PlaceOptions): OffscreenCanvas {
  const W = view.world, u = view.unit, S = layout.scale;
  /** Size of the pictures of towns and what stands round them; roads and names keep S. */
  const I = S * layout.icon;
  const [out, g] = canvas(view.width * u, view.height * u);
  g.setTransform(u, 0, 0, u, -view.left * u, -view.top * u); g.lineJoin = 'round'; g.lineCap = 'round';
  const margin = PAD * 3 * S;
  const box: Box = { x: view.left - margin, y: view.top - margin, w: view.width + margin * 2, h: view.height + margin * 2 };
  const near = layout.placed.filter((t) => t.dx > box.x && t.dy > box.y && t.dx < box.x + box.w && t.dy < box.y + box.h);
  const atSea = (x: number, y: number): boolean => geo.height(x / W, y / W) <= 0;
  const coast = trace(geo.land, view, { x: view.left, y: view.top, w: view.width, h: view.height }, 4.5, 2.8, true);

  // Fields round the towns.
  const puts: Put[] = [];
  for (const t of near) {
    if (t.picture) continue;
    const rnd = seeded(Math.floor(hash(Math.round(t.x * 1e6), Math.round(t.y * 1e6), 5) * 1e9));
    const count = Math.round(t.r / I / 4.5);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, d = t.r * (1.05 + rnd() * 0.9), x = t.dx + Math.cos(a) * d, y = t.dy + Math.sin(a) * d * 0.65, at = rnd(), look = farmLook(geo.climate(x / W, y / W), (x / W) * 360 - 180, steady(x / W, y / W, 17)), s = pick(look ? stamps.more.farm[look] : stamps.field, at), k = (0.6 + rnd() * 0.3) * I;
      if (!atSea(x, y) && geo.height(x / W, y / W) < 900) put(g, { s, x, y, k, flip: rnd() < 0.5 });
    }
  }

  // Roads: invented links between neighbouring towns (there is no historical road data).
  if (options.roads) {
    const done = new Set<string>(), paths = new Path2D();
    // Candidates reach further than the picture so that both neighbouring tiles see the same links.
    for (const a of near) {
      if (a.picture) continue;
      const others = layout.placed.map((b) => ({ b, d: Math.hypot(a.dx - b.dx, a.dy - b.dy) })).filter((n) => n.b !== a && !n.b.picture && n.d < 260 * S).sort((p, q) => p.d - q.d).slice(0, 3);
      for (const { b, d } of others) {
        const [from, to] = a.dx < b.dx || (a.dx === b.dx && a.dy < b.dy) ? [a, b] : [b, a];
        const key = `${from.dx},${from.dy},${to.dx},${to.dy}`;
        if (done.has(key)) continue;
        done.add(key);
        const steps = Math.max(2, Math.ceil(d / (6 * S))), nx = -(to.dy - from.dy) / (d || 1), ny = (to.dx - from.dx) / (d || 1), pts: [number, number][] = [];
        let wet = 0;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, x = from.dx + (to.dx - from.dx) * t, y = from.dy + (to.dy - from.dy) * t, bend = Math.sin(Math.PI * t);
          const off = ((fbm(x / (48 * S), y / (48 * S), 71) - 0.5) * 66 + (noise(x / (12 * S), y / (12 * S), 73) - 0.5) * 12) * S * bend;
          const px = x + nx * off, py = y + ny * off;
          if (atSea(px, py)) wet++;
          pts.push([px, py]);
        }
        if (wet > steps * 0.25) continue;
        pts.forEach(([x, y], i) => (i ? paths.lineTo(x, y) : paths.moveTo(x, y)));
      }
    }
    g.save(); g.clip(coast, 'evenodd');
    g.strokeStyle = 'rgba(64,44,16,.7)'; g.lineWidth = 4.8 * S; g.stroke(paths);
    g.strokeStyle = '#efe0ac'; g.lineWidth = 2.5 * S; g.stroke(paths);
    g.restore();
  }

  // Roads and long walls drawn by hand.
  const around = { x: view.left, y: view.top, w: view.width, h: view.height };
  if (geo.roads?.length) { const own = trace(geo.roads, view, around, 5, 3, false); g.save(); g.clip(coast, 'evenodd'); g.strokeStyle = 'rgba(64,44,16,.7)'; g.lineWidth = 4.8 * S; g.stroke(own); g.strokeStyle = '#efe0ac'; g.lineWidth = 2.5 * S; g.stroke(own); g.restore(); }
  if (geo.walls?.length) {
    const own = trace(geo.walls, view, around, 5, 2, false);
    for (const [c, w] of [['#3a2f22', 7], ['#a4967a', 5.2], ['#dccfae', 1.6]] as const) { g.strokeStyle = c; g.lineWidth = w * I; g.stroke(own); }
    const towers = landmark('stoneTower');
    for (const l of geo.walls) for (let i = 0; i < l.pts.length; i += 2) puts.push({ s: towers[1], x: l.pts[i] * W, y: l.pts[i + 1] * W + 3 * I, k: 0.62 * I, flip: false });
  }

  // Farms, mills, castles and shrines between the towns, by the look of the nearest one. All invented.
  if (options.year !== undefined && W / S > 9000) {
    const year = options.year, edge = 90 * I, shore = trace(geo.land, view, { x: view.left - edge, y: view.top - edge, w: view.width + edge * 2, h: view.height + edge * 2 }, 4.5, 2.8, true);
    scatter({ x: view.left - 60 * I, y: view.top - 60 * I, w: view.width + 120 * I, h: view.height + 120 * I }, 74 * I, 1500, (x, y, r) => {
      if (r(0) > 0.42 || geo.cleared?.(x / W, y / W)) return;
      if (![[0, 0], [16, 0], [-16, 0], [0, 8], [0, -10]].every(([dx, dy]) => !atSea(x + dx * I, y + dy * I) && g.isPointInPath(shore, (x + dx * I - view.left) * u, (y + dy * I - view.top) * u, 'evenodd'))) return;
      let best: Placed | null = null, d = 230 * S;
      for (const t of near) { const e = Math.hypot(t.dx - x, (t.dy - y) * 1.3); if (e < t.r * 1.25 + 14 * I) return; if (e < d && !t.picture) { d = e; best = t; } }
      if (!best || near.some((t) => t.label && Math.abs(t.label.x - x) < t.label.w / 2 + 12 * I && y - t.label.y > -t.label.size && y - t.label.y < t.label.size * 0.6 + 22 * I)) return;
      const h = geo.height(x / W, y / W);
      if (h > 2200 || atSea(x, y)) return;
      const name = wayside(best.style ?? 'west', year, h, r(1), r(2));
      if (name) puts.push({ s: pick(landmark(name), r(3)), x, y, k: (0.62 + r(4) * 0.16) * I, flip: r(5) < 0.3 && name !== 'airport' });
    });
  }

  // Ships off the larger ports.
  for (const t of near) {
    if (t.pop < 25000 || t.picture) continue;
    const start = hash(Math.round(t.x * 1e6), Math.round(t.y * 1e6), 9) * Math.PI * 2;
    for (let i = 0; i < 12; i++) {
      const a = start + (i * Math.PI) / 6, x = t.dx + Math.cos(a) * (t.r + 30 * S), y = t.dy + Math.sin(a) * (t.r + 22 * S);
      if (![[0, 0], [14, 0], [-14, 0], [0, 12], [0, -14]].every(([dx, dy]) => { const px = x + dx * S, py = y + dy * S; return atSea(px, py) && !g.isPointInPath(coast, (px - view.left) * u, (py - view.top) * u, 'evenodd'); })) continue;
      const fleet = boatLook(t.style, steady(t.x, t.y, 19));
      puts.push({ s: pick(fleet ? stamps.more.boat[fleet] : stamps.ship, hash(i, Math.round(t.dx), 11)), x, y, k: 0.85 * I, flip: i % 2 === 0 });
      break;
    }
  }
  for (const t of near) {
    const style = t.style ?? 'west', size = t.stamp, steadily = steady(t.x, t.y, 29);
    if (t.picture) { puts.push({ s: pick(landmark(t.picture), steadily), x: t.dx, y: t.dy, k: I * 0.95, flip: false }); continue; }
    const shape = t.shape ?? cityShape(style, size, options.year ?? 1500, steadily, { height: geo.height(t.x, t.y), water: [-0.5, 0, 0.5].every((d) => atSea(t.dx + d * t.r, t.dy + t.r * 0.85)) && !atSea(t.dx, t.dy) });
    const first = style === 'west' && shape === 'round' && (size === 'hamlet' || size === 'village' || size === 'town' || size === 'city');
    const list = first ? stamps[size] : stamps.more.town(style, size, shape);
    puts.push({ s: pick(list, hash(Math.round(t.x * 1e6), Math.round(t.y * 1e6), 7)), x: t.dx, y: t.dy, k: I * TOWN_SCALE * (t.stamp === 'city' ? 0.86 + Math.min(0.3, t.pop / 700000) : 1), flip: false });
  }
  // Hand-placed pictures keep their size on the ground, so they grow with the map; they never get too small to see.
  const grown = clamp(W / 24000, 0.55, 2.6);
  for (const m of geo.stamps ?? []) for (const turn of [-1, 0, 1]) puts.push({ s: pick(landmark(m.name), steady(m.x, m.y, 31)), x: (m.x + turn) * W, y: m.y * W, k: m.size * grown, flip: m.flip });
  puts.sort((a, b) => a.y - b.y);
  for (const p of puts) if (p.x > view.left - 160 * p.k && p.x < view.left + view.width + 160 * p.k) put(g, p);
  if (options.finish) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); options.finish(out); g.restore(); }
  if (options.lit) for (const t of near) { // the towns' own light on a dark map
    if (t.picture) continue;
    const reach = t.r * 1.5, glow = g.createRadialGradient(t.dx, t.dy, 0, t.dx, t.dy, reach);
    glow.addColorStop(0, 'rgba(255,206,120,.85)'); glow.addColorStop(0.35, 'rgba(255,176,82,.4)'); glow.addColorStop(1, 'rgba(255,160,70,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = glow; g.fillRect(t.dx - reach, t.dy - reach, reach * 2, reach * 2); g.restore();
    const lamps = seeded(Math.floor(hash(Math.round(t.x * 1e6), Math.round(t.y * 1e6), 13) * 1e9)); g.fillStyle = '#fff0bd';
    for (let i = 0; i < Math.round(t.r / I); i++) { const a = lamps() * Math.PI * 2, d = Math.sqrt(lamps()) * t.r * 0.62; g.fillRect(t.dx + Math.cos(a) * d, t.dy + Math.sin(a) * d * 0.6 - t.r * 0.12, 1.3 * I, 1.3 * I); }
  }
  // Waters first, so towns' names lie over them.
  if (options.names) for (const s of WATERS) {
    const screen = W / layout.scale;
    if (screen < s.from) continue;
    const size = s.size * layout.scale * clamp((screen / 9000) ** 0.42, 0.62, 2.1), x = mercX(s.lng), y = mercY(s.lat) * W, reach = size * s.text.length * 0.62;
    if (reach * 2 > W * 0.5 || y < view.top - reach || y > view.top + view.height + reach) continue;
    for (const turn of [-1, 0, 1]) { const at = (x + turn) * W; if (at > view.left - reach && at < view.left + view.width + reach) writeName(g, s.text, at, y, size, WATER_FONT, { italic: true, spacing: size * 0.2, angle: s.lean, bow: s.bow, unit: u, strength: options.lit ? 0.6 : 0.78, ink: options.lit ? '#a9c4d8' : '#143645', glow: options.lit ? 'rgba(6,10,24,.8)' : 'rgba(178,214,214,.55)' }); }
  }
  if (options.names) for (const m of geo.names ?? []) writeName(g, m.text, m.x * W, m.y * W, 30 * m.size * grown, WATER_FONT, { italic: true, spacing: 2.4 * m.size * grown, angle: m.angle, unit: u });
  if (options.names) for (const t of near) if (t.label) writeName(g, t.name, t.label.x, t.label.y, t.label.size, layout.font, { unit: u, strength: options.strength, pale: options.lit });
  return out;
}
