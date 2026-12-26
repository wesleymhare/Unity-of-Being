/** The resource markers on the Tiles board: a small picture for each resource, drawn here, in a style of your choice. */
import { DEPOSITS } from './deposits.ts';
import type { Img } from './art.ts';

const RING = { food: '#5f9a3c', strategic: '#7d3f34', luxury: '#7a4fa8' } as const;
/** Pictures on a 24 × 24 field, as [colour, path] layers from back to front. */
const GRAIN = 'M12 21V9M12 9q-3-2-1-6 3 3 1 6M12 13q-5 0-5-4 4 0 5 4M12 13q5 0 5-4-4 0-5 4M12 17q-5 0-5-4 4 0 5 4M12 17q5 0 5-4-4 0-5 4';
const ORE = 'M4 18l3-9 6-3 6 5 1 7z', GLINT = 'M8 15l2-4 3 1-1 4zM14 12l3 0 1 3-3 1z';
const LEAF = 'M5 19Q4 7 19 5q0 14-13 13zM5 19L14 10';
const BERRIES = 'M8 11a3 3 0 1 0 .1 0zM15 10a3 3 0 1 0 .1 0zM11.500 15a3 3 0 1 0 .1 0z';
const ART: Record<string, [string, string][]> = {
  wheat: [['#d9a92b', GRAIN]], rice: [['#7fae4e', GRAIN]], millet: [['#b9743a', 'M12 21V11M12 12q-5-2-3-9 3-2 6 0 2 7-3 9']],
  maize: [['#5f9a3c', 'M6 20Q5 10 11 8M18 20q1-10-5-12'], ['#f0b429', 'M12 3q4 3 3 14h-6Q8 6 12 3']],
  potato: [['#b98650', 'M5 14q0-6 7-7 8 0 7 6-1 6-8 6-6 0-6-5'], ['#7d5530', 'M9 12h1M14 11h1M12 15h1']],
  yam: [['#e6c93a', 'M5 7q3 11 14 11-3 3-9 1Q4 15 5 7']],
  cattle: [['#7a4a2c', 'M7 9q-4-1-4-5 4 3 6 3h6q2 0 6-3 0 4-4 5l-1 7q-4 6-8 0z'], ['#f2d7c0', 'M9 16h6v3H9z']],
  sheep: [['#ffffff', 'M5 12q-1-5 4-5 3-3 6 0 5 0 4 5 0 4-4 4H9q-4 0-4-4'], ['#3b3430', 'M17 9h4v4h-3zM8 16h1.500v4H8zM15 16h1.500v4H15z']],
  llama: [['#d8b98a', 'M8 20V9L7 4l3 2h1l1-2 .5 4 5 3v9h-2v-5h-5v5z']],
  fish: [['#3f8fb5', 'M3 12q7-8 13 0l5-4v8l-5-4q-6 8-13 0'], ['#ffffff', 'M7 11h1.500v1.500H7z']],
  deer: [['#8a5f35', 'M9 21l1-8-3-4h10l-3 4 1 8zM8 9Q5 7 5 3M8 6L5 6M16 9q3-2 3-6M16 6l3 0']],
  horses: [['#6b4226', 'M7 21q0-7 3-9l-5 1-1-3 6-5 1-3 3 3q5 5 5 16z']],
  copper: [['#c56a30', ORE], ['#f0a56a', GLINT]], tin: [['#8b9aa5', ORE], ['#dfe8ee', GLINT]], iron: [['#6e4a44', ORE], ['#c07a62', GLINT]],
  saltpetre: [['#d8d4b8', 'M4 19q8-14 16 0z'], ['#8d886a', 'M9 15h1M13 13h1M14 17h1']], coal: [['#24272d', ORE], ['#6a717c', GLINT]],
  oil: [['#1d2026', 'M12 3q7 9 7 12a7 6 0 0 1-14 0q0-3 7-12'], ['#7d8794', 'M8.500 14q0 4 3 4.500l0-1.500q-2 0-2-3z']],
  gas: [['#3f8fd0', 'M12 3q6 6 6 11a6 6 0 0 1-12 0q0-3 3-5 0 3 1.500 3Q13 8 12 3'], ['#c9ecff', 'M12 13q3 3 1.500 6h-3Q9 16 12 13']],
  aluminium: [['#b86a50', ORE], ['#e8b39f', GLINT]], rubber: [['#6d5a42', 'M9 3h6v18H9z'], ['#f5f1e4', 'M9 8l6 3v1.500L9 9.500zM12 12h1.500v6H12z']],
  uranium: [['#4f8a1e', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0'], ['#e9ff9a', 'M12 10.500L8 5a8 8 0 0 1 8 0zM13.500 13h6.500a8 8 0 0 1-4 6zM10.500 13L8 19a8 8 0 0 1-4-6z']],
  rareearth: [['#7d5fc4', ORE], ['#d8c9ff', GLINT]],
  gold: [['#c98f12', 'M3 17l2-5h6l2 5zM11 17l2-5h6l2 5zM7 11l2-5h6l2 5z'], ['#ffe27a', 'M6 13h4l.5 1h-5zM14 13h4l.5 1h-5zM10 7h4l.5 1h-5z']],
  silver: [['#8e9aa4', 'M3 17l2-5h6l2 5zM11 17l2-5h6l2 5zM7 11l2-5h6l2 5z'], ['#ffffff', 'M6 13h4l.5 1h-5zM14 13h4l.5 1h-5zM10 7h4l.5 1h-5z']],
  gems: [['#c2274f', 'M7 5h10l4 5-9 10L3 10z'], ['#ff9fb8', 'M7 5l2 5h6l2-5zM9 10l3 10 3-10z']],
  jade: [['#3c9a6a', 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0'], ['#d8f2e2', 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0']],
  pearls: [['#c9a9b8', 'M3 13q9-13 18 0-9 9-18 0'], ['#ffffff', 'M12 13m-3.500 0a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0']],
  amber: [['#e08a1e', 'M6 8l6-4 6 4 1 7-6 5-7-3z'], ['#ffd28a', 'M9 9l3-2 2 3-4 2z']], ivory: [['#c9b98a', 'M5 4q0 14 15 15Q9 20 4 12z'], ['#fffbe8', 'M5 4q1 12 13 14Q8 17 4.500 9z']],
  silk: [['#e07aa6', 'M5 6q7-4 14 0v12q-7-4-14 0z'], ['#ffd6e6', 'M8 6v10M12 5v10M16 6v10']], spices: [['#c23f1c', 'M7 5q2 0 3 2 9 2 9 12-12 0-12-11z'], ['#4f8a2c', 'M5 3l3 1 2 3-3 0z']],
  incense: [['#8a7440', 'M7 14h10l-2 6H9z'], ['#c9c4b4', 'M12 13q-4-3 0-5t0-5']], dyes: [['#4a3fb0', 'M5 9h14l-2 11H7z'], ['#8f86ff', 'M5 9q7-5 14 0-7 4-14 0']],
  wine: [['#7a1f45', BERRIES], ['#4f8a2c', 'M12 9V4l5-1-2 4z']], olives: [['#6f7f2c', 'M9 14a3 4 0 1 0 .1 0zM15.500 12a3 4 0 1 0 .1 0z'], ['#4f6a24', 'M4 8Q12 2 20 6 12 10 4 8']],
  salt: [['#c3ced6', 'M4 19q3-3 4-8 4-5 8 0 1 5 4 8z'], ['#ffffff', 'M8 15q1-4 4-6 3 2 4 6z']], furs: [['#5d4631', 'M8 3h8l1 4 4 1-2 6 1 6-5-2-3 3-3-3-5 2 1-6-2-6 4-1z']],
  tea: [['#4f8a2c', LEAF]], coffee: [['#5a3520', 'M12 4q7 3 6 10-2 6-7 6-6-2-5-9 1-5 6-7'], ['#d8b48c', 'M13 6q-4 4-1 7t-1 6']],
  cocoa: [['#8a4a22', 'M12 3q6 4 6 9t-6 9q-6-4-6-9t6-9'], ['#d09a5e', 'M12 4v16M9 7q-2 5 0 10M15 7q2 5 0 10']], sugar: [['#7fae4e', 'M8 21V4M12 21V3M16 21V5'], ['#dff0b8', 'M8 9h.1M12 8h.1M16 10h.1']],
  cotton: [['#6b4a2c', 'M12 21v-8'], ['#ffffff', 'M12 13a4 4 0 0 1-5-4 4 4 0 0 1 5-5 4 4 0 0 1 5 5 4 4 0 0 1-5 4']], marble: [['#e8e6e0', 'M4 18V9l8-4 8 4v9l-8 3z'], ['#a8a69e', 'M6 11l5 3-3 3M14 8l3 4-2 5']],
  porcelain: [['#ffffff', 'M9 3h6l-1 4q5 3 4 9l-3 5H9l-3-5Q5 10 10 7z'], ['#2f6fc0', 'M8 13q4-4 8 0-4 4-8 0']], tobacco: [['#8a6a2c', LEAF]],
  whales: [['#3f5f78', 'M3 13q4-7 12-5l3-3 3 1-2 5q0 6-8 7-7 0-8-5'], ['#d9ecf7', 'M4 14q4 3 10 2-4 3-8 1z']], timber: [['#7a4a28', 'M4 8h13v9H4z'], ['#d8a878', 'M17 12.500m-3.500 0a3.500 4.500 0 1 0 7 0a3.500 4.500 0 1 0-7 0']],
};
export const DRAWN = new Set(Object.keys(ART));
/** Marks drawn as strokes, because their paths are lines. */
const LINES = /^(M12 21V9M|M8 21V4|M8 6v10|M9 12h1|M9 15h1|M8 9h|M12 4v16|M12 13q-4-3|M13 6q|M6 20Q5|M12 21v-8|M6 11l5)/;

/** How the resources are drawn: cut paper, a trader's stamp, or the round medals the board began with. */
export const ICON_STYLES = { cutout: 'Cut paper', stamp: 'Trade stamps', medal: 'Medals' } as const;
export type IconStyle = keyof typeof ICON_STYLES;
const KEY = 'uob-resource-icons';
let style: IconStyle = 'cutout';
try { const kept = localStorage.getItem(KEY); if (kept && kept in ICON_STYLES) style = kept as IconStyle; } catch { /* a blocked store means the usual icons */ }
export const iconStyle = (): IconStyle => style;
export function setIconStyle(next: IconStyle): void {
  style = next;
  try { localStorage.setItem(KEY, next); } catch { /* kept for this visit only */ }
}

const SIZE = 52, field = document.createElement('canvas');
/** Sets the 24 × 24 field in the middle of the icon, `scale` to one. */
const frame = (g: CanvasRenderingContext2D, scale: number, y = 25): void => { g.setTransform(scale, 0, 0, scale, 26 - 12 * scale, y - 12 * scale); };
const shades = (hex: string, by: number): string => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by))).toString(16).padStart(2, '0')).join('')}`;
/** Lays the picture down, every layer in its own colour or all of them in one. */
function layers(g: CanvasRenderingContext2D, art: [string, string][], one?: string, grow = 0): void {
  for (const [colour, path] of art) {
    const p = new Path2D(path), line = LINES.test(path);
    g.strokeStyle = g.fillStyle = one ?? colour; g.lineWidth = (line ? 2 : 0) + grow;
    if (!line || path === GRAIN) g.fill(p);
    if (g.lineWidth) g.stroke(p);
  }
}

/** The thing itself, cut from paper: a thick cream edge, a lit side and a shaded one, and a tab in the colour of its kind. */
function cutout(g: CanvasRenderingContext2D, art: [string, string][], ring: string): void {
  g.shadowColor = 'rgba(8,14,20,.55)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
  frame(g, 1.72, 23); layers(g, art, '#fbf4e0', 4.4);
  g.shadowColor = 'transparent';
  const f = field.getContext('2d')!; field.width = field.height = SIZE; f.lineCap = f.lineJoin = 'round';
  frame(f, 1.72, 23); layers(f, art);
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-atop';
  f.fillStyle = 'rgba(20,14,30,.26)'; f.beginPath(); f.moveTo(40, 0); f.lineTo(52, 0); f.lineTo(52, 52); f.lineTo(16, 52); f.closePath(); f.fill();
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(field, 0, 0);
  g.beginPath(); g.roundRect(17, 45, 18, 5, 2.5); g.fillStyle = ring; g.fill(); g.strokeStyle = '#fbf4e0'; g.lineWidth = 1.4; g.stroke();
}

/** Pictures whose later layers stand outside the first, so a stamp needs them all in one colour. */
const OUTSIDE = new Set(['maize', 'sheep', 'incense', 'cotton', 'olives', 'wine', 'spices']);
/** A trader's mark: one block of the resource's own colour with the picture left in the bare paper. */
function stamp(g: CanvasRenderingContext2D, art: [string, string][], colour: string, ring: string, id: string): void {
  const block = (x: number, y: number, w: number, r: number): void => { g.beginPath(); g.roundRect(x, y, w, w, r); };
  const pale = parseInt(colour.slice(1, 3), 16) * 0.3 + parseInt(colour.slice(3, 5), 16) * 0.59 + parseInt(colour.slice(5, 7), 16) * 0.11 > 170;
  g.shadowColor = 'rgba(8,14,20,.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1.5;
  block(4, 4, 44, 7); g.fillStyle = ring; g.fill(); g.shadowColor = 'transparent';
  block(7, 7, 38, 4); g.fillStyle = colour; g.fill();
  frame(g, 1.36, 26);
  const whole = OUTSIDE.has(id), base = whole ? art : art.slice(0, 1), marks = whole ? [] : art.slice(1);
  layers(g, base, pale ? '#3a2a1c' : '#fdf6e4', 0.3); layers(g, marks, pale ? shades(colour, 1) : shades(colour, 0.72));
}

export function depositImage(key: string): Img | null {
  const d = DEPOSITS.find((x) => `r:${x.id}` === key);
  if (!d) return null;
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d')!, art = ART[d.id] ?? [];
  g.lineCap = g.lineJoin = 'round';
  if (style === 'medal') medal(g, art, RING[d.kind]);
  else if (style === 'stamp') stamp(g, art, d.colour, RING[d.kind], d.id);
  else cutout(g, art, RING[d.kind]);
  return { width: SIZE, height: SIZE, data: new Uint8Array(g.getImageData(0, 0, SIZE, SIZE).data.buffer) };
}

function medal(g: CanvasRenderingContext2D, art: [string, string][], ring: string): void {
  g.beginPath(); g.arc(26, 27, 23, 0, 7); g.fillStyle = 'rgba(10,18,26,.4)'; g.fill();
  g.beginPath(); g.arc(26, 25, 22, 0, 7); g.fillStyle = ring; g.fill();
  g.beginPath(); g.arc(26, 25, 18.5, 0, 7); g.fillStyle = '#f6eed6'; g.fill();
  frame(g, 1.32);
  for (const [colour, path] of art) {
    const p = new Path2D(path);
    if (LINES.test(path)) { g.strokeStyle = colour; g.lineWidth = 2; g.stroke(p); if (path === GRAIN) { g.fillStyle = colour; g.fill(p); } } else { g.fillStyle = colour; g.fill(p); g.strokeStyle = 'rgba(30,22,14,.45)'; g.lineWidth = 0.7; g.stroke(p); }
  }
}
