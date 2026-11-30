/** A display subset only: retain the complete source list and its population observations. */
import { cityPopulation, type Board, type City, type PolityRecord } from './board-data.ts';
import { hexAt, neighbours } from './grid.ts';

export const CITY_EXCLUSION_STEPS = 4;

/** Place a marker on land held by the polity containing its actual source point. This resolves
 * centre-sampled border/coast errors without changing borders, terrain or city population records.
 * Conquest ownership is applied later by the caller when colouring the historical marker. */
export function placedCities(b: Board, year: number, records: PolityRecord[]): City[] {
  const owners = b.ownersAt(year, records);
  return b.meta.cities.flatMap((city) => {
    if (!cityPopulation(city, year)) return [];
    let pointOwner = -1;
    for (const k of city.polities ?? []) {
      const p = records[k];
      if (p && !p.g && p.s <= year && p.e >= year) pointOwner = k;
    }
    // No metadata means no ownership assertion; generated metadata is required for new builds.
    if (!city.polities) return [];
    const qid = pointOwner >= 0 ? records[pointOwner].q : undefined;
    const matches = (h: number): boolean => {
      const s = b.slot[h], o = s >= 0 ? owners[s] : -2;
      return s >= 0 && b.isLand(s) && (pointOwner < 0 ? o === -1 : o === pointOwner || !!qid && records[o]?.q === qid);
    };
    if (matches(city.h)) return [city];
    const origin = hexAt(city.lng, city.lat);
    let h = matches(origin) ? origin : -1;
    if (origin >= 0) neighbours(origin, (j) => { if (h < 0 && matches(j)) h = j; });
    return h >= 0 ? [{ ...city, h }] : [];
  });
}

/** Largest active cities first; deterministic ties. Four hex steps around each winner stay empty,
 * including across seas and the date line. Re-evaluate whenever the displayed year changes. */
export function spacedCities(cities: City[], year: number, eligible: (c: City) => boolean = () => true): City[] {
  const ranked = cities.flatMap((city) => {
    const pop = cityPopulation(city, year);
    return pop && eligible(city) ? [{ city, pop: pop.value }] : [];
  }).sort((a, b) => b.pop - a.pop || (a.city.n < b.city.n ? -1 : a.city.n > b.city.n ? 1 : a.city.h - b.city.h));
  const blocked = new Set<number>(), selected: City[] = [];
  for (const { city } of ranked) {
    if (blocked.has(city.h)) continue;
    selected.push(city);
    const seen = new Set([city.h]);
    let edge = [city.h];
    for (let step = 0; step < CITY_EXCLUSION_STEPS; step++) {
      const next: number[] = [];
      for (const h of edge) neighbours(h, (j) => { if (!seen.has(j)) { seen.add(j); next.push(j); } });
      edge = next;
    }
    for (const h of seen) blocked.add(h);
  }
  return selected;
}
