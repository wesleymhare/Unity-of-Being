/**
 * What the land looked like before today's plants (docs/BIOMES.md, "The ground, pair by pair"): the same painter, with looks chosen by
 * age and by belt of climate. Dates are millions of years ago; the sources are listed in docs/BIOMES.md. No DOM here.
 */
import { mix } from '../painted/noise.ts';
import { LOOKS, tuned, type Look, type LookId } from './looks.ts';

export type Belt = 'wet' | 'seasonal' | 'dry' | 'mild' | 'cool' | 'polar';
export const BELTS: Belt[] = ['wet', 'seasonal', 'dry', 'mild', 'cool', 'polar'];
/** How warm the world was, as degrees of latitude its belts reach further from the equator than now. */
export const warmth = (age: number): number => age > 252 && age < 360 ? -4 : age > 145 && age <= 252 ? 8 : age > 34 && age <= 145 ? 11 : age > 5 && age <= 34 ? 4 : 0;
export function beltAt(latitude: number, age: number): Belt {
  const w = warmth(age), l = Math.abs(latitude);
  return l < 11 + w * 0.2 ? 'wet' : l < 19 + w * 0.3 ? 'seasonal' : l < 33 + w * 0.2 ? 'dry' : l < 46 + w * 0.7 ? 'mild' : l < 62 + w * 1.5 ? 'cool' : 'polar';
}
const C = { wet: 'Af', seasonal: 'Aw', dry: 'BWh', mild: 'Cfb', cool: 'Dfc', polar: 'ET' } as const;
function idAt(age: number, belt: Belt, south: boolean): LookId {
  const damp = belt === 'wet' || belt === 'mild' || belt === 'seasonal';
  if (age > 4400) return 'magma';
  if (age > 4000) return 'firstCrust';
  if (age > 2400) return 'greyLand';
  if (age > 850) return 'redLand';
  if (age > 470) return 'crustLand';
  if (age > 393) return damp ? 'liverwort' : 'crustLand';
  if (age > 359) return belt === 'dry' ? 'redBed' : belt === 'polar' ? 'crustLand' : damp ? 'firstForest' : 'liverwort';
  if (age > 299) return belt === 'wet' ? 'coalSwamp' : belt === 'dry' ? 'redBed' : belt === 'polar' ? 'highArctic' : south && belt !== 'seasonal' ? 'seedFern' : 'firstForest';
  if (age > 201) return belt === 'dry' || (belt === 'seasonal' && age < 280) ? 'redBed' : belt === 'wet' ? 'oldConifer' : south ? 'seedFern' : belt === 'mild' ? 'oldConifer' : 'polarWood';
  if (age > 100) return belt === 'dry' ? 'redBed' : belt === 'seasonal' ? 'fernPrairie' : belt === 'polar' ? 'polarWood' : 'jurassicWood';
  if (age > 66) return belt === 'dry' ? 'hamada' : belt === 'seasonal' ? 'dryForest' : belt === 'wet' ? 'rainforest' : belt === 'mild' ? 'hardwood' : 'polarWood';
  if (age > 34) return belt === 'dry' ? 'dryForest' : belt === 'polar' ? 'polarWood' : belt === 'cool' ? 'mixed' : belt === 'mild' ? 'laurel' : 'rainforest';
  if (age > 8) return belt === 'dry' ? 'thorn' : belt === 'seasonal' ? 'dryForest' : belt === 'wet' ? 'rainforest' : belt === 'mild' ? 'hardwood' : belt === 'cool' ? 'mixed' : 'taiga';
  return belt === 'dry' ? 'hamada' : belt === 'seasonal' ? 'acacia' : belt === 'wet' ? 'rainforest' : belt === 'mild' ? 'mixed' : belt === 'cool' ? 'taiga' : 'tundra';
}
/** Rows for every belt, north then south: `BELTS.length * 2` looks. */
export function agedLooks(age: number): Look[] {
  return [false, true].flatMap((south) => BELTS.map((belt, i) => {
    const look = tuned(LOOKS[idAt(age, belt, south)], age > 470 ? 'BWk' : C[belt], i + (south ? 40 : 0));
    // Rust comes and goes slowly, so the bare ground slides from grey to red instead of jumping.
    if (age > 1900 && age < 2600) { const t = (2600 - age) / 700; return { ...look, soil: mix(LOOKS.greyLand.soil, LOOKS.redLand.soil, t) }; }
    return look;
  }));
}
export const agedWords = (age: number, latitude: number): string => LOOKS[idAt(age, beltAt(latitude, age), latitude < 0)].words;
