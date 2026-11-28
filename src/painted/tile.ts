/**
 * Which part of the painted world one map tile covers. A tile is 512 screen pixels; zoomed far out it is
 * painted larger and shrunk, so that continents are not buried under a few giant mountains.
 */
import type { View } from './render.ts';

/** Design pixels per screen pixel at a tile zoom. Above 1 the stamps are drawn small and fine. */
export const stretch = (z: number): number => (z <= 1 ? 2.5 : z === 2 ? 2.2 : z === 3 ? 1.9 : z === 4 ? 1.65 : 1.45);
/** Towns, roads and their names shrink less than the scenery, so that names stay readable. */
export const townScale = (z: number): number => stretch(z) * (z <= 2 ? 0.55 : z === 3 ? 0.63 : z === 4 ? 0.72 : 0.8);
/** Zoomed far out, the town pictures shrink further than their names, so they do not bury the continents. */
export const townIcon = (z: number): number => (z <= 2 ? 0.65 : z === 3 ? 0.76 : z === 4 ? 0.88 : 1);

export function tileView(z: number, x: number, y: number, density: number): View {
  const s = stretch(z), size = 512 * s;
  return { world: size * 2 ** z, left: x * size, top: y * size, width: size, height: size, unit: density / s };
}
