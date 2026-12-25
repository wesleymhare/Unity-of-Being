/**
 * Procedural art for the hex board (docs/TILES.md): ground textures, terrain marks (cities and districts are in detail.ts),
 * wonder medallions, city banners and yield plates, all drawn on canvases at run
 * time. No image files and nothing copied from any game; the look follows the owner's reference
 * (painterly strategy-map style) with our own drawing.
 * Images are made on demand from their key (MapLibre's missing-image resolver).
 */
export const ART_PX = 100; // drawn size in CSS pixels (the hex is ART_PX across, flat side to flat side)
/** Pixels per unit: 2, or more while a close-up picture is being made. */
let RATIO = 2;

type Ctx = CanvasRenderingContext2D;
export type Img = { width: number; height: number; data: Uint8Array };
function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * RATIO); c.height = Math.ceil(h * RATIO);
  const ctx = c.getContext('2d')!;
  ctx.scale(RATIO, RATIO);
  return [c, ctx];
}
function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
const image = (c: HTMLCanvasElement): Img => {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
  return { width: d.width, height: d.height, data: new Uint8Array(d.data.buffer) };
};
function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const SERIF = 'Georgia, "Times New Roman", serif';

// ---- Ground textures (fill-pattern) -----------------------------------------------------------------
/** Tileable painterly ground: base colour, soft blotches, then short brush strokes. Key: pat:<name>. */
const GROUND: Record<string, [string, string[], number]> = {
  grass: ['#7aa843', ['#6c9a3a', '#88b54d', '#7faf46', '#93bd56', '#6d9b3b'], 0],
  lush: ['#6aa23a', ['#5c9232', '#78b044', '#84ba4c', '#5f9634'], 0],
  plains: ['#a9a356', ['#9a944c', '#b8b062', '#c2b96b', '#8f8a46', '#a7ad5a'], 0],
  steppe: ['#b7a865', ['#a89a58', '#c6b874', '#9d9452', '#c9bd80'], 0],
  desert: ['#d6bd84', ['#cbb077', '#e2cb95', '#c7a96e', '#dcc28a'], 1],
  tundra: ['#8f9a83', ['#808b74', '#9ea892', '#a3a08a', '#7b8670'], 0],
  snow: ['#e4ebee', ['#d4dee3', '#f3f6f7', '#cfd9df'], 0],
  woods: ['#5e9036', ['#548530', '#6a9c3e', '#4f7f2c', '#72a444'], 0],
  taiga: ['#5b8448', ['#52793f', '#668f52', '#4c7140', '#6e9858'], 0],
  jungle: ['#4c8c3a', ['#427f33', '#579844', '#3c7530', '#62a24a'], 0],
  marsh: ['#71906a', ['#62805c', '#809f78', '#5d7b62', '#8aa580'], 0],
  rock: ['#9a9476', ['#8d8769', '#a8a284', '#837d63', '#b0aa8c'], 0],
  lake: ['#3b7fa0', ['#357596', '#4489aa', '#3a7c9c'], 2],
  city: ['#b9b48a', ['#aaa47c', '#c6c09a', '#a39d78'], 0],
};
export function patternImage(key: string): Img | null {
  const spec = GROUND[key.slice(4)];
  if (!spec) return null;
  const [base, tones, style] = spec, S = 64, r = rng(key.length * 97 + key.charCodeAt(5));
  const [c, ctx] = canvas(S, S);
  ctx.fillStyle = base; ctx.fillRect(0, 0, S, S);
  const wrap = (draw: (dx: number, dy: number) => void): void => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) draw(dx, dy); };
  for (let k = 0; k < 14; k++) {
    const x = r() * S, y = r() * S, rad = 6 + r() * 12, tone = tones[Math.floor(r() * tones.length)];
    ctx.globalAlpha = 0.22;
    wrap((dx, dy) => { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, rad, rad * 0.7, r() * 3, 0, Math.PI * 2); ctx.fillStyle = tone; ctx.fill(); });
  }
  ctx.globalAlpha = 0.35; ctx.lineCap = 'round';
  for (let k = 0; k < 90; k++) {
    const x = r() * S, y = r() * S, len = 1.5 + r() * 3.5, a = style === 1 ? -0.15 + r() * 0.3 : r() * Math.PI, tone = tones[Math.floor(r() * tones.length)];
    ctx.strokeStyle = tone; ctx.lineWidth = 0.9 + r() * 0.8;
    wrap((dx, dy) => { ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len); ctx.stroke(); });
  }
  if (style === 1) { // dune ripples
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#b8955c'; ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) { const y = (k + 0.5) * (S / 5); wrap((dx, dy) => { ctx.beginPath(); ctx.moveTo(dx, y + dy); ctx.bezierCurveTo(dx + S / 3, y + dy - 4, dx + (2 * S) / 3, y + dy + 4, dx + S, y + dy); ctx.stroke(); }); }
  }
  ctx.globalAlpha = 1;
  return image(c);
}

// ---- Terrain marks ------------------------------------------------------------------------------------
function peak(ctx: Ctx, x: number, base: number, w: number, h: number, snow: boolean, dry: boolean): void {
  const top = base - h, tx = x + w * 0.04;
  // lit west face, shaded east face, rock line, optional snow
  ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.lineTo(tx, top); ctx.lineTo(x + w * 0.1, base); ctx.closePath();
  ctx.fillStyle = dry ? '#b39d78' : '#93a070'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(tx, top); ctx.lineTo(x + w / 2, base); ctx.lineTo(x + w * 0.1, base); ctx.closePath();
  ctx.fillStyle = dry ? '#7d6a4f' : '#4f5d3a'; ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,30,.35)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(tx, top); ctx.lineTo(x + w * 0.02, top + h * 0.45); ctx.lineTo(x + w * 0.12, top + h * 0.7); ctx.stroke();
  if (snow) {
    ctx.beginPath(); ctx.moveTo(tx, top); ctx.lineTo(tx - w * 0.16, top + h * 0.3); ctx.lineTo(tx - w * 0.05, top + h * 0.24);
    ctx.lineTo(tx + w * 0.04, top + h * 0.33); ctx.lineTo(tx + w * 0.14, top + h * 0.26); ctx.closePath();
    ctx.fillStyle = '#f4f6f4'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(25,28,18,.55)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.lineTo(tx, top); ctx.lineTo(x + w / 2, base); ctx.stroke();
}
function mound(ctx: Ctx, x: number, base: number, w: number, h: number, tone: string, shadow: string): void {
  ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.bezierCurveTo(x - w * 0.3, base - h * 1.3, x + w * 0.25, base - h * 1.3, x + w / 2, base); ctx.closePath();
  ctx.fillStyle = tone; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.02, base - h * 0.97); ctx.bezierCurveTo(x + w * 0.25, base - h * 0.9, x + w * 0.42, base - h * 0.4, x + w / 2, base); ctx.lineTo(x + w * 0.1, base); ctx.closePath();
  ctx.fillStyle = shadow; ctx.fill();
}
function crown(ctx: Ctx, x: number, y: number, r: number, tone: string, dark: string): void {
  ctx.fillStyle = 'rgba(20,30,10,.35)'; ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.85, r * 0.9, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3a24'; ctx.fillRect(x - r * 0.1, y, r * 0.2, r * 0.75);
  ctx.beginPath(); ctx.arc(x, y - r * 0.15, r, 0, Math.PI * 2); ctx.fillStyle = tone; ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.05, r * 0.65, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.45, r * 0.38, 0, Math.PI * 2); ctx.fillStyle = 'rgba(230,240,170,.22)'; ctx.fill();
}
function fir(ctx: Ctx, x: number, y: number, h: number, tone: string, dark: string): void {
  ctx.fillStyle = 'rgba(15,25,10,.3)'; ctx.beginPath(); ctx.ellipse(x + h * 0.12, y + h * 0.05, h * 0.22, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - h * 0.24, y); ctx.lineTo(x + h * 0.24, y); ctx.closePath(); ctx.fillStyle = tone; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * 0.24, y); ctx.lineTo(x + h * 0.02, y); ctx.closePath(); ctx.fillStyle = dark; ctx.fill();
}
function palm(ctx: Ctx, x: number, y: number, h: number, r: () => number): void {
  ctx.strokeStyle = '#5a4528'; ctx.lineWidth = h * 0.07;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + h * 0.15, y - h * 0.5, x + h * 0.05, y - h); ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + r();
    ctx.fillStyle = k % 2 ? '#2f7a35' : '#3d8a3d';
    ctx.beginPath(); ctx.ellipse(x + h * 0.05 + Math.cos(a) * h * 0.22, y - h + Math.sin(a) * h * 0.12, h * 0.26, h * 0.07, a, 0, Math.PI * 2); ctx.fill();
  }
}
function fields(ctx: Ctx, cx: number, cy: number, S: number, r: () => number): void {
  const tones = ['#d6c46a', '#b9c45a', '#c9b45a', '#9fb44e', '#e0cf7c'];
  for (let k = 0; k < 6; k++) {
    const x = cx + (r() - 0.5) * S * 0.55, y = cy + (r() - 0.5) * S * 0.45, w = S * (0.1 + r() * 0.1), h = S * (0.06 + r() * 0.06);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35 + r() * 0.2);
    ctx.fillStyle = tones[Math.floor(r() * tones.length)]; ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(90,80,30,.35)'; ctx.lineWidth = 0.5;
    for (let s = -w / 2 + 2; s < w / 2; s += 2) { ctx.beginPath(); ctx.moveTo(s, -h / 2); ctx.lineTo(s, h / 2); ctx.stroke(); }
    ctx.restore();
  }
  // a farmstead
  const fx = cx + (r() - 0.5) * S * 0.2, fy = cy + (r() - 0.5) * S * 0.2;
  ctx.fillStyle = '#efe7d2'; ctx.fillRect(fx - 3, fy - 3, 6, 4.5);
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 3); ctx.lineTo(fx, fy - 6); ctx.lineTo(fx + 4, fy - 3); ctx.closePath(); ctx.fillStyle = '#a2472f'; ctx.fill();
}

/** Close up only: grass, stones and low bushes on the open ground, drawn before what stands there. */
function undergrowth(ctx: Ctx, cx: number, cy: number, S: number, base: number, relief: number, feature: number, r: () => number): void {
  const at = (): [number, number] => { for (;;) { const x = r() * 2 - 1, y = r() * 2 - 1; if (Math.abs(x) * 0.5 + Math.abs(y) * 0.577 < 0.6) return [cx + x * S * 0.47, cy + y * S * 0.53]; } };
  const [light, dark, bush] = [['#a9cf66', '#567f2c', '#5d8f36'], ['#a9cf66', '#567f2c', '#5d8f36'], ['#d3cb84', '#7d7738', '#7f8a3e'], ['#ecd9a8', '#a98a52', '#8f8a4c'], ['#b9c3aa', '#66705a', '#6b7a55'], ['#ffffff', '#b4c6d2', '#9fb0ba']][base] ?? ['#a9cf66', '#567f2c', '#5d8f36'];
  for (let k = 0; k < 14; k++) { const [x, y] = at(); ctx.globalAlpha = 0.16; ctx.fillStyle = k % 2 ? light : dark; ctx.beginPath(); ctx.ellipse(x, y, 4 + r() * 8, 2 + r() * 3, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 0.8; ctx.lineWidth = 0.45; ctx.lineCap = 'round';
  if (base < 3 || base === 4) for (let k = 0; k < 130; k++) { const [x, y] = at(), h = 1.1 + r() * 1.7; ctx.strokeStyle = r() < 0.5 ? light : dark; ctx.beginPath(); for (const d of [-0.7, 0, 0.7]) { ctx.moveTo(x + d * 0.5, y); ctx.lineTo(x + d * 1.3, y - h); } ctx.stroke(); }
  else for (let k = 0; k < 16; k++) { const [x, y] = at(), w = 5 + r() * 9; ctx.strokeStyle = k % 2 ? light : dark; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 2.2, x + w, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (let k = 0; k < (base >= 3 ? 11 : 6); k++) { const [x, y] = at(), w = 0.7 + r() * 1.3; ctx.fillStyle = 'rgba(30,30,16,.28)'; ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + w * 0.3, w * 1.2, w * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8f8a78'; ctx.beginPath(); ctx.ellipse(x, y - w * 0.2, w, w * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#c9c4b2'; ctx.beginPath(); ctx.ellipse(x - w * 0.25, y - w * 0.45, w * 0.55, w * 0.32, 0, 0, Math.PI * 2); ctx.fill(); }
  if (base !== 5) for (let k = 0; k < (base === 3 ? 4 : feature ? 12 : 7); k++) { const [x, y] = at(); crown(ctx, x, y, 1.3 + r() * 1.3, bush, dark); }
  if (base < 3) for (let k = 0; k < 12; k++) { const [x, y] = at(); ctx.fillStyle = ['#f3efd8', '#e8c860', '#d98f8a'][k % 3]; ctx.beginPath(); ctx.arc(x, y, 0.5, 0, Math.PI * 2); ctx.fill(); }
  void relief;
}
/** Close up only: ledges and scree on high ground, saplings at the edge of a wood, fences and carts among fields. */
function finer(ctx: Ctx, cx: number, cy: number, S: number, base: number, relief: number, feature: number, r: () => number): void {
  ctx.lineCap = 'round';
  if (relief === 2) for (let k = 0; k < 26; k++) { const x = cx + (r() - 0.5) * S * 0.72, y = cy + S * (0.14 + r() * 0.24), w = 0.8 + r() * 1.8; ctx.fillStyle = r() < 0.5 ? '#a8a48f' : '#6f6c5a'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.3, y - w); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); }
  if (relief === 1) { ctx.strokeStyle = 'rgba(50,50,20,.28)'; ctx.lineWidth = 0.45; for (let k = 0; k < 34; k++) { const x = cx + (r() - 0.5) * S * 0.66, y = cy + S * (-0.06 + r() * 0.36), l = 1.5 + r() * 2.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l * 0.5, y + l); ctx.stroke(); } }
  if (feature && feature !== 4 && relief < 2) {
    const small: [number, number][] = Array.from({ length: 13 }, () => [cx + (r() - 0.5) * S * 0.8, cy + (r() - 0.35) * S * 0.62]);
    for (const [x, y] of small.sort((a, b) => a[1] - b[1])) if (feature === 2) fir(ctx, x, y, S * (0.09 + r() * 0.05), '#3a6d3e', '#1f4226'); else crown(ctx, x, y, S * (0.028 + r() * 0.018), feature === 3 ? '#3b8a36' : '#5d9a3b', feature === 3 ? '#24601f' : '#3a6a24');
  }
  void base;
}

/** Key: t:<relief>:<feature>:<base>:<variant>:<snow 0|1>[:farm|:bare]. A bare tile has a picture only close up (`ratio` above 2). */
export function terrainImage(key: string, ratio = 2): Img | null {
  RATIO = ratio;
  try { return terrain(key, ratio > 2); } finally { RATIO = 2; }
}
function terrain(key: string, close: boolean): Img | null {
  const parts = key.split(':');
  const relief = Number(parts[1]), feature = Number(parts[2]), base = Number(parts[3]), variant = Number(parts[4]), snow = parts[5] === '1', farm = parts[6] === 'farm';
  const S = ART_PX, H = S * 1.15, [c, ctx] = canvas(S, H), r = rng(variant * 7919 + relief * 31 + feature * 7 + base + (farm ? 99 : 0));
  const cx = S / 2, cy = H / 2;
  if (parts[6] === 'bare' && !close) return null;
  if (close) undergrowth(ctx, cx, cy, S, base, relief, feature, rng(variant * 331 + base * 17 + relief + 3));
  if (parts[6] === 'bare') return image(c);
  const dry = base === 3;
  const scatter = (count: number, top: number, spread: number, draw: (x: number, y: number) => void): void => {
    const spots: [number, number][] = [];
    for (let k = 0; k < count; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
      spots.push([cx + Math.cos(a) * d * S * 0.42, top + Math.sin(a) * d * S * 0.36]);
    }
    spots.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of spots) draw(x, y);
  };
  const forest = (count: number, spread: number, top: number): void => {
    scatter(count, top, spread, (x, y) => {
      if (feature === 2) fir(ctx, x, y, S * (0.22 + r() * 0.07), r() < 0.5 ? '#2f5f35' : '#3a6d3e', '#1f4226');
      else if (feature === 3) { if (r() < 0.35) palm(ctx, x, y, S * 0.2, r); else crown(ctx, x, y, S * 0.06, r() < 0.5 ? '#2f7a2e' : '#3b8a36', '#24601f'); }
      else crown(ctx, x, y, S * (0.08 + r() * 0.02), r() < 0.5 ? '#4f8a33' : '#5d9a3b', '#3a6a24');
    });
  };
  if (relief === 2) {
    const n = 3 + (variant % 2);
    const spots: [number, number, number][] = [];
    for (let k = 0; k < n; k++) spots.push([cx + ((k + 0.5) / n - 0.5) * S * 0.7 + (r() - 0.5) * 8, cy - S * 0.05 + r() * S * 0.3, 0.85 + r() * 0.35]);
    spots.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of spots) peak(ctx, x, y, S * 0.46 * s, S * 0.5 * s, snow || (s > 1.1 && r() < 0.4), dry);
    if (feature === 2) for (let k = 0; k < 5; k++) fir(ctx, cx + (r() - 0.5) * S * 0.6, cy + S * 0.25 + r() * 6, S * 0.1, '#2f5a35', '#1f3f26');
  } else if (relief === 1) {
    const tone = dry ? '#c7ad73' : base === 4 ? '#8f9579' : base === 2 ? '#a5a05a' : '#7c9d45';
    const shadow = dry ? '#a88f5a' : base === 4 ? '#737a62' : base === 2 ? '#857f45' : '#5f7f35';
    mound(ctx, cx - S * 0.2, cy + S * 0.06, S * 0.5, S * 0.24, tone, shadow);
    mound(ctx, cx + S * 0.18, cy + S * 0.18, S * 0.56, S * 0.28, tone, shadow);
    mound(ctx, cx - S * 0.04, cy + S * 0.34, S * 0.42, S * 0.18, tone, shadow);
    if (feature && feature !== 4) forest(5, 0.9, cy - S * 0.05);
  } else if (feature === 4) {
    ctx.fillStyle = 'rgba(60,120,140,.55)';
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(cx + (r() - 0.5) * S * 0.55, cy + (r() - 0.5) * S * 0.45, S * 0.07, S * 0.03, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#59682c'; ctx.lineWidth = 1.2;
    for (let k = 0; k < 22; k++) { const x = cx + (r() - 0.5) * S * 0.6, y = cy + (r() - 0.4) * S * 0.45; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - S * 0.08); ctx.stroke(); }
  } else if (feature) {
    forest(feature === 3 ? 12 : 11, 1.05, cy + S * 0.04);
  } else if (farm) {
    fields(ctx, cx, cy, S, r);
  } else if (base === 3) {
    ctx.strokeStyle = 'rgba(160,120,60,.5)'; ctx.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) {
      const y = cy - S * 0.15 + k * S * 0.12, x = cx - S * 0.3 + r() * S * 0.1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + S * 0.2, y - S * 0.08, x + S * 0.45, y); ctx.stroke();
    }
  } else if (base === 4) {
    for (let k = 0; k < 9; k++) crown(ctx, cx + (r() - 0.5) * S * 0.6, cy + (r() - 0.5) * S * 0.4, S * 0.025, '#6f7c55', '#56603f');
  } else return null;
  if (close) finer(ctx, cx, cy, S, base, relief, feature, rng(variant * 577 + base * 29 + relief * 5 + 1));
  return image(c);
}

// ---- Medallions (districts and wonders) ------------------------------------------------------------
const MEDAL: Record<string, [string, string, string]> = {
  market: ['#6b4a12', '#f0c75a', '$'], harbor: ['#1d4b6b', '#8cc7e6', '⚓'], farms: ['#3d5a17', '#b6d86a', '❦'],
  wonder: ['#4b2e4a', '#e0b2da', '♜'], holy: ['#3a3170', '#b9b2f0', '✦'], a: ['#5a3d16', '#f4d77a', '♛'], c: ['#5a3d16', '#e2bd62', '♜'], n: ['#24563d', '#9fd6a3', '▲'],
};
function medal(ctx: Ctx, x: number, y: number, rad: number, kind: string): void {
  const [bg, ring, glyph] = MEDAL[kind] ?? MEDAL.c;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, rad, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fillStyle = bg; ctx.fill();
  ctx.lineWidth = rad * 0.2; ctx.strokeStyle = ring; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, rad * 0.72, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.fillStyle = ring; ctx.font = `${rad * 1.05}px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(glyph, x, y + rad * 0.06);
}
/** Key: w:<a|c|n> (wonder marker). */
export function wonderImage(key: string): Img {
  const [c, ctx] = canvas(30, 30);
  medal(ctx, 15, 15, 11, key.split(':')[1]);
  return image(c);
}
// ---- City banners -------------------------------------------------------------------------------------
export interface BannerSpec { name: string; pop: string; colour: string; growth?: string; tag?: string; stats?: [string, string][] }
const STAT_ICON: Record<string, string> = { gdp: '#f0c75a', food: '#8fd05e', prod: '#e8954a', rank: '#cfd8e6', people: '#9cc8ea' };
/** Each polity's two colours, as on a civ's flag: its own, and one from this list that reads clearly on it. */
const SECOND = ['#f7ecd0', '#ffffff', '#f4cf5e', '#15130f', '#6d1220', '#12264d', '#c8e6f7', '#d3f0c4', '#3b1c4a', '#ffd9c2'];
const light = (hex: string): number => { const n = parseInt(hex.slice(1), 16), f = (v: number): number => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const against = (a: string, b: string): number => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export function liveryOf(colour: string): { plate: string; ink: string } {
  const plate = /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#4b5a78', fit = SECOND.filter((c) => against(c, plate) >= 4.5);
  let n = 7;
  for (const ch of plate.toLowerCase()) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
  return { plate, ink: fit.length ? fit[(n >>> 3) % fit.length] : light(plate) > 0.18 ? '#000000' : '#ffffff' };
}

export function bannerImage(spec: BannerSpec, full: boolean): Img {
  const name = spec.name.toUpperCase();
  const m = canvas(1, 1)[1];
  const nameFont = `700 10.5px ${SERIF}`, popFont = '700 9px system-ui, sans-serif', smallFont = '600 8px system-ui, sans-serif';
  m.font = nameFont; const nameW = [...name].reduce((s, ch) => s + m.measureText(ch).width * 1.1, 0);
  m.font = popFont; const popW = m.measureText(spec.pop).width + 14;
  m.font = smallFont; const growW = spec.growth ? m.measureText(spec.growth).width + 6 : 0;
  const stats = full ? spec.stats ?? [] : [];
  const statW = stats.reduce((s, [, v]) => s + m.measureText(v).width + 16, 0);
  const H = 17, tagH = spec.tag ? 11 : 0, stripH = stats.length ? 13 : 0;
  const W = Math.ceil(Math.max(popW + nameW + growW + 34, statW + 12));
  const [c, ctx] = canvas(W, tagH + H + stripH + 4);
  let y = 1;
  if (spec.tag) {
    m.font = `700 7px ${SERIF}`;
    const tw = m.measureText(spec.tag).width * 1.25 + 10;
    roundRect(ctx, (W - tw) / 2, y, tw, 10, 2); ctx.fillStyle = 'rgba(30,26,16,.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(214,190,130,.55)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = '#e8cf8a'; ctx.font = `700 7px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let x = (W - tw) / 2 + 5;
    ctx.textAlign = 'left';
    for (const ch of spec.tag) { ctx.fillText(ch, x, y + 5.5); x += ctx.measureText(ch).width * 1.25; }
    y += tagH;
  }
  // The polity's livery: its colour for the plate, its second colour for the name, the rim and the figure's box.
  const { plate, ink } = liveryOf(spec.colour);
  roundRect(ctx, 0.5, y - 0.5, W - 1, H + 1, 4.5); ctx.fillStyle = 'rgba(12,12,14,.85)'; ctx.fill();
  roundRect(ctx, 1.4, y + 0.4, W - 2.8, H - 0.8, 3.8); ctx.fillStyle = plate; ctx.fill();
  const sheen = ctx.createLinearGradient(0, y, 0, y + H); sheen.addColorStop(0, 'rgba(255,255,255,.1)'); sheen.addColorStop(1, 'rgba(0,0,0,.1)');
  ctx.fillStyle = sheen; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
  roundRect(ctx, 3, y + 2, popW, H - 4, 2.6); ctx.fillStyle = ink; ctx.fill();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = plate; ctx.font = popFont; ctx.fillText(spec.pop, 6, y + H / 2 + 0.5);
  ctx.beginPath(); ctx.moveTo(popW - 6, y + H / 2 - 1.5); ctx.lineTo(popW - 2, y + H / 2 - 1.5); ctx.lineTo(popW - 4, y + H / 2 + 1.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ink; ctx.font = nameFont;
  let x = popW + 10;
  for (const ch of name) { ctx.fillText(ch, x, y + H / 2 + 0.5); x += ctx.measureText(ch).width * 1.1; }
  if (spec.growth) { ctx.font = smallFont; ctx.globalAlpha = 0.85; ctx.fillText(spec.growth, x + 6, y + H / 2 + 0.5); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.arc(W - 9, y + H / 2, 4.4, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
  ctx.beginPath(); ctx.arc(W - 9, y + H / 2, 2.2, 0, Math.PI * 2); ctx.fillStyle = plate; ctx.fill();
  y += H;
  if (stats.length) {
    roundRect(ctx, 5, y - 1, W - 10, stripH, 0); ctx.fillStyle = 'rgba(10,16,28,.9)'; ctx.fill();
    let sx = 9;
    ctx.font = smallFont;
    for (const [icon, v] of stats) {
      ctx.beginPath(); ctx.arc(sx + 3, y + 5.5, 3, 0, Math.PI * 2); ctx.fillStyle = STAT_ICON[icon] ?? '#ccc'; ctx.fill();
      ctx.fillStyle = '#dde3ea'; ctx.fillText(v, sx + 9, y + 6);
      sx += ctx.measureText(v).width + 16;
    }
  }
  return image(c);
}

// ---- Yield plates ---------------------------------------------------------------------------------
/** Key: y:<food>:<production>:<gold text> (gold is an amount such as 840 or 21.7K). */
export function yieldImage(key: string): Img {
  const [, f, p, g] = key.split(':');
  const font = '800 8px system-ui, sans-serif', m = canvas(1, 1)[1];
  m.font = font;
  const items = ([[f, '#7fc35a', '#1f3d12'], [p, '#e08a3c', '#3d1f08'], [g, '#f2cf4a', '#3d3008']] as [string, string, string][])
    .filter(([v]) => v && v !== '0').map(([v, fill, ink]) => ({ v, fill, ink, w: Math.max(12, m.measureText(v).width + 6) }));
  const W = items.reduce((s, it) => s + it.w + 3, 0) + 3, H = 15;
  const [c, ctx] = canvas(Math.max(W, 8), H);
  roundRect(ctx, 0, 0, Math.max(W, 8), H, 4); ctx.fillStyle = 'rgba(12,18,30,.75)'; ctx.fill();
  let x = 3;
  for (const it of items) {
    roundRect(ctx, x, 1.5, it.w, 12, 6); ctx.fillStyle = it.fill; ctx.fill();
    ctx.fillStyle = it.ink; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(it.v, x + it.w / 2, H / 2 + 0.5);
    x += it.w + 3;
  }
  return image(c);
}
