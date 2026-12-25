/**
 * Looks for the Painted view (docs/PAINTED.md, "Looks"): a finish laid over each painted tile. Every pixel is worked out from
 * itself and its place on the map (never from its neighbours), so tiles meet without a seam. No DOM.
 */
import { hash, noise } from './noise.ts';

export const LOOKS = [
  { id: 'painted', name: 'Oil', about: 'The painting as it is' },
  { id: 'storybook', name: 'Storybook', about: 'Busier country, golden woods, farms and dotted borders' },
  { id: 'parchment', name: 'Parchment', about: 'Brown inks on old paper' },
  { id: 'gouache', name: 'Gouache', about: 'Flat, bright poster colours' },
  { id: 'autumn', name: 'Autumn', about: 'Russet woods and low sun' },
  { id: 'winter', name: 'Midwinter', about: 'Snow on the land, slate seas' },
  { id: 'night', name: 'Night', about: 'Moonlight, with the towns lit' },
  { id: 'ash', name: 'Ashen', about: 'Drained greys, for grim worlds' },
  { id: 'jade', name: 'Jade scroll', about: 'Blue-green hills on silk' },
] as const;
export type Look = typeof LOOKS[number]['id'];
export const NAMES = [{ id: 'quiet', name: 'Quiet' }, { id: 'none', name: 'None' }, { id: 'large', name: 'Large' }] as const;
export type Names = typeof NAMES[number]['id'];
/** What a Painted tile is drawn with; written into its address. */
export interface Dress { look: Look; names: Names; roads: boolean }
export const PLAIN: Dress = { look: 'painted', names: 'quiet', roads: true };
export const writeDress = (d: Dress): string => `${d.look}.${d.names}.${d.roads ? 1 : 0}`;
export function readDress(text: string): Dress {
  const [look, names, roads] = text.split('.');
  return { look: LOOKS.find((l) => l.id === look)?.id ?? PLAIN.look, names: NAMES.find((n) => n.id === names)?.id ?? PLAIN.names, roads: roads !== '0' };
}
/** Town names against the first drawing: how large, how strong, and the smallest town that has one. */
export const LETTERING: Record<Names, { size: number; strength: number; from: number }> = { quiet: { size: 0.76, strength: 0.86, from: 12000 }, none: { size: 0, strength: 0, from: Infinity }, large: { size: 1, strength: 1, from: 0 } };

type RGB = [number, number, number];
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Colours from dark to light, read at `v` (0 to 1). */
const ramp = (stops: RGB[], v: number): RGB => { const x = Math.max(0, Math.min(0.9999, v)) * (stops.length - 1), i = Math.floor(x); return blend(stops[i], stops[i + 1], x - i); };
const PAPER: RGB[] = [[46, 28, 14], [104, 70, 38], [168, 130, 82], [222, 198, 150], [246, 234, 204]];
const SILK: RGB[] = [[24, 44, 44], [40, 92, 84], [96, 146, 122], [196, 192, 150], [238, 228, 196]];
const MOON: RGB[] = [[6, 10, 24], [18, 30, 58], [38, 58, 94], [80, 106, 142], [168, 186, 206]];

/** The finished colour of one pixel. `sea` is how blue it is; (x, y) its place on the map in screen pixels. */
export function finishPixel(look: Look, r: number, g: number, b: number, x: number, y: number): RGB {
  const light = (r * 0.3 + g * 0.59 + b * 0.11) / 255, here: RGB = [r, g, b], sea = Math.max(0, Math.min(1, (b - r) / 70)), green = Math.max(0, Math.min(1, (g - Math.max(r, b)) / 34));
  switch (look) {
    case 'parchment': {
      const grain = (noise(x / 90, y / 90, 301) - 0.5) * 0.1 + (hash(x, y, 303) - 0.5) * 0.045, paper = ramp(PAPER, 0.2 + light * 0.95 - sea * 0.02 + grain);
      return blend(paper, here, 0.16);
    }
    case 'gouache': {
      const flat = (Math.round(light * 9) / 9 + 0.02) / Math.max(0.02, light), grey = light * 255, lift = (v: number): number => Math.max(0, Math.min(255, (grey + (v - grey) * 1.35) * flat));
      return [lift(r), lift(g), lift(b)];
    }
    case 'autumn': {
      const patch = noise(x / 34, y / 34, 311), leaf: RGB = patch > 0.55 ? [206, 122, 44] : patch > 0.4 ? [190, 146, 52] : [158, 84, 40];
      const warm = blend(here, [leaf[0] * (0.35 + light * 1.25), leaf[1] * (0.35 + light * 1.25), leaf[2] * (0.35 + light * 1.25)], green * 0.78 * (1 - sea));
      return [warm[0] * 1.05 + 6, warm[1] * 0.98, warm[2] * (sea > 0.3 ? 0.94 : 0.82)];
    }
    case 'winter': {
      const water = Math.max(0, Math.min(1, (sea - 0.16) / 0.3)), wet: RGB = blend([light * 150 + 24, light * 172 + 34, light * 190 + 46], here, 0.18), snow = 0.62 + light * 0.62, cover: RGB = [snow * 226, snow * 234, snow * 246];
      return blend(blend(cover, here, light < 0.28 ? 0.62 : 0.2), wet, water * (light > 0.72 ? 0.25 : 1));
    }
    case 'night': return blend(ramp(MOON, light * 0.82), here, 0.07);
    case 'ash': { const v = Math.max(0, Math.min(1, (light - 0.5) * 1.18 + 0.47)); return blend([v * 214, v * 206, v * 196], here, 0.13); }
    case 'jade': { const silk = ramp(SILK, 0.1 + light * 1.0 + (noise(x / 5, y / 60, 331) - 0.5) * 0.04); return sea > 0.4 ? blend([206 - light * 40, 200 - light * 26, 168 - light * 8], silk, 0.28) : blend(silk, here, 0.12); }
    default: return here;
  }
}
/** Lays a look over a whole tile; (left, top) is the tile's corner on the map in design pixels and `unit` canvas pixels per design pixel. */
export function finish(pixels: Uint8ClampedArray, width: number, look: Look, left: number, top: number, unit: number): void {
  if (look === 'painted') return;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const at = i >> 2, [r, g, b] = finishPixel(look, pixels[i], pixels[i + 1], pixels[i + 2], Math.round(left + (at % width) / unit), Math.round(top + Math.floor(at / width) / unit));
    pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b;
  }
}
