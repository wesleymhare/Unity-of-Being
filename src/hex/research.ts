/**
 * Research on tiles (docs/TILES.md, "Research on tiles"): spreads each polity's researched or tier
 * figures over the land it holds in history, following the population grid. No DOM or map code, and
 * erasable TypeScript only: data/build-research.mjs and data/test-tiles.mjs run it under Node.
 */
import { USD_PER_GOLD, cityPopulation, economyAt, interp, type Board, type Economy, type MaddisonCountry, type PolityRecord } from './board-data.ts';
import { hexAt, neighbours } from './grid.ts';
import { HISTORY_ERAS, eraAt, type HistoryEra } from '../history-eras.ts';
import type { ResourceValues } from '../resource-values.ts';

export const ARMS = ['land', 'cavalry', 'navy', 'air'] as const;
export type Arm = typeof ARMS[number];
export type Tier = 'great' | 'major' | 'minor' | 'undeveloped';
const KINDS = ['cities', 'garrisons', 'production', 'luxuries', 'influence', 'food_notes'] as const;
type Kind = typeof KINDS[number];
/** A researched population this far from the grid's, either way, probably covers other land. */
export const SCOPE_LIMIT = 2;

export interface Place {
  lat: number; lng: number; place?: string; name?: string; from?: number | null; to?: number | null;
  capital?: boolean; populations?: { year: number; population: number }[];
  type?: Arm; year?: number | null; troops?: number | null;
  what?: string; size?: string; flags?: string[]; effect?: string; note?: string;
}
export interface Rate { gdp_per_person_2011usd?: number; troops_per_1000?: number; tech_lag?: number; conf?: string; src?: string }

/** data/research/tile-research.json, as data/research/tiles_research.py writes it. */
export interface Store {
  tags?: Record<string, Record<string, { tier: Tier }>>;
  rates?: Record<string, Record<string, Rate>>;
  polities?: Record<string, {
    name: string;
    slots?: Record<string, { year: number; scope?: string; conf?: string; src?: string; population?: number; tech?: string;
      troops?: number | Partial<Record<Arm, number>>; troops_year?: number; troops_src?: string;
      gdp_per_person_2011usd?: number;
      wealth_total_2011usd?: number; wealth_from?: number; wealth_to?: number; wealth_src?: string;
      source_refs?: Record<string, string> }>;
    where?: Record<string, { items: Place[]; src?: string }>;
  }>;
}

/** One polity's totals for one era, turned into rates that hold for every year of the era. */
export interface Slot {
  year: number; conf: string; src: string; scope: string;
  /** The researched population at `year`, and that figure over the grid's people on its tiles then. */
  population?: number; factor?: number;
  goldPerPerson?: number;
  /** Annual source output converted to kg gold-equivalent. Fixed era anchor, allocated by people. */
  goldTotal?: number; wealthFrom?: number; wealthTo?: number;
  troopsPerPerson?: Partial<Record<Arm, number>>;
  /** One sourced total; legacy branch rates above remain read-only compatibility. */
  troopsTotal?: number; totalTroopsPerPerson?: number; troopsYear?: number; troopsSrc?: string;
  tech?: string; techSrc?: string;
  warnings: string[];
}
/** public/data/hex/research.json: what the app loads. */
export interface Research {
  version: 1;
  tags: Record<string, Record<string, Tier>>;
  rates: Record<string, Record<string, Rate>>;
  resources?: ResourceValues;
  polities: Record<string, { name: string; slots: Record<string, Slot>; places: Partial<Record<Kind, Place[]>> }>;
}

export interface PolityTotals {
  qid: string; name: string; tiles: number;
  people: number; gold: number; troops: number; arms: Partial<Record<Arm, number>>;
  peopleFrom: 'research' | 'grid';
  goldFrom: 'research' | 'tier' | 'estimate';
  troopsFrom: 'research' | 'tier' | 'places' | 'none';
  tier?: Tier; tech?: string; techFrom?: 'research' | 'tier';
  /** The kinds of place researched for this year, so a tile without one reads "none recorded", not TBD. */
  has: Kind[];
  slot?: Slot; warnings: string[];
}
export interface ResearchYear {
  era: HistoryEra;
  /** Owner (polity record k) in history, which is what the figures follow: conquest and painting do not move people. */
  owners: Int32Array;
  /** Troops per listed hex, and by arm where the research gives one. */
  troops: Float64Array;
  arms: Record<Arm, Float64Array>;
  /** Per listed hex: 1 where wealth comes from research or a tier rate instead of the Maddison estimate. */
  wealthSet: Uint8Array;
  polities: Map<string, PolityTotals>;
  /** Researched places on a listed hex, as plain lines. */
  places: Map<number, string[]>;
  /** The same lines by kind of place. */
  byKind: Map<number, Partial<Record<Kind, string[]>>>;
}
export type ResearchedEconomy = Economy & { research: ResearchYear | null };

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const sum = (list: number[], values: ArrayLike<number>): number => list.reduce((a, s) => a + values[s], 0);

export function wealthTotalAt(slot: Slot | undefined, year: number): number | undefined {
  return slot?.goldTotal !== undefined && slot.wealthFrom !== undefined && slot.wealthTo !== undefined
    && year >= slot.wealthFrom && year <= slot.wealthTo ? slot.goldTotal : undefined;
}

/**
 * Shares a total over tiles in proportion to their weights, giving no tile less than its floor (a
 * researched or recorded place). When the floors alone are more than the total, every tile keeps its
 * floor, the rest get nothing, and `exceeded` says so.
 */
export function share(weights: number[], floors: number[], total: number): { values: number[]; exceeded: boolean; unplaced: number } {
  const values = floors.slice(), floorSum = floors.reduce((a, v) => a + v, 0);
  if (floorSum >= total) return { values, exceeded: floorSum > total * (1 + 1e-9) + 1e-9, unplaced: 0 };
  const fixed = new Uint8Array(weights.length);
  for (;;) {
    let free = 0, held = 0;
    for (let i = 0; i < weights.length; i++) if (fixed[i]) held += floors[i]; else free += weights[i];
    if (free <= 0) return { values, exceeded: false, unplaced: total - floorSum };
    const k = (total - held) / free;
    let changed = false;
    for (let i = 0; i < weights.length; i++) if (!fixed[i] && floors[i] > k * weights[i]) { fixed[i] = 1; changed = true; }
    if (changed) continue;
    for (let i = 0; i < weights.length; i++) values[i] = fixed[i] ? floors[i] : k * weights[i];
    return { values, exceeded: false, unplaced: 0 };
  }
}

/** Land hexes of each polity (by Wikidata id) under the given owners. */
function holdings(b: Board, records: PolityRecord[], owners: Int32Array): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (let s = 0; s < owners.length; s++) {
    const q = owners[s] >= 0 && b.isLand(s) ? records[owners[s]].q : undefined;
    if (!q) continue;
    let list = out.get(q);
    if (!list) out.set(q, (list = []));
    list.push(s);
  }
  return out;
}

/** The polity's tile a place falls on: its own hex, else a neighbouring one it holds (coasts); -1 if none. */
export function tileOf(b: Board, p: Place, mine: Set<number>): number {
  const h = hexAt(p.lng, p.lat);
  if (h < 0) return -1;
  if (mine.has(b.slot[h])) return b.slot[h];
  let found = -1;
  neighbours(h, (j) => { if (found < 0 && mine.has(b.slot[j])) found = b.slot[j]; });
  return found;
}

const active = (p: Place, year: number): boolean => (p.from ?? -Infinity) <= year && year <= (p.to ?? Infinity);
const inEra = (era: HistoryEra, year: number | null | undefined): boolean => typeof year === 'number' && era.start <= year && year <= era.end;

/** Recorded city people (Reba et al.) per hex at a year. */
function recordedUrban(b: Board, year: number): Float64Array {
  const urban = new Float64Array(b.size);
  for (const city of b.meta.cities) {
    const s = b.slot[city.h], pop = s >= 0 ? cityPopulation(city, year) : null;
    if (pop) urban[s] += pop.value;
  }
  return urban;
}

/** Researched city people per hex of one polity at a year, from the figures dated inside the era. */
function researchedUrban(b: Board, cities: Place[], era: HistoryEra, year: number, mine: Set<number>): Map<number, { total: number; names: Map<string, number> }> {
  const out = new Map<number, { total: number; names: Map<string, number> }>();
  for (const city of cities) {
    if (!active(city, year)) continue;
    const series = (city.populations ?? []).filter((r) => inEra(era, r.year)).map((r): [number, number] => [r.year, r.population]).sort((a, c) => a[0] - c[0]);
    const s = tileOf(b, city, mine);
    if (s < 0 || !series.length) continue;
    const at = out.get(s) ?? { total: 0, names: new Map<string, number>() };
    // One city listed twice (capital and not, say) counts once.
    at.names.set(city.name ?? '', Math.max(at.names.get(city.name ?? '') ?? 0, interp(series, year)));
    at.total = [...at.names.values()].reduce((a, v) => a + v, 0);
    out.set(s, at);
  }
  return out;
}

/** Turns the research store into the app's file: each era's totals become rates checked against the
 *  map's own tiles and population grid in the slot's reference year. */
export function bakeResearch(store: Store, b: Board, records: PolityRecord[], gridFor: (year: number) => Float64Array): Research {
  const out: Research = { version: 1, tags: {}, rates: store.rates ?? {}, polities: {} };
  for (const era of Object.keys(store.tags ?? {}).sort()) {
    out.tags[era] = {};
    for (const q of Object.keys(store.tags![era]).sort()) out.tags[era][q] = store.tags![era][q].tier;
  }
  const years = new Map<number, { tiles: Map<string, number[]>; grid: Float64Array; urban: Float64Array }>();
  const at = (year: number) => {
    let y = years.get(year);
    if (!y) years.set(year, (y = { tiles: holdings(b, records, b.ownersAt(year, records)), grid: gridFor(year), urban: recordedUrban(b, year) }));
    return y;
  };
  for (const qid of Object.keys(store.polities ?? {}).sort()) {
    const entry = store.polities![qid];
    const places: Partial<Record<Kind, Place[]>> = {};
    for (const kind of KINDS) if (entry.where?.[kind]?.items.length) places[kind] = entry.where[kind].items;
    const slots: Record<string, Slot> = {};
    for (const era of HISTORY_ERAS) {
      const raw = entry.slots?.[era.id];
      if (!raw) continue;
      const slot: Slot = { year: raw.year, conf: raw.conf ?? 'low', src: raw.src ?? '', scope: raw.scope ?? '', warnings: [] };
      if (raw.tech) { slot.tech = raw.tech; slot.techSrc = raw.source_refs?.tech ?? raw.src; }
      if (finite(raw.troops)) {
        slot.troopsTotal = raw.troops; slot.troopsYear = raw.troops_year ?? raw.year;
        slot.troopsSrc = raw.troops_src ?? raw.src;
      }
      if (finite(raw.wealth_total_2011usd)) {
        if (raw.wealth_src) slot.src = [raw.wealth_src, raw.src].filter(Boolean).join(' · ');
        slot.goldTotal = raw.wealth_total_2011usd / USD_PER_GOLD;
        slot.wealthFrom = raw.wealth_from; slot.wealthTo = raw.wealth_to;
      }
      slots[era.id] = slot;
      const { tiles, grid, urban } = at(raw.year);
      const mine = tiles.get(qid) ?? [], gridSum = sum(mine, grid);
      if (!(gridSum > 0)) { slot.warnings.push(`The map shows no people on its land in year ${raw.year}, so these totals are not on tiles.`); continue; }
      const cities = researchedUrban(b, places.cities ?? [], era, raw.year, new Set(mine));
      let people = mine.reduce((a, s) => a + Math.max(grid[s], urban[s], cities.get(s)?.total ?? 0), 0);
      if (finite(raw.population) && raw.population > 0) {
        people = slot.population = raw.population;
        slot.factor = raw.population / gridSum;
        if (slot.factor > SCOPE_LIMIT || slot.factor < 1 / SCOPE_LIMIT) {
          slot.warnings.push(`Researched population is ${slot.factor.toFixed(2)}× the population map on its tiles in year ${raw.year}; the research may cover different land.`);
        }
      }
      // Output per person in 2011 dollars, the estimate's unit, so one gold price converts both.
      if (finite(raw.gdp_per_person_2011usd)) slot.goldPerPerson = raw.gdp_per_person_2011usd / USD_PER_GOLD;
      if (finite(raw.troops)) {
        let troopPeople = people;
        if (slot.troopsYear !== raw.year) {
          const other = at(slot.troopsYear!);
          const otherMine = other.tiles.get(qid) ?? [];
          const otherCities = researchedUrban(b, places.cities ?? [], era, slot.troopsYear!, new Set(otherMine));
          const floorSum = otherMine.reduce((n, s) => n + Math.max(other.urban[s], otherCities.get(s)?.total ?? 0), 0);
          troopPeople = slot.factor !== undefined ? Math.max(floorSum, slot.factor * sum(otherMine, other.grid))
            : otherMine.reduce((n, s) => n + Math.max(other.grid[s], other.urban[s], otherCities.get(s)?.total ?? 0), 0);
        }
        if (troopPeople > 0) slot.totalTroopsPerPerson = raw.troops / troopPeople;
        else slot.warnings.push('The troop source year has no population on its mapped land; its total is not allocated.');
      } else if (typeof raw.troops === 'object') for (const arm of ARMS) {
        const n = raw.troops?.[arm];
        if (finite(n)) (slot.troopsPerPerson ??= {})[arm] = n / people;
      }
    }
    out.polities[qid] = { name: entry.name, slots, places };
  }
  return out;
}

/** The tech era a tier uses: the year's era, or the one before it when the tier lags. */
function tierTech(era: HistoryEra, lag: number): string {
  const i = HISTORY_ERAS.indexOf(era);
  return HISTORY_ERAS[Math.max(0, i - lag)].label;
}

const words = (text: string): string => text.replace(/_/g, ' ');
const count = (v: number): string => Math.round(v).toLocaleString('en-US');

/**
 * Lays one year's research over an economy built from the population grid. Within a polity's land the
 * grid decides the shape: totals are shared in its proportion, never leaving a researched or recorded
 * place below its own figure. Everything outside researched or tagged polities is left as it was.
 */
export function applyResearch(b: Board, year: number, records: PolityRecord[], base: Economy, grid: Float64Array, research: Research | null): ResearchedEconomy {
  const era = eraAt(year);
  const tags = era ? research?.tags[era.id] ?? {} : {}, rates = era ? research?.rates[era.id] ?? {} : {};
  const known = new Set(Object.keys(tags).filter((q) => rates[tags[q]]));
  if (era) for (const [q, p] of Object.entries(research?.polities ?? {})) if (p.slots[era.id] || Object.keys(p.places).length) known.add(q);
  if (!era || !research || !known.size) return { ...base, research: null };

  const owners = b.ownersAt(year, records), held = holdings(b, records, owners), urban = recordedUrban(b, year);
  const people = Float64Array.from(base.people), gdp = Float64Array.from(base.gdp), gold = Float64Array.from(base.gold);
  const troops = new Float64Array(b.size), wealthSet = new Uint8Array(b.size);
  const arms = Object.fromEntries(ARMS.map((a) => [a, new Float64Array(b.size)])) as Record<Arm, Float64Array>;
  const polities = new Map<string, PolityTotals>(), notes = new Map<number, string[]>();
  const byKind = new Map<number, Partial<Record<Kind, string[]>>>();
  const note = (s: number, kind: Kind, line: string): void => {
    const list = notes.get(s) ?? [];
    if (list.includes(line)) return;
    list.push(line); notes.set(s, list);
    const kinds = byKind.get(s) ?? {};
    (kinds[kind] ??= []).push(line); byKind.set(s, kinds);
  };

  for (const qid of known) {
    const list = held.get(qid);
    if (!list) continue;
    const entry = research.polities[qid], slot = entry?.slots[era.id], tier = tags[qid], rate: Rate | undefined = tier ? rates[tier] : undefined;
    const places = entry?.places ?? {}, mine = new Set(list);
    const warnings = [...(slot?.warnings ?? [])];
    let outside = 0, placed = 0;
    const onTile = (kind: Kind, use: (p: Place, s: number) => void): void => {
      for (const p of places[kind] ?? []) {
        if (!active(p, year)) continue;
        const s = tileOf(b, p, mine);
        if (s < 0) outside++; else { placed++; use(p, s); }
      }
    };

    // People: the grid, raised to cities; a researched total rescales the grid around those floors.
    const cities = researchedUrban(b, places.cities ?? [], era, year, mine);
    const floors = list.map((s) => Math.max(urban[s], cities.get(s)?.total ?? 0));
    let peopleFrom: PolityTotals['peopleFrom'] = 'grid';
    if (slot?.factor !== undefined) {
      const total = slot.factor * sum(list, grid), shared = share(list.map((s) => grid[s]), floors, total);
      list.forEach((s, i) => { people[s] = shared.values[i]; });
      peopleFrom = 'research';
      if (shared.exceeded) warnings.push(`Cities on its land hold more than the researched ${count(total)} people, so the other tiles have none.`);
    } else list.forEach((s, i) => { people[s] = Math.max(grid[s], floors[i]); });
    for (const [s, c] of cities) for (const [name, n] of c.names) note(s, 'cities', `City: ${name}, ${count(n)} people`);
    const totalPeople = sum(list, people);

    // Wealth: researched output per person, else the tier's, else the Maddison estimate.
    const goldRate = slot?.goldPerPerson ?? (finite(rate?.gdp_per_person_2011usd) ? rate.gdp_per_person_2011usd / USD_PER_GOLD : undefined);
    const goldTotal = totalPeople > 0 ? wealthTotalAt(slot, year) : undefined;
    const goldFrom: PolityTotals['goldFrom'] = goldTotal !== undefined || slot?.goldPerPerson !== undefined ? 'research' : goldRate !== undefined ? 'tier' : 'estimate';
    for (const s of list) {
      gold[s] = goldTotal !== undefined ? goldTotal * people[s] / totalPeople : goldRate !== undefined ? goldRate * people[s] : (people[s] * (base.perHead?.[s] ?? 0)) / USD_PER_GOLD;
      gdp[s] = gold[s] * USD_PER_GOLD;
      if (goldTotal !== undefined || goldRate !== undefined) wealthSet[s] = 1;
    }

    // Troops: researched garrisons stay where they are; the rest follows the people.
    const stationed = new Map<string, { p: Place; s: number }>();
    onTile('garrisons', (p, s) => {
      const key = `${p.place}|${p.type ?? 'total'}|${p.lat}|${p.lng}`, old = stationed.get(key);
      if (!inEra(era, p.year) || !finite(p.troops)) { note(s, 'garrisons', `Garrison: ${p.place}, strength unknown`); return; }
      if (!old || Math.abs(p.year! - year) < Math.abs(old.p.year! - year)) stationed.set(key, { p, s });
    });
    const posted = Object.fromEntries(ARMS.map((a) => [a, new Map<number, number>()])) as Record<Arm, Map<number, number>>;
    const postedTotal = new Map<number, number>(), untyped = new Map<number, number>();
    for (const { p, s } of stationed.values()) {
      postedTotal.set(s, (postedTotal.get(s) ?? 0) + p.troops!);
      const target = p.type && posted[p.type] ? posted[p.type] : untyped;
      target.set(s, (target.get(s) ?? 0) + p.troops!);
      note(s, 'garrisons', `Garrison: ${p.place}, ${count(p.troops!)} personnel (year ${p.year})`);
    }
    const weights = list.map((s) => people[s]);
    const put = (values: number[], into?: Float64Array): void => list.forEach((s, i) => { troops[s] += values[i]; if (into) into[s] += values[i]; });
    let troopsFrom: PolityTotals['troopsFrom'] = 'none';
    const over = (what: string, total: number): void => { warnings.push(`Garrisons hold more than the ${what} of ${count(total)}, so the other tiles have none.`); };
    if (slot?.totalTroopsPerPerson !== undefined) {
      troopsFrom = 'research';
      const total = slot.totalTroopsPerPerson * totalPeople;
      const shared = share(weights, list.map((s) => postedTotal.get(s) ?? 0), total);
      put(shared.values);
      if (shared.exceeded) over('researched total', total);
    } else if (slot?.troopsPerPerson) {
      troopsFrom = 'research';
      for (const arm of ARMS) {
        const perPerson = slot.troopsPerPerson[arm], fixed = list.map((s) => posted[arm].get(s) ?? 0);
        if (perPerson === undefined) { put(fixed, arms[arm]); continue; }
        const total = perPerson * totalPeople, shared = share(weights, fixed, total);
        put(shared.values, arms[arm]);
        if (shared.exceeded) over(`researched ${arm} total`, total);
      }
    } else {
      for (const arm of ARMS) for (const [s, n] of posted[arm]) arms[arm][s] += n;
      const fixed = list.map((s) => postedTotal.get(s) ?? 0);
      if (finite(rate?.troops_per_1000)) {
        const total = (rate.troops_per_1000 * totalPeople) / 1000, shared = share(weights, fixed, total);
        troopsFrom = 'tier';
        put(shared.values);
        if (shared.exceeded) over('tier default', total);
      } else if (stationed.size) { troopsFrom = 'places'; put(fixed); }
    }

    onTile('production', (p, s) => note(s, 'production', `Produces ${p.what} (${p.size}): ${p.place}`));
    onTile('luxuries', (p, s) => note(s, 'luxuries', `Luxury: ${p.what} (${p.size}): ${p.place}`));
    onTile('influence', (p, s) => note(s, 'influence', `${p.place}: ${(p.flags ?? []).map(words).join(', ')}`));
    onTile('food_notes', (p, s) => note(s, 'food_notes', `Food, ${p.place}: ${p.effect}${p.note ? `. ${p.note}` : ''}`));
    if (outside && !placed && !cities.size) warnings.push('None of its researched places fall on the land it holds this year.');

    const byArm: Partial<Record<Arm, number>> = {};
    for (const arm of ARMS) { const n = sum(list, arms[arm]); if (n > 0) byArm[arm] = n; }
    const tech = slot?.tech ?? (rate && finite(rate.tech_lag) ? tierTech(era, rate.tech_lag) : undefined);
    polities.set(qid, {
      qid, name: entry?.name ?? records[owners[list[0]]].n, tiles: list.length,
      people: totalPeople, gold: sum(list, gold), troops: sum(list, troops), arms: byArm,
      peopleFrom, goldFrom, troopsFrom, tier, tech, techFrom: slot?.tech ? 'research' : tech ? 'tier' : undefined, slot, warnings,
      has: KINDS.filter((kind) => (places[kind] ?? []).some((p) => active(p, year))),
    });
  }
  return { people, gdp, gold, median: base.median, estimated: base.estimated, perHead: base.perHead, research: { era, owners, troops, arms, wealthSet, polities, places: notes, byKind } };
}

/** The tiles' figures for a year: the estimate from the grid, with research over it. Without a grid
 *  (still loading) there is nothing to follow, so the estimate stands alone. */
export function tileEconomy(b: Board, year: number, records: PolityRecord[], maddison: Record<string, MaddisonCountry>, food: Uint8Array,
  grid: Float64Array | null, research: Research | null): ResearchedEconomy {
  const base = economyAt(b, year, maddison, food, grid);
  return grid ? applyResearch(b, year, records, base, grid, research) : { ...base, research: null };
}
