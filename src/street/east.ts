/** The Eastern Mediterranean pack: island whitewash, Levantine honey stone, Ottoman timber bays, and what goes with them. */
import type { Shape } from './shape.ts';
const WHITE = '#f8f5ea/plaster', PALE = '#f8f5ea', BLUE = '#2f74b5', HONEY = '#e2c48a/stone', SAND = '#e9d6ae', ROSE = '#eab093/plaster', TILE = '#c9643c/tile', GOLD = '#e3b23e', WOOD = '#8a5c38', TEAL = '#3f9a94', COURT = '#dcc9a2/paving';
const OLIVE: [string, string] = ['#5a7050', '#b4c08a'], BLOOM: [string, string] = ['#8a2f62', '#f070a8'], CITRUS: [string, string] = ['#28603a', '#7fb048'];
type V = [number, number, number];

function olive(s: Shape, x: number, z: number, k = 1): void {
  s.drum(x, 0, z, 0.032 * k, 0.018 * k, 0.12 * k, '#8a7a62/plank', '#8a7a62', 7);
  for (const [a, h] of [[0, 0.2], [2.1, 0.23], [4.2, 0.18]]) { const dx = Math.cos(a) * 0.07 * k, dz = Math.sin(a) * 0.07 * k; s.limb([x, 0.1 * k, z], [x + dx, h * k, z + dz], 0.014 * k, 0.007 * k, '#8a7a62'); s.clump(x + dx, (h + 0.04) * k, z + dz, 0.092 * k, ...OLIVE, 11); }
}
function orange(s: Shape, x: number, z: number, k = 1): void {
  s.drum(x, 0, z, 0.02 * k, 0.015 * k, 0.16 * k, '#7a5a3e/plank', '#7a5a3e', 6); s.clump(x, 0.25 * k, z, 0.125 * k, ...CITRUS, 16);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.2 + (i % 4) * 0.035; s.blob(x + Math.cos(a) * 0.112 * k, y * k, z + Math.sin(a) * 0.112 * k, 0.017 * k, '#e8842a', '#f59b34', 1, 0); }
}
const vine = (s: Shape, x: number, y: number, z: number, r = 0.06, n = 9): void => s.clump(x, y, z, r, ...BLOOM, n);
function pots(s: Shape, x: number, z: number): void { for (const [dx, dz, k] of [[0, 0, 1], [0.05, 0.02, 0.8]]) { s.drum(x + dx, 0, z + dz, 0.016 * k, 0.024 * k, 0.034 * k, '#c9764c', '#5b4330', 9); s.clump(x + dx, 0.05 * k, z + dz, 0.03 * k, ...(k === 1 ? BLOOM : CITRUS), 6); } }
function door(s: Shape, x: number, y: number, z: number, colour = BLUE, w = 0.08, h = 0.14): void { s.arch(x, y, z, w + 0.026, h + 0.013, SAND, 0.003); s.arch(x, y, z, w, h, `${colour}/plank`, 0.006); s.box(x + w * 0.25, y + h * 0.42, z + 0.008, 0.008, 0.01, 0.006, GOLD); }
/** A round-headed window with a stone surround. */
function light(s: Shape, x: number, y: number, z: number, w: number, h: number, trim = SAND): void { s.arch(x, y - 0.006, z, w + 0.02, h + 0.016, trim, 0.002); s.arch(x, y, z, w, h, '#4d86a4/glass', 0.005); s.box(x, y - 0.012, z + 0.008, w + 0.03, 0.01, 0.016, trim); }
/** The three tall arches of a Levantine house, on two small columns. */
function triple(s: Shape, x: number, y: number, z: number, k = 1): void {
  s.box(x, y - 0.014, z + 0.02, 0.32 * k, 0.012, 0.05, PALE); for (let i = 0; i < 9; i++) s.box(x + (i / 8 - 0.5) * 0.3 * k, y - 0.002, z + 0.042, 0.006, 0.034, 0.006, '#4a4640'); s.box(x, y + 0.032, z + 0.042, 0.31 * k, 0.006, 0.008, '#4a4640');
  for (const [p, h] of [[-1, 0.13], [0, 0.155], [1, 0.13]]) light(s, x + p * 0.08 * k, y, z, 0.062 * k, h * k, PALE);
}
const shutters = { shutters: BLUE, wide: 0.36, tall: 0.44 }, green = { shutters: '#4f8a72', wide: 0.36, tall: 0.46 };
function beams(s: Shape, x: number, y: number, z: number, w: number): void { for (let i = 0; i < Math.round(w / 0.07); i++) s.limb([x - w / 2 + 0.035 + i * 0.07, y, z], [x - w / 2 + 0.035 + i * 0.07, y, z + 0.022], 0.008, 0.008, WOOD, 6); }
function pergola(s: Shape, x: number, z: number, w: number, d: number, h = 0.19): void {
  for (const p of [-1, 1]) s.box(x + p * (w / 2 - 0.012), 0, z + d - 0.01, 0.016, h, 0.016, PALE);
  for (let i = 0; i < Math.round(w / 0.045); i++) s.box(x - w / 2 + 0.02 + i * 0.045, h, z + d / 2, 0.01, 0.01, d + 0.02, WOOD);
  for (let i = 0; i < 4; i++) vine(s, x + (s.r() - 0.5) * w * 0.85, h + 0.012, z + d * (0.25 + s.r() * 0.6), 0.05, 7);
}
/** A low wall along the front of a lot, with a gap for the path. */
function yard(s: Shape, colour: string, gap = 0): void { for (const q of [-1, 1]) { s.box(q * 0.28 + gap / 2, 0, 0.46, 0.38, 0.06, 0.03, colour, PALE); s.box(q * 0.1 + gap, 0, 0.46, 0.04, 0.085, 0.04, colour, PALE); } }

function house(n: number): (s: Shape) => void {
  return (s) => {
    s.patch('up', 0, 0, 0.26, 0.9, 0.42, COURT, 0.004);
    if (n === 0 || n === 4) {                                   // Island house: stacked white cubes, an outside stair, a pergola.
      const f = n ? -1 : 1, x = -0.09 * f, z = -0.1;
      s.box(x, 0, z, 0.6, 0.23, 0.5, WHITE); s.box(x, 0.23, z, 0.6, 0.006, 0.5, '#d8cfba/gravel'); s.rim(x, 0.23, z, 0.61, 0.51, 0.045, PALE);
      s.box(x + 0.13 * f, 0.23, z - 0.08, 0.32, 0.2, 0.32, WHITE); if (n) { s.drum(x + 0.13 * f, 0.43, z - 0.08, 0.13, 0.13, 0.025, PALE, PALE, 14); s.dome(x + 0.13 * f, 0.455, z - 0.08, 0.125, BLUE, 0.85); } else { s.rim(x + 0.13 * f, 0.43, z - 0.08, 0.33, 0.33, 0.03, PALE); s.box(x + 0.22 * f, 0.43, z - 0.18, 0.05, 0.09, 0.05, PALE); }
      door(s, x, 0, z + 0.25); s.windows('s', x, 0, z, 0.6, 0.23, 0.5, 3, 1, { ...shutters, skip: (c) => c === 1 }); for (const q of ['e', 'w', 'n'] as const) s.windows(q, x, 0, z, 0.6, 0.23, 0.5, 2, 1, shutters); s.windows('s', x + 0.13 * f, 0.23, z - 0.08, 0.32, 0.2, 0.32, 2, 1, shutters);
      for (let i = 0; i < 8; i++) s.box(x + 0.345 * f, 0, z + 0.2 - i * 0.05, 0.09, 0.03 * (i + 1), 0.05, PALE);
      pergola(s, x - 0.13 * f, z + 0.25, 0.3, 0.16); vine(s, x + 0.3 * f, 0.12, z + 0.27, 0.07, 11); vine(s, x + 0.3 * f, 0.21, z + 0.265, 0.055); olive(s, 0.36 * f, 0.33, 0.8); pots(s, x + 0.12, z + 0.3); yard(s, PALE, x);
    } else if (n === 1 || n === 5) {                            // Honey stone, three arches, a red pyramid roof.
      const z = -0.09, wall = n === 1 ? HONEY : ROSE;
      s.box(0, 0, z, 0.64, 0.42, 0.52, wall); s.box(0, 0.2, z, 0.655, 0.014, 0.535, PALE); s.box(0, 0.405, z, 0.67, 0.018, 0.55, PALE); s.gable(0, 0.42, z, 0.74, 0.2, 0.62, TILE, TILE, 0.27);
      door(s, 0, 0, z + 0.26, '#4f8a72', 0.09, 0.155); for (const q of [-1, 1]) { light(s, q * 0.2, 0.05, z + 0.26, 0.06, 0.1); light(s, q * 0.25, 0.25, z + 0.26, 0.05, 0.1); } triple(s, 0, 0.235, z + 0.26);
      for (const q of ['e', 'w', 'n'] as const) s.windows(q, 0, 0, z, 0.64, 0.41, 0.52, 3, 2, green); s.box(0, 0, z + 0.3, 0.16, 0.018, 0.08, PALE);
      orange(s, -0.36, 0.34, 0.75); orange(s, 0.36, 0.34, 0.8); yard(s, HONEY); pots(s, 0.1, 0.28); s.clump(-0.4, 0.05, -0.36, 0.08, ...BLOOM, 10);
    } else if (n === 2 || n === 6) {                            // Timber bays over a stone ground floor.
      const z = -0.08, wall = n === 2 ? '#e9d3a0/plaster' : '#c9705a/plaster';
      s.box(0, 0, z, 0.58, 0.2, 0.48, HONEY); s.box(0, 0.2, z, 0.62, 0.26, 0.52, wall); s.box(0, 0.195, z, 0.64, 0.016, 0.54, WOOD);
      s.box(0, 0.21, z + 0.3, 0.3, 0.235, 0.1, wall); for (const q of [-1, 0, 1]) s.limb([q * 0.12, 0.14, z + 0.24], [q * 0.12, 0.205, z + 0.33], 0.01, 0.01, WOOD); s.box(0, 0.202, z + 0.3, 0.32, 0.012, 0.12, WOOD);
      s.windows('s', 0, 0.21, z + 0.3, 0.3, 0.23, 0.1, 3, 1, { frame: WOOD, wide: 0.6, tall: 0.62 }); for (const q of [-1, 1]) for (const k of [0, 1]) s.box(q * (0.29 - k * 0.6 * 0), 0.2, z + 0.262, 0.02, 0.26, 0.01, WOOD);
      s.windows('s', 0, 0.21, z, 0.62, 0.24, 0.52, 5, 1, { frame: WOOD, wide: 0.5, skip: (c) => c > 0 && c < 4 }); for (const q of ['e', 'w', 'n'] as const) { s.windows(q, 0, 0.21, z, 0.62, 0.24, 0.52, 4, 1, { frame: WOOD, wide: 0.5, tall: 0.6 }); s.windows(q, 0, 0, z, 0.58, 0.2, 0.48, 3, 1, { frame: WOOD, wide: 0.34 }); }
      s.gable(0, 0.46, z + 0.01, 0.76, 0.15, 0.68, TILE, TILE, 0.3); door(s, 0, 0, z + 0.24, WOOD); for (const q of [-1, 1]) light(s, q * 0.19, 0.055, z + 0.24, 0.05, 0.09);
      olive(s, 0.37, 0.34, 0.85); s.clump(-0.34, 0.06, 0.3, 0.07, ...CITRUS, 10); vine(s, -0.27, 0.11, z + 0.26, 0.06); yard(s, HONEY);
    } else {                                                    // Courtyard house with a dome or a roof terrace.
      const z = -0.16, wall = n === 3 ? HONEY : WHITE, trim = n === 3 ? SAND : PALE;
      s.box(0, 0, z, 0.78, 0.25, 0.4, wall); s.box(0, 0.25, z, 0.78, 0.006, 0.4, '#d8cfba/gravel'); s.rim(0, 0.25, z, 0.79, 0.41, 0.05, trim); beams(s, 0, 0.215, z + 0.2, 0.7);
      for (const q of [-1, 1]) s.box(q * 0.33, 0, 0.16, 0.12, 0.2, 0.26, wall, trim);
      if (n === 3) { s.drum(-0.2, 0.25, z, 0.14, 0.14, 0.05, SAND, SAND, 16); s.dome(-0.2, 0.3, z, 0.135, SAND, 0.9); s.drum(-0.2, 0.41, z, 0.008, 0.003, 0.05, GOLD, GOLD, 5); } else { s.box(0.2, 0.25, z - 0.04, 0.24, 0.17, 0.24, wall); s.rim(0.2, 0.42, z - 0.04, 0.25, 0.25, 0.03, trim); s.windows('s', 0.2, 0.25, z - 0.04, 0.24, 0.17, 0.24, 1, 1, shutters); }
      door(s, 0, 0, z + 0.2, n === 3 ? TEAL : BLUE, 0.09, 0.15); for (const q of [-1, 1]) light(s, q * 0.17, 0.06, z + 0.2, 0.055, 0.11, PALE); s.windows('n', 0, 0, z, 0.78, 0.25, 0.4, 4, 1, n === 3 ? green : shutters);
      s.drum(0, 0, 0.2, 0.08, 0.08, 0.026, trim, '#4fa8c0', 8); s.drum(0, 0.02, 0.2, 0.01, 0.022, 0.05, trim, '#8fd4e0', 8); vine(s, 0.27, 0.19, 0.25, 0.07, 10); vine(s, -0.32, 0.21, 0.24, 0.055); orange(s, -0.17, 0.33, 0.6); pots(s, 0.16, 0.06); yard(s, trim);
    }
  };
}
function rows(n: number): (s: Shape) => void {
  return (s) => [-0.25, 0.25].forEach((x, i) => {
    const k = (n * 2 + i) % 4, wall = [WHITE, HONEY, ROSE, '#a9c6cf/plaster'][k], h = 0.46 + ((n + i) % 2) * 0.09, z = -0.06, d = 0.62, look = k === 0 ? shutters : green;
    s.box(x, 0, z, 0.49, h, d, wall); s.box(x, h, z, 0.49, 0.006, d, '#d8cfba/gravel'); s.rim(x, h, z, 0.5, d + 0.01, 0.045, PALE); s.box(x, h / 2 - 0.006, z, 0.496, 0.012, d + 0.012, PALE);
    door(s, x + (i ? 0.13 : -0.13), 0, z + d / 2, k === 0 ? BLUE : k === 1 ? TEAL : WOOD); light(s, x + (i ? -0.08 : 0.08), 0.06, z + d / 2, 0.07, 0.11, PALE);
    if (k === 1) triple(s, x, h / 2 + 0.03, z + d / 2, 0.92); else { s.windows('s', x, h / 2, z, 0.49, h / 2, d, 2, 1, look); s.box(x, h / 2 + 0.012, z + d / 2 + 0.035, 0.3, 0.01, 0.07, PALE); for (let j = 0; j < 9; j++) s.box(x + (j / 8 - 0.5) * 0.28, h / 2 + 0.022, z + d / 2 + 0.066, 0.005, 0.045, 0.005, '#38485a'); s.box(x, h / 2 + 0.067, z + d / 2 + 0.066, 0.3, 0.006, 0.008, '#38485a'); vine(s, x + 0.12, h / 2 + 0.05, z + d / 2 + 0.07, 0.042, 7); }
    s.windows('n', x, 0, z, 0.49, h, d, 2, 2, look); s.windows(i ? 'e' : 'w', x, 0, z, 0.49, h, d, 3, 2, look);
    if (k % 2) s.box(x + 0.1, h, z - 0.16, 0.18, 0.12, 0.2, wall, PALE); else { s.drum(x - 0.1, h + 0.03, z - 0.15, 0.045, 0.045, 0.07, '#e6e6e0', '#e6e6e0', 10); s.box(x + 0.1, h + 0.02, z - 0.16, 0.12, 0.01, 0.09, '#3f5f80/pane'); }
    pots(s, x + (i ? 0.02 : -0.02), 0.32); s.patch('up', x, 0, 0.37, 0.48, 0.2, COURT);
  });
}
/** Balconied apartments with striped awnings and roof tanks. */
function flats(n: number): (s: Shape) => void {
  return (s) => {
    const wall = [WHITE, SAND + '/plaster', '#f0d8c4/plaster', HONEY][n], awn = ['#2f74b5', '#d9803c', '#4f8a72', '#c9553f'][n], h = 0.85 + (n % 2) * 0.17, levels = n % 2 ? 6 : 5, z = -0.08, w = 0.76, d = 0.56, each = h / levels;
    s.box(0, 0, z, w - 0.06, 0.16, d - 0.05, '#cdb88c/stone'); for (const x of [-0.36, -0.12, 0.12, 0.36]) s.box(x, 0, z + d / 2 + 0.03, 0.03, 0.16, 0.03, PALE); s.patch('s', 0, 0.075, z + d / 2 - 0.025, 0.5, 0.11, '#7cc4dc/display', 0.003); door(s, 0.29, 0, z + d / 2 - 0.025, WOOD);
    s.box(0, 0.16, z, w, h, d, wall); for (const q of ['e', 'w', 'n'] as const) s.windows(q, 0, 0.16, z, w, h, d, q === 'n' ? 5 : 3, levels, n % 2 ? green : { shutters: awn, wide: 0.36, tall: 0.46 });
    for (let r = 0; r < levels; r++) {
      const y = 0.16 + r * each; s.box(0, y - 0.006, z + d / 2 + 0.045, w + 0.02, 0.014, 0.1, PALE); s.windows('s', 0, y, z, w, each, d, 4, 1, { wide: 0.55, tall: 0.62 });
      s.box(0, y + 0.05, z + d / 2 + 0.092, w + 0.02, 0.006, 0.008, '#5f6f78'); for (let j = 0; j < 19; j++) s.box((j / 18 - 0.5) * w, y + 0.008, z + d / 2 + 0.092, 0.004, 0.044, 0.004, '#5f6f78');
      for (let j = 0; j < 4; j++) { const x = (j + 0.5) * w / 4 - w / 2, q = (r * 3 + j * 5 + n) % 6; if (q < 2) s.solid([[x - 0.09, y + each * 0.9, z + d / 2], [x + 0.09, y + each * 0.9, z + d / 2], [x + 0.09, y + each * 0.62, z + d / 2 + 0.1], [x - 0.09, y + each * 0.62, z + d / 2 + 0.1], [x - 0.09, y + each * 0.58, z + d / 2 + 0.1], [x + 0.09, y + each * 0.58, z + d / 2 + 0.1]], [[0, 3, 2, 1], [3, 4, 5, 2]], q ? PALE : awn, false); else if (q === 3) s.clump(x, y + 0.045, z + d / 2 + 0.075, 0.03, ...(j % 2 ? BLOOM : CITRUS), 5); }
    }
    const top = 0.16 + h; s.box(0, top, z, w + 0.02, 0.012, d + 0.02, PALE, '#d3c6ac/gravel'); s.rim(0, top + 0.01, z, w + 0.02, d + 0.02, 0.05, PALE);
    s.box(0.18, top + 0.01, z - 0.08, 0.2, 0.13, 0.2, wall, PALE); for (const x of [-0.24, -0.08]) { s.box(x, top + 0.01, z - 0.12, 0.08, 0.05, 0.06, '#5f6f78'); s.limb([x - 0.05, top + 0.08, z - 0.12], [x + 0.05, top + 0.08, z - 0.12], 0.026, 0.026, '#eef0ee', 10); s.solid([[x - 0.05, top + 0.02, z + 0.02], [x + 0.05, top + 0.02, z + 0.02], [x + 0.05, top + 0.075, z - 0.07], [x - 0.05, top + 0.075, z - 0.07]] as V[], [[0, 1, 2, 3]], '#38587a/pane', false); }
    olive(s, -0.4, 0.39, 0.65); orange(s, 0.4, 0.4, 0.62); s.patch('up', 0, 0, 0.37, 0.7, 0.16, COURT);
  };
}
/** Market shops: a stone arcade with goods out front. */
function shop(n: number): (s: Shape) => void {
  return (s) => {
    const wall = [HONEY, WHITE, ROSE, HONEY, '#a9c6cf/plaster'][n], cloth = ['#c9553f', '#2f74b5', '#e0912a', '#4f8a72', '#b0486a'][n], h = n % 2 ? 0.44 : 0.3, z = -0.1, w = 0.86, d = 0.56;
    s.box(0, 0, z, w, h, d, wall); s.box(0, h - 0.004, z, w + 0.03, 0.018, d + 0.03, PALE, '#d3c6ac/gravel'); s.rim(0, h + 0.012, z, w + 0.03, d + 0.03, 0.04, PALE);
    for (const x of [-0.28, 0, 0.28]) { s.arch(x, 0, z + d / 2, 0.23, 0.2, PALE, 0.003, 0.15); if (x) s.arch(x, 0.02, z + d / 2, 0.195, 0.165, '#6fa9bd/display', 0.007, 0.15); else { s.arch(x, 0, z + d / 2, 0.195, 0.185, '#3a2c24', 0.007, 0.15); s.arch(x, 0, z + d / 2, 0.1, 0.14, `${WOOD}/plank`, 0.01); } }
    if (n % 2) { for (const x of [-0.28, 0, 0.28]) light(s, x, 0.27, z + d / 2, 0.07, 0.11, PALE); s.windows('n', 0, 0, z, w, h, d, 4, 2, green); } else { s.dome(-0.22, h + 0.012, z, 0.13, wall.slice(0, 7), 0.75); s.dome(0.12, h + 0.012, z, 0.13, wall.slice(0, 7), 0.75); }
    for (const q of ['e', 'w'] as const) s.windows(q, 0, 0, z, w, h, d, 2, n % 2 ? 2 : 1, green);
    for (const x of [-0.28, 0.28]) { for (const p of [-1, 1]) s.limb([x + p * 0.12, 0, z + d / 2 + 0.17], [x + p * 0.12, 0.17, z + d / 2 + 0.17], 0.005, 0.005, WOOD, 5); for (let i = 0; i < 6; i++) { const a = x - 0.13 + i * 0.0433; s.solid([[a, 0.215, z + d / 2], [a + 0.0433, 0.215, z + d / 2], [a + 0.0433, 0.17, z + d / 2 + 0.18], [a, 0.17, z + d / 2 + 0.18], [a, 0.15, z + d / 2 + 0.18], [a + 0.0433, 0.15, z + d / 2 + 0.18]], [[0, 3, 2, 1], [3, 4, 5, 2]], i % 2 ? PALE : cloth, false); }
      for (let i = 0; i < 3; i++) { s.box(x - 0.08 + i * 0.08, 0, z + d / 2 + 0.1, 0.07, 0.045, 0.07, '#b98a55'); for (let j = 0; j < 4; j++) s.blob(x - 0.095 + i * 0.08 + (j % 2) * 0.03, 0.052, z + d / 2 + 0.085 + Math.floor(j / 2) * 0.03, 0.016, ['#e8842a', '#c9403a', '#7fa83c'][(i + n) % 3], ['#f59b34', '#d9553f', '#a3c04c'][(i + n) % 3], 1, 0); } }
    for (const x of [-0.42, 0.42]) { s.drum(x, 0, 0.42, 0.018, 0.03, 0.045, '#c9764c', '#c9764c', 9); s.drum(x, 0.045, 0.42, 0.03, 0.014, 0.03, '#d98a5c', '#4a3428', 9); }
  };
}
/** A covered market round a street of domes, for four lots of shops. */
function bazaar(s: Shape): void {
  const z = -0.18; s.box(0, 0, z, 1.76, 0.36, 1.24, HONEY); s.box(0, 0.355, z, 1.8, 0.018, 1.28, PALE, '#d9c594/gravel'); s.rim(0, 0.37, z, 1.8, 1.28, 0.045, PALE);
  for (let i = 0; i < 4; i++) for (const q of [-1, 0, 1]) { const x = -0.63 + i * 0.42, r = q ? 0.14 : 0.17; s.drum(x, 0.37, z + q * 0.38, r, r, 0.03, SAND, SAND, 14); s.dome(x, 0.4, z + q * 0.38, r * 0.96, q ? SAND : TEAL, 0.8, 14); s.drum(x, 0.4 + r * 0.74, z + q * 0.38, 0.012, 0.004, 0.035, GOLD, GOLD, 5); }
  s.box(0, 0, z + 0.65, 0.42, 0.52, 0.1, HONEY, PALE); s.arch(0, 0, z + 0.7, 0.3, 0.42, PALE, 0.004, 0.25); s.arch(0, 0, z + 0.7, 0.25, 0.36, '#3a2c24', 0.008, 0.25); s.arch(0, 0, z + 0.7, 0.13, 0.2, `${WOOD}/plank`, 0.012);
  for (const x of [-0.72, -0.5, -0.29, 0.29, 0.5, 0.72]) { s.arch(x, 0, z + 0.62, 0.17, 0.25, PALE, 0.004, 0.2); s.arch(x, 0.02, z + 0.62, 0.14, 0.2, '#6fa9bd/display', 0.008, 0.2); }
  for (const side of [1, 3]) s.at(0, 0, z, side, () => { for (let i = 0; i < 5; i++) { s.arch(-0.46 + i * 0.23, 0.06, 0.88, 0.12, 0.2, PALE, 0.004, 0.2); s.arch(-0.46 + i * 0.23, 0.06, 0.88, 0.09, 0.165, '#4d86a4/glass', 0.008, 0.2); } });
  for (const [x, c] of [[-0.6, '#c9553f'], [-0.35, '#2f74b5'], [0.38, '#e0912a'], [0.64, '#4f8a72']] as const) { for (const p of [-1, 1]) s.limb([x + p * 0.08, 0, 0.7], [x + p * 0.08, 0.16, 0.7], 0.005, 0.005, WOOD, 5); s.solid([[x - 0.1, 0.2, 0.58], [x + 0.1, 0.2, 0.58], [x + 0.1, 0.16, 0.76], [x - 0.1, 0.16, 0.76]], [[0, 3, 2, 1]], c, false); s.box(x, 0, 0.66, 0.16, 0.05, 0.08, '#b98a55'); for (let i = 0; i < 5; i++) s.blob(x - 0.06 + i * 0.03, 0.058, 0.66, 0.017, '#e8842a', '#f3b72f', 1, 0); }
  orange(s, -0.86, 0.84, 0.75); orange(s, 0.86, 0.84, 0.75); olive(s, -0.12, 0.88, 0.7);
}
function minaret(s: Shape, x: number, z: number, h: number): void {
  s.box(x, 0, z, 0.15, h * 0.42, 0.15, HONEY, PALE); s.drum(x, h * 0.42, z, 0.062, 0.056, h * 0.36, '#e2c48a/stone', PALE, 12); s.drum(x, h * 0.76, z, 0.06, 0.1, 0.035, PALE, PALE, 12); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; s.box(x + Math.cos(a) * 0.093, h * 0.76 + 0.035, z + Math.sin(a) * 0.093, 0.007, 0.04, 0.007, PALE); }
  s.drum(x, h * 0.76 + 0.03, z, 0.046, 0.043, h * 0.16, '#e2c48a/stone', PALE, 12); s.drum(x, h * 0.92 + 0.03, z, 0.06, 0.001, 0.2, '#4f7f8c', '#4f7f8c', 12); s.drum(x, h * 0.92 + 0.22, z, 0.006, 0.003, 0.06, GOLD, GOLD, 5);
}
function mosque(s: Shape): void {
  const z = -0.28; s.patch('up', 0, 0, 0.1, 1.84, 1.7, COURT, 0.003);
  s.box(-0.08, 0, z, 1.12, 0.42, 0.96, HONEY); s.box(-0.08, 0.41, z, 1.17, 0.022, 1.0, PALE); s.box(-0.08, 0.43, z, 0.84, 0.12, 0.84, HONEY, PALE);
  s.drum(-0.08, 0.55, z, 0.37, 0.37, 0.1, SAND, SAND, 20); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.13; s.box(-0.08 + Math.cos(a) * 0.365, 0.57, z + Math.sin(a) * 0.365, 0.045, 0.06, 0.045, '#4d86a4/glass'); }
  s.dome(-0.08, 0.65, z, 0.36, '#4f7f8c', 0.82, 24); s.drum(-0.08, 0.94, z, 0.02, 0.008, 0.05, GOLD, GOLD, 8); s.drum(-0.08, 0.98, z, 0.006, 0.003, 0.09, GOLD, GOLD, 5);
  for (const p of [-1, 1]) for (const q of [-1, 1]) { s.drum(-0.08 + p * 0.45, 0.43, z + q * 0.37, 0.11, 0.11, 0.03, SAND, SAND, 12); s.dome(-0.08 + p * 0.45, 0.46, z + q * 0.37, 0.105, '#4f7f8c', 0.8, 12); }
  for (const side of [1, 2, 3]) s.at(-0.08, 0, z, side, () => { for (const x of side === 2 ? [-0.4, -0.13, 0.13, 0.4] : [-0.3, 0, 0.3]) light(s, x, 0.1, side === 2 ? 0.48 : 0.56, 0.09, 0.2, PALE); });
  // The porch: five arches under small domes.
  s.box(-0.08, 0.25, z + 0.56, 1.12, 0.07, 0.2, HONEY, PALE); for (let i = 0; i < 6; i++) { s.drum(-0.08 - 0.53 + i * 0.212, 0, z + 0.64, 0.02, 0.018, 0.25, PALE, PALE, 8); if (i < 5) { const x = -0.08 - 0.424 + i * 0.212; s.dome(x, 0.32, z + 0.56, 0.085, i === 2 ? '#4f7f8c' : SAND, 0.75, 12); } }
  s.arch(-0.08, 0, z + 0.48, 0.2, 0.24, PALE, 0.004, 0.25); s.arch(-0.08, 0, z + 0.48, 0.14, 0.2, `${TEAL}/plank`, 0.008, 0.25);
  minaret(s, 0.68, z + 0.36, 1.5); s.drum(-0.08, 0, 0.62, 0.13, 0.13, 0.04, PALE, '#4fa8c0', 8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; s.limb([-0.08 + Math.cos(a) * 0.115, 0.03, 0.62 + Math.sin(a) * 0.115], [-0.08 + Math.cos(a) * 0.115, 0.17, 0.62 + Math.sin(a) * 0.115], 0.007, 0.007, PALE, 6); } s.drum(-0.08, 0.17, 0.62, 0.15, 0, 0.09, '#4f7f8c', '#4f7f8c', 8);
  olive(s, -0.72, 0.6, 1); olive(s, 0.66, 0.66, 0.95); orange(s, 0.36, 0.76, 0.75); orange(s, -0.44, 0.8, 0.7); s.clump(-0.8, 0.06, -0.8, 0.09, ...CITRUS, 11);
}
function blueChurch(s: Shape): void {
  s.patch('up', 0, 0, 0, 0.94, 0.94, COURT, 0.003); s.box(0, 0, -0.08, 0.5, 0.25, 0.54, WHITE); s.box(0, 0.25, -0.08, 0.36, 0.05, 0.4, WHITE);
  s.drum(0, 0.3, -0.1, 0.165, 0.165, 0.1, PALE, PALE, 16); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; s.box(Math.cos(a) * 0.16, 0.32, -0.1 + Math.sin(a) * 0.16, 0.026, 0.055, 0.026, '#4d86a4/glass'); } s.dome(0, 0.4, -0.1, 0.17, '#2f7fc8', 1); s.box(0, 0.565, -0.1, 0.01, 0.075, 0.01, PALE); s.box(0, 0.605, -0.1, 0.042, 0.01, 0.01, PALE);
  // Bell wall over the door.
  s.box(0, 0.25, 0.17, 0.3, 0.17, 0.045, WHITE); for (const x of [-0.08, 0.08]) { s.arch(x, 0.29, 0.1925, 0.075, 0.1, '#7fb4d0', 0.002); s.drum(x, 0.3, 0.2, 0.02, 0.008, 0.035, GOLD, GOLD, 8); } s.gableNS(0, 0.42, 0.17, 0.32, 0.06, 0.06, BLUE, PALE); s.box(0, 0.47, 0.17, 0.008, 0.06, 0.008, PALE); s.box(0, 0.503, 0.17, 0.034, 0.008, 0.008, PALE);
  door(s, 0, 0, 0.19, BLUE, 0.1, 0.17); for (const q of [-1, 1]) light(s, q * 0.17, 0.09, 0.19, 0.045, 0.09, '#9cc4de'); s.windows('e', 0, 0, -0.08, 0.5, 0.25, 0.54, 3, 1, { wide: 0.3, frame: '#9cc4de' }); s.windows('w', 0, 0, -0.08, 0.5, 0.25, 0.54, 3, 1, { wide: 0.3, frame: '#9cc4de' }); s.dome(0, 0, -0.36, 0.12, PALE, 1.4, 12);
  for (let i = 0; i < 3; i++) s.box(0, 0, 0.24 + i * 0.035, 0.24 + i * 0.05, 0.036 - i * 0.012, 0.04, PALE); yard(s, PALE); vine(s, -0.26, 0.09, 0.2, 0.065); olive(s, 0.37, 0.32, 0.75); pots(s, -0.36, 0.36);
}
function sailMill(s: Shape): void {
  s.drum(0, 0, 0, 0.23, 0.18, 0.46, WHITE, PALE, 20); s.drum(0, 0.46, 0, 0.21, 0, 0.17, '#a08050', '#a08050', 18); s.drum(0, 0, 0, 0.29, 0.29, 0.05, '#cdb88c/stone', PALE, 18); door(s, 0, 0.05, 0.215, BLUE);
  s.at(0, 0.3, 0.19, 0, () => light(s, 0, 0, 0.005, 0.045, 0.065, '#9cc4de'));
  const y = 0.49, z = 0.29; s.limb([0, y, 0], [0, y, z + 0.02], 0.014, 0.012, WOOD);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, b = a + 0.5, r = 0.33, tip: V = [Math.cos(a) * r, y + Math.sin(a) * r, z]; s.limb([0, y, z], tip, 0.006, 0.004, WOOD, 5); const inner: V = [Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, z + 0.002], far: V = [Math.cos(b) * r * 0.72, y + Math.sin(b) * r * 0.72, z + 0.022]; for (const flip of [false, true]) s.solid([[inner[0], inner[1], inner[2]], [tip[0], tip[1], tip[2] + 0.002], far], [flip ? [2, 1, 0] : [0, 1, 2]], '#fbf6e8', false); }
  vine(s, -0.2, 0.08, 0.18, 0.06); olive(s, 0.38, -0.34, 0.8); pots(s, 0.18, 0.32); s.clump(-0.38, 0.05, -0.34, 0.07, ...CITRUS, 9);
}
function harbourLight(s: Shape): void {
  s.box(0, 0, 0, 0.82, 0.07, 0.82, '#cdb88c/stone', COURT); s.box(0, 0.07, 0, 0.34, 0.34, 0.34, HONEY, PALE); s.rim(0, 0.41, 0, 0.36, 0.36, 0.045, SAND); s.drum(0, 0.41, 0, 0.12, 0.095, 0.5, HONEY, PALE, 16);
  for (const y of [0.52, 0.66, 0.8]) s.box(0, y, 0.105, 0.03, 0.05, 0.02, '#4d86a4/glass'); s.drum(0, 0.91, 0, 0.1, 0.14, 0.03, PALE, PALE, 16); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; s.box(Math.cos(a) * 0.13, 0.94, Math.sin(a) * 0.13, 0.005, 0.045, 0.005, '#38485a'); }
  s.drum(0, 0.94, 0, 0.065, 0.065, 0.1, '#ffe9a8/glow', PALE, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; s.box(Math.cos(a) * 0.066, 0.94, Math.sin(a) * 0.066, 0.008, 0.1, 0.008, '#38485a'); } s.dome(0, 1.04, 0, 0.082, '#c9553f', 0.85, 14); s.drum(0, 1.105, 0, 0.006, 0.003, 0.06, GOLD, GOLD, 5); door(s, 0, 0.07, 0.17, TEAL);
  for (let i = 0; i < 3; i++) s.box(0, 0, 0.42 + i * 0.03, 0.2, 0.07 - i * 0.022, 0.035, PALE); for (const [x, q] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3]]) { s.drum(x, 0.07, q, 0.02, 0.026, 0.04, '#4a4640', '#4a4640', 8); } s.clump(0.3, 0.1, -0.3, 0.06, ...BLOOM, 9);
}
/** Bathhouse: a cluster of domes set with glass. */
function hammam(s: Shape): void {
  s.patch('up', 0, 0, 0, 0.94, 0.94, COURT, 0.003); s.box(0, 0, -0.08, 0.78, 0.25, 0.6, HONEY); s.box(0, 0.24, -0.08, 0.81, 0.018, 0.63, PALE);
  for (const [x, z, r] of [[-0.16, -0.1, 0.19], [0.2, -0.22, 0.12], [0.2, 0.06, 0.12]]) { s.drum(x, 0.258, z, r, r, 0.035, SAND, SAND, 16); s.dome(x, 0.29, z, r * 0.96, '#d9b98a', 0.8, 16); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i < 3 ? 0.35 : 0.68, h = Math.sqrt(1 - k * k) * 0.8 * r * 0.96; s.drum(x + Math.cos(a) * k * r * 0.95, 0.284 + h, z + Math.sin(a) * k * r * 0.95, 0.016, 0.012, 0.014, '#8fd0de/glow', '#bfeaf0/glow', 6); } }
  s.arch(0, 0, 0.22, 0.2, 0.225, PALE, 0.003, 0.2); s.arch(0, 0, 0.22, 0.14, 0.18, `${TEAL}/plank`, 0.007, 0.2); for (const q of [-1, 1]) light(s, q * 0.24, 0.08, 0.22, 0.06, 0.1, PALE); for (const q of ['e', 'w', 'n'] as const) s.windows(q, 0, 0.05, -0.08, 0.78, 0.18, 0.6, 3, 1, { wide: 0.22 }); s.box(-0.34, 0.25, -0.32, 0.06, 0.16, 0.06, HONEY, PALE); orange(s, -0.38, 0.36, 0.65); pots(s, 0.32, 0.34);
}
/** Columns and steps of an old temple, left standing. */
function ruins(s: Shape): void {
  s.patch('up', 0, 0, 0, 1.8, 1.8, '#d9c79a/gravel', 0.003); for (let i = 0; i < 3; i++) s.box(0, i * 0.035, -0.12, 1.5 - i * 0.1, 0.035, 1.02 - i * 0.1, '#e6d9b8/stone', '#e6d9b8/paving');
  const column = (x: number, z: number, h: number, cap: boolean): void => { s.box(x, 0.105, z, 0.1, 0.018, 0.1, SAND); s.drum(x, 0.12, z, 0.038, 0.032, h, '#efe4c6', '#d9c79a', 12); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; s.limb([x + Math.cos(a) * 0.036, 0.125, z + Math.sin(a) * 0.036], [x + Math.cos(a) * 0.031, 0.118 + h, z + Math.sin(a) * 0.031], 0.005, 0.005, '#fbf3dc', 4); } if (cap) { s.drum(x, 0.12 + h, z, 0.034, 0.055, 0.025, PALE, PALE, 10); s.box(x, 0.145 + h, z, 0.11, 0.02, 0.11, SAND); } };
  for (let i = 0; i < 6; i++) column(-0.55 + i * 0.22, 0.24, i < 4 ? 0.5 : [0.3, 0.16][i - 4], i < 4); for (let i = 0; i < 6; i++) if (i !== 2) column(-0.55 + i * 0.22, -0.48, i < 2 || i === 5 ? 0.5 : 0.22, i < 2 || i === 5); for (const z of [0, -0.24]) column(-0.55, z, 0.5, true);
  s.box(-0.22, 0.665, 0.24, 0.76, 0.06, 0.12, '#e6d9b8/stone', SAND); s.box(-0.55, 0.665, -0.12, 0.12, 0.06, 0.84, '#e6d9b8/stone', SAND); s.solid([[-0.6, 0.725, 0.19], [0.1, 0.725, 0.19], [0.1, 0.725, 0.29], [-0.6, 0.725, 0.29], [-0.2, 0.84, 0.19], [-0.2, 0.84, 0.29]], [[3, 2, 5], [1, 0, 4], [0, 3, 5, 4], [2, 1, 4, 5]], '#e6d9b8/stone');
  s.at(0.38, 0.14, 0.66, 0, () => { s.limb([-0.16, 0, 0], [0.14, 0, 0.05], 0.036, 0.034, '#efe4c6', 12); }); for (const [x, z] of [[0.62, 0.55], [0.72, 0.3], [-0.72, 0.62], [0.12, 0.72]]) s.box(x, 0, z, 0.12, 0.08, 0.09, '#e6d9b8/stone', SAND);
  olive(s, 0.74, 0.76, 1.1); olive(s, -0.76, -0.76, 1); olive(s, -0.76, 0.8, 0.85); s.clump(0.8, 0.05, -0.7, 0.09, ...OLIVE, 10); for (let i = 0; i < 8; i++) s.tuft(-0.8 + i * 0.22, 0, 0.55 + (i % 3) * 0.1, 0.05, '#b8b04e/tuft');
}
function court(s: Shape): void {
  s.box(0, 0, 0, 0.94, 0.014, 0.94, SAND, COURT); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0 && Math.hypot(i - 3.5, j - 3.5) < 3.4) s.patch('up', -0.28 + i * 0.08, 0.014, -0.28 + j * 0.08, 0.05, 0.05, ['#2f74b5', '#d9803c', '#3f9a94'][(i + j * 2) % 3], 0.002);
  s.drum(0, 0.014, 0, 0.17, 0.17, 0.05, HONEY, PALE, 8); s.drum(0, 0.06, 0, 0.145, 0.145, 0.006, '#4fa8c0', '#5fbcd2', 8); s.drum(0, 0.06, 0, 0.018, 0.014, 0.08, PALE, PALE, 8); s.drum(0, 0.135, 0, 0.02, 0.06, 0.016, PALE, '#8fd4e0', 12); s.drum(0, 0.15, 0, 0.008, 0.004, 0.05, '#d4f0f4', '#d4f0f4', 6);
  for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]]) { s.box(x, 0, z, 0.14, 0.05, 0.14, PALE, '#6b5138'); orange(s, x, z, 0.62); } for (const q of [0, 1, 2, 3]) s.at(0, 0, 0, q, () => { s.box(0, 0, 0.37, 0.24, 0.04, 0.06, PALE, '#2f74b5'); });
}

const EXTRA: Record<string, (s: Shape) => void> = { olive: (s) => olive(s, 0, 0, 1.15), orange: (s) => orange(s, 0, 0, 1.1), bougain: (s) => { s.limb([0, 0, 0], [0.02, 0.14, 0], 0.014, 0.01, '#7a5a3e'); vine(s, 0, 0.14, 0, 0.1, 14); vine(s, 0.08, 0.08, 0.03, 0.075, 10); vine(s, -0.07, 0.07, -0.02, 0.07, 10); } };
export const EAST: Record<string, { size: 1 | 2; draw: (s: Shape) => void }> = { mosque: { size: 2, draw: mosque }, blueChurch: { size: 1, draw: blueChurch }, sailMill: { size: 1, draw: sailMill }, harbourLight: { size: 1, draw: harbourLight }, hammam: { size: 1, draw: hammam }, ruins: { size: 2, draw: ruins }, eastCourt: { size: 1, draw: court }, bazaar: { size: 2, draw: bazaar } };
for (let n = 0; n < 8; n++) EAST[`eastHouse${n}`] = { size: 1, draw: house(n) };
for (let n = 0; n < 4; n++) { EAST[`eastRow${n}`] = { size: 1, draw: rows(n) }; EAST[`eastFlats${n}`] = { size: 1, draw: flats(n) }; }
for (let n = 0; n < 5; n++) EAST[`eastShop${n}`] = { size: 1, draw: shop(n) };
for (const [name, draw] of Object.entries(EXTRA)) for (let n = 0; n < 3; n++) EAST[`${name}${n}`] = { size: 1, draw };
