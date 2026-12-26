/**
 * Every model of Street mode (docs/STREET.md). Our own art, made in code: chunky shapes with painted surfaces,
 * pale trim, bold roofs and leafy trees. A name ending in 2x2 stands on four tiles.
 */
import { ANCIENT } from './ancient.ts';
import { INDUSTRIAL } from './industrial.ts';
import { MEDIEVAL } from './medieval.ts';
import { MOVING } from './moving.ts';
import { EARLY } from './early.ts';
import { EAST } from './east.ts';
import { JAPAN } from './japan.ts';
import { MODERN } from './modern.ts';
import { pieceModel } from './pieces.ts';
import { Shape } from './shape.ts';

const pick = <T>(list: readonly T[], s: Shape): T => list[Math.floor(s.r() * list.length)];
const LEAF: [string, string][] = [['#2c6236', '#8ab445'], ['#39702f', '#a3bd48'], ['#245a3c', '#6fa648']];
const PINE: [string, string][] = [['#215446', '#5d9a68'], ['#28603f', '#75a85a']];
const WOOD = '#6b4a33', STONE = '#b9ad97', PAVE = '#d3c6a8/paving', CREAM = '#efe4cb', DARK = '#4a4640';

// ---- Small things ----------------------------------------------------------------------------------------
function trunk(s: Shape, x: number, z: number, k: number, h: number, colour = WOOD): void {
  s.drum(x, 0, z, 0.034 * k, 0.02 * k, h * k, `${colour}/plank`, colour, 7);
  for (const q of [0.4, 2.5, 4.6]) { const c = Math.cos(q), n = Math.sin(q); s.solid([[x + c * 0.012 * k, h * 0.62 * k, z + n * 0.012 * k], [x - n * 0.012 * k, h * 0.7 * k, z + c * 0.012 * k], [x + n * 0.012 * k, h * 0.7 * k, z - c * 0.012 * k], [x + c * 0.1 * k, (h + 0.08) * k, z + n * 0.1 * k]], [[0, 1, 3], [0, 2, 3], [1, 2, 3], [0, 1, 2]], colour); }
}
function leafTree(s: Shape, x: number, z: number, k: number, tones = pick(LEAF, s)): void {
  trunk(s, x, z, k, 0.2);
  const a0 = s.r() * 6.28, n = 3;
  s.clump(x, 0.46 * k, z, 0.15 * k, ...tones, 14);
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.28 + (s.r() - 0.5) * 0.6, out = (0.1 + s.r() * 0.03) * k; s.clump(x + Math.cos(a) * out, (0.29 + s.r() * 0.08) * k, z + Math.sin(a) * out, (0.125 + s.r() * 0.03) * k, ...tones, 12); }
}
/** Tiers of drooping boughs, each lighter at the tips. */
function pineTree(s: Shape, x: number, z: number, k: number, snow = false): void {
  const [dark, light] = pick(PINE, s), tiers = 5;
  s.drum(x, 0, z, 0.026 * k, 0.018 * k, 0.12 * k, `${WOOD}/plank`, WOOD, 6);
  s.drum(x, 0.07 * k, z, 0.1 * k, 0, 0.5 * k, `${dark}/foliage`, dark, 7);
  for (let t = 0; t < tiers; t++) {
    const low = (0.055 + t * 0.098) * k, r = (0.178 - t * 0.029) * k, h = 0.17 * k, n = 7, a0 = s.r() * 6;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.28, b = a + (6.28 / n) * 1.12, m = (a + b) / 2, dip = (s.r() - 0.5) * 0.02 * k, inner = r * 0.16;
      s.card([[x + Math.cos(b) * r, low + dip, z + Math.sin(b) * r], [x + Math.cos(a) * r, low + dip, z + Math.sin(a) * r], [x + Math.cos(a) * inner, low + h, z + Math.sin(a) * inner], [x + Math.cos(b) * inner, low + h, z + Math.sin(b) * inner]],
        [Math.cos(m), 0.75, Math.sin(m)], `${snow && t > 0 ? '#e4eeee' : light}/needle`, snow && t > 0 ? [1, 0.75] : [1.05, 0.72], undefined, false);
    }
  }
  s.feet.push({ x, z, w: 0.3 * k, d: 0.3 * k, soft: true });
}
function palmTree(s: Shape, x: number, z: number, k: number): void {
  const bend = (s.r() - 0.5) * 0.12 * k; let px = x, py = 0;
  for (let i = 0; i < 5; i++) { s.drum(px, py, z, (0.03 - i * 0.003) * k, (0.022 - i * 0.002) * k, 0.1 * k, i % 2 ? '#9a7b54' : '#866846', '#866846', 7); px += bend * (0.1 + i * 0.09); py += 0.092 * k; }
  const a0 = s.r() * 3;
  for (let i = 0; i < 11; i++) {
    const a = a0 + i * 2.4, c = Math.cos(a), q = Math.sin(a), l = (0.23 + s.r() * 0.05) * k, w = 0.058 * k, rise = (i < 6 ? 0.02 : 0.085) * k, drop = (i < 6 ? 0.12 : 0.03) * k, colour = `${i % 2 ? '#4f8a3a' : '#7aa840'}/frond`;
    const at = (r: number, y: number, side: number): [number, number, number] => [px + c * r - q * side, py + y, z + q * r + c * side];
    s.card([at(0, 0, -w), at(0, 0, w), at(l * 0.52, rise, w), at(l * 0.52, rise, -w)], [c * 0.3, 1, q * 0.3], colour, [0.7, 1], [[0, 0], [1, 0], [1, 0.52], [0, 0.52]]);
    s.card([at(l * 0.52, rise, -w), at(l * 0.52, rise, w), at(l, -drop, w), at(l, -drop, -w)], [c * 0.7, 0.8, q * 0.7], colour, [1, 1.12], [[0, 0.52], [1, 0.52], [1, 1], [0, 1]]);
  }
  for (const q of [0, 2, 4]) s.blob(px + Math.cos(q) * 0.02 * k, py - 0.015 * k, z + Math.sin(q) * 0.02 * k, 0.016 * k, '#6b4a2c', '#8a6238');
}
const bush = (s: Shape, x: number, z: number, k = 1): void => s.clump(x, 0.04 * k, z, 0.068 * k, ...pick(LEAF, s), 9);
function hedge(s: Shape, x: number, z: number, w: number, d: number): void {
  s.box(x, 0, z, w, 0.07, d, '#3f7434/foliage', '#7da844/foliage');
  const long = Math.max(w, d), n = Math.round(long / 0.075);
  for (let i = 0; i < n; i++) { const p = ((i + 0.5) / n - 0.5) * long; s.clump(x + (w > d ? p : 0), 0.06, z + (w > d ? 0 : p), 0.04, '#3f7434', '#8db648', 4, 0.6); }
}
function car(s: Shape, x: number, z: number, quarter: number, colour = pick(['#b9473a', '#d8c9a8', '#4f7184', '#d99a3e', '#6d7a58', '#e6e0d2'], s)): void {
  s.at(x, 0, z, quarter, () => {
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) s.box(a * 0.045, 0, b * 0.062, 0.022, 0.035, 0.035, '#2f2c2a');
    s.box(0, 0.018, 0, 0.1, 0.042, 0.22, colour);
    s.box(0, 0.06, -0.012, 0.086, 0.036, 0.115, '#5b7078', colour);
  });
}
function lamp(s: Shape, x: number, z: number): void {
  s.drum(x, 0, z, 0.011, 0.008, 0.29, DARK, DARK, 5);
  s.box(x, 0.29, z, 0.036, 0.034, 0.036, '#f6e2a0/glow', DARK);
}
function bench(s: Shape, x: number, z: number, quarter: number): void {
  s.at(x, 0, z, quarter, () => { s.box(0, 0.022, 0, 0.12, 0.012, 0.04, '#a87445'); s.box(0, 0.034, -0.018, 0.12, 0.035, 0.009, '#8f603a'); s.seat(-0.03, 0.034, 0.004); s.seat(0.03, 0.034, 0.004); });
}
function fence(s: Shape, x: number, z: number, length: number, quarter: number, colour = '#f6eedb'): void {
  s.at(x, 0, z, quarter, () => {
    s.box(0, 0.022, 0, length, 0.01, 0.007, colour); s.box(0, 0.05, 0, length, 0.01, 0.007, colour);
    const n = Math.max(2, Math.round(length / 0.036)); for (let i = 0; i < n; i++) s.box(((i + 0.5) / n - 0.5) * length, 0, 0.005, 0.017, 0.072, 0.006, colour);
  });
}
function flowers(s: Shape, x: number, z: number, w: number, d: number): void {
  s.box(x, 0, z, w + 0.02, 0.022, d + 0.02, '#cbbb9c/stone'); s.box(x, 0.004, z, w, 0.022, d, '#5b4330', '#6b5138');
  const n = Math.max(5, Math.round(w * d * 420)), kinds = [pick(['#e0503c', '#e98f9d'], s), pick(['#f3b72f', '#fff3dc'], s), pick(['#9a6cc0', '#e0503c'], s)];
  for (let i = 0; i < n; i++) { const px = x + (s.r() - 0.5) * w * 0.86, pz = z + (s.r() - 0.5) * d * 0.8, h = 0.024 + s.r() * 0.016; s.tuft(px, 0.02, pz, h * 1.5, '#5d9438/tuft'); s.drum(px, 0.02 + h, pz, 0.006, 0.013, 0.011, kinds[i % 3], kinds[i % 3], 5); }
}
function table(s: Shape, x: number, z: number, cloth: string): void {
  s.drum(x, 0, z, 0.008, 0.008, 0.16, DARK, DARK, 4);
  s.drum(x, 0.05, z, 0.036, 0.036, 0.01, '#d6b27a', '#d6b27a', 8);
  s.drum(x, 0.15, z, 0.088, 0, 0.05, cloth, cloth, 8);
}
function door(s: Shape, x: number, y: number, z: number, colour: string): void {
  s.box(x, y, z + 0.006, 0.092, 0.138, 0.014, '#f4ead4'); s.patch('s', x, y + 0.06, z + 0.013, 0.066, 0.118, `${colour}/plank`, 0.002);
  s.patch('s', x, y + 0.095, z + 0.015, 0.042, 0.03, '#8cc0d2/pane', 0.002); s.box(x + 0.02, y + 0.052, z + 0.018, 0.008, 0.01, 0.008, '#e3b23e');
}
const steps = (s: Shape, x: number, z: number): void => { s.box(x, 0, z, 0.1, 0.018, 0.045, STONE); };

// ---- Homes -----------------------------------------------------------------------------------------------
function house(n: number): (s: Shape) => void {
  const wall = ['#f3ead0/plaster', '#d9a468/siding', '#9db98c/siding', '#efe2b8/plaster', '#7fa3b4/siding', '#b9604a/brick', '#f2eee2/siding', '#c98a62/plaster'][n];
  const roof = ['#c45a38/tile', '#5b6f82', '#8a4a38', '#c96a3c/tile', '#7a5a44', '#54707c', '#4f7a8c', '#b5523a/tile'][n], shutters = [ '#4f7f86', '#7a4030', '#f4ead4', '#5a8a5c', '#2f4c60', '#3c5a4a', '#c0503c', '#4a7484'][n];
  return (s) => {
    const w = 0.5 + (n % 3) * 0.06, d = 0.4 + (n % 2) * 0.05, tall = n % 4 === 2, h = tall ? 0.4 : 0.25, x = n % 2 ? 0.1 : -0.1, z = -0.08, front = z + d / 2;
    s.box(x, 0, z, w + 0.03, 0.04, d + 0.03, '#b3a58c/stone');
    s.box(x, 0.04, z, w, h, d, wall);
    if (/siding|brick/.test(wall)) s.corners(x, 0.04, z, w, h, d); else for (const q of [-1, 1]) for (const p of [-1, 1]) s.box(x + p * (w / 2 - 0.018), 0.04, z + q * (d / 2 - 0.018), 0.05, h * 0.42, 0.05, '#c9b28c/stone');
    if (tall) s.box(x, 0.04 + h / 2 - 0.006, z, w + 0.014, 0.014, d + 0.014, '#f4ead4');
    const rows = tall ? 2 : 1, look = { shutters, wide: 0.42, tall: tall ? 0.52 : 0.5 };
    s.windows('s', x, 0.04, z, w, h, d, 3, rows, { ...look, skip: (c, r) => c === 1 && r === 0 });
    for (const side of ['e', 'w', 'n'] as const) s.windows(side, x, 0.04, z, w, h, d, 2, rows, look);
    door(s, x, 0.04, front, pick(['#a8402e', '#2f6a62', '#7a4a28', '#d08a2c'], s));
    const top = 0.04 + h;
    if (n % 3 === 0) {
      s.gable(x, top, z, w + 0.09, 0.25, d + 0.1, roof, wall);
      // Two dormers.
      for (const p of [-0.13, 0.13]) { s.box(x + p, top + 0.04, front - 0.05, 0.11, 0.1, 0.12, wall); s.patch('s', x + p, top + 0.09, front + 0.01, 0.062, 0.066, '#4d86a4/glass', 0.002); s.gableNS(x + p, top + 0.14, front - 0.06, 0.14, 0.065, 0.15, roof, wall); }
    } else if (n % 3 === 1) {
      s.gableNS(x, top, z, w + 0.1, 0.3, d + 0.09, roof, wall);
      s.box(x, top + 0.055, front + 0.043, 0.1, 0.1, 0.014, '#f4ead4'); s.patch('s', x, top + 0.105, front + 0.05, 0.08, 0.08, '#4d86a4/glass', 0.002);
    } else { s.gable(x, top, z, w + 0.1, 0.21, d + 0.1, roof, roof, 0.18); if (!tall) { s.box(x + 0.15, top - 0.02, front, 0.2, 0.09, 0.1, wall); s.gableNS(x + 0.15, top + 0.07, front - 0.03, 0.24, 0.12, 0.2, roof, wall); } }
    const cx = x - w * 0.3; s.box(cx, top + 0.04, z - d * 0.2, 0.075, 0.27, 0.07, '#a35d44/brick'); s.box(cx, top + 0.3, z - d * 0.2, 0.092, 0.022, 0.086, '#d8c9a8'); s.drum(cx, top + 0.32, z - d * 0.2, 0.018, 0.015, 0.035, '#b5603c', '#3d3530', 7);
    // A porch with posts and rails, then the garden.
    s.box(x, 0, front + 0.07, 0.3, 0.036, 0.13, '#b98f62/plank', '#c9a274/plank');
    for (const p of [-0.13, 0.13]) { s.box(x + p, 0.036, front + 0.12, 0.02, 0.16, 0.02, '#f4ead4'); for (let i = 0; i < 3; i++) s.box(x + p * (0.52 + i * 0.17), 0.036, front + 0.122, 0.009, 0.05, 0.009, '#f4ead4'); s.box(x + p * 0.72, 0.082, front + 0.122, 0.085, 0.01, 0.014, '#f4ead4'); }
    s.solid([[x - 0.17, 0.19, front + 0.155], [x + 0.17, 0.19, front + 0.155], [x + 0.17, 0.25, front], [x - 0.17, 0.25, front], [x - 0.17, 0.212, front + 0.155], [x + 0.17, 0.212, front + 0.155], [x + 0.17, 0.272, front], [x - 0.17, 0.272, front]], [[4, 5, 6, 7], [0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 6, 5], [0, 3, 7, 4]], (i) => (i ? '#f4ead4' : /\//.test(roof) ? roof : `${roof}/shingle`));
    s.box(x, 0, front + 0.155, 0.12, 0.018, 0.05, STONE);
    for (let i = 0; i < 4; i++) s.box(x + (i % 2 ? 0.008 : -0.008), 0, front + 0.21 + i * 0.056, 0.085, 0.006, 0.044, '#d3c5a4/stone');
    const free = x > 0 ? -0.36 : 0.36;
    if (n % 2) { s.patch('up', free, 0, 0.2, 0.19, 0.58, '#cfc3aa/paving'); car(s, free, 0.22, 0); } else { leafTree(s, free, 0.16, 0.9); bush(s, free * 0.8, -0.3); flowers(s, free * 0.9, 0.39, 0.16, 0.05); }
    leafTree(s, -free * 0.98, -0.36, 0.72);
    hedge(s, 0, -0.46, 0.9, 0.05);
    for (const p of [-0.22, 0.22]) { bush(s, x + p, front + 0.07, 0.8); s.tuft(x + p * 1.1, 0, front + 0.13, 0.05, '#7aa63c/tuft'); }
    for (const side of [-1, 1]) if (n % 3 !== 2) fence(s, side * 0.29, 0.462, 0.34, 0); else hedge(s, side * 0.29, 0.455, 0.34, 0.045);
  };
}
function rowHouse(n: number): (s: Shape) => void {
  const walls = [['#a8523c/brick', '#d9ae74/plaster'], ['#ece0bf/plaster', '#7f9f96/siding'], ['#87563f/brick', '#e4c490/plaster'], ['#b8674a/brick', '#a9b98a/siding']][n];
  return (s) => {
    [-0.25, 0.25].forEach((x, i) => {
      const h = 0.52 + ((n + i) % 2) * 0.06, wall = walls[i], z = -0.08, d = 0.56;
      s.box(x, 0, z, 0.485, h, d, wall); s.box(x, 0, z, 0.49, 0.05, d + 0.012, '#b3a58c/stone'); for (const lv of [1, 2]) s.box(x, 0.02 + (lv * (h - 0.03)) / 3 - 0.006, z, 0.487, 0.012, d + 0.014, '#ece0c4');
      s.windows('s', x, 0.02, z, 0.47, h - 0.03, d, 3, 3, { wide: 0.46, tall: 0.6, skip: (c, r) => c === (i ? 2 : 0) && r === 0 });
      s.windows('n', x, 0.02, z, 0.47, h - 0.03, d, 3, 3, { wide: 0.42 });
      s.windows(i ? 'e' : 'w', x, 0.02, z, 0.485, h - 0.03, d, 2, 3, { wide: 0.3 });
      door(s, x + (i ? 0.157 : -0.157), 0.03, z + d / 2, pick(['#3f5e55', '#7a332a', '#38485a'], s));
      s.box(x + (i ? 0.157 : -0.157), 0, z + d / 2 + 0.05, 0.1, 0.034, 0.1, STONE);
      if (n % 2) { s.gable(x, h, z, 0.485, 0.17, d + 0.05, ['#566c80', '#b5523a/tile', '#4f7470', '#7a5a4c'][(n + i) % 4], wall); s.box(x + 0.16, h + 0.06, z, 0.05, 0.16, 0.07, '#8f5541', '#4d3f37'); }
      else { s.box(x, h, z, 0.495, 0.035, d + 0.02, '#d9cbab', '#93897a'); s.box(x, h - 0.01, z + d / 2 + 0.012, 0.495, 0.035, 0.05, '#efe3c6'); s.box(x, h + 0.025, z + d / 2 + 0.02, 0.5, 0.03, 0.07, '#efe3c6'); for (let k = 0; k < 6; k++) s.box(x - 0.2 + k * 0.08, h - 0.035, z + d / 2 + 0.015, 0.02, 0.03, 0.03, '#efe3c6'); s.box(x - 0.1, h + 0.035, z - 0.12, 0.09, 0.07, 0.09, '#8a8378'); }
      hedge(s, x + (i ? -0.08 : 0.08), 0.33, 0.27, 0.05);
    });
    leafTree(s, 0.02, 0.4, 0.7); leafTree(s, -0.34, -0.43, 0.6); bush(s, 0.3, -0.42);
  };
}
function flats(n: number): (s: Shape) => void {
  const wall = ['#a9543c/brick', '#ecd9ae/plaster', '#a5bdb4/plaster', '#c27c52/brick'][n];
  return (s) => {
    const h = 0.86 + (n % 2) * 0.17, rows = n % 2 ? 6 : 5, w = 0.78, d = 0.6, z = -0.08;
    s.box(0, 0, z, w + 0.02, 0.13, d + 0.02, '#c9bda3/stone'); s.box(0, 0.125, z, w + 0.04, 0.014, d + 0.04, '#e4d6b6');
    s.box(0, 0.13, z, w, h, d, wall);
    s.around(0, 0.13, z, w, h, d, 5, rows, { wide: 0.46, tall: 0.56 });
    for (let r = 1; r < rows; r++) for (const x of n % 2 ? [-0.235, 0.235] : [0]) { const y = 0.13 + (r * h) / rows; s.box(x, y, z + d / 2 + 0.035, 0.2, 0.012, 0.07, '#e5d9bd'); s.box(x, y + 0.012, z + d / 2 + 0.066, 0.2, 0.04, 0.008, n > 1 ? '#7d8f8a' : '#8b4a3a'); }
    door(s, 0, 0, z + d / 2 + 0.01, '#38485a');
    s.box(0, 0.14, z + d / 2 + 0.06, 0.2, 0.014, 0.12, '#7d4a3a');
    const top = 0.13 + h;
    s.corners(0, 0.13, z, w, h, d, n % 2 ? '#d8c39a' : '#e4d6b6', 0.04); s.box(0, 0.13 + h / rows - 0.008, z, w + 0.02, 0.016, d + 0.02, '#e4d6b6'); s.box(0, top - 0.03, z, w + 0.035, 0.03, d + 0.035, '#e4d6b6');
    s.box(0, top, z, w + 0.07, 0.03, d + 0.07, '#efe3c6', ['#857a6c', '#8f8672', '#74706a', '#8c7a66'][n]); s.rim(0, top + 0.03, z, w + 0.03, d + 0.03, 0.045, '#e4d6b6'); for (const [p, q] of [[0.02, 0.14], [0.3, 0.16], [-0.02, -0.2]]) s.drum(p, top + 0.03, z + q, 0.018, 0.018, 0.08, '#8f9896', '#5f6664', 7);
    s.box(0.18, top + 0.03, z - 0.1, 0.18, 0.1, 0.16, '#a79c88', '#7f776b');
    if (n < 2) { s.drum(-0.2, top + 0.09, z - 0.08, 0.085, 0.085, 0.13, '#8a5b3c', '#8a5b3c', 9); s.drum(-0.2, top + 0.22, z - 0.08, 0.095, 0, 0.06, '#5d4636', '#5d4636', 9); s.box(-0.2, top + 0.03, z - 0.08, 0.1, 0.06, 0.1, DARK); }
    else s.box(-0.2, top + 0.03, z + 0.05, 0.12, 0.06, 0.09, '#c2b79f');
    leafTree(s, -0.4, 0.4, 0.75); leafTree(s, 0.4, 0.4, 0.8); hedge(s, -0.22, 0.31, 0.2, 0.05); hedge(s, 0.22, 0.31, 0.2, 0.05);
  };
}
function slab(n: number): (s: Shape) => void {
  return (s) => {
    const trim = ['#c4694c', '#5f9cb8/pane'][n], h = n ? 1.35 : 1.05, rows = n ? 8 : 6, z = -0.3, w = 1.72, d = 0.52;
    s.box(0, 0, z, w + 0.02, 0.09, d + 0.02, '#a89d89');
    s.box(0, 0.09, z, w, h, d, '#e2d9c5');
    s.windows('s', 0, 0.09, z, w, h, d, 14, rows, { wide: 0.6, tall: 0.5, skip: (c) => c % 5 === 2 });
    s.windows('n', 0, 0.09, z, w, h, d, 14, rows, { wide: 0.6, tall: 0.5 });
    s.windows('e', 0, 0.09, z, w, h, d, 3, rows, { wide: 0.4 }); s.windows('w', 0, 0.09, z, w, h, d, 3, rows, { wide: 0.4 });
    for (const c of [2, 7, 12]) {
      const x = ((c + 0.5) / 14) * w - w / 2;
      s.box(x, 0.09, z + d / 2 + 0.012, 0.11, h, 0.03, trim); s.windows('s', x, 0.2, z + 0.027, 0.11, h - 0.14, d, 1, rows, { wide: 0.45, tall: 0.4 });
      s.box(x, 0, z + d / 2 + 0.07, 0.17, 0.02, 0.14, STONE); door(s, x, 0.02, z + d / 2 + 0.028, '#5a4030'); s.box(x, 0.16, z + d / 2 + 0.07, 0.17, 0.016, 0.13, trim);
    }
    s.box(0, h + 0.09, z, w + 0.03, 0.035, d + 0.03, '#efe6d2', '#8b8478');
    for (const x of [-0.5, 0.1, 0.62]) s.box(x, h + 0.125, z - 0.05, 0.14, 0.08, 0.14, '#b3a893', '#8b8478');
    s.patch('up', 0, 0, 0.16, 1.7, 0.1, PAVE); s.patch('up', 0.35, 0, 0.55, 0.1, 0.7, PAVE);
    for (const [x, zz, k] of [[-0.8, 0.45, 1.1], [-0.42, 0.75, 0.95], [0.1, 0.5, 1], [0.8, 0.8, 1.05], [0.75, 0.35, 0.8], [-0.8, 0.85, 0.85]]) leafTree(s, x, zz, k);
    s.box(-0.32, 0, 0.42, 0.24, 0.015, 0.2, '#e3cf9c', '#ecd9a7'); s.box(-0.12, 0, 0.8, 0.02, 0.13, 0.02, trim); s.box(-0.02, 0, 0.8, 0.02, 0.13, 0.02, trim); s.box(-0.07, 0.13, 0.8, 0.14, 0.015, 0.03, trim);
    bench(s, 0.52, 0.55, 3); car(s, 0.5, 0.88, 1); car(s, -0.55, 0.23, 1);
  };
}

// ---- Work ------------------------------------------------------------------------------------------------
function awning(s: Shape, x: number, y: number, z: number, w: number, a: string, b = '#f3ead6'): void {
  const n = Math.max(4, Math.round(w / 0.055)), cw = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + (i + 0.5) * cw, h = cw / 2;
    s.solid([[cx - h, y, z], [cx + h, y, z], [cx + h, y - 0.05, z + 0.11], [cx - h, y - 0.05, z + 0.11], [cx - h, y - 0.05, z], [cx + h, y - 0.05, z]], [[0, 3, 2, 1], [3, 4, 5, 2], [0, 4, 3], [1, 2, 5]], i % 2 ? b : a);
  }
}
function shop(n: number): (s: Shape) => void {
  const wall = ['#ecd3a0/plaster', '#a8523c/brick', '#9cc0b2/siding', '#f0e6cc/plaster', '#c98a5c/brick'][n], trim = ['#c8432f', '#1f7f7a', '#e0912a', '#3a6cab', '#5b8f38'][n];
  return (s) => {
    const h = n % 2 ? 0.44 : 0.32, w = 0.84, d = 0.6, z = -0.1;
    s.box(0, 0, z, w, h, d, wall);
    s.patch('s', 0, 0.1, z + d / 2, w - 0.06, 0.16, '#f0e6cf', 0.003);
    for (const x of [-0.27, 0.27]) { s.patch('s', x, 0.105, z + d / 2, 0.25, 0.14, '#6fa9bd/display', 0.006); s.box(x, 0, z + d / 2 + 0.008, 0.27, 0.036, 0.016, trim); }
    s.patch('s', 0, 0.085, z + d / 2, 0.15, 0.15, trim, 0.006); s.patch('s', 0, 0.1, z + d / 2, 0.1, 0.09, '#9ad6ea', 0.009);
    awning(s, 0, 0.23, z + d / 2, w - 0.02, trim); s.box(0, 0.232, z + d / 2 + 0.01, w + 0.01, 0.02, 0.03, '#f4ead4'); s.corners(0, 0, z, w, h, d, n % 2 ? '#d8c39a' : '#f4ead4', 0.035);
    if (n % 2) s.windows('s', 0, 0.24, z, w, h - 0.24, d, 4, 1, { wide: 0.45, tall: 0.6 });
    s.windows('e', 0, 0.06, z, w, h - 0.08, d, 2, n % 2 ? 2 : 1, { wide: 0.4 }); s.windows('w', 0, 0.06, z, w, h - 0.08, d, 2, n % 2 ? 2 : 1, { wide: 0.4 }); s.windows('n', 0, 0.06, z, w, h - 0.08, d, 3, 1, { wide: 0.35 });
    s.box(0, h, z, w + 0.05, 0.03, d + 0.05, '#eadfc5'); s.box(0, h + 0.028, z, w, 0.004, d, '#8a8072', ['#8f8474', '#7d7f7a', '#a08c70', '#7a7468', '#94806a'][n]); s.rim(0, h + 0.03, z, w + 0.03, d + 0.03, 0.045, '#e9dcbc'); s.drum(0.05, h + 0.03, z - 0.2, 0.022, 0.022, 0.09, '#8f9896', '#5f6664', 7);
    if (n % 2 === 0) { s.box(0, h + 0.03, z + d / 2 - 0.02, 0.5, 0.11, 0.03, trim); s.patch('s', 0, h + 0.085, z + d / 2 - 0.005, 0.38, 0.04, '#f3ead6'); }
    s.box(-0.24, h + 0.06, z - 0.12, 0.13, 0.07, 0.13, '#b3a893'); s.box(0.2, h + 0.06, z - 0.05, 0.1, 0.05, 0.15, '#9d9382');
    if (n === 0 || n === 3) for (const x of [-0.28, 0.26]) table(s, x, 0.38, trim); else { bench(s, -0.25, 0.32, 0); flowers(s, 0.27, 0.33, 0.2, 0.06); }
    lamp(s, 0.44, 0.44);
  };
}
function arcade(s: Shape): void {
  const z = -0.2, w = 1.76, d = 1.24, h = 0.5;
  s.box(0, 0, z, w, h, d, '#c88b62');
  s.windows('s', 0, 0.26, z, w, h - 0.26, d, 10, 1, { wide: 0.55, tall: 0.62 }); s.around(0, 0.02, z, w, 0.22, d, 9, 1, { wide: 0.8, tall: 0.7, glass: '#7cc4dc' });
  s.windows('e', 0, 0.26, z, w, h - 0.26, d, 7, 1, { wide: 0.5 }); s.windows('w', 0, 0.26, z, w, h - 0.26, d, 7, 1, { wide: 0.5 });
  s.box(0, h, z, w + 0.04, 0.045, d + 0.04, '#eadfc5', '#958c7e');
  s.box(0, 0, z + d / 2 + 0.03, 0.42, 0.64, 0.1, '#eadfc5'); s.gable(0, 0.64, z + d / 2 + 0.03, 0.46, 0.13, 0.13, '#7d4a3a');
  s.patch('s', 0, 0.14, z + d / 2 + 0.08, 0.28, 0.24, '#5f9cb8/pane'); s.patch('s', 0, 0.48, z + d / 2 + 0.08, 0.3, 0.1, '#b5483a');
  for (const x of [-0.55, 0.55]) awning(s, x, 0.25, z + d / 2, 0.62, x < 0 ? '#b5483a' : '#3f6e69');
  // A glass roof along the hall.
  s.gable(0, h + 0.045, z, 1.2, 0.17, 0.42, '#a4d4de/pane', '#eadfc5');
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) s.gable(x, h + 0.047, z, 0.016, 0.175, 0.43, '#eadfc5');
  for (const [x, zz] of [[-0.7, 0.32], [0.7, -0.5], [-0.62, -0.62]]) s.box(x, h + 0.045, z + zz, 0.18, 0.08, 0.16, '#b3a893');
  for (const x of [-0.75, -0.35, 0.35, 0.75]) { leafTree(s, x, 0.82, 0.72); }
  bench(s, -0.55, 0.72, 0); bench(s, 0.55, 0.72, 0); flowers(s, 0, 0.86, 0.3, 0.1);
}
function office(n: number): (s: Shape) => void {
  const wall = ['#e6d4aa/stone', '#a85a40/brick', '#a9bcc2/stone'][n], glass = ['#5aa3c4', '#4a8cb0', '#62b6da'][n];
  return (s) => {
    const h = [1.0, 1.25, 1.45][n], rows = [6, 8, 9][n], z = -0.06;
    s.box(0, 0, z, 0.8, 0.17, 0.7, '#e3d8c0'); s.around(0, 0.01, z, 0.8, 0.15, 0.7, 5, 1, { wide: 0.76, tall: 0.75, glass: '#7cc4dc' });
    door(s, 0, 0, z + 0.355, '#38485a'); s.box(0, 0.15, z + 0.42, 0.24, 0.015, 0.14, '#7d4a3a');
    s.box(0, 0.17, z, 0.7, h, 0.6, wall); s.around(0, 0.17, z, 0.7, h, 0.6, 6, rows, { wide: n === 2 ? 0.8 : 0.52, tall: 0.62, glass, frame: n === 2 ? '#aab7b5' : '#efe6d2' });
    const top = 0.17 + h;
    s.corners(0, 0.17, z, 0.7, h, 0.6, '#efe3c6', 0.045); s.box(0, 0.165, z, 0.84, 0.022, 0.74, '#efe3c6'); s.box(0, top - 0.02, z, 0.73, 0.03, 0.63, '#efe3c6'); s.box(0, top, z, 0.78, 0.04, 0.68, '#efe3c6', '#837a6d'); if (n !== 1) s.rim(0, top + 0.04, z, 0.74, 0.64, 0.045, '#e4d6b6');
    if (n === 1) { s.box(0, top + 0.04, z, 0.42, 0.2, 0.36, wall); s.around(0, top + 0.05, z, 0.42, 0.17, 0.36, 3, 1); s.gable(0, top + 0.24, z, 0.46, 0.13, 0.4, '#56706a', '#56706a', 0.2); s.drum(0, top + 0.35, z, 0.01, 0.004, 0.2, DARK, DARK, 4); }
    else { s.box(0.12, top + 0.04, z - 0.08, 0.24, 0.12, 0.22, '#a79c88', '#7f776b'); s.box(-0.18, top + 0.04, z + 0.08, 0.13, 0.06, 0.13, '#c2b79f'); s.drum(-0.2, top + 0.04, z - 0.16, 0.008, 0.003, 0.24, '#b5483a', '#b5483a', 4); }
    leafTree(s, -0.4, 0.41, 0.6); leafTree(s, 0.4, 0.41, 0.6);
  };
}
function tower(n: number): (s: Shape) => void {
  return (s) => {
    const wall = n ? '#c98a5e/stone' : '#9fb9c2/stone', z = -0.1;
    s.box(0, 0, z, 1.6, 0.3, 1.3, '#dccfb2'); s.around(0, 0.02, z, 1.6, 0.26, 1.3, 9, 1, { wide: 0.7, tall: 0.72, glass: '#7cc4dc' });
    s.box(0, 0.3, z, 1.63, 0.03, 1.33, '#eee3ca', '#8f9a6d');
    s.patch('s', 0, 0.12, z + 0.65, 0.3, 0.22, '#38485a', 0.01); s.box(0, 0.25, z + 0.75, 0.42, 0.02, 0.22, '#7d4a3a');
    let y = 0.33;
    for (const [w, d, h, rows] of n ? [[1.0, 0.84, 0.95, 6], [0.78, 0.64, 0.65, 4], [0.5, 0.42, 0.4, 2]] : [[0.96, 0.78, 1.95, 12]]) {
      s.box(0, y, z, w, h, d, wall); s.around(0, y, z, w, h, d, Math.round(w * 9), rows, { wide: n ? 0.5 : 0.82, tall: n ? 0.6 : 0.66, glass: n ? '#4a8cb0' : '#4faad2', frame: n ? '#fff3d8' : '#d8eef2' });
      y += h; s.box(0, y, z, w + 0.035, 0.035, d + 0.035, '#e6dabf', '#b8a98c'); y += 0.035;
    }
    if (n) { s.drum(0, y, z, 0.2, 0, 0.36, '#56706a', '#56706a', 4); s.drum(0, y + 0.3, z, 0.01, 0.004, 0.25, DARK, DARK, 4); }
    else { s.box(0.1, y, z, 0.4, 0.14, 0.34, '#a79c88', '#7f776b'); s.drum(-0.28, y, z + 0.15, 0.11, 0.11, 0.02, '#e3d8c0', '#e3d8c0', 12); s.patch('up', -0.28, y + 0.02, z + 0.15, 0.09, 0.02, '#b5483a'); }
    for (const [x, zz] of [[-0.6, 0.35], [0.6, 0.35], [-0.65, -0.55], [0.65, -0.55]]) s.at(0, 0.33, 0, 0, () => bush(s, x, z + zz, 1.3));
    for (const x of [-0.8, -0.4, 0.4, 0.8]) leafTree(s, x, 0.82, 0.75); flowers(s, 0, 0.88, 0.4, 0.08);
  };
}
function workshop(n: number): (s: Shape) => void {
  const wall = ['#a85a42/brick', '#a3b4ac/metal', '#d8b878/plank'][n], roof = ['#6a7f8c/metal', '#a85038/metal', '#5a7f86/metal'][n];
  return (s) => {
    s.box(0, 0, -0.1, 0.82, 0.32, 0.6, wall);
    s.windows('e', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 4, 1, { wide: 0.7 }); s.windows('w', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 4, 1, { wide: 0.7 }); s.windows('n', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 5, 1, { wide: 0.6 });
    s.patch('s', -0.17, 0.12, 0.2, 0.28, 0.22, '#e3d8c0', 0.003); for (const y of [0.05, 0.1, 0.15, 0.2]) s.patch('s', -0.17, y, 0.2, 0.25, 0.034, '#8f9b97', 0.006);
    door(s, 0.2, 0, 0.2, '#5a4030');
    if (n === 1) for (const z of [-0.3, -0.1, 0.1]) s.solid([[-0.42, 0.32, z - 0.1], [0.42, 0.32, z - 0.1], [0.42, 0.32, z + 0.1], [-0.42, 0.32, z + 0.1], [-0.42, 0.47, z - 0.1], [0.42, 0.47, z - 0.1]], [[4, 3, 2, 5], [0, 4, 5, 1], [0, 3, 4], [1, 5, 2]], (i) => (i === 0 ? roof : i === 1 ? '#7fb4c4/pane' : wall));
    else s.gable(0, 0.32, -0.1, 0.88, 0.14, 0.68, roof, wall);
    if (n !== 2) { s.drum(0.3, 0.3, -0.26, 0.045, 0.035, 0.42, '#9b5a45', '#3d3530', 8); }
    for (const [x, z] of [[0.38, 0.32], [0.28, 0.36], [0.35, 0.42]]) s.box(x, 0, z, 0.08, 0.07, 0.08, '#b98a55', '#caa06c');
    s.drum(-0.42, 0, 0.32, 0.035, 0.035, 0.09, '#4f7184', '#5f8396', 8); car(s, -0.18, 0.35, 0, '#d8c9a8');
  };
}
function factory(n: number): (s: Shape) => void {
  return (s) => {
    const wall = n ? '#d8c498/plaster' : '#a85440/brick';
    s.box(-0.1, 0, -0.25, 1.5, 0.48, 1.1, wall); s.around(-0.1, 0.14, -0.25, 1.5, 0.28, 1.1, 9, 1, { wide: 0.62, tall: 0.8 });
    for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.3; s.solid([[x - 0.15, 0.48, -0.8], [x + 0.15, 0.48, -0.8], [x + 0.15, 0.48, 0.3], [x - 0.15, 0.48, 0.3], [x - 0.15, 0.68, -0.8], [x - 0.15, 0.68, 0.3]], [[4, 5, 2, 1], [0, 3, 5, 4], [0, 4, 1], [3, 2, 5]], (f) => (f === 0 ? (n ? '#7f8f8c/metal' : '#8a6a58/metal') : f === 1 ? '#7fb4c4/pane' : wall)); }
    for (const x of n ? [0.55] : [0.4, 0.62]) { s.drum(x, 0, 0.55, 0.085, 0.055, 1.35, '#a86a50', '#3d3530', 10); s.drum(x, 1.1, 0.55, 0.066, 0.064, 0.07, '#e3d8c0', '#e3d8c0', 10); }
    for (const [x, z] of [[-0.7, 0.55], [-0.42, 0.55]]) { s.drum(x, 0, z, 0.125, 0.125, 0.32, '#c9bfa9', '#ded4bd', 12); s.drum(x, 0.32, z, 0.125, 0, 0.06, '#a79c88', '#a79c88', 12); }
    s.patch('s', 0, 0.16, 0.3, 0.3, 0.3, '#8f9b97', 0.006); s.box(0, 0, 0.62, 0.3, 0.13, 0.2, '#6d7a58'); s.box(0, 0, 0.77, 0.15, 0.12, 0.1, '#d99a3e');
    for (let i = 0; i < 6; i++) s.box(0.82 - (i % 2) * 0.1, Math.floor(i / 4) * 0.08, -0.3 + (i % 4) * 0.1, 0.09, 0.08, 0.09, '#b98a55', '#caa06c');
    fence(s, 0, 0.95, 1.8, 0, '#8a8378');
  };
}

// ---- Services --------------------------------------------------------------------------------------------
function townHall(s: Shape): void {
  s.box(0, 0, -0.15, 1.5, 0.08, 0.95, STONE); s.box(0, 0.08, -0.15, 1.4, 0.52, 0.85, '#b05a42'); s.around(0, 0.1, -0.15, 1.4, 0.48, 0.85, 10, 2, { wide: 0.42, tall: 0.62 });
  s.box(0, 0.58, -0.15, 1.46, 0.045, 0.9, CREAM); s.gable(0, 0.62, -0.15, 1.46, 0.26, 0.9, '#5f9c86/metal', '#5f9c86/metal', 0.4);
  s.box(0, 0.08, 0.32, 0.5, 0.56, 0.12, CREAM); for (const x of [-0.2, -0.07, 0.07, 0.2]) s.drum(x, 0.08, 0.43, 0.024, 0.02, 0.44, '#f6eed9', '#f6eed9', 8);
  s.box(0, 0.52, 0.4, 0.54, 0.05, 0.16, CREAM); s.gableNS(0, 0.57, 0.4, 0.56, 0.15, 0.18, '#5f9c86/metal', CREAM); s.patch('s', 0, 0.2, 0.38, 0.14, 0.24, '#6a4a30');
  s.box(0, 0.7, -0.1, 0.27, 0.5, 0.27, '#b05a42'); s.box(0, 1.2, -0.1, 0.31, 0.04, 0.31, CREAM);
  for (const side of ['s', 'e', 'n', 'w'] as const) s.at(0, 1.05, -0.1, { s: 0, e: 1, n: 2, w: 3 }[side], () => { s.patch('s', 0, 0, 0.135, 0.17, 0.17, CREAM, 0.004); s.patch('s', 0, 0.02, 0.135, 0.014, 0.06, DARK, 0.007); s.patch('s', 0.02, 0, 0.135, 0.05, 0.014, DARK, 0.007); });
  s.drum(0, 1.24, -0.1, 0.19, 0, 0.42, '#5f9c86/metal', '#5f9c86/metal', 4); s.drum(0, 1.6, -0.1, 0.008, 0.004, 0.16, '#d9a93e', '#d9a93e', 4);
  s.box(0, 0, 0.54, 0.6, 0.03, 0.18, STONE); s.patch('up', 0, 0, 0.8, 0.3, 0.4, PAVE); for (const x of [-0.45, 0.45]) { flowers(s, x, 0.72, 0.42, 0.14); leafTree(s, x * 1.75, 0.72, 0.9); }
  s.drum(0.24, 0, 0.88, 0.008, 0.006, 0.6, '#e8e0cc', '#e8e0cc', 4); s.box(0.31, 0.48, 0.88, 0.13, 0.09, 0.008, '#b5483a');
}
function school(s: Shape): void {
  s.box(-0.25, 0, -0.35, 1.3, 0.42, 0.5, '#d9a86e'); s.windows('s', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 9, 2, { wide: 0.6 }); s.windows('n', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 9, 2, { wide: 0.6 }); s.windows('w', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 3, 2);
  s.gable(-0.25, 0.42, -0.35, 1.36, 0.16, 0.58, '#8c4a38', '#8c4a38', 0.2);
  s.box(0.62, 0, -0.2, 0.46, 0.36, 0.95, '#c98f5a'); s.windows('e', 0.62, 0.05, -0.2, 0.46, 0.28, 0.95, 5, 1, { wide: 0.6 }); s.box(0.62, 0.36, -0.2, 0.5, 0.03, 0.99, CREAM, '#b8a98c');
  s.box(0.1, 0, -0.04, 0.26, 0.5, 0.16, CREAM); door(s, 0.1, 0, 0.04, '#3f6e69'); s.gableNS(0.1, 0.5, -0.04, 0.3, 0.12, 0.2, '#8c4a38', CREAM); s.patch('s', 0.1, 0.38, 0.04, 0.1, 0.1, '#5f9cb8/pane');
  s.box(-0.35, 0, 0.45, 0.8, 0.012, 0.6, '#b8a88c', '#c7b894'); s.patch('up', -0.35, 0.012, 0.45, 0.6, 0.012, '#f3ead6'); s.patch('up', -0.35, 0.012, 0.45, 0.012, 0.5, '#f3ead6');
  for (const [x, c] of [[-0.62, '#b5483a'], [-0.1, '#4f7184']] as const) { s.box(x, 0, 0.62, 0.015, 0.2, 0.015, c); s.box(x, 0.17, 0.6, 0.09, 0.06, 0.01, '#f3ead6'); }
  s.at(0.5, 0, 0.6, 0, () => gym(s)); for (const [x, z] of [[0.86, 0.45], [-0.88, 0.2], [0.86, 0.88], [-0.88, 0.85]]) leafTree(s, x, z, 0.8);
}
function clinic(s: Shape): void {
  s.box(0, 0, -0.2, 1.5, 0.3, 0.9, '#f0e8d6'); s.around(0, 0.03, -0.2, 1.5, 0.25, 0.9, 9, 1, { wide: 0.62 });
  s.box(-0.1, 0.3, -0.25, 0.95, 0.56, 0.62, '#e6dcc6'); s.around(-0.1, 0.32, -0.25, 0.95, 0.53, 0.62, 7, 3, { wide: 0.58, glass: '#7fb0be' });
  s.box(0, 0.3, -0.2, 1.53, 0.025, 0.93, '#7fa39a', '#a59c8b'); s.box(-0.1, 0.86, -0.25, 0.98, 0.03, 0.65, '#7fa39a', '#a59c8b');
  s.drum(-0.32, 0.89, -0.25, 0.13, 0.13, 0.014, '#c9bfa9', '#c9bfa9', 14); s.patch('up', -0.32, 0.905, -0.25, 0.11, 0.022, '#f6eed9'); for (const x of [-0.36, -0.28]) s.patch('up', x, 0.906, -0.25, 0.022, 0.12, '#f6eed9');
  s.box(0.18, 0.89, -0.25, 0.2, 0.2, 0.03, '#f0e8d6'); s.patch('s', 0.18, 0.99, -0.235, 0.13, 0.04, '#b5483a', 0.006); s.patch('s', 0.18, 0.99, -0.235, 0.04, 0.13, '#b5483a', 0.007);
  s.box(0.2, 0.2, 0.36, 0.5, 0.025, 0.3, '#7fa39a'); for (const x of [0, 0.4]) s.box(x, 0, 0.48, 0.02, 0.2, 0.02, '#f0e8d6'); s.patch('s', 0.2, 0.1, 0.25, 0.26, 0.17, '#5f9cb8/pane', 0.01);
  s.at(0.2, 0, 0.4, 1, () => { s.box(0, 0.02, 0, 0.12, 0.12, 0.25, '#f6eed9'); s.box(0, 0.02, 0.16, 0.115, 0.08, 0.08, '#b5483a'); });
  for (const [x, z] of [[-0.75, 0.5], [-0.4, 0.75], [0.8, 0.75]]) leafTree(s, x, z, 0.95); flowers(s, -0.5, 0.4, 0.35, 0.09); car(s, 0.55, 0.8, 1); car(s, 0.25, 0.8, 1);
}
function fireHouse(s: Shape): void {
  s.box(-0.07, 0, -0.1, 0.72, 0.42, 0.6, '#b04a38'); s.windows('s', -0.07, 0.22, -0.1, 0.72, 0.19, 0.6, 4, 1, { wide: 0.45 }); s.windows('w', -0.07, 0.03, -0.1, 0.72, 0.38, 0.6, 3, 2); s.windows('n', -0.07, 0.03, -0.1, 0.72, 0.38, 0.6, 3, 2);
  for (const x of [-0.25, 0.1]) { s.patch('s', x, 0.1, 0.2, 0.25, 0.2, CREAM, 0.003); for (const y of [0.04, 0.09, 0.14]) s.patch('s', x, y, 0.2, 0.22, 0.04, '#c9bfa9', 0.006); }
  s.box(-0.07, 0.42, -0.1, 0.76, 0.03, 0.64, CREAM, '#b8a98c'); s.box(0.37, 0, -0.18, 0.19, 0.78, 0.22, '#a34333'); s.windows('s', 0.37, 0.5, -0.18, 0.19, 0.24, 0.22, 1, 1); s.gable(0.37, 0.78, -0.18, 0.24, 0.1, 0.27, '#5e5650', '#5e5650', 0.09);
  s.at(-0.25, 0, 0.36, 0, () => { s.box(0, 0.025, 0, 0.12, 0.09, 0.27, '#c23c2c'); s.box(0, 0.06, 0.09, 0.1, 0.09, 0.08, '#5f9cb8/pane', '#c23c2c'); s.box(0, 0.12, -0.05, 0.035, 0.014, 0.2, '#e3d8c0'); });
  leafTree(s, 0.4, 0.35, 0.65);
}
function police(s: Shape): void {
  s.box(0, 0, -0.1, 0.82, 0.42, 0.56, '#c9bb9d'); s.around(0, 0.03, -0.1, 0.82, 0.38, 0.56, 6, 2, { wide: 0.45 }); s.box(0, 0.42, -0.1, 0.86, 0.035, 0.6, '#41607a', '#b8a98c');
  s.box(0, 0, 0.2, 0.28, 0.46, 0.07, '#e6dcc6'); door(s, 0, 0.02, 0.235, '#38485a'); s.patch('s', 0, 0.32, 0.235, 0.2, 0.06, '#41607a', 0.006); s.box(0, 0.46, 0.18, 0.05, 0.05, 0.05, '#5f95c4');
  car(s, -0.28, 0.37, 1, '#41607a'); car(s, 0.28, 0.37, 1, '#e6e0d2'); s.drum(0.3, 0.45, -0.2, 0.007, 0.003, 0.26, '#b5483a', '#b5483a', 4); bush(s, -0.44, -0.44); bush(s, 0.44, -0.44);
}
function church(s: Shape): void {
  s.box(0, 0, -0.2, 0.62, 0.46, 1.1, '#efe7d4'); s.windows('e', 0, 0.05, -0.2, 0.62, 0.38, 1.1, 5, 1, { wide: 0.32, tall: 0.75, glass: '#7a6a95' }); s.windows('w', 0, 0.05, -0.2, 0.62, 0.38, 1.1, 5, 1, { wide: 0.32, tall: 0.75, glass: '#7a6a95' });
  s.gableNS(0, 0.46, -0.2, 0.72, 0.36, 1.16, '#5a5f63', '#efe7d4'); s.box(0, 0, 0.42, 0.3, 0.86, 0.28, '#efe7d4'); door(s, 0, 0.02, 0.56, '#7a332a'); s.patch('s', 0, 0.42, 0.56, 0.08, 0.16, '#7a6a95'); s.box(0, 0.86, 0.42, 0.34, 0.035, 0.32, CREAM);
  for (const side of ['s', 'e', 'w', 'n'] as const) s.windows(side, 0, 0.62, 0.42, 0.3, 0.2, 0.28, 1, 1, { wide: 0.34, tall: 0.8, glass: '#5b4d40' });
  s.drum(0, 0.895, 0.42, 0.2, 0, 0.72, '#5a5f63', '#5a5f63', 4); s.box(0, 1.58, 0.42, 0.014, 0.13, 0.014, '#d9a93e'); s.box(0, 1.65, 0.42, 0.07, 0.014, 0.014, '#d9a93e');
  s.patch('up', 0, 0, 0.8, 0.16, 0.4, PAVE); for (const [x, z] of [[-0.7, 0.5], [0.7, 0.55], [-0.75, -0.5], [0.72, -0.45]]) leafTree(s, x, z, 1.15);
  for (const [x, z] of [[-0.6, 0], [-0.75, 0.08], [-0.6, 0.18], [0.62, 0.05], [0.78, 0.12]]) s.box(x, 0, z, 0.045, 0.065, 0.016, '#b3a893'); hedge(s, -0.52, 0.94, 0.8, 0.05); hedge(s, 0.52, 0.94, 0.8, 0.05);
}
function library(s: Shape): void {
  s.box(0, 0, -0.1, 0.84, 0.05, 0.66, STONE); s.box(0, 0.05, -0.12, 0.78, 0.4, 0.55, '#d8c39a'); s.around(0, 0.08, -0.12, 0.78, 0.34, 0.55, 5, 1, { wide: 0.4, tall: 0.78 });
  s.box(0, 0.45, -0.12, 0.84, 0.04, 0.61, CREAM); s.gable(0, 0.49, -0.12, 0.84, 0.16, 0.61, '#7b4a40', '#7b4a40', 0.24); for (const x of [-0.17, -0.06, 0.06, 0.17]) s.drum(x, 0.05, 0.22, 0.02, 0.017, 0.36, '#f6eed9', '#f6eed9', 8);
  s.box(0, 0.41, 0.2, 0.44, 0.04, 0.12, CREAM); s.gableNS(0, 0.45, 0.2, 0.46, 0.12, 0.14, '#7b4a40', CREAM); s.box(0, 0, 0.32, 0.36, 0.025, 0.1, STONE); leafTree(s, -0.4, 0.38, 0.65); leafTree(s, 0.4, 0.38, 0.65);
}

// ---- Utilities -------------------------------------------------------------------------------------------
function windmill(s: Shape): void {
  s.drum(0, 0, 0, 0.12, 0.12, 0.03, STONE, STONE, 10); s.drum(0, 0.03, 0, 0.045, 0.025, 1.5, '#f1ebdc', '#f1ebdc', 9); s.box(0, 1.52, 0.02, 0.07, 0.07, 0.17, '#e6dcc6');
  s.at(0, 1.555, 0.12, 0, () => { for (let i = 0; i < 3; i++) { const a = 0.4 + (i * Math.PI * 2) / 3, c = Math.cos(a), q = Math.sin(a), w = 0.03; s.solid([[-q * w, c * w, 0], [q * w, -c * w, 0], [c * 0.58, q * 0.58, 0], [c * 0.2 - q * 0.05, q * 0.2 + c * 0.05, 0.004], [0, 0, 0.022]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 3, 2, 1]], '#f6f1e4'); } });
  bush(s, 0.33, 0.3); bush(s, -0.35, 0.2, 0.8); bush(s, -0.2, -0.35, 1.1);
}
function powerHouse(s: Shape): void {
  s.box(-0.25, 0, -0.2, 1.15, 0.6, 0.9, '#a0705a'); s.around(-0.25, 0.1, -0.2, 1.15, 0.45, 0.9, 6, 1, { wide: 0.4, tall: 0.8 }); s.gable(-0.25, 0.6, -0.2, 1.2, 0.18, 0.96, '#5e5650', '#a0705a');
  for (const z of [-0.5, 0.0]) { s.drum(0.62, 0, z, 0.21, 0.14, 0.34, '#d8cdb5', '#d8cdb5', 14); s.drum(0.62, 0.34, z, 0.14, 0.17, 0.34, '#e2d8c2', '#6b6358', 14); }
  s.drum(-0.65, 0.5, -0.45, 0.065, 0.05, 0.95, '#b05a42', '#3d3530', 9); s.drum(-0.65, 1.25, -0.45, 0.056, 0.055, 0.08, CREAM, CREAM, 9);
  for (const x of [-0.6, -0.3, 0]) { s.box(x, 0, 0.6, 0.16, 0.16, 0.14, '#8d9a8a'); for (const p of [-0.05, 0.05]) s.drum(x + p, 0.16, 0.6, 0.012, 0.012, 0.08, '#d9a93e', '#d9a93e', 5); }
  for (const x of [0.4, 0.75]) { s.box(x, 0, 0.6, 0.02, 0.62, 0.02, '#5b5650'); s.box(x, 0.52, 0.6, 0.22, 0.016, 0.016, '#5b5650'); } fence(s, 0, 0.88, 1.8, 0, '#8a8378');
}
function waterTower(s: Shape): void {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(x * 0.16, 0, z * 0.16, 0.03, 0.72, 0.03, '#6d7a80');
  for (const y of [0.24, 0.48]) for (const z of [-0.16, 0.16]) { s.box(0, y, z, 0.32, 0.016, 0.016, '#6d7a80'); s.box(z, y, 0, 0.016, 0.016, 0.32, '#6d7a80'); }
  s.drum(0, 0, 0, 0.035, 0.035, 0.72, '#8d9a9c', '#8d9a9c', 7); s.drum(0, 0.62, 0, 0.1, 0.26, 0.12, '#a9bcbf', '#a9bcbf', 14); s.drum(0, 0.74, 0, 0.26, 0.26, 0.27, '#bccccb', '#bccccb', 14); s.drum(0, 0.85, 0, 0.264, 0.264, 0.05, '#b05a42', '#b05a42', 14); s.drum(0, 1.01, 0, 0.28, 0, 0.13, '#8a4f3d', '#8a4f3d', 14);
  s.box(0.33, 0, 0.3, 0.2, 0.15, 0.17, '#c9bb9d'); s.gable(0.33, 0.15, 0.3, 0.24, 0.07, 0.21, '#8c4a38'); bush(s, -0.36, 0.33);
}
function recycling(s: Shape): void {
  s.box(-0.1, 0, -0.18, 0.7, 0.3, 0.45, '#7d9a78'); s.gable(-0.1, 0.3, -0.18, 0.76, 0.12, 0.52, '#5d6a5a', '#7d9a78'); s.patch('s', -0.22, 0.11, 0.045, 0.26, 0.21, '#4a4640'); s.windows('w', -0.1, 0.05, -0.18, 0.7, 0.22, 0.45, 3, 1);
  ['#5c7a45', '#4f7184', '#d99a3e', '#b5483a'].forEach((c, i) => s.box(-0.32 + i * 0.17, 0, 0.32, 0.13, 0.1, 0.15, c, '#4a4640')); s.box(0.38, 0, -0.1, 0.13, 0.14, 0.3, '#c9bfa9', '#b98a55');
}

// ---- Parks and city art ----------------------------------------------------------------------------------
/** Bars, a rower and a bench press on a rubber floor. */
function gym(s: Shape): void {
  s.box(0, 0, 0, 0.7, 0.01, 0.56, '#c0654a', '#c97a58'); s.box(0, 0.001, 0, 0.62, 0.0105, 0.48, '#4f8a8f', '#5b9aa0'); const y = '#f3b72f', g = '#4a5560';
  for (const [x, h] of [[-0.27, 0.2], [-0.17, 0.2], [-0.07, 0.16]]) s.limb([x, 0.01, -0.17], [x, h, -0.17], 0.007, 0.007, y, 7); s.limb([-0.27, 0.195, -0.17], [-0.17, 0.195, -0.17], 0.005, 0.005, g, 7); s.limb([-0.17, 0.155, -0.17], [-0.07, 0.155, -0.17], 0.005, 0.005, g, 7);
  for (const x of [0.06, 0.12]) { for (const z of [-0.21, -0.11]) s.limb([x, 0.01, z], [x, 0.09, z], 0.006, 0.006, y, 7); s.limb([x, 0.09, -0.22], [x, 0.09, -0.1], 0.005, 0.005, g, 7); }
  s.box(-0.17, 0.034, 0.08, 0.05, 0.012, 0.15, '#3a3f45'); for (const z of [0.03, 0.13]) s.box(-0.17, 0.01, z, 0.04, 0.026, 0.01, g); for (const q of [-1, 1]) { s.limb([-0.17 + q * 0.042, 0.01, 0.02], [-0.17 + q * 0.042, 0.085, 0.02], 0.005, 0.005, y, 6); s.limb([-0.17 + q * 0.085, 0.088, 0.02], [-0.17 + q * 0.097, 0.088, 0.02], 0.024, 0.024, '#2f3236', 10); } s.limb([-0.27, 0.088, 0.02], [-0.07, 0.088, 0.02], 0.0035, 0.0035, '#d3dade', 6);
  s.box(0.1, 0.02, 0.08, 0.02, 0.01, 0.2, g); s.box(0.1, 0.03, 0.03, 0.036, 0.012, 0.036, '#d9583f'); s.limb([0.09, 0.05, 0.17], [0.11, 0.05, 0.17], 0.032, 0.032, y, 12); s.limb([0.25, 0.01, 0.02], [0.25, 0.1, 0.02], 0.006, 0.006, y, 7); s.limb([0.25, 0.01, 0.06], [0.25, 0.026, 0.06], 0.05, 0.05, g, 12); s.box(0.25, 0.09, 0.02, 0.05, 0.006, 0.006, g);
  s.box(0.27, 0, -0.18, 0.05, 0.13, 0.012, '#5c8a5a'); s.box(0.27, 0.05, -0.172, 0.04, 0.06, 0.002, CREAM);
}
function playground(s: Shape): void { gym(s); for (const [x, z] of [[-0.4, -0.38], [0.4, -0.36], [-0.41, 0.38]]) leafTree(s, x, z, 0.8); bench(s, 0.1, 0.4, 2); hedge(s, 0, -0.46, 0.5, 0.05); }
function garden(s: Shape): void {
  s.patch('up', 0, 0, 0, 0.1, 0.96, PAVE); s.patch('up', 0, 0.001, 0, 0.96, 0.1, PAVE); s.drum(0, 0, 0, 0.13, 0.13, 0.015, PAVE, PAVE, 12); s.drum(0, 0.015, 0, 0.05, 0.07, 0.06, STONE, '#7fb0b8', 10);
  for (const [x, z] of [[-0.29, -0.29], [0.3, 0.3], [0.31, -0.3], [-0.3, 0.3]]) { flowers(s, x * 0.72, z * 0.72, 0.17, 0.17); leafTree(s, x * 1.25, z * 1.25, 0.85); } bench(s, 0.2, 0.07, 2); bench(s, -0.2, -0.07, 0);
}
function plaza(s: Shape): void {
  s.box(0, 0, 0, 1.96, 0.02, 1.96, '#cbb98f/stone', '#d2c09a/paving'); for (const r of [0.86, 0.62]) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; s.patch('up', Math.cos(a) * r, 0.02, Math.sin(a) * r, 0.07, 0.07, i % 2 ? '#b98650' : '#a0604a'); }
  s.drum(0, 0.02, 0, 0.42, 0.42, 0.07, STONE, '#4f9fb4', 18); s.drum(0, 0.02, 0, 0.09, 0.07, 0.25, STONE, STONE, 10); s.drum(0, 0.27, 0, 0.1, 0.2, 0.05, STONE, '#8cc6cc', 14); s.drum(0, 0.3, 0, 0.04, 0.03, 0.14, STONE, STONE, 8); s.drum(0, 0.44, 0, 0.035, 0.09, 0.03, STONE, '#b5dadd', 10); s.drum(0, 0.47, 0, 0.02, 0.004, 0.11, '#d5ebeb', '#d5ebeb', 6);
  for (const [x, z] of [[-0.78, -0.78], [0.78, -0.78], [0.78, 0.78], [-0.78, 0.78]]) { s.box(x, 0.02, z, 0.26, 0.05, 0.26, STONE, '#6f8a40'); s.at(0, 0.05, 0, 0, () => leafTree(s, x, z, 0.95)); lamp(s, x * 0.72, z * 0.72); }
  for (const [x, z, q] of [[0, -0.76, 0], [0, 0.76, 2], [-0.76, 0, 1], [0.76, 0, 3]]) s.at(0, 0.02, 0, 0, () => bench(s, x, z, q));
}
function court(s: Shape): void {
  s.box(0, 0, 0, 0.9, 0.012, 0.66, '#c9764a', '#c97f52'); s.box(0, 0.001, 0, 0.8, 0.0125, 0.56, '#6d9080', '#7d9f8c'); const y = 0.0135;
  for (const [x, z, w, d] of [[0, 0, 0.01, 0.56], [0, -0.275, 0.8, 0.01], [0, 0.275, 0.8, 0.01], [-0.395, 0, 0.01, 0.56], [0.395, 0, 0.01, 0.56], [-0.32, -0.08, 0.15, 0.008], [-0.32, 0.08, 0.15, 0.008], [-0.245, 0, 0.008, 0.16], [0.32, -0.08, 0.15, 0.008], [0.32, 0.08, 0.15, 0.008], [0.245, 0, 0.008, 0.16]]) s.patch('up', x, y, z, w, d, '#f3ead6');
  for (const q of [1, -1]) { s.box(q * 0.42, 0, 0, 0.018, 0.27, 0.018, DARK); s.box(q * 0.4, 0.21, 0, 0.012, 0.1, 0.14, '#f3ead6'); s.drum(q * 0.36, 0.22, 0, 0.03, 0.03, 0.01, '#d9583f', '#d9583f', 8); }
  leafTree(s, -0.36, -0.42, 0.65); leafTree(s, 0.36, -0.42, 0.7); bench(s, 0, 0.42, 2);
}
function ballpark(s: Shape): void {
  s.box(0, 0, 0, 1.9, 0.012, 1.9, '#6f8a40', '#8aa552'); s.at(-0.44, 0.012, 0.44, 0, () => { s.box(0, 0, 0, 0.98, 0.005, 0.98, '#c48a56', '#cf9a66'); s.box(0, 0.004, 0, 0.62, 0.005, 0.62, '#8aa552', '#93ad5a'); for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) s.patch('up', x, 0.006, z, 0.05, 0.05, '#f6eed9'); s.drum(0, 0.009, 0, 0.09, 0.07, 0.01, '#cf9a66', '#cf9a66', 10); });
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); s.at(-0.92 + Math.cos(a) * 1.8, 0, 0.92 + Math.sin(a) * 1.8, 0, () => s.box(0, 0, 0, 0.12, 0.08, 0.12, '#5f9c86/metal')); }
  for (let i = 0; i < 3; i++) { s.box(-0.2, i * 0.04, 0.8 + i * 0.05, 0.6, 0.04, 0.05, '#b98a55', '#caa06c'); s.at(-0.8, 0, -0.2, 1, () => s.box(0, i * 0.04, -0.03 - i * 0.05, 0.5, 0.04, 0.05, '#b98a55', '#caa06c')); }
  for (const [x, z] of [[0.86, 0.86], [-0.86, -0.86]]) { s.drum(x, 0, z, 0.016, 0.012, 0.85, '#8a8378', '#8a8378', 6); s.box(x, 0.82, z, 0.16, 0.1, 0.03, '#f6eed9'); }
}
function truck(s: Shape): void {
  s.box(0, 0, 0, 0.94, 0.008, 0.94, '#c4b694', '#d2c4a2'); for (let i = 0; i < 26; i++) s.patch('up', (i % 13) * 0.07 - 0.42, 0.008, i < 13 ? 0.42 : 0.35, 0.04, 0.04, i % 3 ? '#e0a63c' : '#d9583f');
  s.at(-0.05, 0.008, -0.2, 0, () => { for (const x of [-0.15, 0.17]) for (const z of [-0.09, 0.09]) s.box(x, 0, z, 0.06, 0.06, 0.02, '#2f2c2a'); s.box(-0.05, 0.035, 0, 0.42, 0.22, 0.2, '#e8a03c/plain', '#f0b456/plain'); s.box(0.21, 0.035, 0, 0.12, 0.15, 0.19, '#e8a03c/plain'); s.patch('e', 0.27, 0.13, 0, 0.15, 0.07, '#5f9cb8/pane'); s.patch('s', -0.06, 0.16, 0.1, 0.3, 0.1, '#5b4030'); s.box(-0.06, 0.1, 0.125, 0.3, 0.012, 0.05, CREAM); awning(s, -0.06, 0.24, 0.1, 0.32, '#b5483a'); });
  table(s, -0.28, 0.2, '#5c8a5a'); table(s, 0.05, 0.22, '#d9583f'); table(s, 0.33, 0.14, '#e0a63c'); leafTree(s, -0.4, -0.4, 0.8); leafTree(s, 0.4, -0.38, 0.85); lamp(s, 0.44, 0.44);
}
function statue(s: Shape): void {
  s.box(0, 0, 0, 0.9, 0.012, 0.9, '#c4b694', '#d2c4a2'); s.box(0, 0.012, 0, 0.3, 0.05, 0.3, STONE); s.box(0, 0.06, 0, 0.19, 0.24, 0.19, '#c9bda3'); s.patch('s', 0, 0.18, 0.095, 0.1, 0.07, '#d9a93e');
  const b = '#5f8578', l = '#79a090'; s.drum(-0.025, 0.3, 0, 0.022, 0.026, 0.13, b, l, 6); s.drum(0.025, 0.3, 0, 0.022, 0.026, 0.13, b, l, 6); s.drum(0, 0.42, 0, 0.05, 0.06, 0.15, b, l, 8); s.blob(0, 0.62, 0, 0.038, b, l, 1, 0.05); s.box(0.075, 0.52, 0.02, 0.028, 0.18, 0.03, l); s.box(-0.07, 0.42, 0.01, 0.026, 0.14, 0.03, b);
  for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) flowers(s, x, z, 0.18, 0.18);
}
function crops(n: number): (s: Shape) => void {
  const [a, b, h] = ([['#b98f35', '#d9b44c', 0.075], ['#557536', '#7f9d48', 0.05], ['#7d6b38', '#9fae55', 0.035]] as const)[n];
  return (s) => { s.box(0, 0, 0, 0.98, 0.012, 0.98, '#8a6540', '#9a7349'); for (let i = 0; i < 7; i++) s.box(-0.42 + i * 0.14, 0.012, 0, 0.09, h, 0.92, a, b); };
}
function farm(s: Shape): void {
  s.box(0.35, 0, -0.4, 0.85, 0.4, 0.6, '#a9432f'); s.patch('s', 0.35, 0.15, -0.1, 0.27, 0.28, CREAM); s.patch('s', 0.35, 0.145, -0.1, 0.23, 0.25, '#8a3526', 0.007); s.gable(0.35, 0.4, -0.4, 0.93, 0.3, 0.7, '#6b625a', '#a9432f'); s.drum(0.86, 0, -0.62, 0.11, 0.11, 0.72, '#cfc5ae', '#cfc5ae', 12); s.drum(0.86, 0.72, -0.62, 0.115, 0.03, 0.1, '#8d9a9c', '#8d9a9c', 12);
  s.box(-0.5, 0, -0.45, 0.52, 0.27, 0.42, CREAM); s.around(-0.5, 0.02, -0.45, 0.52, 0.24, 0.42, 3, 1); s.gable(-0.5, 0.27, -0.45, 0.6, 0.2, 0.52, '#6d5b4c', CREAM); s.box(-0.62, 0.35, -0.5, 0.05, 0.18, 0.05, '#9b5a45');
  for (let i = 0; i < 6; i++) s.box(-0.78 + i * 0.13, 0, 0.5, 0.08, 0.05, 0.75, '#557536', '#7f9d48'); for (const [x, z] of [[0.3, 0.3], [0.45, 0.42], [0.62, 0.28]]) s.at(x, 0, z, 0, () => s.drum(0, 0, 0, 0.065, 0.065, 0.09, '#c9a045', '#dbb75c', 9)); leafTree(s, 0.8, 0.75, 1.1); fence(s, 0.45, 0.62, 0.85, 0); fence(s, 0.03, 0.2, 0.8, 1);
}
function site(size: number): (s: Shape) => void {
  return (s) => {
    const w = size - 0.34; s.box(0, 0, 0, size - 0.08, 0.012, size - 0.08, '#a98960', '#b89a6e'); s.box(0, 0.012, -0.04, w, 0.05, w - 0.1, '#b9ad97');
    for (const x of [-0.5, 0, 0.5]) for (const z of [-0.5, 0.5]) for (let y = 0; y < size; y++) s.box(x * w, 0.06 + y * 0.24, z * (w - 0.1) - 0.04, 0.025, 0.24, 0.025, '#c99c5c'); for (let y = 1; y <= size; y++) for (const z of [-0.5, 0.5]) s.box(0, 0.05 + y * 0.24, z * (w - 0.1) - 0.04, w + 0.05, 0.022, 0.05, '#d9b478');
    s.box(size * 0.32, 0.012, size * 0.4, 0.13, 0.05, 0.08, '#c9763f'); s.box(-size * 0.3, 0.012, size * 0.4, 0.18, 0.04, 0.06, '#d9b478');
  };
}
const nature = {
  leaf: (s: Shape): void => leafTree(s, 0, 0, 1.05), birch: (s: Shape): void => { s.drum(0, 0, 0, 0.018, 0.013, 0.26, '#eee8d8', '#e8e2d2', 6); s.clump(0, 0.3, 0, 0.105, '#6c8a38', '#c2cc58', 11); s.clump(0.02, 0.42, 0.01, 0.085, '#6c8a38', '#cdd266', 9); },
  frosted: (s: Shape): void => leafTree(s, 0, 0, 1, ['#7d929c', '#eef4f7']),
  autumn: (s: Shape): void => leafTree(s, 0, 0, 1.05, pick([['#8f4a22', '#e8a23a'], ['#7f2f24', '#d9603a']], s)), blossom: (s: Shape): void => leafTree(s, 0, 0, 0.95, ['#b05f7c', '#f6bfcb']),
  pine: (s: Shape): void => pineTree(s, 0, 0, 1.15), snowPine: (s: Shape): void => pineTree(s, 0, 0, 1.15, true), palm: (s: Shape): void => palmTree(s, 0, 0, 1.1),
  cypress: (s: Shape): void => { s.drum(0, 0, 0, 0.02, 0.02, 0.05, WOOD, WOOD, 5); for (let i = 0; i < 5; i++) s.clump(0, 0.09 + i * 0.09, 0, [0.062, 0.07, 0.064, 0.05, 0.032][i], '#2c5236', '#6d9444', 8, 1.15); },
  cactus: (s: Shape): void => { s.drum(0, 0, 0, 0.032, 0.03, 0.26, '#5f8350', '#7a9c5f', 7); for (const q of [-1, 1]) { s.box(q * 0.05, 0.1 + q * 0.02, 0, 0.06, 0.024, 0.026, '#5f8350'); s.box(q * 0.08, 0.1 + q * 0.02, 0, 0.026, 0.1, 0.026, '#6d9258'); } },
  grass: (s: Shape): void => { for (let i = 0; i < 5; i++) s.tuft((s.r() - 0.5) * 0.4, 0, (s.r() - 0.5) * 0.4, 0.045 + s.r() * 0.035, `${pick(['#7fa83c', '#a8b84a', '#5f9440'], s)}/tuft`); }, bush: (s: Shape): void => { bush(s, -0.05, 0, 1.2); bush(s, 0.07, 0.04); }, rock: (s: Shape): void => { s.blob(0, 0.03, 0, 0.1, '#8c8474/gravel', '#b8ae99/gravel', 0.7, 0.35); s.blob(0.1, 0.02, 0.05, 0.05, '#8c8474/gravel', '#b8ae99/gravel', 0.7, 0.35); },
  bed: (s: Shape): void => { flowers(s, 0, 0, 0.7, 0.32); bush(s, -0.42, 0.02); bush(s, 0.42, 0.02); }, lamp: (s: Shape): void => lamp(s, 0, 0),
};

/** Name, tiles across, and how to draw it. */
export const MODELS: Record<string, { size: 1 | 2; draw: (s: Shape) => void }> = {};
const add = (name: string, size: 1 | 2, draw: (s: Shape) => void): void => { MODELS[name] = { size, draw }; };
for (let n = 0; n < 8; n++) add(`house${n}`, 1, house(n));
for (let n = 0; n < 4; n++) { add(`row${n}`, 1, rowHouse(n)); add(`flats${n}`, 1, flats(n)); }
for (let n = 0; n < 5; n++) add(`shop${n}`, 1, shop(n));
for (let n = 0; n < 3; n++) { add(`office${n}`, 1, office(n)); add(`workshop${n}`, 1, workshop(n)); add(`crops${n}`, 1, crops(n)); }
for (let n = 0; n < 2; n++) { add(`slab${n}`, 2, slab(n)); add(`tower${n}`, 2, tower(n)); add(`factory${n}`, 2, factory(n)); }
add('arcade', 2, arcade); add('townHall', 2, townHall); add('school', 2, school); add('clinic', 2, clinic); add('church', 2, church); add('fireHouse', 1, fireHouse); add('police', 1, police); add('library', 1, library);
add('windmill', 1, windmill); add('powerHouse', 2, powerHouse); add('waterTower', 1, waterTower); add('recycling', 1, recycling);
add('playground', 1, playground); add('garden', 1, garden); add('court', 1, court); add('plaza', 2, plaza); add('ballpark', 2, ballpark); add('truck', 1, truck); add('statue', 1, statue); add('farm', 2, farm); add('site1', 1, site(1)); add('site2', 2, site(2));
/** Trees come in three shapes each. */
for (const [name, draw] of Object.entries(nature)) for (let n = 0; n < 3; n++) add(`${name}${n}`, 1, draw);

for (const [name, m] of [EAST, JAPAN, MODERN, ANCIENT, MEDIEVAL, EARLY, INDUSTRIAL, MOVING].flatMap((set) => Object.entries(set))) MODELS[name] = m;

const made = new Map<string, Shape>();
export function model(name: string): Shape {
  let shape = made.get(name);
  if (!shape) {
    let seed = 7; for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    shape = new Shape(seed % 100000); (MODELS[name]?.draw ?? pieceModel(name))!(shape); made.set(name, shape);
  }
  return shape;
}
