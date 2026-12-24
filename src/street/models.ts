/**
 * Every model of Street mode (docs/STREET.md). Our own art, made in code: bright toy-town colours
 * and chunky shapes with a soft edge line. A name ending in 2x2 stands on four tiles.
 */
import { Shape } from './shape.ts';

const pick = <T>(list: readonly T[], s: Shape): T => list[Math.floor(s.r() * list.length)];
const LEAF: [string, string][] = [['#4f8f35', '#78b844'], ['#5f9a34', '#94c94a'], ['#3f8440', '#62ad4c']];
const PINE: [string, string][] = [['#2f7050', '#479065'], ['#357a4c', '#559a5c']];
const WOOD = '#6b4a33', STONE = '#b9ad97', PAVE = '#cdc2aa', CREAM = '#efe4cb', DARK = '#4a4640';

// ---- Small things ----------------------------------------------------------------------------------------
function leafTree(s: Shape, x: number, z: number, k: number, tones = pick(LEAF, s)): void {
  const side = s.r() < 0.5 ? 1 : -1;
  s.drum(x, 0, z, 0.036 * k, 0.026 * k, 0.17 * k, WOOD, WOOD, 7);
  s.blob(x, 0.29 * k, z, 0.185 * k, ...tones);
  s.blob(x + 0.09 * k * side, 0.4 * k, z - 0.03 * k, 0.13 * k, ...tones);
  s.blob(x - 0.1 * k * side, 0.33 * k, z + 0.06 * k, 0.11 * k, ...tones);
}
function pineTree(s: Shape, x: number, z: number, k: number, snow = false): void {
  const [dark, light] = pick(PINE, s);
  s.drum(x, 0, z, 0.024 * k, 0.02 * k, 0.1 * k, WOOD, WOOD, 5);
  s.drum(x, 0.08 * k, z, 0.14 * k, 0.05 * k, 0.17 * k, dark, light, 7);
  s.drum(x, 0.2 * k, z, 0.11 * k, 0.035 * k, 0.15 * k, snow ? '#c9d3cc' : light, light, 7);
  s.drum(x, 0.31 * k, z, 0.075 * k, 0, 0.17 * k, snow ? '#eef1ec' : dark, dark, 7);
}
function palmTree(s: Shape, x: number, z: number, k: number): void {
  const lean = (s.r() - 0.5) * 0.06;
  s.at(x, 0, z, 0, () => {
    s.drum(0, 0, 0, 0.022 * k, 0.018 * k, 0.24 * k, '#8d6f4b', '#8d6f4b', 5);
    s.drum(lean * 0.4, 0.23 * k, 0, 0.018 * k, 0.015 * k, 0.2 * k, '#9a7b54', '#9a7b54', 5);
    const top = 0.43 * k, a0 = s.r() * 3;
    for (let i = 0; i < 7; i++) {
      const a = a0 + (i / 7) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), l = 0.2 * k, w = 0.035 * k;
      s.solid([[0, top, 0], [c * l * 0.5 - q * w, top + 0.05 * k, q * l * 0.5 + c * w], [c * l * 0.5 + q * w, top + 0.05 * k, q * l * 0.5 - c * w], [c * l, top - 0.07 * k, q * l], [c * l * 0.5, top + 0.02 * k, q * l * 0.5]],
        [[0, 1, 2], [1, 3, 2], [0, 4, 1], [0, 2, 4], [1, 4, 3], [2, 3, 4]], i % 2 ? '#6d8c3c' : '#86a349');
    }
  });
}
const bush = (s: Shape, x: number, z: number, k = 1): void => s.blob(x, 0.045 * k, z, 0.065 * k, ...pick(LEAF, s));
const hedge = (s: Shape, x: number, z: number, w: number, d: number): void => s.box(x, 0, z, w, 0.07, d, '#4f9238', '#74b444');
function car(s: Shape, x: number, z: number, quarter: number, colour = pick(['#b9473a', '#d8c9a8', '#4f7184', '#d99a3e', '#6d7a58', '#e6e0d2'], s)): void {
  s.at(x, 0, z, quarter, () => {
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) s.box(a * 0.045, 0, b * 0.062, 0.022, 0.035, 0.035, '#2f2c2a');
    s.box(0, 0.018, 0, 0.1, 0.042, 0.22, colour);
    s.box(0, 0.06, -0.012, 0.086, 0.036, 0.115, '#5b7078', colour);
  });
}
function lamp(s: Shape, x: number, z: number): void {
  s.drum(x, 0, z, 0.011, 0.008, 0.29, DARK, DARK, 5);
  s.box(x, 0.29, z, 0.036, 0.034, 0.036, '#f6e2a0', DARK);
}
function bench(s: Shape, x: number, z: number, quarter: number): void {
  s.at(x, 0, z, quarter, () => { s.box(0, 0.022, 0, 0.12, 0.012, 0.04, '#a87445'); s.box(0, 0.034, -0.018, 0.12, 0.035, 0.009, '#8f603a'); });
}
function fence(s: Shape, x: number, z: number, length: number, quarter: number, colour = '#e9dfc8'): void {
  s.at(x, 0, z, quarter, () => { s.box(0, 0.02, 0, length, 0.045, 0.01, colour); });
}
function flowers(s: Shape, x: number, z: number, w: number, d: number): void {
  s.box(x, 0, z, w, 0.018, d, '#7a5a3c', '#5f7a37');
  for (let i = 0; i < Math.max(4, w * d * 420); i++) s.box(x + (s.r() - 0.5) * w * 0.86, 0.018, z + (s.r() - 0.5) * d * 0.8, 0.017, 0.02, 0.017, pick(['#d9583f', '#f0b43c', '#e98f9d', '#f4ead2'], s));
}
function table(s: Shape, x: number, z: number, cloth: string): void {
  s.drum(x, 0, z, 0.008, 0.008, 0.16, DARK, DARK, 4);
  s.drum(x, 0.05, z, 0.036, 0.036, 0.01, '#d6b27a', '#d6b27a', 8);
  s.drum(x, 0.15, z, 0.088, 0, 0.05, cloth, cloth, 8);
}
const door = (s: Shape, x: number, y: number, z: number, colour: string): void => { s.patch('s', x, y + 0.062, z, 0.082, 0.128, '#efe6d2', 0.003); s.patch('s', x, y + 0.058, z, 0.062, 0.115, colour, 0.006); };
const steps = (s: Shape, x: number, z: number): void => { s.box(x, 0, z, 0.1, 0.018, 0.045, STONE); };

// ---- Homes -----------------------------------------------------------------------------------------------
function house(n: number): (s: Shape) => void {
  const wall = ['#fbeecb', '#f0a868', '#a9d3a0', '#ffe08a', '#8ec4dc', '#f4b9a4', '#ffffff', '#e2806a'][n];
  const roof = ['#d9553a', '#4f7fa6', '#c8492f', '#3f8f8a', '#e07a35', '#5a6fa0', '#d9553a', '#48738c'][n];
  return (s) => {
    const w = 0.5 + (n % 3) * 0.06, d = 0.4 + (n % 2) * 0.05, h = n % 4 === 2 ? 0.36 : 0.23, x = n % 2 ? 0.1 : -0.1, z = -0.08;
    s.box(x, 0, z, w + 0.03, 0.03, d + 0.03, STONE);
    s.box(x, 0.03, z, w, h, d, wall);
    const rows = h > 0.3 ? 2 : 1;
    s.windows('s', x, 0.03, z, w, h, d, 3, rows, { skip: (c, r) => c === 1 && r === 0 });
    for (const side of ['e', 'w', 'n'] as const) s.windows(side, x, 0.03, z, w, h, d, 2, rows);
    door(s, x, 0.03, z + d / 2, pick(['#8f3f30', '#3f5e55', '#6a4a30', '#c98a34'], s));
    const top = 0.03 + h;
    if (n % 3 === 0) { s.gable(x, top, z, w + 0.08, 0.2, d + 0.1, roof, wall); s.gableNS(x, top - 0.005, z + d / 2 - 0.05, 0.22, 0.13, 0.22, roof, wall); s.patch('s', x, top + 0.045, z + d / 2 + 0.06, 0.05, 0.05, '#4a96bc'); }
    else if (n % 3 === 1) { s.gableNS(x, top, z, w + 0.1, 0.24, d + 0.08, roof, wall); s.patch('s', x, top + 0.085, z + d / 2 + 0.04, 0.085, 0.085, '#efe6d2', 0.003); s.patch('s', x, top + 0.085, z + d / 2 + 0.04, 0.067, 0.067, '#4a96bc', 0.006); }
    else s.gable(x, top, z, w + 0.1, 0.17, d + 0.1, roof, roof, 0.17);
    s.box(x - w * 0.28, top + 0.05, z - d * 0.16, 0.055, 0.19, 0.055, '#9b5a45', '#54463c');
    // A porch, then the garden.
    s.box(x, 0, z + d / 2 + 0.06, 0.24, 0.026, 0.11, '#c7a77c');
    for (const p of [-0.105, 0.105]) s.box(x + p, 0.026, z + d / 2 + 0.1, 0.014, 0.15, 0.014, '#f2ead8');
    s.box(x, 0.17, z + d / 2 + 0.06, 0.27, 0.018, 0.13, roof);
    steps(s, x, z + d / 2 + 0.14);
    s.patch('up', x, 0, 0.36, 0.075, 0.26, PAVE);
    const free = x > 0 ? -0.38 : 0.38;
    if (n % 2) { s.patch('up', free, 0, 0.2, 0.17, 0.58, PAVE); car(s, free, 0.22, 0); } else { leafTree(s, free, 0.2, 0.92); bush(s, free * 0.8, -0.3); }
    leafTree(s, -free * 0.96, -0.37, 0.72);
    hedge(s, 0, -0.465, 0.9, 0.05);
    bush(s, x + 0.2, z + d / 2 + 0.07, 0.75); bush(s, x - 0.2, z + d / 2 + 0.07, 0.7);
    if (n % 3 === 1) for (const side of [-0.27, 0.27]) fence(s, side, 0.46, 0.36, 0);
  };
}
function rowHouse(n: number): (s: Shape) => void {
  const walls = [['#d9644a', '#f3b562'], ['#fbe6b4', '#7fb8b0'], ['#8fb7d8', '#f7cf95'], ['#e58a6a', '#b9d59a']][n];
  return (s) => {
    [-0.25, 0.25].forEach((x, i) => {
      const h = 0.52 + ((n + i) % 2) * 0.06, wall = walls[i], z = -0.08, d = 0.56;
      s.box(x, 0, z, 0.485, h, d, wall);
      s.windows('s', x, 0.02, z, 0.47, h - 0.03, d, 3, 3, { wide: 0.46, tall: 0.6, skip: (c, r) => c === (i ? 2 : 0) && r === 0 });
      s.windows('n', x, 0.02, z, 0.47, h - 0.03, d, 3, 3, { wide: 0.42 });
      s.windows(i ? 'e' : 'w', x, 0.02, z, 0.485, h - 0.03, d, 2, 3, { wide: 0.3 });
      door(s, x + (i ? 0.157 : -0.157), 0.03, z + d / 2, pick(['#3f5e55', '#7a332a', '#38485a'], s));
      s.box(x + (i ? 0.157 : -0.157), 0, z + d / 2 + 0.05, 0.1, 0.034, 0.1, STONE);
      if (n % 2) { s.gable(x, h, z, 0.485, 0.17, d + 0.05, ['#4f7fa6', '#c8583c', '#4f8f8a', '#8a6fa0'][(n + i) % 4], wall); s.box(x + 0.16, h + 0.06, z, 0.05, 0.16, 0.07, '#8f5541', '#4d3f37'); }
      else { s.box(x, h, z, 0.5, 0.035, d + 0.02, '#d9cbab', '#877f72'); s.box(x, h, z + d / 2, 0.5, 0.06, 0.03, '#e2d5b6'); s.box(x - 0.1, h + 0.035, z - 0.12, 0.09, 0.07, 0.09, '#8a8378'); }
      hedge(s, x + (i ? -0.08 : 0.08), 0.33, 0.27, 0.05);
    });
    leafTree(s, 0.02, 0.4, 0.7); leafTree(s, -0.34, -0.43, 0.6); bush(s, 0.3, -0.42);
  };
}
function flats(n: number): (s: Shape) => void {
  const wall = ['#de7452', '#fbe2a8', '#8cc6c0', '#f2ab74'][n];
  return (s) => {
    const h = 0.86 + (n % 2) * 0.17, rows = n % 2 ? 6 : 5, w = 0.78, d = 0.6, z = -0.08;
    s.box(0, 0, z, w + 0.02, 0.13, d + 0.02, '#c9bda3');
    s.box(0, 0.13, z, w, h, d, wall);
    s.around(0, 0.13, z, w, h, d, 5, rows, { wide: 0.46, tall: 0.56 });
    for (let r = 1; r < rows; r++) for (const x of n % 2 ? [-0.235, 0.235] : [0]) { const y = 0.13 + (r * h) / rows; s.box(x, y, z + d / 2 + 0.035, 0.2, 0.012, 0.07, '#e5d9bd'); s.box(x, y + 0.012, z + d / 2 + 0.066, 0.2, 0.04, 0.008, n > 1 ? '#7d8f8a' : '#8b4a3a'); }
    door(s, 0, 0, z + d / 2 + 0.01, '#38485a');
    s.box(0, 0.14, z + d / 2 + 0.06, 0.2, 0.014, 0.12, '#7d4a3a');
    const top = 0.13 + h;
    s.box(0, top, z, w + 0.03, 0.03, d + 0.03, '#e0d3b4', '#b8a98c');
    s.box(0.18, top + 0.03, z - 0.1, 0.18, 0.1, 0.16, '#a79c88', '#7f776b');
    if (n < 2) { s.drum(-0.2, top + 0.09, z - 0.08, 0.085, 0.085, 0.13, '#8a5b3c', '#8a5b3c', 9); s.drum(-0.2, top + 0.22, z - 0.08, 0.095, 0, 0.06, '#5d4636', '#5d4636', 9); s.box(-0.2, top + 0.03, z - 0.08, 0.1, 0.06, 0.1, DARK); }
    else s.box(-0.2, top + 0.03, z + 0.05, 0.12, 0.06, 0.09, '#c2b79f');
    leafTree(s, -0.4, 0.4, 0.75); leafTree(s, 0.4, 0.4, 0.8); hedge(s, -0.22, 0.31, 0.2, 0.05); hedge(s, 0.22, 0.31, 0.2, 0.05);
  };
}
function slab(n: number): (s: Shape) => void {
  return (s) => {
    const trim = ['#c4694c', '#5aaccc'][n], h = n ? 1.35 : 1.05, rows = n ? 8 : 6, z = -0.3, w = 1.72, d = 0.52;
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
  const wall = ['#ffdf9c', '#e07050', '#94d0c4', '#fff1d0', '#f4a068'][n], trim = ['#e0402f', '#1f8f8a', '#f09a1e', '#3a78c4', '#5da032'][n];
  return (s) => {
    const h = n % 2 ? 0.44 : 0.32, w = 0.84, d = 0.6, z = -0.1;
    s.box(0, 0, z, w, h, d, wall);
    s.patch('s', 0, 0.1, z + d / 2, w - 0.06, 0.16, '#f0e6cf', 0.003);
    for (const x of [-0.27, 0.27]) s.patch('s', x, 0.1, z + d / 2, 0.25, 0.135, '#5aaccc', 0.006);
    s.patch('s', 0, 0.085, z + d / 2, 0.15, 0.15, trim, 0.006); s.patch('s', 0, 0.1, z + d / 2, 0.1, 0.09, '#9ad6ea', 0.009);
    awning(s, 0, 0.23, z + d / 2, w - 0.02, trim);
    if (n % 2) s.windows('s', 0, 0.24, z, w, h - 0.24, d, 4, 1, { wide: 0.45, tall: 0.6 });
    s.windows('e', 0, 0.06, z, w, h - 0.08, d, 2, n % 2 ? 2 : 1, { wide: 0.4 }); s.windows('w', 0, 0.06, z, w, h - 0.08, d, 2, n % 2 ? 2 : 1, { wide: 0.4 }); s.windows('n', 0, 0.06, z, w, h - 0.08, d, 3, 1, { wide: 0.35 });
    s.box(0, h, z, w + 0.03, 0.03, d + 0.03, '#eadfc5', '#b8a98c');
    if (n % 2 === 0) { s.box(0, h + 0.03, z + d / 2 - 0.02, 0.5, 0.11, 0.03, trim); s.patch('s', 0, h + 0.085, z + d / 2 - 0.005, 0.38, 0.04, '#f3ead6'); }
    s.box(-0.24, h + 0.03, z - 0.12, 0.13, 0.07, 0.13, '#b3a893'); s.box(0.2, h + 0.03, z - 0.05, 0.1, 0.05, 0.15, '#9d9382');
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
  s.patch('s', 0, 0.14, z + d / 2 + 0.08, 0.28, 0.24, '#5aaccc'); s.patch('s', 0, 0.48, z + d / 2 + 0.08, 0.3, 0.1, '#b5483a');
  for (const x of [-0.55, 0.55]) awning(s, x, 0.25, z + d / 2, 0.62, x < 0 ? '#b5483a' : '#3f6e69');
  // A glass roof along the hall.
  s.gable(0, h + 0.045, z, 1.2, 0.17, 0.42, '#a4e0ea', '#eadfc5');
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) s.gable(x, h + 0.047, z, 0.016, 0.175, 0.43, '#eadfc5');
  for (const [x, zz] of [[-0.7, 0.32], [0.7, -0.5], [-0.62, -0.62]]) s.box(x, h + 0.045, z + zz, 0.18, 0.08, 0.16, '#b3a893');
  for (const x of [-0.75, -0.35, 0.35, 0.75]) { leafTree(s, x, 0.82, 0.72); }
  bench(s, -0.55, 0.72, 0); bench(s, 0.55, 0.72, 0); flowers(s, 0, 0.86, 0.3, 0.1);
}
function office(n: number): (s: Shape) => void {
  const wall = ['#f3dfae', '#d47052', '#a8c8d4'][n], glass = ['#5aa3c4', '#4a8cb0', '#62b6da'][n];
  return (s) => {
    const h = [1.0, 1.25, 1.45][n], rows = [6, 8, 9][n], z = -0.06;
    s.box(0, 0, z, 0.8, 0.17, 0.7, '#e3d8c0'); s.around(0, 0.01, z, 0.8, 0.15, 0.7, 5, 1, { wide: 0.76, tall: 0.75, glass: '#7cc4dc' });
    door(s, 0, 0, z + 0.355, '#38485a'); s.box(0, 0.15, z + 0.42, 0.24, 0.015, 0.14, '#7d4a3a');
    s.box(0, 0.17, z, 0.7, h, 0.6, wall); s.around(0, 0.17, z, 0.7, h, 0.6, 6, rows, { wide: n === 2 ? 0.8 : 0.52, tall: 0.62, glass, frame: n === 2 ? '#aab7b5' : '#efe6d2' });
    const top = 0.17 + h;
    s.box(0, top, z, 0.74, 0.04, 0.64, '#e6dabf', '#b8a98c');
    if (n === 1) { s.box(0, top + 0.04, z, 0.42, 0.2, 0.36, wall); s.around(0, top + 0.05, z, 0.42, 0.17, 0.36, 3, 1); s.gable(0, top + 0.24, z, 0.46, 0.13, 0.4, '#56706a', '#56706a', 0.2); s.drum(0, top + 0.35, z, 0.01, 0.004, 0.2, DARK, DARK, 4); }
    else { s.box(0.12, top + 0.04, z - 0.08, 0.24, 0.12, 0.22, '#a79c88', '#7f776b'); s.box(-0.18, top + 0.04, z + 0.08, 0.13, 0.06, 0.13, '#c2b79f'); s.drum(-0.2, top + 0.04, z - 0.16, 0.008, 0.003, 0.24, '#b5483a', '#b5483a', 4); }
    leafTree(s, -0.4, 0.41, 0.6); leafTree(s, 0.4, 0.41, 0.6);
  };
}
function tower(n: number): (s: Shape) => void {
  return (s) => {
    const wall = n ? '#e08a5c' : '#9fd0e0', z = -0.1;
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
  const wall = ['#d9744f', '#a9c0b8', '#e8c274'][n], roof = ['#5b7f98', '#c8583c', '#4f8f9a'][n];
  return (s) => {
    s.box(0, 0, -0.1, 0.82, 0.32, 0.6, wall);
    s.windows('e', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 4, 1, { wide: 0.7 }); s.windows('w', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 4, 1, { wide: 0.7 }); s.windows('n', 0, 0.1, -0.1, 0.82, 0.2, 0.6, 5, 1, { wide: 0.6 });
    s.patch('s', -0.17, 0.12, 0.2, 0.28, 0.22, '#e3d8c0', 0.003); for (const y of [0.05, 0.1, 0.15, 0.2]) s.patch('s', -0.17, y, 0.2, 0.25, 0.034, '#8f9b97', 0.006);
    door(s, 0.2, 0, 0.2, '#5a4030');
    if (n === 1) for (const z of [-0.3, -0.1, 0.1]) s.solid([[-0.42, 0.32, z - 0.1], [0.42, 0.32, z - 0.1], [0.42, 0.32, z + 0.1], [-0.42, 0.32, z + 0.1], [-0.42, 0.47, z - 0.1], [0.42, 0.47, z - 0.1]], [[4, 3, 2, 5], [0, 4, 5, 1], [0, 3, 4], [1, 5, 2]], (i) => (i === 0 ? '#9ad6ea' : roof));
    else s.gable(0, 0.32, -0.1, 0.88, 0.14, 0.68, roof, wall);
    if (n !== 2) { s.drum(0.3, 0.3, -0.26, 0.045, 0.035, 0.42, '#9b5a45', '#3d3530', 8); }
    for (const [x, z] of [[0.38, 0.32], [0.28, 0.36], [0.35, 0.42]]) s.box(x, 0, z, 0.08, 0.07, 0.08, '#b98a55', '#caa06c');
    s.drum(-0.42, 0, 0.32, 0.035, 0.035, 0.09, '#4f7184', '#5f8396', 8); car(s, -0.18, 0.35, 0, '#d8c9a8');
  };
}
function factory(n: number): (s: Shape) => void {
  return (s) => {
    const wall = n ? '#e3cd9a' : '#d9704e';
    s.box(-0.1, 0, -0.25, 1.5, 0.48, 1.1, wall); s.around(-0.1, 0.14, -0.25, 1.5, 0.28, 1.1, 9, 1, { wide: 0.62, tall: 0.8 });
    for (let i = 0; i < 5; i++) { const x = -0.7 + i * 0.3; s.solid([[x - 0.15, 0.48, -0.8], [x + 0.15, 0.48, -0.8], [x + 0.15, 0.48, 0.3], [x - 0.15, 0.48, 0.3], [x - 0.15, 0.68, -0.8], [x - 0.15, 0.68, 0.3]], [[4, 5, 2, 1], [0, 3, 5, 4], [0, 4, 1], [3, 2, 5]], (f) => (f === 0 ? '#9ad6ea' : f === 1 ? '#6b625a' : wall)); }
    for (const x of n ? [0.55] : [0.4, 0.62]) { s.drum(x, 0, 0.55, 0.085, 0.055, 1.35, '#a86a50', '#3d3530', 10); s.drum(x, 1.1, 0.55, 0.066, 0.064, 0.07, '#e3d8c0', '#e3d8c0', 10); }
    for (const [x, z] of [[-0.7, 0.55], [-0.42, 0.55]]) { s.drum(x, 0, z, 0.125, 0.125, 0.32, '#c9bfa9', '#ded4bd', 12); s.drum(x, 0.32, z, 0.125, 0, 0.06, '#a79c88', '#a79c88', 12); }
    s.patch('s', 0, 0.16, 0.3, 0.3, 0.3, '#8f9b97', 0.006); s.box(0, 0, 0.62, 0.3, 0.13, 0.2, '#6d7a58'); s.box(0, 0, 0.77, 0.15, 0.12, 0.1, '#d99a3e');
    for (let i = 0; i < 6; i++) s.box(0.82 - (i % 2) * 0.1, Math.floor(i / 4) * 0.08, -0.3 + (i % 4) * 0.1, 0.09, 0.08, 0.09, '#b98a55', '#caa06c');
    fence(s, 0, 0.95, 1.8, 0, '#8a8378');
  };
}

// ---- Services --------------------------------------------------------------------------------------------
function townHall(s: Shape): void {
  s.box(0, 0, -0.15, 1.5, 0.08, 0.95, STONE); s.box(0, 0.08, -0.15, 1.4, 0.52, 0.85, '#dc6242'); s.around(0, 0.1, -0.15, 1.4, 0.48, 0.85, 10, 2, { wide: 0.42, tall: 0.62 });
  s.box(0, 0.58, -0.15, 1.46, 0.045, 0.9, CREAM); s.gable(0, 0.62, -0.15, 1.46, 0.26, 0.9, '#4a9484', '#4a9484', 0.4);
  s.box(0, 0.08, 0.32, 0.5, 0.56, 0.12, CREAM); for (const x of [-0.2, -0.07, 0.07, 0.2]) s.drum(x, 0.08, 0.43, 0.024, 0.02, 0.44, '#f6eed9', '#f6eed9', 8);
  s.box(0, 0.52, 0.4, 0.54, 0.05, 0.16, CREAM); s.gableNS(0, 0.57, 0.4, 0.56, 0.15, 0.18, '#4a9484', CREAM); s.patch('s', 0, 0.2, 0.38, 0.14, 0.24, '#6a4a30');
  s.box(0, 0.7, -0.1, 0.27, 0.5, 0.27, '#dc6242'); s.box(0, 1.2, -0.1, 0.31, 0.04, 0.31, CREAM);
  for (const side of ['s', 'e', 'n', 'w'] as const) s.at(0, 1.05, -0.1, { s: 0, e: 1, n: 2, w: 3 }[side], () => { s.patch('s', 0, 0, 0.135, 0.17, 0.17, CREAM, 0.004); s.patch('s', 0, 0.02, 0.135, 0.014, 0.06, DARK, 0.007); s.patch('s', 0.02, 0, 0.135, 0.05, 0.014, DARK, 0.007); });
  s.drum(0, 1.24, -0.1, 0.19, 0, 0.42, '#4a9484', '#4a9484', 4); s.drum(0, 1.6, -0.1, 0.008, 0.004, 0.16, '#d9a93e', '#d9a93e', 4);
  s.box(0, 0, 0.54, 0.6, 0.03, 0.18, STONE); s.patch('up', 0, 0, 0.8, 0.3, 0.4, PAVE); for (const x of [-0.45, 0.45]) { flowers(s, x, 0.72, 0.42, 0.14); leafTree(s, x * 1.75, 0.72, 0.9); }
  s.drum(0.24, 0, 0.88, 0.008, 0.006, 0.6, '#e8e0cc', '#e8e0cc', 4); s.box(0.31, 0.48, 0.88, 0.13, 0.09, 0.008, '#b5483a');
}
function school(s: Shape): void {
  s.box(-0.25, 0, -0.35, 1.3, 0.42, 0.5, '#d9a86e'); s.windows('s', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 9, 2, { wide: 0.6 }); s.windows('n', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 9, 2, { wide: 0.6 }); s.windows('w', -0.25, 0.02, -0.35, 1.3, 0.4, 0.5, 3, 2);
  s.gable(-0.25, 0.42, -0.35, 1.36, 0.16, 0.58, '#8c4a38', '#8c4a38', 0.2);
  s.box(0.62, 0, -0.2, 0.46, 0.36, 0.95, '#c98f5a'); s.windows('e', 0.62, 0.05, -0.2, 0.46, 0.28, 0.95, 5, 1, { wide: 0.6 }); s.box(0.62, 0.36, -0.2, 0.5, 0.03, 0.99, CREAM, '#b8a98c');
  s.box(0.1, 0, -0.04, 0.26, 0.5, 0.16, CREAM); door(s, 0.1, 0, 0.04, '#3f6e69'); s.gableNS(0.1, 0.5, -0.04, 0.3, 0.12, 0.2, '#8c4a38', CREAM); s.patch('s', 0.1, 0.38, 0.04, 0.1, 0.1, '#5aaccc');
  s.box(-0.35, 0, 0.45, 0.8, 0.012, 0.6, '#b8a88c', '#c7b894'); s.patch('up', -0.35, 0.012, 0.45, 0.6, 0.012, '#f3ead6'); s.patch('up', -0.35, 0.012, 0.45, 0.012, 0.5, '#f3ead6');
  for (const [x, c] of [[-0.62, '#b5483a'], [-0.1, '#4f7184']] as const) { s.box(x, 0, 0.62, 0.015, 0.2, 0.015, c); s.box(x, 0.17, 0.6, 0.09, 0.06, 0.01, '#f3ead6'); }
  s.at(0.5, 0, 0.6, 0, () => play(s)); for (const [x, z] of [[0.86, 0.45], [-0.88, 0.2], [0.86, 0.88], [-0.88, 0.85]]) leafTree(s, x, z, 0.8);
}
function clinic(s: Shape): void {
  s.box(0, 0, -0.2, 1.5, 0.3, 0.9, '#f0e8d6'); s.around(0, 0.03, -0.2, 1.5, 0.25, 0.9, 9, 1, { wide: 0.62 });
  s.box(-0.1, 0.3, -0.25, 0.95, 0.56, 0.62, '#e6dcc6'); s.around(-0.1, 0.32, -0.25, 0.95, 0.53, 0.62, 7, 3, { wide: 0.58, glass: '#6f97a0' });
  s.box(0, 0.3, -0.2, 1.53, 0.025, 0.93, '#7fa39a', '#a59c8b'); s.box(-0.1, 0.86, -0.25, 0.98, 0.03, 0.65, '#7fa39a', '#a59c8b');
  s.drum(-0.32, 0.89, -0.25, 0.13, 0.13, 0.014, '#c9bfa9', '#c9bfa9', 14); s.patch('up', -0.32, 0.905, -0.25, 0.11, 0.022, '#f6eed9'); for (const x of [-0.36, -0.28]) s.patch('up', x, 0.906, -0.25, 0.022, 0.12, '#f6eed9');
  s.box(0.18, 0.89, -0.25, 0.2, 0.2, 0.03, '#f0e8d6'); s.patch('s', 0.18, 0.99, -0.235, 0.13, 0.04, '#b5483a', 0.006); s.patch('s', 0.18, 0.99, -0.235, 0.04, 0.13, '#b5483a', 0.007);
  s.box(0.2, 0.2, 0.36, 0.5, 0.025, 0.3, '#7fa39a'); for (const x of [0, 0.4]) s.box(x, 0, 0.48, 0.02, 0.2, 0.02, '#f0e8d6'); s.patch('s', 0.2, 0.1, 0.25, 0.26, 0.17, '#5aaccc', 0.01);
  s.at(0.2, 0, 0.4, 1, () => { s.box(0, 0.02, 0, 0.12, 0.12, 0.25, '#f6eed9'); s.box(0, 0.02, 0.16, 0.115, 0.08, 0.08, '#b5483a'); });
  for (const [x, z] of [[-0.75, 0.5], [-0.4, 0.75], [0.8, 0.75]]) leafTree(s, x, z, 0.95); flowers(s, -0.5, 0.4, 0.35, 0.09); car(s, 0.55, 0.8, 1); car(s, 0.25, 0.8, 1);
}
function fireHouse(s: Shape): void {
  s.box(-0.07, 0, -0.1, 0.72, 0.42, 0.6, '#b04a38'); s.windows('s', -0.07, 0.22, -0.1, 0.72, 0.19, 0.6, 4, 1, { wide: 0.45 }); s.windows('w', -0.07, 0.03, -0.1, 0.72, 0.38, 0.6, 3, 2); s.windows('n', -0.07, 0.03, -0.1, 0.72, 0.38, 0.6, 3, 2);
  for (const x of [-0.25, 0.1]) { s.patch('s', x, 0.1, 0.2, 0.25, 0.2, CREAM, 0.003); for (const y of [0.04, 0.09, 0.14]) s.patch('s', x, y, 0.2, 0.22, 0.04, '#c9bfa9', 0.006); }
  s.box(-0.07, 0.42, -0.1, 0.76, 0.03, 0.64, CREAM, '#b8a98c'); s.box(0.37, 0, -0.18, 0.19, 0.78, 0.22, '#a34333'); s.windows('s', 0.37, 0.5, -0.18, 0.19, 0.24, 0.22, 1, 1); s.gable(0.37, 0.78, -0.18, 0.24, 0.1, 0.27, '#5e5650', '#5e5650', 0.09);
  s.at(-0.25, 0, 0.36, 0, () => { s.box(0, 0.025, 0, 0.12, 0.09, 0.27, '#c23c2c'); s.box(0, 0.06, 0.09, 0.1, 0.09, 0.08, '#5aaccc', '#c23c2c'); s.box(0, 0.12, -0.05, 0.035, 0.014, 0.2, '#e3d8c0'); });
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
  s.drum(-0.65, 0.5, -0.45, 0.065, 0.05, 0.95, '#dc6242', '#3d3530', 9); s.drum(-0.65, 1.25, -0.45, 0.056, 0.055, 0.08, CREAM, CREAM, 9);
  for (const x of [-0.6, -0.3, 0]) { s.box(x, 0, 0.6, 0.16, 0.16, 0.14, '#8d9a8a'); for (const p of [-0.05, 0.05]) s.drum(x + p, 0.16, 0.6, 0.012, 0.012, 0.08, '#d9a93e', '#d9a93e', 5); }
  for (const x of [0.4, 0.75]) { s.box(x, 0, 0.6, 0.02, 0.62, 0.02, '#5b5650'); s.box(x, 0.52, 0.6, 0.22, 0.016, 0.016, '#5b5650'); } fence(s, 0, 0.88, 1.8, 0, '#8a8378');
}
function waterTower(s: Shape): void {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(x * 0.16, 0, z * 0.16, 0.03, 0.72, 0.03, '#6d7a80');
  for (const y of [0.24, 0.48]) for (const z of [-0.16, 0.16]) { s.box(0, y, z, 0.32, 0.016, 0.016, '#6d7a80'); s.box(z, y, 0, 0.016, 0.016, 0.32, '#6d7a80'); }
  s.drum(0, 0, 0, 0.035, 0.035, 0.72, '#8d9a9c', '#8d9a9c', 7); s.drum(0, 0.62, 0, 0.1, 0.26, 0.12, '#a9bcbf', '#a9bcbf', 14); s.drum(0, 0.74, 0, 0.26, 0.26, 0.27, '#bccccb', '#bccccb', 14); s.drum(0, 0.85, 0, 0.264, 0.264, 0.05, '#dc6242', '#dc6242', 14); s.drum(0, 1.01, 0, 0.28, 0, 0.13, '#8a4f3d', '#8a4f3d', 14);
  s.box(0.33, 0, 0.3, 0.2, 0.15, 0.17, '#c9bb9d'); s.gable(0.33, 0.15, 0.3, 0.24, 0.07, 0.21, '#8c4a38'); bush(s, -0.36, 0.33);
}
function recycling(s: Shape): void {
  s.box(-0.1, 0, -0.18, 0.7, 0.3, 0.45, '#7d9a78'); s.gable(-0.1, 0.3, -0.18, 0.76, 0.12, 0.52, '#5d6a5a', '#7d9a78'); s.patch('s', -0.22, 0.11, 0.045, 0.26, 0.21, '#4a4640'); s.windows('w', -0.1, 0.05, -0.18, 0.7, 0.22, 0.45, 3, 1);
  ['#5c7a45', '#4f7184', '#d99a3e', '#b5483a'].forEach((c, i) => s.box(-0.32 + i * 0.17, 0, 0.32, 0.13, 0.1, 0.15, c, '#4a4640')); s.box(0.38, 0, -0.1, 0.13, 0.14, 0.3, '#c9bfa9', '#b98a55');
}

// ---- Parks and city art ----------------------------------------------------------------------------------
function play(s: Shape): void {
  s.box(0, 0, 0, 0.62, 0.012, 0.5, '#d8bd86', '#e6cf9d');
  for (const [x, z] of [[-0.2, -0.12], [-0.06, -0.12], [-0.2, 0.02], [-0.06, 0.02]]) s.box(x, 0, z, 0.016, 0.24, 0.016, '#a87445');
  s.box(-0.13, 0.13, -0.05, 0.16, 0.015, 0.16, '#d99a3e'); s.gable(-0.13, 0.24, -0.05, 0.2, 0.09, 0.2, '#5c8a5a'); s.solid([[-0.04, 0.14, -0.09], [-0.04, 0.14, -0.01], [0.17, 0.015, -0.09], [0.17, 0.015, -0.01], [-0.04, 0.12, -0.05]], [[0, 1, 3, 2], [0, 2, 4], [1, 4, 3], [0, 4, 1]], '#c9503c');
  for (const x of [0.02, 0.26]) s.box(x, 0, 0.17, 0.014, 0.2, 0.014, '#4f7184'); s.box(0.14, 0.2, 0.17, 0.27, 0.014, 0.014, '#4f7184'); for (const x of [0.09, 0.19]) { s.box(x, 0.06, 0.17, 0.004, 0.14, 0.004, DARK); s.box(x, 0.05, 0.17, 0.05, 0.01, 0.025, '#c9503c'); }
}
function playground(s: Shape): void { play(s); for (const [x, z] of [[-0.4, -0.38], [0.4, -0.36], [-0.41, 0.38]]) leafTree(s, x, z, 0.8); bench(s, 0.1, 0.4, 2); hedge(s, 0, -0.46, 0.5, 0.05); }
function garden(s: Shape): void {
  s.patch('up', 0, 0, 0, 0.1, 0.96, PAVE); s.patch('up', 0, 0.001, 0, 0.96, 0.1, PAVE); s.drum(0, 0, 0, 0.13, 0.13, 0.015, PAVE, PAVE, 12); s.drum(0, 0.015, 0, 0.05, 0.07, 0.06, STONE, '#7fb0b8', 10);
  for (const [x, z] of [[-0.29, -0.29], [0.3, 0.3], [0.31, -0.3], [-0.3, 0.3]]) { flowers(s, x * 0.72, z * 0.72, 0.17, 0.17); leafTree(s, x * 1.25, z * 1.25, 0.85); } bench(s, 0.2, 0.07, 2); bench(s, -0.2, -0.07, 0);
}
function plaza(s: Shape): void {
  s.box(0, 0, 0, 1.96, 0.02, 1.96, '#cbb98f', '#dccb9f'); for (const r of [0.86, 0.62]) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; s.patch('up', Math.cos(a) * r, 0.02, Math.sin(a) * r, 0.07, 0.07, i % 2 ? '#c98a4e' : '#b5654a'); }
  s.drum(0, 0.02, 0, 0.42, 0.42, 0.07, STONE, '#4cbcdc', 18); s.drum(0, 0.02, 0, 0.09, 0.07, 0.25, STONE, STONE, 10); s.drum(0, 0.27, 0, 0.1, 0.2, 0.05, STONE, '#84dcee', 14); s.drum(0, 0.3, 0, 0.04, 0.03, 0.14, STONE, STONE, 8); s.drum(0, 0.44, 0, 0.035, 0.09, 0.03, STONE, '#b5dadd', 10); s.drum(0, 0.47, 0, 0.02, 0.004, 0.11, '#d5ebeb', '#d5ebeb', 6);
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
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); s.at(-0.92 + Math.cos(a) * 1.8, 0, 0.92 + Math.sin(a) * 1.8, 0, () => s.box(0, 0, 0, 0.12, 0.08, 0.12, '#4a9484')); }
  for (let i = 0; i < 3; i++) { s.box(-0.2, i * 0.04, 0.8 + i * 0.05, 0.6, 0.04, 0.05, '#b98a55', '#caa06c'); s.at(-0.8, 0, -0.2, 1, () => s.box(0, i * 0.04, -0.03 - i * 0.05, 0.5, 0.04, 0.05, '#b98a55', '#caa06c')); }
  for (const [x, z] of [[0.86, 0.86], [-0.86, -0.86]]) { s.drum(x, 0, z, 0.016, 0.012, 0.85, '#8a8378', '#8a8378', 6); s.box(x, 0.82, z, 0.16, 0.1, 0.03, '#f6eed9'); }
}
function truck(s: Shape): void {
  s.box(0, 0, 0, 0.94, 0.008, 0.94, '#c4b694', '#d2c4a2'); for (let i = 0; i < 26; i++) s.patch('up', (i % 13) * 0.07 - 0.42, 0.008, i < 13 ? 0.42 : 0.35, 0.04, 0.04, i % 3 ? '#e0a63c' : '#d9583f');
  s.at(-0.05, 0.008, -0.2, 0, () => { for (const x of [-0.15, 0.17]) for (const z of [-0.09, 0.09]) s.box(x, 0, z, 0.06, 0.06, 0.02, '#2f2c2a'); s.box(-0.05, 0.035, 0, 0.42, 0.22, 0.2, '#d98f34', '#e8a94a'); s.box(0.21, 0.035, 0, 0.12, 0.15, 0.19, '#d98f34'); s.patch('e', 0.27, 0.13, 0, 0.15, 0.07, '#5aaccc'); s.patch('s', -0.06, 0.16, 0.1, 0.3, 0.1, '#5b4030'); s.box(-0.06, 0.1, 0.125, 0.3, 0.012, 0.05, CREAM); awning(s, -0.06, 0.24, 0.1, 0.32, '#b5483a'); });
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
  leaf: (s: Shape): void => leafTree(s, 0, 0, 1.05), birch: (s: Shape): void => { s.drum(0, 0, 0, 0.018, 0.013, 0.24, '#e8e2d2', '#e8e2d2', 5); s.blob(0, 0.33, 0, 0.115, '#7c9440', '#a8b85a', 1.35); },
  autumn: (s: Shape): void => leafTree(s, 0, 0, 1.05, pick([['#a8602c', '#d08c3c'], ['#97462c', '#c4683a']], s)), blossom: (s: Shape): void => leafTree(s, 0, 0, 0.95, ['#c98a96', '#efc0c4']),
  pine: (s: Shape): void => pineTree(s, 0, 0, 1.15), snowPine: (s: Shape): void => pineTree(s, 0, 0, 1.15, true), palm: (s: Shape): void => palmTree(s, 0, 0, 1.1),
  cypress: (s: Shape): void => { s.drum(0, 0, 0, 0.02, 0.02, 0.05, WOOD, WOOD, 5); s.drum(0, 0.04, 0, 0.06, 0.07, 0.16, '#3d5a33', '#5a7842', 7); s.drum(0, 0.2, 0, 0.07, 0, 0.34, '#4a6a3b', '#5a7842', 7); },
  cactus: (s: Shape): void => { s.drum(0, 0, 0, 0.032, 0.03, 0.26, '#5f8350', '#7a9c5f', 7); for (const q of [-1, 1]) { s.box(q * 0.05, 0.1 + q * 0.02, 0, 0.06, 0.024, 0.026, '#5f8350'); s.box(q * 0.08, 0.1 + q * 0.02, 0, 0.026, 0.1, 0.026, '#6d9258'); } },
  bush: (s: Shape): void => { bush(s, -0.05, 0, 1.2); bush(s, 0.07, 0.04); }, rock: (s: Shape): void => { s.blob(0, 0.03, 0, 0.1, '#8c8474', '#b8ae99', 0.7, 0.35); s.blob(0.1, 0.02, 0.05, 0.05, '#8c8474', '#b8ae99', 0.7, 0.35); },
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

const made = new Map<string, Shape>();
export function model(name: string): Shape {
  let shape = made.get(name);
  if (!shape) {
    let seed = 7; for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    shape = new Shape(seed % 100000); MODELS[name].draw(shape); made.set(name, shape);
  }
  return shape;
}
