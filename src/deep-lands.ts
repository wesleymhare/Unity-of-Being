/**
 * What stood on the land in deep time, as pairs like today's: a climate class and a land of its own ("Af – European coal swamp
 * forests"). GUESSES: the climate is read off the latitude the piece had in the sketch (src/deep-time.ts), and the plants are the
 * ones that fossils give for that age and part of the world, in broad strokes. No DOM here.
 */
import { CLASSES, pairColour } from './biomes.ts';

export type Belt = 'wet' | 'dry' | 'mild' | 'cool' | 'cold';
const code = (c: string): number => CLASSES.findIndex((k) => k?.code === c);
const [AF, AW, BWH, BSH, CSA, CFA, CFB, DFB, DFC, ET, EF] = ['Af', 'Aw', 'BWh', 'BSh', 'Csa', 'Cfa', 'Cfb', 'Dfb', 'Dfc', 'ET', 'EF'].map(code);
export const ICE = EF;
/** The class by distance from the equator, `ice` being where lasting ice begins; `inner` (0 to 1) is how deep inside one great land. */
export function climateOf(belt: number, ice: number, inner: number): number {
  // Without ice at the poles the warm belts reach further.
  const wide = ice > 88 ? 1.18 : 1, b = belt / wide;
  if (b < 12) return inner > 0.6 ? AW : AF;
  if (b < 19) return inner > 0.6 ? BSH : AW;
  if (b < 31 || (inner > 0.7 && b < 44)) return BWH;
  if (b < 35) return BSH;
  if (b < 39) return CSA;
  if (b < 46) return CFA;
  if (b < 56) return inner > 0.5 ? DFB : CFB;
  if (b < 62) return DFB;
  return b < 71 || ice > 88 ? DFC : ET;
}
export const beltOf = (cls: number): Belt => (cls === AF || cls === AW ? 'wet' : cls === BWH || cls === BSH ? 'dry' : cls === CSA || cls === CFA || cls === CFB ? 'mild' : cls === DFB || cls === DFC ? 'cool' : 'cold');

const NAMES = ['African', 'South American', 'North American', 'Greenland', 'European', 'Siberian', 'Chinese', 'Indian', 'Malagasy', 'Australian', 'Antarctic'];
const SOUTH = new Set([0, 1, 7, 8, 9, 10]);
interface Flora { from: number; land: Record<Belt, string>; /** The southern lands (Gondwana), where they differed. */ south?: Partial<Record<Belt, string>>; china?: Partial<Record<Belt, string>> }
const FLORAS: Flora[] = [
  { from: 485, land: { wet: 'moss mats', dry: 'bare rock', mild: 'moss mats', cool: 'microbe crusts', cold: 'bare rock' } },
  { from: 419, land: { wet: 'club moss marshes', dry: 'bare ground', mild: 'first forests', cool: 'low early plants', cold: 'bare rock' } },
  { from: 359, land: { wet: 'coal swamp forests', dry: 'dry fern scrub', mild: 'seed fern woods', cool: 'cordaite forests', cold: 'tundra of low plants' } },
  { from: 299, land: { wet: 'conifer and fern woods', dry: 'deserts', mild: 'conifer woods', cool: 'cordaite forests', cold: 'tundra of low plants' }, south: { mild: 'Glossopteris forests', cool: 'Glossopteris forests' }, china: { wet: 'giant fern rain forests', mild: 'giant fern forests' } },
  { from: 252, land: { wet: 'fern lands', dry: 'deserts', mild: 'conifer and cycad woods', cool: 'conifer and ginkgo forests', cold: 'conifer woods' }, south: { mild: 'Dicroidium woods', cool: 'Dicroidium woods' } },
  { from: 201, land: { wet: 'tree fern and conifer forests', dry: 'cycad scrub', mild: 'conifer and cycad forests', cool: 'ginkgo and conifer forests', cold: 'conifer woods' } },
  { from: 145, land: { wet: 'early flowering forests', dry: 'dry conifer scrub', mild: 'conifer and flowering woods', cool: 'redwood and ginkgo forests', cold: 'polar conifer woods' }, south: { cool: 'podocarp and southern beech forests', cold: 'polar podocarp woods' } },
  { from: 66, land: { wet: 'first modern rain forests', dry: 'thorn woods', mild: 'laurel and palm forests', cool: 'dawn redwood and leaf forests', cold: 'polar woods' }, south: { cool: 'southern beech forests', cold: 'polar beech woods' } },
  { from: 34, land: { wet: 'rain forests and woodland', dry: 'dry scrub', mild: 'mixed leaf forests', cool: 'conifer and birch forests', cold: 'cold scrub' }, south: { cool: 'southern beech scrub' } },
  { from: 12, land: { wet: 'rain forests and savanna', dry: 'grass and dry scrub', mild: 'leaf forests', cool: 'conifer forests', cold: 'tundra' } },
];
export const floraOf = (age: number): Flora | null => FLORAS.filter((f) => f.from >= age).pop() ?? null;
/** A pair as one number: the piece (1 up), then the class. */
export const pairOf = (piece: number, cls: number): number => piece * 32 + cls;
export function landName(age: number, pair: number): string {
  const piece = (pair >> 5) - 1, cls = pair & 31, f = floraOf(age);
  if (cls === EF) return `${NAMES[piece]} ice`;
  if (!f) return `${NAMES[piece]} bare rock`;
  const belt = beltOf(cls);
  return `${NAMES[piece]} ${(piece === 6 ? f.china?.[belt] : SOUTH.has(piece) ? f.south?.[belt] : undefined) ?? f.land[belt]}`;
}
export const fullName = (age: number, pair: number): string => `${CLASSES[pair & 31]!.code} – ${landName(age, pair)}`;
export const landColour = (pair: number): [number, number, number] => pairColour(pair & 31, (pair >> 5) * 7 + 3, 0.5);

export interface Place { n: string; s: number; e: number; lx: number; ly: number; cw: number; ch: number; sz: number; k: number; /** As in EcoPatch: the class, and no ecoregion of today. */ cls: number; eco: number }
/** A label for every stretch of one pair on a square Mercator grid. */
export function landPlaces(age: number, cells: Uint16Array, size: number): Place[] {
  const seen = new Uint8Array(cells.length), out: Place[] = [], deg = 360 / size, lat = (y: number): number => (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / size))) * 180) / Math.PI;
  for (let start = 0; start < cells.length; start++) {
    const key = cells[start];
    if (!key || seen[start]) continue;
    const all = [start]; seen[start] = 1;
    let sum = 0;
    for (let i = 0; i < all.length; i++) {
      const p = all[i], x = p % size; sum += (p - x) / size;
      for (const q of [x ? p - 1 : -1, x < size - 1 ? p + 1 : -1, p - size, p + size]) if (q >= 0 && q < cells.length && !seen[q] && cells[q] === key) { seen[q] = 1; all.push(q); }
    }
    if (all.length < 14) continue;
    const middle = sum / all.length, rows = new Map<number, number[]>();
    for (const p of all) { const y = Math.floor(p / size); let row = rows.get(y); if (!row) rows.set(y, row = []); row.push(p % size); }
    let best = { score: -Infinity, x: 0, y: 0, wide: 1 };
    for (const [y, xs] of rows) { xs.sort((a, b) => a - b); for (let i = 0, from = 0; i < xs.length; i++) if (i === xs.length - 1 || xs[i + 1] !== xs[i] + 1) { const wide = i - from + 1, score = wide - 1.5 * Math.abs(y - middle); if (score > best.score) best = { score, x: xs[from] + (wide - 1) / 2, y, wide }; from = i + 1; } }
    out.push({ n: fullName(age, key), s: -9999, e: 9999, lx: (best.x + 0.5) * deg - 180, ly: lat(best.y), cw: best.wide * deg, ch: Math.max(1, Math.min(rows.size, 12)) * deg, sz: Math.sqrt(all.length) * deg, k: out.length, cls: key & 31, eco: 0 });
  }
  return out;
}
