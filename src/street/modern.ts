/**
 * Generic Modern (docs/STREET.md): what cities all over the world have built since about 1950. Homes people build
 * themselves a room at a time, shutters with flats above them, estates of towers, and glass offices. No one place is meant.
 */
import type { Shape } from './shape.ts';
import { DARK, chimney, sacks, tree } from './kit.ts';
type Draw = (s: Shape) => void;
const CEMENT = '#b9b2a4/plaster', RAW = '#a9a294', SLAB = '#c4bdaf', BLOCK = '#b0a797/stone', BRICK = '#b8694a/brick', TIN = '#a4a8a4/metal', RUST = '#a5684a/metal', DIRT = '#b89a70/grit', PAVE = '#c9c2b2/paving', STEEL = '#6b7880', SHUT = ['#5f8f9c', '#b9654a', '#7f9a6a', '#c9a04a', '#8a8f98'];
const PAINT = ['#e8b88a', '#9cc4bd', '#e6cf86', '#dd9a8a', '#b9c8a0', '#efe6d2', '#a9bcd6', '#d8b0c0'].map((c) => `${c}/plaster`);
const nth = <T>(list: T[], n: number): T => list[((n % list.length) + list.length) % list.length];

/** Bars left standing on the roof for the storey that comes next. */
function rebar(s: Shape, x: number, y: number, z: number, w: number, d: number): void {
  for (const px of [-1, 0, 1]) for (const pz of [-1, 1]) { const cx = x + px * (w / 2 - 0.03), cz = z + pz * (d / 2 - 0.03); s.box(cx, y, cz, 0.034, 0.05, 0.034, RAW); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.limb([cx + a * 0.01, y + 0.04, cz + b * 0.01], [cx + a * 0.014, y + 0.12 + 0.02 * (a + b), cz + b * 0.013], 0.003, 0.003, '#8a5a40', 4); }
}
function tank(s: Shape, x: number, y: number, z: number, colour = '#2f3a40', k = 1): void { for (const q of [-1, 1]) s.box(x, y, z + q * 0.03 * k, 0.09 * k, 0.03 * k, 0.012, RAW); s.drum(x, y + 0.03 * k, z, 0.045 * k, 0.045 * k, 0.085 * k, colour, colour, 12); s.drum(x, y + 0.115 * k, z, 0.045 * k, 0.018 * k, 0.018 * k, colour, colour, 12); }
function dish(s: Shape, x: number, y: number, z: number): void { s.limb([x, y, z], [x, y + 0.05, z], 0.004, 0.004, STEEL, 4); s.drum(x, y + 0.045, z + 0.01, 0.006, 0.034, 0.014, '#d8d8d2', '#c2c4c0', 10); }
function washing(s: Shape, x: number, y: number, z: number, w = 0.3): void {
  for (const q of [-1, 1]) s.limb([x + q * w / 2, y, z], [x + q * w / 2, y + 0.11, z], 0.004, 0.004, STEEL, 4); s.limb([x - w / 2, y + 0.105, z], [x + w / 2, y + 0.105, z], 0.002, 0.002, '#e8e4da', 3);
  const n = Math.round(w / 0.055); for (let i = 0; i < n; i++) s.box(x - w / 2 + 0.03 + i * 0.055, y + 0.05 + 0.012 * (i % 2), z, 0.04, 0.052 - 0.012 * (i % 2), 0.004, nth(['#e9e4d8', '#c9553f', '#4f7f9c', '#e3b24a', '#6f9a72', '#e6a9b8'], i + Math.floor(s.r() * 6)));
}
function cooler(s: Shape, x: number, y: number, z: number): void { s.box(x, y, z, 0.055, 0.036, 0.024, '#dcdcd4'); s.patch('s', x + 0.008, y + 0.018, z + 0.012, 0.028, 0.026, '#8a9094', 0.002); }
function shutter(s: Shape, x: number, y: number, z: number, w: number, h: number, colour: string, open = false): void {
  s.box(x, y, z + 0.002, w + 0.02, h + 0.014, 0.008, RAW); s.patch('s', x, y + h / 2, z + 0.006, w, h, open ? '#4a4038' : `${colour}/metal`, 0.003);
  if (open) { s.box(x, y + h - 0.028, z + 0.008, w, 0.028, 0.008, `${colour}/metal`); for (let i = 0; i < 4; i++) s.box(x - w / 2 + 0.02 + (i + 0.3) * (w - 0.04) / 4, y, z + 0.03, 0.026, 0.026 + 0.012 * (i % 2), 0.028, nth(['#d9803c', '#6f9a4a', '#c9553f', '#e3c04a'], i)); } else for (let i = 1; i < 5; i++) s.box(x, y + (h * i) / 5, z + 0.008, w, 0.003, 0.004, '#6f7478');
}
function plainDoor(s: Shape, x: number, y: number, z: number, colour = '#4f7f8f', w = 0.075, h = 0.145): void { s.box(x, y, z + 0.002, w + 0.016, h + 0.01, 0.01, RAW); s.patch('s', x, y + h / 2, z + 0.007, w, h, `${colour}/plank`, 0.003); }
/** Sheets of roofing on a slope from back to front, with a few stones to hold them. */
function sheets(s: Shape, x: number, y: number, z: number, w: number, d: number, fall: number, colour = TIN): void {
  s.solid([[x - w / 2, y + fall, z - d / 2], [x + w / 2, y + fall, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2], [x - w / 2, y + fall + 0.01, z - d / 2], [x + w / 2, y + fall + 0.01, z - d / 2], [x + w / 2, y + 0.01, z + d / 2], [x - w / 2, y + 0.01, z + d / 2]], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]], colour);
  for (let i = 0; i < 4; i++) { const t = s.r(), u = s.r() - 0.5; s.blob(x + u * w * 0.8, y + 0.018 + fall * (1 - t), z - d / 2 + d * t, 0.018, '#8f8776', '#aaa08c', 0.7); }
}
function rail(s: Shape, x: number, y: number, z: number, w: number, colour = STEEL): void { s.box(x, y + 0.05, z, w, 0.005, 0.006, colour); const n = Math.round(w / 0.035); for (let i = 0; i <= n; i++) s.box(x - w / 2 + (w * i) / n, y, z, 0.004, 0.05, 0.004, colour); }
function pole(s: Shape, x: number, z: number): void { s.limb([x, 0, z], [x, 0.62, z], 0.011, 0.008, '#8a7a66', 6); s.box(x, 0.55, z, 0.13, 0.01, 0.012, '#7a6a56'); for (const q of [-1, 0, 1]) s.limb([x + q * 0.055, 0.565, z], [x + q * 0.2, 0.5, z - 0.32], 0.002, 0.002, DARK, 3); s.drum(x + 0.03, 0.44, z, 0.02, 0.02, 0.05, '#9aa0a0', '#9aa0a0', 8); }

// ---- Homes built by the people in them ---------------------------------------------------------------------
function selfbuilt(n: number): Draw {
  return (s) => {
    s.patch('up', 0, 0, 0, 0.94, 0.94, DIRT, 0.003);
    if (n === 0 || n === 5) {                                   // Two floors up, the third begun: frame, infill, bars waiting.
      const w = 0.62, d = 0.54, z = -0.12, f = n ? -1 : 1, wall = n ? BLOCK : BRICK;
      for (let k = 0; k < 2; k++) { const y = k * 0.21; s.box(0, y, z, w - 0.03, 0.19, d - 0.03, k ? wall : n ? nth(PAINT, 1) : CEMENT); for (const px of [-1, 0, 1]) for (const pz of [-1, 1]) s.box(px * (w / 2 - 0.02), y, z + pz * (d / 2 - 0.02), 0.042, 0.19, 0.042, RAW); s.box(0, y + 0.19, z + 0.03, w + 0.04, 0.022, d + 0.1, SLAB); s.windows('s', 0, y, z, w - 0.03, 0.19, d - 0.03, 3, 1, { wide: 0.36, tall: 0.46, frame: RAW, skip: (c) => !k && c === 1 }); for (const q of ['e', 'w'] as const) s.windows(q, 0, y, z, w - 0.03, 0.19, d - 0.03, 2, 1, { wide: 0.3, tall: 0.44, frame: RAW }); }
      plainDoor(s, 0, 0, z + d / 2 - 0.015, '#8a4a3a'); rail(s, 0, 0.212, z + d / 2 + 0.07, w + 0.02); s.box(-0.14 * f, 0.424, z - 0.12, 0.28, 0.13, 0.22, wall); rebar(s, 0, 0.424, z, w, d); tank(s, 0.2 * f, 0.424, z - 0.1); washing(s, 0.1 * f, 0.424, z + 0.14, 0.32);
      for (let i = 0; i < 7; i++) s.box(f * (w / 2 + 0.05), 0, z + d / 2 - 0.05 - i * 0.052, 0.08, 0.03 * (i + 1), 0.052, SLAB);
      s.box(-0.34 * f, 0, 0.32, 0.14, 0.06, 0.09, BRICK); sacks(s, -0.2 * f, 0.36); s.blob(0.3 * f, 0.01, 0.36, 0.07, '#cbb48a', '#dcc79e', 0.5);
    } else if (n === 1 || n === 6) {                            // Tin and boards: one room, a lean-to, a garden in cans.
      const wall = n === 1 ? '#7fa3a8/metal' : '#b98a60/plank';
      s.box(-0.08, 0, -0.14, 0.5, 0.2, 0.4, wall); s.box(-0.24, 0.02, -0.14, 0.186, 0.17, 0.404, n === 1 ? RUST : TIN); sheets(s, -0.08, 0.2, -0.12, 0.6, 0.52, 0.055, n === 1 ? TIN : RUST);
      s.box(0.28, 0, -0.18, 0.22, 0.15, 0.3, n === 1 ? '#c49a58/plank' : '#8fa6a0/metal'); sheets(s, 0.29, 0.15, -0.17, 0.27, 0.37, 0.035, RUST);
      plainDoor(s, 0.02, 0, 0.06, '#3f7f8a', 0.07, 0.135); s.windows('s', -0.22, 0.02, -0.14, 0.16, 0.16, 0.4, 1, 1, { wide: 0.5, tall: 0.42, frame: '#e0d6c0' }); for (const q of [-0.3, 0.14]) s.limb([q, 0, 0.24], [q, 0.185, 0.24], 0.007, 0.006, '#8a6a48', 5); sheets(s, -0.08, 0.182, 0.17, 0.5, 0.2, 0.014, TIN);
      dish(s, -0.26, 0.26, -0.2); washing(s, 0.24, 0, 0.2, 0.34); for (let i = 0; i < 5; i++) { s.drum(-0.36 + i * 0.05, 0, 0.36, 0.016, 0.019, 0.034, nth(['#c9553f', '#d9b24a', '#6f8f9a'], i), '#5b4330', 8); s.clump(-0.36 + i * 0.05, 0.05, 0.36, 0.024, '#3f7040', '#92b85a', 6); }
      s.drum(0.38, 0, 0.02, 0.035, 0.035, 0.085, '#3f6f9a', '#2f5478', 10); pole(s, 0.42, 0.42);
    } else if (n === 2 || n === 7) {                            // A painted house behind a wall and a steel gate.
      const wall = nth(PAINT, n === 2 ? 0 : 6), z = -0.16;
      s.box(0, 0, z, 0.66, 0.22, 0.42, wall); s.box(0, 0.22, z + 0.02, 0.72, 0.02, 0.5, SLAB); s.rim(0, 0.24, z, 0.68, 0.44, 0.04, '#e6dcc6'); if (n === 7) { s.box(-0.14, 0.24, z, 0.36, 0.2, 0.36, wall); s.box(-0.14, 0.44, z, 0.41, 0.018, 0.42, SLAB); s.windows('s', -0.14, 0.24, z, 0.36, 0.2, 0.36, 2, 1, { wide: 0.4, tall: 0.46 }); tank(s, -0.2, 0.458, z - 0.06, '#3f6f9a'); } else { tank(s, 0.2, 0.24, z - 0.08, '#2f3a40'); dish(s, -0.24, 0.24, z - 0.1); }
      s.windows('s', 0, 0, z, 0.66, 0.22, 0.42, 4, 1, { wide: 0.42, tall: 0.44, skip: (c) => c === 1 }); for (const q of ['e', 'w', 'n'] as const) s.windows(q, 0, 0, z, 0.66, 0.22, 0.42, 2, 1, { wide: 0.3, tall: 0.4 }); plainDoor(s, -0.083, 0, z + 0.21, '#6a4030');
      for (const [x, w] of [[-0.3, 0.34], [0.38, 0.18]]) s.box(x, 0, 0.44, w, 0.13, 0.026, wall, '#e6dcc6'); for (const q of [-1, 1]) { s.box(q * 0.46, 0, 0.16, 0.026, 0.13, 0.56, BLOCK, '#e6dcc6'); }
      for (const q of [-0.065, 0.065]) { s.box(0.08 + q * 1.6, 0, 0.44, 0.19, 0.125, 0.012, nth(SHUT, n)); for (let i = 0; i < 5; i++) s.box(0.08 + q * 1.6 - 0.07 + i * 0.035, 0.125, 0.44, 0.005, 0.02, 0.005, DARK); } tree(s, -0.33, 0.24, 0.72, ['#2f6b3a', '#7fb048']); s.patch('up', 0.08, 0, 0.18, 0.24, 0.46, PAVE, 0.005);
    } else {                                                     // Stacked homes: neighbours on top of neighbours.
      const f = n === 3 ? 1 : -1, tones = n === 3 ? [2, 1, 3] : [4, 0, 6];
      const room = (x: number, y: number, z: number, w: number, h: number, d: number, wall: string): void => { s.box(x, y, z, w, h, d, wall); s.box(x, y + h, z + 0.015, w + 0.03, 0.016, d + 0.05, SLAB); s.windows('s', x, y, z, w, h, d, Math.max(1, Math.round(w / 0.17)), 1, { wide: 0.42, tall: 0.46, frame: '#efe6d2' }); for (const q of ['e', 'w', 'n'] as const) s.windows(q, x, y, z, w, h, d, 2, 1, { wide: 0.28, tall: 0.42, frame: '#efe6d2' }); };
      room(-0.2 * f, 0, -0.08, 0.42, 0.19, 0.56, nth(PAINT, tones[0])); room(0.2 * f, 0, -0.14, 0.38, 0.19, 0.44, BRICK); room(-0.1 * f, 0.206, -0.16, 0.44, 0.185, 0.4, nth(PAINT, tones[1])); room(0.24 * f, 0.206, -0.2, 0.24, 0.17, 0.32, CEMENT); room(-0.17 * f, 0.407, -0.2, 0.3, 0.17, 0.32, nth(PAINT, tones[2])); sheets(s, -0.17 * f, 0.593, -0.18, 0.36, 0.4, 0.03, RUST);
      for (let i = 0; i < 7; i++) s.box(0.03 * f + i * 0.045 * f, 0, 0.14, 0.045, 0.03 * (i + 1), 0.09, SLAB); rail(s, -0.28 * f, 0.206, 0.19, 0.22); washing(s, -0.28 * f, 0.206, 0.13, 0.2); plainDoor(s, -0.12 * f, 0, 0.2, '#3f7f6a', 0.07, 0.14); plainDoor(s, 0.3 * f, 0.206, -0.04, '#a5503c', 0.065, 0.13); tank(s, 0.14 * f, 0.407, -0.26, '#3f6f9a', 0.85); dish(s, 0.28 * f, 0.392, -0.1); pole(s, 0.41 * f, 0.4);
      for (let i = 0; i < 3; i++) { s.drum(-0.38 * f + i * 0.06 * f, 0, 0.34, 0.018, 0.022, 0.035, '#c9764c', '#5b4330', 8); s.clump(-0.38 * f + i * 0.06 * f, 0.052, 0.34, 0.03, '#3f7040', '#8fb84c', 6); }
    }
  };
}

// ---- Shops with homes above ----------------------------------------------------------------------------------
function shophouse(n: number): Draw {
  return (s) => {
    const units = n === 4 ? 1 : 2, w = 0.94 / units, z = -0.08, d = 0.7;
    s.patch('up', 0, 0, 0.37, 0.96, 0.22, PAVE);
    for (let i = 0; i < units; i++) {
      const k = n * 2 + i, x = units === 1 ? 0 : (i - 0.5) * 0.48, floors = [3, 4, 4, 2, 5, 3, 3, 5, 6, 6, 4, 3][k], h = floors * 0.165, wall = nth(PAINT, k * 3 + 1), colour = nth(SHUT, k);
      s.box(x, 0, z, w - 0.01, 0.2, d - 0.08, CEMENT); shutter(s, x - w * 0.12, 0, z + d / 2 - 0.04, w * 0.6, 0.145, colour, k % 3 !== 1); plainDoor(s, x + w * 0.36, 0, z + d / 2 - 0.04, '#5a5048', 0.06, 0.14);
      s.box(x, 0.2, z, w - 0.01, h, d, wall); s.box(x, 0.194, z, w, 0.014, d + 0.02, SLAB); s.box(x, 0.2 + h, z, w, 0.02, d + 0.02, SLAB); s.rim(x, 0.22 + h, z, w, d, 0.035, '#dcd3c0');
      s.box(x, 0.155, z + d / 2 + 0.016, w - 0.05, 0.042, 0.02, nth(['#c9402f', '#2f6f9a', '#e3b23e', '#3f8f6a', '#7a4a8a'], k)); for (let q = 0; q < 5; q++) s.box(x - w * 0.3 + q * w * 0.15, 0.168, z + d / 2 + 0.028, w * 0.08, 0.016, 0.003, '#fbf3dc');
      if (k % 2) s.solid([[x - w * 0.46, 0.2, z + d / 2], [x + w * 0.46, 0.2, z + d / 2], [x + w * 0.46, 0.16, z + d / 2 + 0.13], [x - w * 0.46, 0.16, z + d / 2 + 0.13], [x - w * 0.46, 0.152, z + d / 2 + 0.13], [x + w * 0.46, 0.152, z + d / 2 + 0.13]], [[0, 1, 2, 3], [3, 2, 5, 4], [0, 3, 4], [1, 5, 2], [0, 1, 5, 4]], `${colour}/metal`);
      for (let r = 0; r < floors; r++) {
        const y = 0.2 + r * 0.165; s.windows('s', x, y, z, w - 0.01, 0.165, d, units === 1 ? 5 : 3, 1, { wide: 0.6, tall: 0.5, frame: '#e9e2d0' }); if ((k + r) % 3 === 0) { s.box(x, y - 0.004, z + d / 2 + 0.045, w * 0.86, 0.012, 0.09, SLAB); rail(s, x, y + 0.006, z + d / 2 + 0.085, w * 0.84); if (r % 2) washing(s, x, y + 0.006, z + d / 2 + 0.06, w * 0.6); } else cooler(s, x + (r % 2 ? 0.3 : -0.3) * w, y + 0.012, z + d / 2 + 0.013);
      }
      s.windows('n', x, 0.2, z, w - 0.01, h, d, 3, floors, { wide: 0.4, tall: 0.44 }); s.windows(i || units === 1 ? 'e' : 'w', x, 0.2, z, w - 0.01, h, d, 3, floors, { wide: 0.24, tall: 0.4 }); if (units === 1) s.windows('w', x, 0.2, z, w - 0.01, h, d, 3, floors, { wide: 0.24, tall: 0.4 });
      // A hanging sign, tall enough to read down the street.
      if (k % 2 === 0) { const c = nth(['#d9412f', '#2f7fa9', '#e9b93a'], k); s.box(x + w * 0.4, 0.26, z + d / 2 + 0.05, 0.016, Math.min(h - 0.08, 0.34), 0.08, c, '#efe6d2'); for (let q = 0; q < 4; q++) for (const e of ['e', 'w'] as const) s.patch(e, x + w * 0.4 + (e === 'e' ? 0.008 : -0.008), 0.3 + q * 0.075, z + d / 2 + 0.05, 0.044, 0.04, '#fff3d2', 0.002); }
      tank(s, x - w * 0.2, 0.22 + h, z - 0.16, k % 2 ? '#c9ccca' : '#2f3a40', 1.1); s.box(x + w * 0.2, 0.22 + h, z - 0.18, 0.13, 0.1, 0.15, CEMENT, SLAB); dish(s, x + w * 0.1, 0.22 + h, z + 0.12);
    }
    if (n % 2) for (const q of [-0.36, 0.36]) { s.box(q, 0, 0.42, 0.09, 0.05, 0.07, '#8a6a48/plank'); for (let i = 0; i < 4; i++) s.blob(q - 0.03 + (i % 2) * 0.05, 0.062, 0.405 + Math.floor(i / 2) * 0.03, 0.016, nth(['#e8842a', '#c9402f', '#e3c04a', '#6f9a4a'], i + n)); } else tree(s, 0.4, 0.42, 0.55);
  };
}

// ---- Towers to live in -----------------------------------------------------------------------------------------
/** One residential tower: a frame of balconies on two sides, in the plain manner of everywhere. */
function block(s: Shape, x: number, z: number, w: number, d: number, floors: number, wall: string, trim: string, look: number, base = 0.17): number {
  const each = 0.15, h = floors * each;
  s.box(x, 0, z, w - 0.05, base, d - 0.05, SLAB); s.patch('s', x, base / 2, z + d / 2 - 0.025, w * 0.6, base * 0.7, '#7cc4dc/display', 0.003); for (const q of [-1, 1]) s.box(x + q * (w / 2 - 0.02), 0, z + d / 2 - 0.02, 0.03, base, 0.03, RAW);
  s.box(x, base, z, w, h, d, wall); const cols = Math.max(3, Math.round(w / 0.13)), side = Math.max(2, Math.round(d / 0.16));
  s.windows('n', x, base, z, w, h, d, cols, floors, { wide: 0.5, tall: 0.46, flat: true, frame: '#e6e0d2' });
  for (const q of ['e', 'w'] as const) s.windows(q, x, base, z, w, h, d, side, floors, { wide: 0.4, tall: 0.44, flat: true, frame: '#e6e0d2' });
  s.windows('s', x, base, z, w, h, d, cols, floors, { wide: 0.62, tall: 0.6, flat: true, frame: '#e6e0d2' });
  for (let r = 0; r < floors; r++) {
    const y = base + r * each, deep = z + d / 2;
    if (look === 0) { s.box(x, y - 0.005, deep + 0.03, w + 0.01, 0.012, 0.07, SLAB); s.box(x, y + 0.007, deep + 0.06, w + 0.01, 0.045, 0.008, trim); }
    else if (look === 1) for (const q of [-0.3, 0.3]) { s.box(x + q * w, y - 0.005, deep + 0.03, w * 0.3, 0.012, 0.07, SLAB); s.box(x + q * w, y + 0.007, deep + 0.062, w * 0.3, 0.046, 0.006, trim); }
    else if (r % 2 === 0) s.box(x, y - 0.006, z, w + 0.014, 0.014, d + 0.014, trim);
  }
  if (look === 2) for (const q of [-1, 1]) s.box(x + q * w * 0.18, base, z + d / 2 + 0.008, 0.04, h + 0.06, 0.03, trim);
  const top = base + h; s.box(x, top, z, w + 0.02, 0.02, d + 0.02, SLAB, '#a59f92'); s.rim(x, top + 0.02, z, w, d, 0.04, '#dcd5c6'); s.box(x - w * 0.12, top + 0.02, z - d * 0.12, w * 0.36, 0.11, d * 0.36, wall, SLAB); tank(s, x + w * 0.26, top + 0.02, z - d * 0.2, '#c9ccca', 1.1); s.limb([x - w * 0.12, top + 0.13, z - d * 0.12], [x - w * 0.12, top + 0.34, z - d * 0.12], 0.005, 0.002, '#b5483a', 4);
  return top;
}
function pointBlock(n: number): Draw {
  return (s) => { s.patch('up', 0, 0, 0.32, 0.9, 0.3, PAVE); block(s, 0, -0.08, 0.72, 0.62, [8, 10, 9][n], ['#e2dccd/plaster', '#d9c0a0/plaster', '#c9d2d0/plaster'][n], ['#5f93a8', '#b5654a', '#c9a04a'][n], n); tree(s, -0.4, 0.38, 0.55); tree(s, 0.4, 0.38, 0.6); s.box(0.12, 0, 0.42, 0.18, 0.03, 0.05, '#8a6242/plank'); };
}
function estate(n: number): Draw {
  return (s) => {
    s.patch('up', 0, 0, 0.1, 1.86, 1.66, '#a8b57c/turf', 0.003); s.patch('up', 0, 0, 0.56, 1.7, 0.12, PAVE, 0.006); s.patch('up', 0, 0, 0.1, 0.14, 1.0, PAVE, 0.006);
    if (n === 0) { block(s, -0.5, -0.36, 0.72, 0.6, 14, '#e6dfcf/plaster', '#5f93a8', 0); block(s, 0.5, -0.1, 0.72, 0.6, 12, '#e6dfcf/plaster', '#c9764a', 0); }
    else if (n === 1) { block(s, 0, -0.55, 1.74, 0.46, 9, '#cfc8b9/plaster', '#8a9a8c', 2); block(s, -0.62, 0.32, 0.46, 0.62, 6, '#cfc8b9/plaster', '#b9a04a', 1); }
    else if (n === 2) for (const [x, z, f, c] of [[-0.55, -0.45, 11, '#d99a6a'], [0.1, -0.5, 15, '#7fa3a8'], [0.6, 0.05, 10, '#c9b25a']] as const) block(s, x, z, 0.52, 0.52, f, `${c}/plaster`, '#efe8d8', 1);
    else { for (const q of [-1, 1]) block(s, q * 0.52, -0.25, 0.6, 0.6, 17, '#d5dadb/plaster', '#7a8a94', 1, 0.34); s.box(0, 0, -0.2, 1.78, 0.33, 0.86, '#d8d0be'); s.windows('s', 0, 0.02, -0.2, 1.78, 0.28, 0.86, 9, 1, { wide: 0.78, tall: 0.7, glass: '#7cc4dc', flat: true }); s.box(0, 0.33, -0.2, 1.82, 0.02, 0.9, SLAB, '#8fae62/turf'); for (const x of [-0.12, 0.05, 0.18]) tree(s, x, 0.02, 0.001); }
    for (const [x, z, k] of [[-0.8, 0.78, 0.9], [-0.35, 0.82, 0.8], [0.35, 0.8, 0.95], [0.82, 0.76, 0.85]]) if (!(n === 1 && x < -0.5)) tree(s, x, z, k);
    // A slide, swings and a pitch the size of a car park.
    s.patch('up', 0.45, 0, 0.62 + 0.0, 0.4, 0.26, '#c9764a', 0.007); for (const q of [-1, 1]) { s.limb([0.45 + q * 0.18, 0, 0.62], [0.45 + q * 0.18, 0.1, 0.62], 0.005, 0.005, '#efe6d2', 5); } s.box(-0.35, 0, 0.6, 0.02, 0.12, 0.02, '#c9553f'); s.box(-0.2, 0, 0.6, 0.02, 0.12, 0.02, '#c9553f'); s.box(-0.275, 0.12, 0.6, 0.18, 0.012, 0.02, '#c9553f');
  };
}

// ---- Towers to work in -----------------------------------------------------------------------------------------
function cityTower(n: number): Draw {
  return (s) => {
    s.patch('up', 0, 0, 0, 1.9, 1.9, PAVE, 0.003); const z = -0.1;
    if (n === 0) {                                              // The glass box, 1958 to now.
      s.box(0, 0, z, 0.94, 0.28, 0.74, '#7f9aa4'); s.around(0, 0, z, 0.94, 0.28, 0.74, 8, 1, { wide: 0.86, tall: 0.86, glass: '#8fd0e4', flat: true, frame: '#4a565c' }); for (const px of [-0.48, -0.16, 0.16, 0.48]) for (const q of [-1, 1]) s.box(px, 0, z + q * 0.41, 0.03, 0.3, 0.03, '#4a565c');
      s.box(0, 0.3, z, 1.04, 2.75, 0.86, '#3f5a68'); s.around(0, 0.3, z, 1.04, 2.75, 0.86, 13, 19, { wide: 0.84, tall: 0.74, glass: '#5f9fc0', flat: true, frame: '#2f424c' }); for (let i = 0; i <= 13; i++) for (const q of [-1, 1]) s.box(-0.52 + (i * 1.04) / 13, 0.3, z + q * 0.436, 0.008, 2.75, 0.014, '#8a989e'); s.box(0, 3.05, z, 1.06, 0.12, 0.88, '#4a565c', '#7f8a8e');
    } else if (n === 1) {                                       // Concrete fins.
      s.box(0, 0, z, 1.5, 0.34, 1.2, '#cfc6b4'); s.around(0, 0.03, z, 1.5, 0.27, 1.2, 9, 1, { wide: 0.7, tall: 0.74, glass: '#7cc4dc', flat: true }); s.box(0, 0.34, z, 1.54, 0.03, 1.24, SLAB, '#9a9488');
      s.box(0, 0.37, z, 0.98, 2.1, 0.8, '#6f7a7e'); s.around(0, 0.37, z, 0.98, 2.1, 0.8, 12, 14, { wide: 0.8, tall: 0.62, glass: '#3f6a80', flat: true, frame: '#5a6266' }); for (let i = 0; i <= 12; i++) for (const q of [-1, 1]) s.box(-0.49 + (i * 0.98) / 12, 0.37, z + q * 0.42, 0.022, 2.18, 0.05, '#ddd4c2'); for (let i = 0; i <= 10; i++) for (const q of [-1, 1]) s.box(q * 0.51, 0.37, z - 0.4 + (i * 0.8) / 10, 0.05, 2.18, 0.022, '#ddd4c2'); s.box(0, 2.47, z, 1.1, 0.16, 0.92, '#ddd4c2', '#9a9488');
    } else if (n === 2) {                                       // Two towers of different heights over a mall.
      s.box(0, 0, z, 1.76, 0.42, 1.3, '#e3dccb'); s.windows('s', 0, 0.02, z, 1.76, 0.36, 1.3, 10, 2, { wide: 0.8, tall: 0.7, glass: '#8fd0e4', flat: true }); s.patch('s', -0.45, 0.24, z + 0.65, 0.5, 0.26, '#c9553f', 0.012); s.patch('s', 0.5, 0.24, z + 0.65, 0.36, 0.26, '#2f7f8f', 0.012); s.box(0, 0.42, z, 1.8, 0.03, 1.34, SLAB, '#8fae62/turf');
      for (const [x, h, g] of [[-0.45, 2.5, '#6fb0a8'], [0.42, 1.8, '#7fa9c9']] as const) { s.box(x, 0.45, z, 0.62, h, 0.62, '#8fa3a4'); s.around(x, 0.45, z, 0.62, h, 0.62, 7, Math.round(h / 0.15), { wide: 0.86, tall: 0.7, glass: g, flat: true, frame: '#c9d2d0' }); s.solid([[x - 0.31, 0.45 + h, z - 0.31], [x + 0.31, 0.45 + h, z - 0.31], [x + 0.31, 0.45 + h, z + 0.31], [x - 0.31, 0.45 + h, z + 0.31], [x - 0.31, 0.75 + h, z - 0.31], [x + 0.31, 0.75 + h, z - 0.31]], [[0, 1, 2, 3], [0, 1, 5, 4], [4, 5, 2, 3], [0, 4, 3], [1, 2, 5]], '#a9bcc0'); }
    } else if (n === 3) {                                       // A round hotel with a lit crown.
      s.box(0, 0, z, 1.5, 0.26, 1.24, '#d8cdb8'); s.around(0, 0.02, z, 1.5, 0.2, 1.24, 9, 1, { wide: 0.7, tall: 0.8, glass: '#8fd0e4', flat: true }); s.box(0, 0.2, z + 0.74, 0.5, 0.025, 0.3, '#c9a04a'); for (const q of [-1, 1]) s.box(q * 0.22, 0, z + 0.86, 0.02, 0.2, 0.02, '#c9a04a');
      for (let r = 0; r < 15; r++) { const y = 0.26 + r * 0.15; s.drum(0, y, z, 0.48, 0.48, 0.1, r % 5 === 4 ? '#c9b07a' : '#6a93a8', undefined, 24); s.drum(0, y + 0.1, z, 0.505, 0.505, 0.05, '#efe8d8', '#efe8d8', 24); } s.drum(0, 2.51, z, 0.4, 0.44, 0.2, '#e9c46a/glow', '#a59f92', 24); s.drum(0, 2.71, z, 0.012, 0.004, 0.42, '#c9ccca', '#c9ccca', 5);
    } else {                                                     // The tall one: set back twice, a spire on top.
      let y = 0; for (const [w, h, rows] of [[1.16, 0.95, 6], [0.92, 1.35, 9], [0.66, 1.05, 7]]) { s.box(0, y, z, w, h, w * 0.86, '#a9b9c0'); s.around(0, y, z, w, h, w * 0.86, Math.round(w * 10), rows, { wide: 0.8, tall: 0.76, glass: '#4f8fb4', flat: true, frame: '#dfe6e6' }); for (const px of [-1, 1]) for (const pz of [-1, 1]) s.box(px * w / 2, y, z + pz * w * 0.43, 0.05, h + 0.06, 0.05, '#e6eaea'); y += h; s.box(0, y, z, w + 0.03, 0.03, w * 0.86 + 0.03, '#dfe6e6', '#a59f92'); y += 0.03; } s.drum(0, y, z, 0.16, 0.05, 0.4, '#dfe6e6', '#dfe6e6', 8); s.drum(0, y + 0.4, z, 0.02, 0.004, 0.55, '#c9ccca', '#c9ccca', 5);
      s.patch('s', 0, 0.13, z + 0.5, 0.36, 0.26, '#38485a', 0.01); s.box(0, 0.28, z + 0.58, 0.5, 0.02, 0.18, '#4a565c');
    }
    for (const x of [-0.8, -0.45, 0.45, 0.8]) tree(s, x, 0.82, 0.72); for (const x of [-0.2, 0.2]) s.box(x, 0, 0.84, 0.18, 0.035, 0.05, '#8a8478');
  };
}

// ---- Things -------------------------------------------------------------------------------------------------------
function minibus(s: Shape, x: number, z: number, quarter: number, colour: string): void {
  s.at(x, 0, z, quarter, () => { s.box(0, 0.03, 0, 0.13, 0.055, 0.3, colour); s.box(0, 0.085, -0.012, 0.122, 0.065, 0.26, colour, '#efe8d8'); s.box(0, 0.045, 0, 0.133, 0.012, 0.302, '#efe8d8'); for (const q of [-1, 1]) { s.patch(q > 0 ? 'e' : 'w', q * 0.061, 0.12, -0.012, 0.23, 0.04, '#4d86a4/pane', 0.002); for (const w of [-0.09, 0.09]) s.limb([q * 0.05, 0.028, w], [q * 0.069, 0.028, w], 0.028, 0.028, '#2f2c2a', 10); } s.patch('s', 0, 0.12, 0.118, 0.1, 0.045, '#8cc0d2/pane', 0.002); for (let i = 0; i < 3; i++) s.box(-0.02 + (i % 2) * 0.03, 0.15, -0.08 + i * 0.05, 0.06, 0.03, 0.045, nth(['#8a5c38', '#4f7f9c', '#c9553f'], i)); });
}
const busStand: Draw = (s) => { s.patch('up', 0, 0, 0, 1.9, 1.9, '#a39c8e/grit', 0.003); for (const [x, z, c] of [[-0.6, 0.35, '#e9e2d0'], [-0.3, 0.38, '#d9b23a'], [0, 0.34, '#4f8fa4'], [0.32, 0.38, '#e9e2d0'], [0.62, 0.34, '#c9553f']] as const) minibus(s, x, z, 0, c);
  for (const x of [-0.75, -0.25, 0.25, 0.75]) s.box(x, 0, -0.42, 0.03, 0.3, 0.03, STEEL); s.box(0, 0.3, -0.36, 1.7, 0.02, 0.42, TIN); for (const x of [-0.5, 0, 0.5]) s.box(x, 0.03, -0.45, 0.4, 0.03, 0.09, '#8a6242/plank'); s.box(-0.6, 0, -0.78, 0.4, 0.22, 0.24, nth(PAINT, 2), SLAB); shutter(s, -0.6, 0.03, -0.66, 0.28, 0.13, SHUT[1], true); s.box(0.6, 0.36, -0.36, 0.5, 0.1, 0.02, '#2f6f9a'); pole(s, 0.86, -0.8); tree(s, 0.2, -0.78, 1.1); for (const x of [0.5, 0.7]) sacks(s, x, -0.76); };
const mast: Draw = (s) => { s.patch('up', 0, 0, 0, 0.8, 0.8, '#a39c8e/gravel', 0.003); const leg = (y: number): number => 0.13 * (1 - y / 2.6); for (let i = 0; i < 8; i++) { const y0 = i * 0.25, y1 = y0 + 0.25, a = leg(y0), b = leg(y1), c = i % 2 ? '#efe8d8' : '#c9402f'; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { s.limb([p * a, y0, q * a], [p * b, y1, q * b], 0.009, 0.009, c, 4); s.limb([p * a, y0, q * a], [-q * b, y1, p * b], 0.004, 0.004, c, 4); } } for (let i = 0; i < 3; i++) { const t = i * 2.094; for (const y of [1.55, 1.85]) s.box(Math.cos(t) * 0.09, y, Math.sin(t) * 0.09, 0.035, 0.17, 0.035, '#e6e6e0'); } s.limb([0, 2, 0], [0, 2.25, 0], 0.005, 0.003, '#c9402f', 4); s.box(0.26, 0, 0.24, 0.17, 0.14, 0.14, '#dcdcd4'); for (const q of [-1, 1]) { rail(s, 0, 0, q * 0.4, 0.8); s.at(0, 0, 0, 1, () => rail(s, 0, 0, q * 0.4, 0.8)); } };
const fuel: Draw = (s) => { s.patch('up', 0, 0, 0, 0.94, 0.94, '#b9b2a4/paving', 0.003); for (const q of [-1, 1]) s.box(q * 0.24, 0, 0.12, 0.04, 0.36, 0.04, '#e6e6e0'); s.box(0, 0.36, 0.12, 0.84, 0.07, 0.5, '#efe8d8', '#c9ccca'); for (const [e, z] of [['s', 0.37], ['n', -0.13]] as const) s.patch(e, 0, 0.395, z, 0.84, 0.032, '#c9402f', 0.003); for (const q of [-1, 1]) { s.box(q * 0.24, 0, 0.12, 0.12, 0.02, 0.32, '#dcd5c6'); for (const z of [0.02, 0.22]) { s.box(q * 0.24, 0.02, z, 0.05, 0.12, 0.05, '#c9402f'); s.patch('s', q * 0.24, 0.1, z + 0.025, 0.034, 0.03, '#d8eef2', 0.002); } } s.box(0, 0, -0.32, 0.66, 0.2, 0.22, '#efe8d8', SLAB); s.windows('s', 0, 0, -0.32, 0.66, 0.2, 0.22, 4, 1, { wide: 0.8, tall: 0.7, glass: '#7cc4dc', flat: true }); s.box(0.42, 0, 0.42, 0.02, 0.5, 0.02, STEEL); s.box(0.42, 0.42, 0.42, 0.13, 0.18, 0.02, '#c9402f'); };
const pitch: Draw = (s) => { s.patch('up', 0, 0, 0, 1.8, 1.8, '#c79a68/grit', 0.004); for (const q of [-1, 1]) { s.patch('up', 0, 0, q * 0.8, 1.5, 0.014, '#efe6d2', 0.007); s.patch('up', q * 0.75, 0, 0, 0.014, 1.6, '#efe6d2', 0.007); for (const x of [-0.16, 0.16]) s.limb([x, 0, q * 0.8], [x, 0.15, q * 0.8], 0.008, 0.008, '#efe8d8', 5); s.limb([-0.16, 0.15, q * 0.8], [0.16, 0.15, q * 0.8], 0.008, 0.008, '#efe8d8', 5); } s.patch('up', 0, 0, 0, 1.5, 0.014, '#efe6d2', 0.007); s.blob(0.1, 0.018, 0.12, 0.018, '#efe8d8', '#ffffff', 1, 0); s.box(-0.86, 0, 0, 0.08, 0.035, 0.9, '#8a6242/plank'); tree(s, 0.86, -0.84, 0.95); tree(s, -0.84, -0.8, 0.8); };
const market: Draw = (s) => { s.patch('up', 0, 0, 0, 1.92, 1.92, '#b5a88f/grit', 0.003); const cloth = ['#c9553f', '#2f7fa9', '#e3b23e', '#5f9a6a', '#d98a4a', '#efe6d2']; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { if (j === 1 && i === 2) continue; const x = -0.76 + i * 0.38, z = -0.7 + j * 0.44, c = nth(cloth, i * 5 + j * 2), h = 0.2 + 0.03 * ((i + j) % 3);
  for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.limb([x + p * 0.14, 0, z + q * 0.1], [x + p * 0.14, h, z + q * 0.1], 0.005, 0.005, '#8a6a48', 4); s.solid([[x - 0.17, h, z - 0.13], [x + 0.17, h, z - 0.13], [x + 0.17, h, z + 0.13], [x - 0.17, h, z + 0.13], [x, h + 0.07, z]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 1, 2, 3]], c); s.box(x, 0.055, z, 0.26, 0.012, 0.15, '#a87c50/plank'); for (let k = 0; k < 8; k++) s.blob(x - 0.1 + (k % 4) * 0.066, 0.076, z - 0.035 + Math.floor(k / 4) * 0.07, 0.018, nth(['#e8842a', '#c9402f', '#6f9a4a', '#e3c04a', '#8a4a6a'], i + j + (k >> 1)), undefined, 0.9, 0); } sacks(s, 0, -0.26); sacks(s, 0.06, -0.2); };
const standpipe: Draw = (s) => { s.box(0, 0, -0.06, 0.4, 0.03, 0.36, SLAB); s.box(0, 0.03, -0.16, 0.3, 0.2, 0.1, nth(PAINT, 6)); for (const x of [-0.09, 0.09]) { s.limb([x, 0.13, -0.11], [x, 0.13, -0.05], 0.008, 0.008, '#c9a04a', 5); s.limb([x, 0.13, -0.05], [x, 0.1, -0.05], 0.008, 0.008, '#c9a04a', 5); } for (const x of [-0.12, 0.12]) s.box(x, 0, -0.32, 0.03, 0.42, 0.03, RAW); s.box(0, 0.42, -0.32, 0.34, 0.02, 0.24, SLAB); s.drum(0, 0.44, -0.32, 0.11, 0.11, 0.2, '#3f6f9a', '#345c80', 14); const cans = ['#e3c04a', '#4f7f9c', '#efe8d8', '#c9553f', '#6f9a72']; for (let i = 0; i < 9; i++) { const x = -0.3 + i * 0.07, z = 0.16 + 0.05 * Math.sin(i * 1.4); s.box(x, 0, z, 0.042, 0.055, 0.03, nth(cans, i)); s.drum(x + 0.01, 0.055, z, 0.006, 0.006, 0.012, DARK, DARK, 5); } tree(s, 0.38, -0.32, 0.8); };
const brickKiln: Draw = (s) => { s.patch('up', 0, 0, 0, 0.94, 0.94, DIRT, 0.003); s.box(-0.1, 0, -0.14, 0.52, 0.3, 0.44, BRICK, '#8a5a44'); for (let i = 0; i < 4; i++) s.arch(-0.28 + i * 0.12, 0.02, 0.08, 0.055, 0.09, '#3a2a22', 0.004); chimney(s, 0.02, 0.3, -0.2, 0.5, 0.1); for (const [x, z, h] of [[0.34, -0.2, 0.16], [0.34, 0.06, 0.1], [-0.3, 0.32, 0.12], [-0.06, 0.34, 0.08]]) s.box(x, 0, z, 0.18, h, 0.12, BRICK); sheets(s, 0.28, 0.26, 0.34, 0.34, 0.26, 0.03, RUST); for (const [x, z] of [[0.13, 0.24], [0.43, 0.24], [0.13, 0.44], [0.43, 0.44]]) s.limb([x, 0, z], [x, 0.27, z], 0.007, 0.007, '#8a6a48', 5); };

export const MODERN: Record<string, { size: 1 | 2; draw: Draw }> = {
  busStand: { size: 2, draw: busStand }, mast: { size: 1, draw: mast }, fuel: { size: 1, draw: fuel }, pitch: { size: 2, draw: pitch }, openMarket: { size: 2, draw: market }, standpipe: { size: 1, draw: standpipe }, brickKiln: { size: 1, draw: brickKiln },
};
for (let n = 0; n < 8; n++) MODERN[`selfbuilt${n}`] = { size: 1, draw: selfbuilt(n) };
for (let n = 0; n < 6; n++) MODERN[`shophouse${n}`] = { size: 1, draw: shophouse(n) };
for (let n = 0; n < 3; n++) MODERN[`point${n}`] = { size: 1, draw: pointBlock(n) };
for (let n = 0; n < 4; n++) MODERN[`estate${n}`] = { size: 2, draw: estate(n) };
for (let n = 0; n < 5; n++) MODERN[`cityTower${n}`] = { size: 2, draw: cityTower(n) };
