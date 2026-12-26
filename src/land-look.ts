/**
 * The weather of a Köppen class in words, summer and winter (docs/BIOMES.md). Nothing in it is measured or added: it is the class
 * itself, spelled out.
 */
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
