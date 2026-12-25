/** Towns set at the world's own cities (docs/STREET.md, "Towns from the map"). A Street town there is invented: only its name, age and climate come from the map. */
import { CLASSES } from '../biomes.ts';
import { citiesAt, type CityTiles } from '../hex/cities.ts';
import type { Site } from './catalog.ts';

export interface Place { name: string; year: number; site: Site; style: string; seed: number }
/** Street's people for a town as people on the world's map: the other way round from `cityTown`'s size, fitted to it. */
export const worldPeople = (residents: number): number => Math.round(Math.max(residents, Math.min(2e7, 9000 * (Math.max(1, residents) / 1776) ** 4.1)));
export const styleAt = (year: number): string => (year < 500 ? 'ancient' : year < 1500 ? 'medieval' : year < 1800 ? 'early' : year < 1920 ? 'industrial' : '');
/** The land a town gets under a Köppen class. */
export function siteFor(code: string | undefined): Site {
  if (!code) return 'temperate';
  if (code[0] === 'A') return 'tropical';
  if (code.startsWith('BW')) return 'desert';
  if (code.startsWith('BS') || code.startsWith('Cs')) return 'mediterranean';
  if (code[0] === 'E' || /^D.[cd]$/.test(code)) return 'northern';
  return code[0] === 'D' ? 'autumn' : 'temperate';
}
let cities: CityTiles | null = null, climate: Uint8Array | null = null;
const base = (): string => `${import.meta.env?.BASE_URL ?? '/'}data/`;
async function get(path: string): Promise<Response> { const r = await fetch(base() + path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r; }
/** Present-day climate, one class to a twelfth of a degree (src/biomes.ts reads the same file). */
export function classes(buffer: ArrayBuffer): Uint8Array {
  const v = new DataView(buffer), out = new Uint8Array(v.getUint16(0, true) * v.getUint16(2, true));
  for (let i = 4, at = 0; i + 3 <= buffer.byteLength && at < out.length; i += 3) { const run = v.getUint16(i + 1, true); out.fill(v.getUint8(i), at, at + run); at += run; }
  return out;
}
/** The great cities first, then the rest by name. */
export async function placesAt(year: number): Promise<{ name: string; lng: number; lat: number; great: boolean; h: number }[]> {
  const all: CityTiles = cities ?? await get('hex/city-tiles.json').then((r) => r.json()); cities = all;
  return citiesAt(all, year).sort((a, b) => Number(b.great) - Number(a.great) || a.name.localeCompare(b.name));
}
export async function placeOf(city: { name: string; lng: number; lat: number }, year: number): Promise<Place> {
  const land: Uint8Array = climate ?? classes(await get('koppen.bin').then((r) => r.arrayBuffer())); climate = land;
  let klass = 0; const col = Math.floor((city.lng + 180) * 12), row = Math.floor((90 - city.lat) * 12);
  // A port can stand on a sea cell: look a little way round it.
  for (let far = 0; far < 6 && !klass; far++) for (let dy = -far; dy <= far && !klass; dy++) for (let dx = -far; dx <= far && !klass; dx++) klass = land[Math.max(0, Math.min(2159, row + dy)) * 4320 + ((col + dx + 4320) % 4320)];
  let seed = 7; for (const c of city.name) seed = (seed * 31 + c.codePointAt(0)!) % 9973;
  return { name: city.name, year, site: siteFor(CLASSES[klass]?.code), style: styleAt(year), seed: 1 + seed };
}
