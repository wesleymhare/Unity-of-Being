/** Parts shared by the buildings of the older ages: frames, columns, doors, yards, carts and stalls. */
import type { Shape, Vec } from './shape.ts';
export const OAK = '#5b4030', LIME = '#f1e6cd', STONE = '#cfc3a4', DARK = '#453d36', IRON = '#38424a', THATCH = '#c7a257/turf', TILE = '#ba6646/tile', SLATE = '#5f6f80/shingle', GOLD = '#e0b03c', EARTH = '#b3925f/grit', FLAGS = '#d9ccab/paving', COBBLE = '#a9a294/paving';
export const GREEN: [string, string] = ['#356238', '#8fb84c'], YEW: [string, string] = ['#264f38', '#5c8a48'], ROSE: [string, string] = ['#8a2f4a', '#ee7f98'], HERB: [string, string] = ['#6a7a4e', '#b9b8d8'], GOLDEN: [string, string] = ['#7a7a2c', '#e8c84a'];
export type Draw = (s: Shape) => void;

/** Posts, rails and braces on all four walls of a box. */
export function frame(s: Shape, x: number, y: number, z: number, w: number, h: number, d: number, n = 4, colour = OAK, brace = true): void {
  for (let q = 0; q < 4; q++) {
    const across = q % 2 ? d : w, deep = (q % 2 ? w : d) / 2 + 0.004, m = Math.max(2, Math.round((n * across) / w));
    s.at(x, y, z, q, () => {
      for (let i = 0; i <= m; i++) s.box(-across / 2 + 0.008 + (i * (across - 0.016)) / m, 0, deep, 0.016, h, 0.012, colour);
      s.box(0, 0, deep, across, 0.016, 0.014, colour); s.box(0, h - 0.018, deep, across, 0.018, 0.014, colour);
      if (brace) for (const p of [-1, 1]) s.limb([p * (across / 2 - 0.01), 0.01, deep + 0.002], [p * (across / 2 - across / m), h * 0.9, deep + 0.002], 0.008, 0.008, colour, 4);
    });
  }
}
/** A plank door with a lintel and a step. */
export function door(s: Shape, x: number, y: number, z: number, w = 0.075, h = 0.14, colour = '#7a4a2e', trim = OAK, round = false): void {
  if (round) { s.arch(x, y, z, w + 0.03, h + 0.02, trim, 0.003); s.arch(x, y, z, w, h, `${colour}/plank`, 0.007); } else { s.box(x, y, z + 0.003, w + 0.026, h + 0.016, 0.012, trim); s.patch('s', x, y + h / 2, z + 0.009, w, h, `${colour}/plank`, 0.003); }
  s.box(x + w * 0.28, y + h * 0.45, z + 0.014, 0.007, 0.009, 0.006, GOLD); if (y < 0.02) s.box(x, 0, z + 0.026, w + 0.05, 0.014, 0.04, STONE);
}
export function column(s: Shape, x: number, y: number, z: number, h: number, r = 0.02, colour = '#efe6cf'): void {
  s.box(x, y, z, r * 2.7, 0.01, r * 2.7, colour); s.drum(x, y + 0.01, z, r, r * 0.84, h - 0.026, colour, colour, 10); s.box(x, y + h - 0.016, z, r * 2.8, 0.016, r * 2.8, colour);
}
export function chimney(s: Shape, x: number, y: number, z: number, h: number, w = 0.055, colour = '#a5543c/brick'): void { s.box(x, y, z, w, h, w, colour); s.box(x, y + h, z, w + 0.016, 0.014, w + 0.016, '#c9b48c'); for (const q of [-0.011, 0.011]) s.drum(x + q, y + h + 0.014, z, 0.009, 0.007, 0.022, '#c47a50', DARK, 6); }
/** A pointed window with a bar down the middle. */
export function lancet(s: Shape, x: number, y: number, z: number, w: number, h: number, trim = STONE, glass = '#4d7fa4/glass'): void { s.arch(x, y - 0.006, z, w + 0.018, h + 0.016, trim, 0.002, 0.6); s.arch(x, y, z, w, h, glass, 0.005, 0.6); s.box(x, y, z + 0.007, 0.005, h * 0.88, 0.004, trim); }
/** A gable end that climbs in steps, set on the front of a roof. */
export function stepped(s: Shape, x: number, y: number, z: number, w: number, h: number, colour: string, n = 5): void { for (let i = 0; i < n; i++) { const k = 1 - i / n; s.box(x, y + (h * i) / n, z, w * k, h / n + 0.002, 0.05, colour); s.box(x, y + (h * (i + 1)) / n - 0.004, z, w * k + 0.012, 0.01, 0.06, LIME); } }
export function hedges(s: Shape, x: number, z: number, w: number, d: number, h = 0.05): void { for (const q of [-1, 1]) { s.box(x, 0, z + q * (d / 2), w, h, 0.03, '#5f8a42/foliage', '#7ba650/foliage'); s.box(x + q * (w / 2), 0, z, 0.03, h, d, '#5f8a42/foliage', '#7ba650/foliage'); } }
export function wattle(s: Shape, colour = '#8a6a48'): void { for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) s.limb([q * (0.14 + i * 0.075), 0, 0.46], [q * (0.14 + i * 0.075), 0.07, 0.46], 0.006, 0.005, colour, 5); for (const y of [0.02, 0.045]) s.box(q * 0.29, y, 0.46, 0.33, 0.014, 0.008, colour); } }
export function barrel(s: Shape, x: number, z: number, k = 1, y = 0): void { s.drum(x, y, z, 0.022 * k, 0.026 * k, 0.024 * k, '#8a5c38/plank', '#8a5c38', 9); s.drum(x, y + 0.024 * k, z, 0.026 * k, 0.021 * k, 0.026 * k, '#8a5c38/plank', '#6b4630', 9); s.drum(x, y + 0.022 * k, z, 0.0275 * k, 0.0275 * k, 0.005, IRON, IRON, 9); }
export function sacks(s: Shape, x: number, z: number): void { for (const [dx, dz, y] of [[0, 0, 0], [0.05, 0.01, 0], [0.025, 0.005, 0.034]]) s.blob(x + dx, y + 0.018, z + dz, 0.026, '#c9ad7a', '#dcc596', 0.8, 0.12); }
export function jars(s: Shape, x: number, z: number, n = 3): void { for (let i = 0; i < n; i++) { const px = x + (i % 3) * 0.045, pz = z + Math.floor(i / 3) * 0.045; s.drum(px, 0, pz, 0.009, 0.02, 0.036, '#c97f52', '#c97f52', 8); s.drum(px, 0.036, pz, 0.02, 0.008, 0.016, '#c97f52', '#6b4630', 8); } }
export function logs(s: Shape, x: number, z: number, rows = 3, len = 0.22): void { for (let r = 0; r < rows; r++) for (let i = 0; i < rows + 1 - r; i++) s.limb([x - len / 2, 0.02 + r * 0.032, z + (i + r / 2) * 0.037], [x + len / 2, 0.02 + r * 0.032, z + (i + r / 2) * 0.037], 0.018, 0.018, '#96704a/plank', 7); }
/** A small fire with smoke-black stones. */
export function fire(s: Shape, x: number, y: number, z: number, k = 1): void { s.drum(x, y, z, 0.03 * k, 0.034 * k, 0.018 * k, DARK, '#5a3a28', 8); for (const [dx, dz, h] of [[0, 0, 0.055], [0.012, 0.008, 0.036], [-0.012, 0.004, 0.032]]) s.drum(x + dx * k, y + 0.014 * k, z + dz * k, 0.013 * k, 0, h * k, '#ffa83c/glow', '#ffd670', 6); }
/** Goods under a striped cloth. */
export function stall(s: Shape, x: number, z: number, colour: string, goods: string[], w = 0.22, turn = 0): void {
  s.at(x, 0, z, turn, () => {
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(p * (w / 2 - 0.008), 0, q * 0.066, 0.01, q > 0 ? 0.17 : 0.2, 0.01, OAK);
    s.box(0, 0.05, 0.01, w - 0.02, 0.012, 0.13, '#a87c50/plank'); const n = 6; for (let i = 0; i < n; i++) { const a = -w / 2 - 0.01 + (i * (w + 0.02)) / n, b = a + (w + 0.02) / n; s.solid([[a, 0.166, 0.095], [b, 0.166, 0.095], [b, 0.21, -0.085], [a, 0.21, -0.085]], [[0, 1, 2, 3]], i % 2 ? LIME : colour, false); s.solid([[a, 0.166, 0.095], [b, 0.166, 0.095], [b, 0.21, -0.085], [a, 0.21, -0.085]], [[3, 2, 1, 0]], i % 2 ? '#d8cdb4' : colour, false); }
    for (let i = 0; i < 9; i++) { const c = goods[i % goods.length]; s.blob(-w / 2 + 0.03 + (i % 5) * ((w - 0.06) / 4), 0.074, -0.02 + Math.floor(i / 5) * 0.05, 0.014, c, c, 0.9, 0); }
  });
}
/** Wheels, bed and shafts; `load` is what it carries. */
export function cart(s: Shape, x: number, z: number, turn: number, load?: string, colour = '#8a5c38'): void {
  s.at(x, 0, z, turn, () => {
    s.box(0, 0.045, 0, 0.1, 0.012, 0.17, `${colour}/plank`); for (const q of [-1, 1]) { s.box(q * 0.05, 0.055, 0, 0.008, 0.032, 0.17, `${colour}/plank`); wheel(s, q * 0.062, 0.036, 0, 0.036); s.limb([q * 0.03, 0.05, 0.08], [q * 0.026, 0.05, 0.2], 0.005, 0.004, colour, 5); }
    if (load) for (let i = 0; i < 5; i++) s.blob((i % 2 ? 0.02 : -0.02), 0.07 + (i % 3) * 0.008, -0.06 + i * 0.03, 0.028, load, load, 0.75, 0.15);
  });
}
/** Stands on edge, facing east and west. */
export function wheel(s: Shape, x: number, y: number, z: number, r: number, colour = '#6b4630', n = 12): void {
  const rim: Vec[] = Array.from({ length: n }, (_, i): Vec => [x, y + Math.sin((i / n) * 6.283) * (r - 0.004), z + Math.cos((i / n) * 6.283) * (r - 0.004)]); rim.forEach((p, i) => s.limb(p, rim[(i + 1) % n], 0.005, 0.005, colour, 4));
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 3.1416; s.limb([x, y + Math.sin(a) * r * 0.95, z + Math.cos(a) * r * 0.95], [x, y - Math.sin(a) * r * 0.95, z - Math.cos(a) * r * 0.95], 0.003, 0.003, colour, 4); } s.limb([x - 0.008, y, z], [x + 0.008, y, z], 0.008, 0.008, DARK, 6);
}
/** A board on an iron arm. */
export function sign(s: Shape, x: number, y: number, z: number, colour: string, badge = GOLD): void { s.box(x, y + 0.05, z + 0.035, 0.006, 0.006, 0.08, IRON); s.box(x, y, z + 0.045, 0.008, 0.046, 0.05, colour); for (const q of [-1, 1]) s.drum(x + q * 0.005, y + 0.012, z + 0.045, 0.012, 0.012, 0.02, badge, badge, 6); }
export function banner(s: Shape, x: number, y: number, z: number, colour: string, h = 0.12): void { s.patch('s', x, y - h / 2, z, 0.05, h, colour, 0.004); s.patch('s', x, y - h / 2, z, 0.02, h * 0.4, GOLD, 0.006); s.box(x, y, z + 0.008, 0.07, 0.007, 0.01, OAK); }
/** Battlements round a flat top. */
export function teeth(s: Shape, x: number, y: number, z: number, w: number, d: number, colour: string, h = 0.035): void { for (let q = 0; q < 4; q++) { const across = q % 2 ? d : w, deep = (q % 2 ? w : d) / 2, n = Math.max(2, Math.round(across / 0.075)); s.at(x, y, z, q, () => { for (let i = 0; i < n; i++) s.box(-across / 2 + ((i + 0.5) * across) / n, 0, deep - 0.012, (across / n) * 0.55, h, 0.026, colour); }); } }
export function flag(s: Shape, x: number, y: number, z: number, colour: string, h = 0.16): void { s.limb([x, y, z], [x, y + h, z], 0.006, 0.004, OAK, 5); s.solid([[x, y + h, z], [x + 0.1, y + h - 0.014, z + 0.02], [x + 0.095, y + h - 0.052, z + 0.02], [x, y + h - 0.06, z]], [[0, 1, 2, 3]], colour, false); s.solid([[x, y + h, z], [x + 0.1, y + h - 0.014, z + 0.02], [x + 0.095, y + h - 0.052, z + 0.02], [x, y + h - 0.06, z]], [[3, 2, 1, 0]], colour, false); }
export function tree(s: Shape, x: number, z: number, k = 1, tones = GREEN): void { s.drum(x, 0, z, 0.024 * k, 0.016 * k, 0.17 * k, '#6b4a33/plank', '#6b4a33', 6); s.clump(x, 0.3 * k, z, 0.13 * k, ...tones, 14); s.clump(x + 0.07 * k, 0.24 * k, z + 0.04 * k, 0.09 * k, ...tones, 9); s.clump(x - 0.07 * k, 0.23 * k, z - 0.02 * k, 0.09 * k, ...tones, 9); }
export function yew(s: Shape, x: number, z: number, k = 1): void { for (let i = 0; i < 4; i++) s.clump(x, (0.06 + i * 0.07) * k, z, [0.062, 0.058, 0.044, 0.026][i] * k, ...YEW, 7, 1.1); }
/** Rows of something growing in turned earth. */
export function patch(s: Shape, x: number, z: number, w: number, d: number, tones: [string, string] = GREEN): void { s.box(x, 0, z, w, 0.012, d, '#7a5a3a', '#7a5a3a/grit'); const n = Math.max(2, Math.round(w / 0.055)); for (let i = 0; i < n; i++) for (let j = 0; j < Math.max(1, Math.round(d / 0.06)); j++) s.clump(x - w / 2 + ((i + 0.5) * w) / n, 0.026, z - d / 2 + 0.03 + j * 0.06, 0.022, ...tones, 5); }
export function bench(s: Shape, x: number, z: number, turn = 0, colour = '#8a6242'): void { s.at(x, 0, z, turn, () => { s.box(0, 0.034, 0, 0.15, 0.01, 0.045, `${colour}/plank`); for (const q of [-1, 1]) s.box(q * 0.055, 0, 0, 0.012, 0.034, 0.04, DARK); s.seat(-0.036, 0.044, 0.004); s.seat(0.036, 0.044, 0.004); }); }
/** A round clock face on the south, or all four sides of a square tower. */
export function clock(s: Shape, x: number, y: number, z: number, deep: number, r: number, all = false): void { for (let q = 0; q < (all ? 4 : 1); q++) s.at(x, y, z, q, () => { const ring = (k: number, c: string, lift: number): void => { const pts: Vec[] = Array.from({ length: 14 }, (_, i): Vec => [Math.cos((i / 14) * 6.283) * k, Math.sin((i / 14) * 6.283) * k, deep + lift]); s.solid(pts, [pts.map((_, i) => i)], c, false); }; ring(r + 0.008, DARK, 0.004); ring(r, '#fff3cf/glow', 0.007); s.box(0, 0, deep + 0.011, 0.005, r * 0.75, 0.003, DARK); s.box(r * 0.25, -0.003, deep + 0.011, r * 0.55, 0.005, 0.003, DARK); }); }
