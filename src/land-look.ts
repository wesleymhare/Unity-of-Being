/**
 * Biomes mode's way of showing weather and land at once (docs/BIOMES.md, "Land and weather, apart"): the ground is coloured by
 * what grows there, and the weather sits on it as a small seal. A seal is the Köppen class drawn out: nothing in it is measured
 * or added. Upper half is summer, lower half winter; the colour is warmth and the drops round that half are its rain.
 */
import { CLASSES } from './biomes.ts';

export interface Cover { id: string; name: string; colour: string }
export const COVERS: Cover[] = [
  { id: 'rain', name: 'Rainforest', colour: '#2c6b3a' }, { id: 'savanna', name: 'Savanna and dry woodland', colour: '#a9a14c' },
  { id: 'warm', name: 'Warm wet forest', colour: '#4c8a45' }, { id: 'leaf', name: 'Broadleaf and mixed forest', colour: '#6f9a52' },
  { id: 'scrub', name: 'Summer-dry woods and scrub', colour: '#9a9a58' }, { id: 'needle', name: 'Conifer forest', colour: '#47705a' },
  { id: 'grass', name: 'Steppe and dry grass', colour: '#c3b673' }, { id: 'desert', name: 'Desert', colour: '#dcc496' },
  { id: 'cold', name: 'Cold desert', colour: '#c4b7a0' }, { id: 'tundra', name: 'Tundra', colour: '#a4a893' }, { id: 'ice', name: 'Ice', colour: '#eef2f4' },
];
/** What usually grows under a Köppen class. */
export function coverOf(code: string): Cover {
  const id = code === 'Af' || code === 'Am' ? 'rain' : code === 'As' || code === 'Aw' ? 'savanna' : code.startsWith('BS') ? 'grass' : code === 'BWh' ? 'desert' : code === 'BWk' ? 'cold'
    : code.startsWith('Cs') ? 'scrub' : code === 'Cfa' || code === 'Cwa' ? 'warm' : code[0] === 'C' || code === 'Dfa' || code === 'Dfb' || code === 'Dwa' || code === 'Dwb' || code === 'Dsa' || code === 'Dsb' ? 'leaf' : code[0] === 'D' ? 'needle' : code === 'ET' ? 'tundra' : 'ice';
  return COVERS.find((c) => c.id === id)!;
}

export type Warmth = 'hot' | 'warm' | 'cool' | 'cold' | 'bitter';
export const WARMTH: Record<Warmth, { colour: string; name: string }> = { hot: { colour: '#d9552f', name: 'hot' }, warm: { colour: '#eda544', name: 'warm' }, cool: { colour: '#e9e0b0', name: 'mild' }, cold: { colour: '#8db9d6', name: 'cold' }, bitter: { colour: '#4a63a8', name: 'bitter' } };
export interface Seal { summer: Warmth; winter: Warmth; /** Rain in each half: 0 none, 1 little, 2 plenty. */ wet: [summer: number, winter: number] }
/** Reads a Köppen class into the two halves of its seal. */
export function sealOf(code: string): Seal {
  const [group, second, third] = code;
  if (code === 'EF') return { summer: 'bitter', winter: 'bitter', wet: [0, 0] };
  if (code === 'ET') return { summer: 'cold', winter: 'bitter', wet: [1, 1] };
  if (group === 'A') return { summer: 'hot', winter: 'hot', wet: second === 'f' ? [2, 2] : second === 'm' ? [2, 1] : second === 's' ? [0, 2] : [2, 0] };
  if (group === 'B') return { summer: 'hot', winter: third === 'h' ? 'cool' : 'cold', wet: second === 'W' ? [0, 0] : [1, 1] };
  return { summer: third === 'a' ? 'hot' : third === 'b' ? 'warm' : 'cool', winter: third === 'd' ? 'bitter' : group === 'C' ? 'cool' : 'cold', wet: second === 's' ? [0, 2] : second === 'w' ? [2, 0] : [2, 2] };
}
const RAIN = ['dry', 'a little rain', 'rain'];
export const sealText = (code: string): string => { const s = sealOf(code); return `${WARMTH[s.summer].name[0].toUpperCase()}${WARMTH[s.summer].name.slice(1)} summers, ${RAIN[s.wet[0]]}; ${WARMTH[s.winter].name} winters, ${code === 'EF' ? 'snow' : RAIN[s.wet[1]]}`; };

type Pen = Pick<CanvasRenderingContext2D, 'beginPath' | 'arc' | 'closePath' | 'fill' | 'stroke' | 'moveTo' | 'lineTo' | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'ellipse' | 'save' | 'restore' | 'translate' | 'rotate'>;
/** Draws a seal about (x, y); `r` is the radius of its drops. */
export function drawSeal(g: Pen, code: string, x: number, y: number, r: number): void {
  const s = sealOf(code), inner = r * 0.62;
  g.beginPath(); g.arc(x, y, r * 1.2, 0, Math.PI * 2); g.fillStyle = 'rgba(24,28,26,.5)'; g.fill();
  for (const half of [0, 1]) {
    g.beginPath(); g.arc(x, y, inner, half ? 0 : Math.PI, half ? Math.PI : Math.PI * 2); g.closePath(); g.fillStyle = WARMTH[half ? s.winter : s.summer].colour; g.fill();
    const drops = [0, 2, 5][s.wet[half]], from = half ? 0 : Math.PI;
    for (let i = 0; i < drops; i++) {
      const a = from + (Math.PI * (i + 0.5)) / drops;
      g.save(); g.translate(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); g.rotate(a);
      g.beginPath(); g.ellipse(0, 0, r * 0.17, r * 0.105, 0, 0, Math.PI * 2); g.fillStyle = '#9fdcf5'; g.fill(); g.restore();
    }
  }
  g.beginPath(); g.moveTo(x - inner, y); g.lineTo(x + inner, y); g.strokeStyle = 'rgba(20,20,18,.55)'; g.lineWidth = r * 0.05; g.stroke();
  g.beginPath(); g.arc(x, y, inner, 0, Math.PI * 2); g.strokeStyle = 'rgba(20,20,18,.7)'; g.lineWidth = r * 0.07; g.stroke();
}
/** Codes that have a seal, by class number. */
export const seals = (): (readonly [number, string])[] => CLASSES.map((c, i) => [i, c?.code] as const).filter((x): x is readonly [number, string] => !!x[1]);
