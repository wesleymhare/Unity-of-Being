/**
 * How far a city spreads over the tiles round it, and which district each of those tiles holds (docs/TILES.md, "Districts and
 * sprawl"). A picture drawn by game rules from people, sea, age and influence: it says nothing about real quarters, gives no
 * yields and never appears in Learn. No DOM.
 */
import type { Board } from './board-data.ts';
import { centerLngLat, hexDistance, neighbours } from './grid.ts';

const hash = (n: number): number => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
export const AGES = ['ancient', 'classical', 'medieval', 'early modern', 'industrial', 'modern', 'today'] as const;
export const ageOf = (year: number): number => (year < -500 ? 0 : year < 600 ? 1 : year < 1450 ? 2 : year < 1800 ? 3 : year < 1930 ? 4 : year < 1990 ? 5 : 6);
/** Ways of building, coarse on purpose: towns of a broad region share one (docs/TILES.md). */
export type Manner = 'west' | 'dry' | 'india' | 'east' | 'africa' | 'america';
export function mannerAt(lng: number, lat: number, year: number): Manner {
  if (lng < -30) return year < 1550 && lat < 50 ? 'america' : 'west';
  if (lng > 110 && lat < -10) return year < 1800 ? 'africa' : 'west';
  if (lng > 95) return lat > 50 && year > 1700 ? 'west' : 'east';
  if (lng > 66 && lat < 34) return 'india';
  if (lat < 13 || (lat < 17 && lng < 30)) return year < 1900 ? 'africa' : 'west';
  if (lng > 44 && lat < 47 && lat > 12) return 'dry';
  if (lat < 36.2 && !(lng > 22 && lng < 27.5 && lat > 34.5)) return 'dry';
  return lng > 27.5 && lat < 41.5 && year >= 1450 ? 'dry' : 'west';
}

/** A town's size for its picture, 0 to 4, against the towns of its own age: 100,000 people was a great city in 1200 and is a small one now. */
export function cityTierOf(pop: number, age: number): number { const p = pop * [7, 4, 5, 4, 2, 1, 1][age]; return p < 60e3 ? 0 : p < 200e3 ? 1 : p < 700e3 ? 2 : p < 3e6 ? 3 : 4; }
/** How many tiles beyond its own a city covers: by people, less before trams and cars, one more for a city whose influence is strong. */
export function sprawlTiles(pop: number, age: number, influence: number): number {
  const by = pop < 60e3 ? 0 : pop < 200e3 ? 1 : pop < 500e3 ? 2 : pop < 1.5e6 ? 3 : pop < 4e6 ? 5 : pop < 10e6 ? 7 : pop < 20e6 ? 10 : 13;
  return Math.round(by * [0.5, 0.6, 0.6, 0.7, 0.85, 1, 1.1][age]) + (pop >= 60e3 && influence >= 0.75 ? 1 : 0);
}
/** Townspeople on a tile whose city has no recorded figure: a small share of the tile's people, larger in later ages (for the picture only). */
export const guessedTown = (people: number, age: number): number => people * [0.04, 0.07, 0.07, 0.1, 0.22, 0.4, 0.5][age];

export type QuarterKind = 'harbour' | 'market' | 'holy' | 'campus' | 'industry' | 'camp' | 'theatre' | 'homes' | 'farms';
export interface Quarter { h: number; kind: QuarterKind; /** 2 packed streets, 1 suburbs, 0 the last houses */ thick: number; /** Side the sea is on, for a harbour. */ dir: number }
const NAMES: Record<QuarterKind, [early: string, late: string, why: string]> = {
  harbour: ['Harbour', 'Port', 'The city reaches the sea or a lake here'],
  market: ['Market quarter', 'Business district', 'Every large city has one'],
  holy: ['Temple quarter', 'Holy quarter', 'Great cities and capitals build theirs early'],
  campus: ['Scholars\' quarter', 'University', 'Large and leading cities'],
  industry: ['Workshops', 'Industrial zone', 'Before other quarters once there are factories'],
  camp: ['Garrison', 'Barracks', 'Capitals, and walled cities before 1800'],
  theatre: ['Theatre quarter', 'Arts district', 'Leading cities'],
  homes: ['Streets and houses', 'Suburbs', 'The city has outgrown its own tile'],
  farms: ['City farms', 'City farms', 'Good land at the edge of the city'],
};
export const quarterName = (kind: QuarterKind, age: number): string => NAMES[kind][age >= 4 ? 1 : 0];
export const quarterWhy = (kind: QuarterKind): string => NAMES[kind][2];

/** The order a city builds its quarters in. A leading city is a capital or one of its era's great cities. */
function order(age: number, leading: boolean, port: boolean): QuarterKind[] {
  const list: QuarterKind[] = age >= 4 ? ['industry', 'market', 'homes', 'campus', 'homes', 'theatre', 'homes', 'camp', 'homes', 'holy', 'homes', 'homes', 'industry', 'homes']
    : leading ? ['holy', 'market', 'theatre', 'camp', 'homes', 'campus', 'homes', 'homes', 'homes']
      : ['market', 'homes', 'holy', 'camp', 'homes', 'campus', 'homes', 'homes', 'homes'];
  return port ? ['harbour', ...list] : list;
}

export interface Growing { h: number; pop: number; leading: boolean }
/**
 * The tiles a city spreads over and what stands on each. Next-door tiles first, then the ring beyond; easy ground and the
 * city's own country before others; never mountains, ice, another city or its districts.
 */
export function quartersOf(b: Board, city: Growing, age: number, food: ArrayLike<number>, taken: (h: number) => boolean, mine: (s: number) => boolean): Quarter[] {
  let count = sprawlTiles(city.pop, age, 0);
  if (city.leading) count += city.pop >= 200e3 ? 2 : 1;
  if (!count) return [];
  const ring1: number[] = [], ring2 = new Set<number>();
  neighbours(city.h, (j) => ring1.push(j));
  for (const j of ring1) neighbours(j, (k) => { if (hexDistance(k, city.h) === 2) ring2.add(k); });
  const good = (j: number): boolean => { const s = b.slot[j]; return s >= 0 && b.isLand(s) && b.relief[s] < 2 && b.base(s) !== 5 && !taken(j); };
  const score = (j: number): number => { const s = b.slot[j]; return (b.relief[s] ? 1.2 : 0) - (b.river(s) || b.coastal[s] ? 0.5 : 0) + (mine(s) ? 0 : 1.5) + (b.feature(s) >= 3 ? 0.5 : 0) + hash(j * 17) * 0.4; };
  const near = ring1.filter(good).sort((x, y) => score(x) - score(y)), far = [...ring2].filter((j) => good(j) && mine(b.slot[j])).sort((x, y) => score(x) - score(y));
  const free = [...near, ...far].slice(0, count), out: Quarter[] = [];
  const seaSide = (j: number): number => { let d = -1, k = 0; neighbours(j, (n) => { const t = b.slot[n]; if (d < 0 && (t < 0 || !b.isLand(t))) d = k; k++; }); return d; };
  const port = free.some((j) => near.includes(j) && b.coastal[b.slot[j]] && seaSide(j) >= 0);
  for (const kind of order(age, city.leading, port)) {
    if (!free.length) break;
    let at = 0;
    if (kind === 'harbour') at = free.findIndex((j) => near.includes(j) && b.coastal[b.slot[j]] && seaSide(j) >= 0);
    else if (kind === 'industry' && free.length > 1) at = 1; // keeps the best ground for the market
    if (at < 0) continue;
    const [h] = free.splice(at, 1), inner = near.includes(h);
    out.push({ h, kind, thick: inner ? (count > 4 ? 2 : 1) : count > 8 ? 1 : 0, dir: Math.max(0, seaSide(h)) });
  }
  // The edge of the city: fields on the best free land.
  if (count >= 2) {
    const used = new Set(out.map((q) => q.h));
    const fields = [...ring1, ...ring2].filter((j) => good(j) && !used.has(j) && mine(b.slot[j]) && food[b.slot[j]] >= 2 && b.feature(b.slot[j]) === 0 && !b.relief[b.slot[j]]).sort((x, y) => score(x) - score(y)).slice(0, Math.min(3, Math.ceil(count / 3)));
    for (const h of fields) out.push({ h, kind: 'farms', thick: 0, dir: 0 });
  }
  return out;
}

export const cityKey = (h: number, pop: number, year: number): string => { const [lng, lat] = centerLngLat(h); return `city:${cityTierOf(pop, ageOf(year))}:${ageOf(year)}:${mannerAt(lng, lat, year)}:${h % 2}`; };
export const quarterKey = (q: Quarter, year: number): string => { const [lng, lat] = centerLngLat(q.h); return `q:${q.kind}:${ageOf(year)}:${mannerAt(lng, lat, year)}:${q.kind === 'homes' || q.kind === 'farms' ? q.h % 3 : 0}:${q.kind === 'harbour' ? q.dir : 0}:${q.thick}`; };

/** Roads: from each district to the city or to a nearer district, and between towns of one holder up to four tiles apart. */
export function roadsOf(b: Board, towns: { h: number; quarters: Quarter[] }[], holder: (s: number) => number, between: boolean): number[][] {
  const lines: number[][] = [];
  for (const { h, quarters } of towns) {
    const inner = quarters.filter((q) => hexDistance(q.h, h) === 1).map((q) => q.h);
    for (const q of quarters) lines.push([q.h, hexDistance(q.h, h) === 1 ? h : inner.find((j) => hexDistance(j, q.h) === 1) ?? h]);
  }
  if (!between) return lines;
  const at = new Set(towns.map((t) => t.h)), done = new Set<string>();
  const open = (j: number): boolean => { const s = b.slot[j]; return s >= 0 && b.isLand(s) && b.relief[s] < 2; };
  for (const { h } of towns) {
    const from = new Map<number, number>([[h, -1]]); let edge = [h], links = 0;
    for (let step = 1; step <= 4 && links < 2; step++) {
      const next: number[] = [];
      for (const j of edge) neighbours(j, (k) => {
        if (from.has(k) || !open(k) || holder(b.slot[k]) !== holder(b.slot[h])) return;
        from.set(k, j);
        if (!at.has(k)) { next.push(k); return; }
        links++;
        const id = h < k ? `${h}-${k}` : `${k}-${h}`;
        if (done.has(id)) return;
        done.add(id);
        const line = [k]; for (let p = from.get(k)!; p >= 0; p = from.get(p)!) line.push(p);
        lines.push(line);
      });
      edge = next;
    }
  }
  return lines;
}
