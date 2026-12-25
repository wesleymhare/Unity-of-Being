/** Which ground and which terrain mark a land tile shows (docs/TILES.md). No DOM, so the picture tool shares it. */
import { CLASSES } from '../biomes.ts';
import { LAKE, type Board } from './board-data.ts';
import { centerLngLat } from './grid.ts';

export const hash = (n: number): number => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

/** Ground texture of a listed hex. */
export function groundPattern(b: Board, s: number): string {
  const base = b.base(s), feature = b.feature(s), relief = b.relief[s];
  if (base === LAKE) return 'pat:lake';
  const k = CLASSES[b.koppen[s]]?.code ?? '';
  if (relief === 2) return base === 5 ? 'pat:snow' : base === 3 || base === 4 ? 'pat:rock' : feature === 2 ? 'pat:taiga' : 'pat:grass';
  if (feature === 1) return 'pat:woods';
  if (feature === 2) return 'pat:taiga';
  if (feature === 3) return 'pat:jungle';
  if (feature === 4) return 'pat:marsh';
  if (base === 1) return k.startsWith('A') || k === 'Cfa' || k === 'Cwa' ? 'pat:lush' : 'pat:grass';
  if (base === 2) return k.startsWith('BS') ? 'pat:steppe' : 'pat:plains';
  return ['', 'pat:grass', 'pat:plains', 'pat:desert', 'pat:tundra', 'pat:snow'][base];
}

/** Terrain mark of a land tile, or null for plain ground that gets none. */
export function artKey(b: Board, s: number, food: number): string | null {
  if (b.base(s) === LAKE) return null;
  const h = b.hexes[s], relief = b.relief[s], feature = b.feature(s), base = b.base(s);
  const plain = !relief && !feature;
  const farm = plain && (base === 1 || base === 2) && food >= 2 && hash(h * 5) < 0.55;
  if (plain && !farm && !(base === 3 || base === 4 || base === 5)) return null;
  if (plain && !farm && hash(h * 3) < 0.5) return null;
  const snow = base === 5 || b.elevation[s] > 3000 || (relief === 2 && Math.abs(centerLngLat(h)[1]) > 52) ? 1 : 0;
  return `t:${relief}:${feature}:${base}:${Math.floor(hash(h * 7) * 3)}:${snow}${farm ? ':farm' : ''}`;
}
/** Open land: nothing from afar, grass, stones and bushes close up. */
export const bareKey = (b: Board, s: number): string | null => (b.base(s) === LAKE ? null : `t:0:0:${b.base(s)}:${Math.floor(hash(b.hexes[s] * 7) * 3)}:0:bare`);
