/** The pieces of building by hand: their names for the tray, and their models (made.ts says where they stand). */
import { CELL, SPAN } from './made.ts';
import type { Shape } from './shape.ts';

export interface HandItem { id: string; name: string; tab: HandTab; /** What goes in the value, and the model of its picture. */ value: string; model: string; pack?: string }
export const HAND_TABS = ['Walls', 'Doors', 'Floors', 'Roofs', 'Furniture', 'Garden'] as const;
export type HandTab = (typeof HAND_TABS)[number];
const WALLS: Record<string, [name: string, outside: string, trim: string, pack?: string]> = {
  cream: ['Cream plaster', '#f3ead0/plaster', '#d9c9a4'], sage: ['Sage boards', '#9db98c/siding', '#f4ead4'], blue: ['Blue boards', '#7fa3b4/siding', '#f4ead4'], rose: ['Rose plaster', '#e3a48c/plaster', '#f4ead4'],
  brick: ['Brick', '#b05a42/brick', '#e4d6b6'], stone: ['Stone', '#c3b69c/stone', '#a99c82'], wood: ['Timber', '#a8774a/plank', '#7a5232'], glass: ['Glass', '#9cd0de/pane', '#5f7078'],
  white: ['Whitewash', '#f8f5ea/plaster', '#efe9d8', 'east'], honey: ['Honey stone', '#e2c48a/stone', '#c9a868', 'east'],
};
const OPENINGS: Record<string, [name: string, pack?: string]> = { door: ['Door'], glassdoor: ['Glass door'], window: ['Window'], wide: ['Wide window'], gap: ['Doorway'], arch: ['Arch', 'east'], blueshut: ['Blue shutters', 'east'] };
const FLOORS: Record<string, [name: string, colour: string, pack?: string]> = {
  oak: ['Oak boards', '#c08a54/plank'], dark: ['Dark boards', '#7a5236/plank'], tiles: ['White tiles', '#eef0ea'], check: ['Checkered', '#e9e2d0'], carpet: ['Blue carpet', '#6f93ad/gravel'], rugred: ['Red carpet', '#b0584a/gravel'], paving: ['Paving', '#cfc4ac/paving'], deck: ['Deck', '#b78d62/plank'], lawn: ['Lawn', '#86ab50/foliage'], pool: ['Pool', '#4fb4cc'],
  mosaic: ['Mosaic', '#f0e6cf', 'east'], cotto: ['Terracotta', '#c9764c/paving', 'east'],
};
const ROOFS: Record<string, [name: string, colour: string, pack?: string]> = {
  red: ['Red tiles', '#c45a38/tile'], slate: ['Slate', '#5b6f82'], brown: ['Shingles', '#7a5a44'], green: ['Green metal', '#5f9c86/metal'], hip: ['Hipped', '#a8503a/tile'], flat: ['Terrace', '#a09382/gravel'],
  dome: ['Blue dome', '#2f7fc0', 'east'], vault: ['White vault', '#f8f5ea', 'east'],
};
const THINGS: Record<string, [name: string, tab: 'Furniture' | 'Garden', pack?: string]> = {
  bed: ['Bed', 'Furniture'], sofa: ['Sofa', 'Furniture'], armchair: ['Armchair', 'Furniture'], table: ['Table', 'Furniture'], chair: ['Chair', 'Furniture'], desk: ['Desk', 'Furniture'], shelf: ['Bookshelf', 'Furniture'], tv: ['Television', 'Furniture'], counter: ['Counter', 'Furniture'], stove: ['Stove', 'Furniture'], sink: ['Sink', 'Furniture'], fridge: ['Fridge', 'Furniture'], bath: ['Bath', 'Furniture'], toilet: ['Toilet', 'Furniture'], standlamp: ['Floor lamp', 'Furniture'], rug: ['Rug', 'Furniture'], pot: ['Pot plant', 'Furniture'], stairs: ['Stairs', 'Furniture'],
  tree: ['Tree', 'Garden'], shrub: ['Shrub', 'Garden'], blooms: ['Flowers', 'Garden'], seat: ['Bench', 'Garden'], parasol: ['Parasol', 'Garden'], grill: ['Barbecue', 'Garden'], tub: ['Hot tub', 'Garden'], lantern: ['Lantern', 'Garden'], car: ['Car', 'Garden'], post: ['Letterbox', 'Garden'],
  olive: ['Olive tree', 'Garden', 'east'], pergola: ['Vine pergola', 'Garden', 'east'], basin: ['Court fountain', 'Garden', 'east'], jar: ['Clay jars', 'Garden', 'east'], cushions: ['Floor cushions', 'Furniture', 'east'],
};
export const HAND: HandItem[] = [
  ...Object.entries(WALLS).map(([id, [name, , , pack]]): HandItem => ({ id: `w-${id}`, name, tab: 'Walls', value: `${id}|wall`, model: `wall:${id}:wall:4`, pack })),
  { id: 'w-fence', name: 'Picket fence', tab: 'Walls', value: 'cream|fence', model: 'wall:cream:fence:4' }, { id: 'w-hedge', name: 'Hedge', tab: 'Walls', value: 'cream|hedge', model: 'wall:cream:hedge:4' },
  ...Object.entries(OPENINGS).map(([id, [name, pack]]): HandItem => ({ id: `o-${id}`, name, tab: 'Doors', value: id, model: `wall:${pack ? 'white' : 'cream'}:${id}:1`, pack })),
  ...Object.entries(FLOORS).map(([id, [name, , pack]]): HandItem => ({ id: `f-${id}`, name, tab: 'Floors', value: id, model: `floor:${id}:3`, pack })),
  ...Object.entries(ROOFS).map(([id, [name, , pack]]): HandItem => ({ id: `r-${id}`, name, tab: 'Roofs', value: id, model: `roof:${id}:6:5`, pack })),
  ...Object.entries(THINGS).map(([id, [name, tab, pack]]): HandItem => ({ id: `i-${id}`, name, tab, value: id, model: `thing:${id}`, pack })),
];
export const handItem = (id: string): HandItem => HAND.find((h) => h.id === id)!;
const has = (list: object, key: string): boolean => Object.prototype.hasOwnProperty.call(list, key);
/** Whether a saved piece is one we know. */
export function known(kind: string, value: string): boolean {
  const [a, b, c] = value.split('|'), size = (v: string): boolean => /^\d+$/.test(v) && Number(v) > 0 && Number(v) <= 64;
  if (kind === 'w') return has(WALLS, a) && (b === 'wall' || b === 'fence' || b === 'hedge' || has(OPENINGS, b ?? ''));
  if (kind === 'f') return has(FLOORS, a);
  if (kind === 'i') return has(THINGS, a) && /^[0-3]$/.test(b);
  return kind === 'r' && has(ROOFS, a) && size(b) && size(c);
}

const HIGH = 0.2, THICK = 0.018, TRIM = '#f4ead4', DARK = '#4a4640', STEEL = '#c3ccd0', LINEN = '#f4efe2';
function wall(s: Shape, skin: string, kind: string, n: number): void {
  const [, face, trim] = WALLS[skin], w = n * CELL; s.lit = 0.3;
  if (kind === 'fence') { for (const y of [0.02, 0.05]) s.box(0, y, 0, w, 0.01, 0.007, TRIM); for (let i = 0; i < n * 4; i++) s.box(((i + 0.5) / (n * 4) - 0.5) * w, 0, 0.005, 0.017, 0.072, 0.006, TRIM); return; }
  if (kind === 'hedge') { s.box(0, 0, 0, w, 0.075, 0.05, '#3f7434/foliage', '#7da844/foliage'); for (let i = 0; i < n * 2; i++) s.clump(((i + 0.5) / (n * 2) - 0.5) * w, 0.065, 0, 0.042, '#3f7434', '#8db648', 5, 0.6); return; }
  if (kind === 'low') { s.box(0, 0, 0, w, 0.035, THICK, face, trim); return; }
  const slab = (x: number, y: number, wide: number, h: number): void => s.box(x, y, 0, wide, h, THICK, face, trim);
  if (kind === 'wall') { if (skin === 'glass') { s.box(0, 0, 0, w, 0.012, THICK, trim); s.box(0, 0.012, 0, w, HIGH - 0.024, 0.006, '#9cd0de/pane'); s.box(0, HIGH - 0.012, 0, w, 0.012, THICK, trim); for (let i = 0; i <= n; i++) s.box((i / n - 0.5) * w, 0, 0, 0.007, HIGH, 0.012, trim); } else { slab(0, 0, w, HIGH); for (const q of [-1, 1]) s.box(0, 0, q * (THICK / 2), w, 0.014, 0.006, trim); } return; }
  // An opening: the wall round it, then what fills it.
  const door = kind === 'door' || kind === 'glassdoor' || kind === 'gap' || kind === 'arch', ow = kind === 'wide' ? 0.108 : door ? 0.082 : 0.07, low = door ? 0 : kind === 'wide' ? 0.05 : 0.065, high = 0.158, side = (w - ow) / 2;
  for (const q of [-1, 1]) slab(q * (ow + side) / 2, 0, side, HIGH);
  slab(0, high, ow, HIGH - high); if (low) slab(0, 0, ow, low);
  if (kind === 'gap') return;
  if (kind === 'arch') { for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (i / 4) * (Math.PI / 2), x = Math.cos(a) * ow / 2; s.box(q * (x / 2 + ow / 4), high - 0.036 + Math.sin(a) * 0.036, 0, ow / 2 - x + 0.002, 0.012, THICK, face, trim); } for (const q of [-1, 1]) s.box(q * (ow / 2 + 0.004), 0, 0, 0.01, high - 0.03, THICK + 0.008, trim); return; }
  for (const q of [-1, 1]) { s.box(q * (ow / 2 - 0.003), low, 0, 0.01, high - low, THICK + 0.01, TRIM); s.box(0, high - 0.006, q * 0.001, ow + 0.014, 0.012, THICK + 0.01, TRIM); }
  if (kind === 'door') { s.box(0, 0, 0, ow - 0.012, high - 0.006, 0.01, '#a8402e/plank'); for (const q of [-1, 1]) { s.box(0.024, 0.07, q * 0.009, 0.008, 0.009, 0.008, '#e3b23e'); s.box(0, 0.105, q * 0.005, 0.04, 0.03, 0.004, '#8cc0d2/pane'); } return; }
  s.box(0, low, 0, ow - 0.012, high - low - 0.006, 0.005, '#8cc8dc/pane'); s.box(0, low, 0, 0.006, high - low, 0.012, TRIM);
  if (!door) for (const q of [-1, 1]) s.box(0, low - 0.006, q * 0.013, ow + 0.016, 0.01, 0.012, TRIM);
  if (kind === 'blueshut') for (const q of [-1, 1]) s.box(q * (ow / 2 + 0.013), low, 0.013, 0.024, high - low, 0.008, '#2f74b5/plank');
}
function floor(s: Shape, id: string, n: number): void {
  const colour = FLOORS[id][1], w = n * CELL;
  if (id === 'pool') { s.box(0, 0.002, 0, w, 0.006, CELL, '#e6e0d0', '#4fb4cc'); for (let i = 0; i < n; i++) s.box((i + 0.5 - n / 2) * CELL + 0.01, 0.008, 0.02, 0.05, 0.001, 0.008, '#a9e2ea'); return; }
  s.box(0, 0.002, 0, w, 0.008, CELL, colour.slice(0, 7), id === 'tiles' || id === 'check' || id === 'mosaic' ? '#a9a596' : colour);
  if (id === 'tiles' || id === 'check' || id === 'mosaic') { const k = id === 'mosaic' ? 3 : 2, side = CELL / k; for (let i = 0; i < n * k; i++) for (let j = 0; j < k; j++) { const odd = (i + j) % 2 === 0; s.box((i + 0.5) * side - w / 2, 0.009, (j + 0.5 - k / 2) * side, side - 0.004, 0.002, side - 0.004, id === 'tiles' ? '#eef0ea' : id === 'check' ? (odd ? '#f0ead8' : '#3f4650') : ['#2f74b5', '#f4ead4', '#d9803c', '#3f9a94'][(i * 2 + j * 3 + (odd ? 1 : 0)) % 4]); } }
}
function roof(s: Shape, id: string, across: number, deep: number): void {
  const colour = ROOFS[id][1], w = across * CELL, d = deep * CELL, least = Math.min(w, d), high = Math.min(0.34, least * 0.42);
  // Raised a little, so that the kit does not take it for something on the ground.
  s.at(0, -0.008, 0, 0, () => {
    if (id === 'flat') { s.box(0, 0.051, 0, 0.001, 0.001, 0.001, TRIM); s.box(0, 0.008, 0, w + 0.03, 0.014, d + 0.03, TRIM, colour); s.rim(0, 0.022, 0, w + 0.03, d + 0.03, 0.045, TRIM); return; }
    if (id === 'dome') { s.box(0, 0.008, 0, w + 0.03, 0.014, d + 0.03, '#f8f5ea'); s.drum(0, 0.022, 0, least * 0.45, least * 0.45, 0.05, '#f8f5ea', '#f8f5ea', 18); s.dome(0, 0.072, 0, least * 0.44, colour, 0.95, 18); s.drum(0, 0.07 + least * 0.41, 0, 0.012, 0.004, 0.05, '#e3b23e', '#e3b23e', 6); return; }
    if (id === 'vault') { const long = w >= d; s.at(0, 0, 0, long ? 0 : 1, () => { const a = long ? w : d, b = long ? d : w, pts: [number, number, number][] = [], sides = 9; for (const x of [-a / 2 - 0.015, a / 2 + 0.015]) for (let i = 0; i <= sides; i++) { const q = (i / sides) * Math.PI; pts.push([x, 0.008 + Math.sin(q) * b * 0.34, Math.cos(q) * (b / 2 + 0.015)]); } const n = sides + 1; s.solid(pts, [...Array.from({ length: sides }, (_, i) => [i, i + 1, i + 1 + n, i + n]), Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => i + n)], '#f8f5ea/plaster', true, (i) => i < sides); }); return; }
    if (id === 'hip') { if (w >= d) s.gable(0, 0.008, 0, w + 0.07, high * 0.8, d + 0.07, colour, colour, least * 0.42); else s.gableNS(0, 0.008, 0, w + 0.07, high * 0.8, d + 0.07, colour, colour, least * 0.42); return; }
    if (w >= d) s.gable(0, 0.008, 0, w + 0.07, high, d + 0.05, colour, TRIM); else s.gableNS(0, 0.008, 0, w + 0.05, high, d + 0.07, colour, TRIM);
  });
}
const leafy = (s: Shape, x: number, y: number, z: number, r: number, dark = '#2c6236', light = '#8ab445'): void => s.clump(x, y, z, r, dark, light, 9);
const legs = (s: Shape, w: number, d: number, h: number, c: string): void => { for (const p of [-1, 1]) for (const q of [-1, 1]) s.box(p * (w / 2 - 0.006), 0, q * (d / 2 - 0.006), 0.009, h, 0.009, c); };
const DRAW: Record<string, (s: Shape) => void> = {
  bed: (s) => { s.box(0, 0, 0, 0.18, 0.028, 0.226, '#8f603a'); s.box(0, 0, -0.112, 0.19, 0.085, 0.012, '#8f603a/plank'); s.box(0, 0.028, 0.005, 0.17, 0.022, 0.212, LINEN); s.box(0, 0.032, 0.04, 0.178, 0.024, 0.146, '#4f8fae'); s.box(0, 0.054, -0.03, 0.178, 0.006, 0.02, '#f0d9a0'); for (const q of [-1, 1]) s.box(q * 0.042, 0.05, -0.08, 0.066, 0.014, 0.036, '#ffffff'); },
  sofa: (s) => { s.box(0, 0.01, 0, 0.21, 0.03, 0.085, '#d9803c'); s.box(0, 0.03, -0.034, 0.21, 0.05, 0.024, '#d9803c'); for (const q of [-1, 1]) { s.box(q * 0.098, 0.01, 0, 0.022, 0.05, 0.09, '#c76f30'); s.box(q * 0.045, 0.04, 0.008, 0.085, 0.014, 0.062, '#e8955a'); } s.box(-0.06, 0.054, -0.012, 0.036, 0.034, 0.012, '#3f8a94'); },
  armchair: (s) => { s.box(0, 0.01, 0, 0.09, 0.03, 0.085, '#4f8f7a'); s.box(0, 0.03, -0.034, 0.09, 0.055, 0.02, '#4f8f7a'); for (const q of [-1, 1]) s.box(q * 0.04, 0.01, 0.004, 0.016, 0.048, 0.08, '#3f7a68'); s.box(0, 0.04, 0.008, 0.06, 0.012, 0.06, '#6fae96'); },
  table: (s) => { legs(s, 0.2, 0.09, 0.062, '#8f603a'); s.box(0, 0.062, 0, 0.21, 0.01, 0.1, '#b9814c/plank'); s.drum(0, 0.072, 0, 0.016, 0.022, 0.012, '#e9e2d0', '#d9553f', 8); },
  chair: (s) => { legs(s, 0.05, 0.05, 0.036, '#8f603a'); s.box(0, 0.036, 0, 0.054, 0.008, 0.054, '#c98f58'); s.box(0, 0.044, -0.023, 0.054, 0.052, 0.008, '#c98f58'); },
  desk: (s) => { s.box(-0.04, 0, 0, 0.034, 0.06, 0.06, '#e6dcc6'); s.box(0.053, 0, 0, 0.008, 0.06, 0.06, '#e6dcc6'); s.box(0, 0.06, 0, 0.12, 0.009, 0.07, '#b9814c/plank'); s.box(0.01, 0.069, -0.015, 0.05, 0.034, 0.005, DARK); s.patch('s', 0.01, 0.087, -0.0125, 0.044, 0.027, '#8fd0e6/display', 0.001); },
  shelf: (s) => { s.box(0, 0, -0.04, 0.115, 0.165, 0.008, '#8f603a'); for (const q of [-1, 1]) s.box(q * 0.054, 0, -0.022, 0.008, 0.165, 0.04, '#a8734a'); for (let k = 0; k < 5; k++) { s.box(0, 0.002 + k * 0.039, -0.022, 0.11, 0.006, 0.04, '#a8734a'); if (k < 4) for (let i = 0; i < 8; i++) s.box(-0.042 + i * 0.012, 0.008 + k * 0.039, -0.022, 0.01, 0.02 + ((i * 7 + k * 3) % 5) * 0.002, 0.026, ['#b5483a', '#3f7a94', '#e0a63c', '#5b8f58', '#efe4cb'][(i + k * 2) % 5]); } },
  tv: (s) => { s.box(0, 0, -0.02, 0.12, 0.032, 0.04, '#a8734a'); s.box(0, 0.036, -0.022, 0.115, 0.062, 0.006, '#2a2c30'); s.patch('s', 0, 0.067, -0.019, 0.107, 0.054, '#5a9cc0/display', 0.001); },
  counter: (s) => { s.box(0, 0, -0.018, 0.125, 0.062, 0.08, '#efe8d8'); s.box(0, 0.062, -0.016, 0.125, 0.008, 0.086, '#6b6a68'); for (const q of [-1, 1]) { s.patch('s', q * 0.03, 0.031, 0.022, 0.05, 0.05, '#e0d7c2', 0.001); s.box(q * 0.012, 0.04, 0.025, 0.004, 0.012, 0.004, DARK); } },
  stove: (s) => { s.box(0, 0, -0.018, 0.118, 0.066, 0.08, STEEL); s.box(0, 0.066, -0.018, 0.118, 0.004, 0.08, '#2f3236'); for (const p of [-1, 1]) for (const q of [-1, 1]) s.drum(p * 0.028, 0.07, -0.018 + q * 0.019, 0.014, 0.014, 0.003, '#5a5f64', '#1f2124', 8); s.patch('s', 0, 0.028, 0.022, 0.09, 0.034, '#2f3a42/pane', 0.001); s.box(0, 0.05, 0.026, 0.09, 0.004, 0.005, '#f0f0ec'); },
  sink: (s) => { DRAW.counter(s); s.box(0, 0.07, -0.012, 0.07, 0.002, 0.044, STEEL); s.box(0, 0.071, -0.012, 0.058, 0.002, 0.034, '#8b979c'); s.limb([0, 0.07, -0.042], [0, 0.1, -0.042], 0.004, 0.004, STEEL); s.limb([0, 0.1, -0.042], [0, 0.094, -0.018], 0.004, 0.003, STEEL); },
  fridge: (s) => { s.box(0, 0, -0.015, 0.09, 0.158, 0.08, '#eef0ee'); s.box(0, 0.103, 0.026, 0.088, 0.002, 0.002, '#9aa2a4'); for (const y of [0.05, 0.115]) s.box(-0.034, y, 0.028, 0.005, 0.03, 0.006, '#9aa2a4'); },
  bath: (s) => { s.box(0, 0, 0, 0.21, 0.045, 0.095, '#f4f4f0'); s.box(0, 0.045, 0, 0.21, 0.006, 0.095, '#ffffff'); s.patch('up', 0, 0.051, 0, 0.18, 0.066, '#8fd0de', 0.001); s.limb([-0.095, 0.05, 0], [-0.08, 0.075, 0], 0.005, 0.004, STEEL); },
  toilet: (s) => { s.box(0, 0.03, -0.038, 0.05, 0.05, 0.02, '#f4f4f0'); s.drum(0, 0, 0, 0.017, 0.026, 0.036, '#f4f4f0', '#ffffff', 10); s.drum(0, 0.036, 0, 0.029, 0.029, 0.007, '#ffffff', '#e4ebec', 12); },
  standlamp: (s) => { s.drum(0, 0, 0, 0.018, 0.016, 0.005, DARK, DARK, 10); s.drum(0, 0, 0, 0.003, 0.003, 0.12, DARK, DARK, 5); s.drum(0, 0.115, 0, 0.026, 0.018, 0.032, '#ffe9b0/glow', '#ffe9b0/glow', 12); },
  rug: (s) => { s.box(0, 0.01, 0, 0.225, 0.003, 0.16, '#b0483e'); s.box(0, 0.013, 0, 0.2, 0.001, 0.136, '#efd9a8'); s.box(0, 0.014, 0, 0.18, 0.001, 0.118, '#3f6f8a'); s.box(0, 0.015, 0, 0.07, 0.001, 0.05, '#efd9a8'); },
  pot: (s) => { s.drum(0, 0, 0, 0.018, 0.026, 0.035, '#c9764c', '#5b4330', 10); leafy(s, 0, 0.075, 0, 0.042); },
  stairs: (s) => { for (let i = 0; i < 7; i++) s.box(0, i * 0.03, 0.055 - i * 0.018, 0.1, 0.03, 0.018, '#b9814c/plank'); },
  tree: (s) => { s.drum(0, 0, 0, 0.022, 0.014, 0.16, '#6b4a33/plank', '#6b4a33', 7); leafy(s, 0, 0.26, 0, 0.1); leafy(s, 0.06, 0.2, 0.04, 0.075); leafy(s, -0.06, 0.2, -0.02, 0.078); },
  shrub: (s) => leafy(s, 0, 0.035, 0, 0.055), blooms: (s) => { s.box(0, 0, 0, 0.11, 0.014, 0.08, '#5b4330'); for (let i = 0; i < 9; i++) { const x = -0.04 + (i % 3) * 0.04, z = -0.025 + Math.floor(i / 3) * 0.025; s.tuft(x, 0.01, z, 0.034, '#5d9438/tuft'); s.drum(x, 0.034, z, 0.005, 0.011, 0.009, ['#e0503c', '#f3b72f', '#e98f9d'][i % 3], ['#e0503c', '#f3b72f', '#e98f9d'][i % 3], 5); } },
  seat: (s) => { s.box(0, 0.03, 0, 0.11, 0.01, 0.036, '#a87445/plank'); s.box(0, 0.044, -0.017, 0.11, 0.034, 0.008, '#a87445/plank'); for (const q of [-1, 1]) s.box(q * 0.046, 0, 0, 0.008, 0.032, 0.034, DARK); },
  parasol: (s) => { s.drum(0, 0, 0, 0.005, 0.005, 0.16, '#e6e0d0', '#e6e0d0', 6); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283; s.solid([[Math.cos(a) * 0.11, 0.145, Math.sin(a) * 0.11], [Math.cos(b) * 0.11, 0.145, Math.sin(b) * 0.11], [0, 0.19, 0], [0, 0.15, 0]], [[0, 1, 2], [0, 1, 3]], i % 2 ? '#f4ead4' : '#e0912a'); } s.drum(0, 0.05, 0, 0.045, 0.045, 0.008, '#f0ead8', '#f0ead8', 12); },
  grill: (s) => { legs(s, 0.05, 0.04, 0.045, DARK); s.drum(0, 0.042, 0, 0.022, 0.034, 0.022, '#33363a', '#d9803c', 10); s.dome(0, 0.066, -0.004, 0.033, '#b5483a', 0.7, 10); },
  tub: (s) => { s.drum(0, 0, 0, 0.1, 0.1, 0.055, '#a8734a/plank', '#8f603a', 16); s.drum(0, 0.052, 0, 0.088, 0.088, 0.006, '#6fc4d8', '#8fdcea', 16); }, lantern: (s) => { s.drum(0, 0, 0, 0.006, 0.005, 0.12, DARK, DARK, 6); s.box(0, 0.12, 0, 0.022, 0.026, 0.022, '#ffe3a0/glow', DARK); },
  car: (s) => { for (const p of [-1, 1]) for (const q of [-1, 1]) s.at(p * 0.056, 0.022, q * 0.075, 0, () => s.limb([-0.01, 0, 0], [0.01, 0, 0], 0.022, 0.022, '#2f2c2a', 10)); s.box(0, 0.02, 0, 0.118, 0.034, 0.25, '#d9553f'); s.solid([[-0.054, 0.054, -0.085], [0.054, 0.054, -0.085], [0.054, 0.054, 0.05], [-0.054, 0.054, 0.05], [-0.043, 0.092, -0.06], [0.043, 0.092, -0.06], [0.043, 0.092, 0.01], [-0.043, 0.092, 0.01]], [[7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], (i) => (i ? '#6f97a8/pane' : '#d9553f')); for (const q of [-1, 1]) s.box(q * 0.042, 0.036, 0.125, 0.02, 0.01, 0.004, '#fff0c0/glow'); },
  post: (s) => { s.box(0, 0, 0, 0.01, 0.06, 0.01, '#8f603a'); s.box(0, 0.06, 0, 0.026, 0.024, 0.042, '#3a6cab'); s.box(0.015, 0.075, 0.005, 0.003, 0.018, 0.008, '#d9553f'); },
  olive: (s) => { s.drum(0, 0, 0, 0.034, 0.02, 0.1, '#8a7a62/plank', '#8a7a62', 7); s.limb([0, 0.09, 0], [0.05, 0.17, 0.01], 0.016, 0.01, '#8a7a62'); s.limb([0, 0.09, 0], [-0.045, 0.18, -0.01], 0.016, 0.01, '#8a7a62'); leafy(s, 0.05, 0.2, 0.01, 0.075, '#5a7050', '#b4c08a'); leafy(s, -0.05, 0.215, -0.01, 0.08, '#5a7050', '#b4c08a'); leafy(s, 0, 0.26, 0.01, 0.06, '#5a7050', '#c2cc98'); },
  pergola: (s) => { for (const p of [-1, 1]) for (const q of [-1, 1]) s.box(p * 0.165, 0, q * 0.105, 0.014, 0.17, 0.014, '#f8f5ea'); for (let i = 0; i < 8; i++) s.box(-0.168 + i * 0.048, 0.17, 0, 0.01, 0.012, 0.26, '#a8774a'); for (const [x, z] of [[-0.12, -0.07], [-0.03, 0.05], [0.07, -0.04], [0.14, 0.06], [-0.14, 0.07], [0.02, -0.08]]) leafy(s, x, 0.185, z, 0.05, '#7a3a62', '#e86aa0'); },
  basin: (s) => { s.drum(0, 0, 0, 0.11, 0.11, 0.03, '#e2c48a', '#e2c48a', 8); s.drum(0, 0.027, 0, 0.096, 0.096, 0.004, '#4fa8c0', '#4fa8c0', 8); s.drum(0, 0.03, 0, 0.012, 0.01, 0.05, '#e2c48a', '#e2c48a', 8); s.drum(0, 0.078, 0, 0.018, 0.042, 0.012, '#e2c48a', '#8fd4e0', 10); }, jar: (s) => { for (const [x, z, k] of [[-0.026, 0, 1.1], [0.03, 0.016, 0.8], [0.018, -0.03, 0.65]]) { s.drum(x, 0, z, 0.012 * k, 0.026 * k, 0.035 * k, '#c9764c', '#c9764c', 10); s.drum(x, 0.035 * k, z, 0.026 * k, 0.012 * k, 0.024 * k, '#d98a5c', '#d98a5c', 10); s.drum(x, 0.058 * k, z, 0.012 * k, 0.017 * k, 0.01 * k, '#c9764c', '#4a3428', 10); } },
  cushions: (s) => { s.box(0, 0, 0, 0.12, 0.018, 0.06, '#b0483e'); s.box(0, 0.018, -0.022, 0.12, 0.026, 0.016, '#2f74b5'); for (const x of [-0.036, 0.036]) s.box(x, 0.018, 0.012, 0.03, 0.012, 0.028, '#e0a63c'); },
};
export function pieceModel(name: string): ((s: Shape) => void) | undefined {
  const [kind, id, a, b] = name.split(':');
  if (kind === 'wall') return (s) => wall(s, id, a, Number(b));
  if (kind === 'post') { const h = a === 'low' ? 0.036 : HIGH + 0.001; return (s) => s.box(0, 0, 0, THICK + 0.004, h, THICK + 0.004, id === 'glass' ? WALLS.glass[2] : WALLS[id][2]); }
  if (kind === 'floor') return (s) => floor(s, id, Number(a));
  if (kind === 'roof') return (s) => roof(s, id, Number(a), Number(b));
  return kind === 'thing' ? DRAW[id] : undefined;
}
export const spanOf = (value: string, turn: number): [number, number] => { const [w, d] = SPAN[value] ?? [1, 1]; return turn % 2 ? [d, w] : [w, d]; };
