/**
 * The hex board's labels and markers (docs/TILES.md; land, sea and cities are in scenery.ts):
 * district medallions, wonder medallions, city banners and yield plates, all drawn on canvases at run
 * time. No image files and nothing copied from any game; the look follows the owner's reference
 * (painterly strategy-map style) with our own drawing.
 * Images are made on demand from their key (MapLibre's missing-image resolver).
 */
export const ART_PX = 100; // drawn size in CSS pixels (the hex is ART_PX across, flat side to flat side)
const RATIO = 2;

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
/** District marker with its label plaque. Key: d:<kind>:<label>. */
export function districtImage(key: string): Img {
  const [, kind, ...rest] = key.split(':');
  const label = rest.join(':');
  const m = canvas(1, 1)[1];
  m.font = `700 9px ${SERIF}`;
  const tw = m.measureText(label).width + 12, W = Math.max(40, tw), H = 46;
  const [c, ctx] = canvas(W, H);
  medal(ctx, W / 2, 15, 12, kind);
  roundRect(ctx, (W - tw) / 2, 30, tw, 13, 3); ctx.fillStyle = 'rgba(16,24,36,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(214,190,130,.6)'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.fillStyle = '#efe4c4'; ctx.font = `700 9px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, W / 2, 37);
  return image(c);
}

// ---- City banners -------------------------------------------------------------------------------------
export interface BannerSpec { name: string; pop: string; colour: string; growth?: string; tag?: string; stats?: [string, string][] }
const STAT_ICON: Record<string, string> = { gdp: '#f0c75a', food: '#8fd05e', prod: '#e8954a', rank: '#cfd8e6', people: '#9cc8ea' };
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
  roundRect(ctx, 1, y, W - 2, H, 4); ctx.fillStyle = 'rgba(17,27,48,.95)'; ctx.fill();
  ctx.strokeStyle = 'rgba(210,186,128,.85)'; ctx.lineWidth = 0.9; ctx.stroke();
  roundRect(ctx, 2.5, y + 1.5, popW, H - 3, 3); ctx.fillStyle = spec.colour; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(3, y + 2, popW - 1, (H - 3) / 2);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#fff'; ctx.font = popFont; ctx.fillText(spec.pop, 6, y + H / 2 + 0.5);
  ctx.beginPath(); ctx.moveTo(popW - 6, y + H / 2 - 1.5); ctx.lineTo(popW - 2, y + H / 2 - 1.5); ctx.lineTo(popW - 4, y + H / 2 + 1.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f1e7c9'; ctx.font = nameFont;
  let x = popW + 10;
  for (const ch of name) { ctx.fillText(ch, x, y + H / 2 + 0.5); x += ctx.measureText(ch).width * 1.1; }
  if (spec.growth) { ctx.font = smallFont; ctx.fillStyle = spec.growth.startsWith('−') ? '#f0a08a' : '#a8e08a'; ctx.fillText(spec.growth, x + 6, y + H / 2 + 0.5); }
  ctx.beginPath(); ctx.arc(W - 9, y + H / 2, 4.6, 0, Math.PI * 2); ctx.fillStyle = '#c9a85c'; ctx.fill();
  ctx.beginPath(); ctx.arc(W - 9, y + H / 2, 2.2, 0, Math.PI * 2); ctx.fillStyle = '#2a2416'; ctx.fill();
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
