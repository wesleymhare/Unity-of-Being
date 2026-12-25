/**
 * What the world knows about one place in one year, gathered from every mode (docs/STREET.md, "A city Street has no map of").
 * Street shows it before a town is laid out. The land, the holder and recorded city figures are the sources'; tile yields, districts and
 * troops are Tile mode's own estimates, and are labelled so.
 */
import { CLASSES } from './biomes.ts';
import { depositsAt, DEPOSITS, layDeposits } from './hex/deposits.ts';
import { BASE, cityPopulation, FEATURE, type PolityRecord } from './hex/board-data.ts';
import { hexAt } from './hex/grid.ts';
import { loadNations } from './hex/nations.ts';
import { ageOf, guessedTown, quarterName, quartersOf, type QuarterKind } from './hex/sprawl.ts';
import type { Branch } from './edit.ts';
import type { Visit } from './street/link.ts';

export interface Brief {
  /** People in the city itself, and whether a source gives the figure. */
  people: number; recorded: boolean;
  /** Whether a city stands here in this year at all. */
  city: boolean;
  h: number;
  holder: { name: string; colour: string; people: number; troops: number; tech: string; tier: string } | null;
  land: { terrain: string; climate: string; region: string; water: string; elevation: number };
  tile: { people: number; food: number; production: number; luxuries: number; wealth: number; influence: number };
  districts: { kind: QuarterKind; name: string }[];
  /** On its own tile and its districts' tiles. */
  resources: { name: string; colour: string }[];
}
let regions: Promise<{ eco: [string, number, number][] }> | null = null;

export async function worldBrief(base: string, at: Visit, records: PolityRecord[], branch: Branch | null): Promise<Brief> {
  regions ??= fetch(`${base}data/ecoregions.json`).then((r) => { if (!r.ok) throw new Error(`Ecoregions: ${r.status}`); return r.json(); });
  regions.catch(() => { regions = null; });
  const [n, eco] = await Promise.all([loadNations(base, at.year, records, branch), regions]), b = n.board, y = n.yields;
  const found = n.cities.find((c) => c.name === at.name) ?? null, h = at.h ?? found?.h ?? hexAt(at.lng, at.lat), s = b.slot[h];
  if (s === undefined || s < 0) throw new Error('That place is off the board');
  const age = ageOf(at.year), record = found?.record === undefined ? undefined : cityPopulation(b.meta.cities[found.record], at.year)?.value, people = record ?? found?.people ?? (found ? Math.max(guessedTown(n.people[s], age), found.great ? 100000 : 0) : 0);
  const taken = new Set(n.cities.map((c) => c.h)), mine = (j: number): boolean => n.owners[j] === n.owners[s], quarters = found ? quartersOf(b, { h, pop: people, leading: found.great }, age, y.food, (j) => taken.has(j), mine) : [];
  const deposits = depositsAt(layDeposits(b), at.year), near = [h, ...quarters.map((q) => q.h)].map((j) => deposits.get(b.slot[j])).filter((d) => d !== undefined), k = n.owners[s], owner = k >= 0 ? records[k] : null;
  const nth = owner ? n.seeds.findIndex((q) => q.key === (owner.q || owner.n)) : -1, seed = n.seeds[nth], total = y.holders.get(nth + 1);
  return {
    people, recorded: record !== undefined, city: !!found, h,
    holder: owner ? { name: owner.n, colour: owner.c, people: total?.people ?? 0, troops: seed?.troops ?? 0, tech: seed?.tech ?? '', tier: total?.tier.name ?? '' } : null,
    land: { terrain: [BASE[b.base(s)], FEATURE[b.feature(s)]?.toLowerCase(), ['', 'hills', 'mountains'][b.relief[s]]].filter(Boolean).join(', '), climate: CLASSES[b.koppen[s]]?.name ?? 'Not recorded', region: b.eco[s] ? eco.eco[b.eco[s] - 1][0] : 'Not recorded', water: [b.river(s) ? 'River' : '', b.coastal[s] ? 'Coast' : ''].filter(Boolean).join(' and ') || 'Inland', elevation: b.elevation[s] },
    tile: { people: n.people[s], food: y.food[s], production: y.production[s], luxuries: y.luxuries[s], wealth: n.wealth[s], influence: y.influence[s] },
    districts: quarters.map((q) => ({ kind: q.kind, name: quarterName(q.kind, age) })),
    resources: [...new Set(near.map((d) => d.kind))].map((i) => ({ name: DEPOSITS[i].name, colour: DEPOSITS[i].colour })),
  };
}
