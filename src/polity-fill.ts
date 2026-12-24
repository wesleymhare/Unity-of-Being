/**
 * The polity panel's values to fill (docs/FILL-VALUES.md): a missing research figure reads TBD, and accepted
 * tile research (public/data/hex/research.json) takes its place. Display only: the game still reads
 * buildSheet's own rows. Happiness is deliberately not here (owner: tiles only). No DOM.
 */
import type { ProfileGroup, ProfileRow } from './profile';
import { ARMS, wealthTotalAt, type Arm, type Research } from './hex/research.ts';
import { firstOf, shortNumber, type Stat } from './stat-strip.ts';
import { USD_PER_GOLD } from './hex/board-data.ts';
import { eraAt } from './history-eras.ts';
import { TBD, type FillKey } from './tbd.ts';
import { resourceAt, resourceLabel, resourceTitle } from './resource-values.ts';
import type { PolityTier } from './polity-population.ts';

export type FillRow = ProfileRow & { tbd?: FillKey };

const number = (v: number): string => Math.round(v).toLocaleString('en-US');

/** `tilePeople`: the polity's people summed over its tiles (src/polity-population.ts), used when nothing better is on record. */
export function fillPolityRows(groups: ProfileGroup[], research: Research | null, qid: string | null, year: number, tilePeople?: number, influenceTier?: PolityTier): ProfileGroup[] {
  const era = eraAt(year);
  const entry = qid ? research?.polities[qid] : undefined;
  const slot = era ? entry?.slots[era.id] : undefined;
  const tier = era && qid ? research?.tags[era.id]?.[qid] : undefined;
  const rate = era && tier ? research?.rates[era.id]?.[tier] : undefined;
  const resources = resourceAt(research?.resources, qid, year);

  const filled = (label: string, key: FillKey, value: string | undefined, note = 'tile research, unverified'): FillRow =>
    value ? { label, value, note } : { label, value: TBD, tbd: key };
  const resourceRow = (label: string, key: 'production' | 'luxuries'): FillRow => {
    const reading = resources?.[key];
    return { ...filled(label, key, resourceLabel(reading) ?? undefined, reading ? String(reading.year) : undefined),
      source: resourceTitle(reading, entry?.name ?? 'Polity') };
  };

  const gdp = slot?.goldPerPerson !== undefined ? slot.goldPerPerson * USD_PER_GOLD : undefined;
  const standard = rate?.gdp_per_person_2011usd;
  const perHead = gdp !== undefined
    ? filled('GDP per person', 'gdp_per_person', `${number(gdp)} (2011 dollars)`)
    : filled('GDP per person', 'gdp_per_person', standard !== undefined ? `${number(standard)} (2011 dollars)` : undefined, `${tier} tier default`);
  const troops = slot?.troopsTotal ?? (slot?.population !== undefined && slot.troopsPerPerson
    ? Object.values(slot.troopsPerPerson).reduce((a, v) => a + v * slot.population!, 0) : undefined);
  const wealth = wealthTotalAt(slot, year);
  /** The sheet's own rows that research fills, with what tile research can put in an empty one. */
  const existing: Record<string, [FillKey, string | undefined]> = {
    Population: ['population', slot?.population !== undefined ? number(slot.population) : undefined],
    Wealth: ['wealth', wealth !== undefined ? `${number(wealth)} kg gold-equivalent/year` : undefined],
    'Standing troops': ['standing_troops', troops !== undefined ? `${number(troops)} personnel` : undefined],
    'Tech era': ['tech_era', slot?.tech],
  };

  return groups.map((group) => {
    const rows: FillRow[] = group.rows.map((row) => {
      const known = existing[row.label];
      if (!known) return row;
      const reviewed = !!row.source && (row.unverified === false || row.label === 'Standing troops' && row.troopTotal === true);
      const keep = row.label === 'Population' ? row.value !== '—' : reviewed;
      if (!keep && row.label === 'Population' && slot?.population === undefined && tilePeople) {
        return { label: 'Population', value: `≈ ${number(tilePeople)}`, number: tilePeople, note: 'estimate: the population grid summed over its tiles',
          source: 'HYDE 3.x population grid (via Stadestér), summed over the tiles held' };
      }
      const result = keep ? row : filled(row.label, known[0], known[1], row.label === 'Wealth' && wealth !== undefined
        ? `${slot?.year} output anchor, allocated estimate · ${slot?.src}`
        : row.label === 'Standing troops' && troops !== undefined ? `${slot?.troopsYear ?? slot?.year} troop total · ${slot?.troopsSrc ?? slot?.src} · unverified`
        : row.label === 'Tech era' && slot?.techSrc ? String(slot.year) : 'tile research, unverified');
      if (!keep && row.label === 'Wealth' && wealth !== undefined) return { ...result, number: wealth };
      if (!keep && row.label === 'Tech era' && slot?.techSrc) return { ...result, source: slot.techSrc };
      return row.label === 'Standing troops' ? { ...result, label: 'Troops' } : result;
    });
    if (group.title === 'Government') {
      rows.push(filled('Tier', 'tier', tier));
      if (influenceTier) rows.push({ label: 'Influence tier', value: `${influenceTier.tier} · ${influenceTier.name}`, note: `game value: ${(influenceTier.share * 100).toFixed(1)}% of the world's people under polities; not a historical ranking` });
    }
    if (group.title === 'Land and economy') rows.splice(1, 0, resourceRow('Production', 'production'), resourceRow('Luxuries', 'luxuries'));
    return { ...group, rows };
  });
}

/** Tile mode's own totals for a polity (src/hex/yields.ts), put where the sheet has nothing. Never used in Learn. */
export interface TileTotals { people: number; troops: number; food: number; production: number; luxuries: number; gold: number; tier: { name: string }; estimated: boolean }
export function estimatedStats(stats: Stat[], totals: TileTotals | undefined, era: string | undefined): Stat[] {
  if (!totals) return stats;
  const say = (v: number): string => (v >= 1e4 ? shortNumber(v) : String(Math.round(v)));
  const own: Partial<Record<Stat['icon'], string>> = { people: say(totals.people), wealth: say(totals.gold), tier: totals.tier.name, production: say(totals.production),
    luxuries: say(totals.luxuries), troops: say(totals.troops), influence: totals.tier.name, tech: era };
  const out = stats.map((s) => (s.value === null && own[s.icon] !== undefined ? { ...s, value: `≈ ${own[s.icon]}`, title: `${s.label}: game estimate, summed over its tiles` } : s));
  const at = out.findIndex((s) => s.icon === 'production');
  out.splice(at < 0 ? out.length : at, 0, { icon: 'food', label: 'Food', value: `≈ ${say(totals.food)}`, title: 'Food: game estimate, summed over its tiles' });
  return out;
}

/**
 * The polity panel's stat strip (src/stat-strip.ts), read from the filled sheet so both always agree. Every
 * stat has a cell; an unfilled one reads TBD. No happiness: that is per tile, and Play's average.
 */
export function polityStats(groups: ProfileGroup[], research: Research | null, qid: string | null, year: number): Stat[] {
  const rows = new Map(groups.flatMap((g) => g.rows).map((r) => [r.label, r as FillRow]));
  const val = (label: string): string | null => {
    const r = rows.get(label);
    return !r || r.tbd || !r.value || r.value === '—' || r.value === '…' ? null : r.value;
  };
  const counted = (label: string, unit: RegExp): string | null => {
    const r = rows.get(label), v = val(label);
    if (v === null) return null;
    if (r?.number !== undefined) return shortNumber(r.number);
    const plain = v.replace(unit, '');
    return /^[\d,]+$/.test(plain) ? shortNumber(Number(plain.replace(/,/g, ''))) : plain;
  };
  const era = eraAt(year);
  const entry = qid ? research?.polities[qid] : undefined;
  const slot = era ? entry?.slots[era.id] : undefined;
  const now = (kind: 'production' | 'luxuries' | 'influence'): string[] =>
    (entry?.places[kind] ?? []).filter((p) => (p.from ?? -Infinity) <= year && year <= (p.to ?? Infinity)).map((p) => (kind === 'influence' ? p.place : p.what) ?? '?');
  const gdp = val('GDP per person');
  const arm = (a: Arm): string | null => {
    const rate = slot?.troopsPerPerson?.[a];
    return rate === undefined || slot?.population === undefined ? (slot?.troopsPerPerson ? 'None' : null) : shortNumber(rate * slot.population);
  };
  return [
    { icon: 'people', label: 'People', value: counted('Population', / people$/), fill: 'population' },
    { icon: 'wealth', label: 'Wealth', value: counted('Wealth', / kg gold-equivalent\/year$/), fill: 'wealth', title: val('Wealth') ?? undefined },
    { icon: 'tech', label: 'Tech era', value: val('Tech era'), fill: 'tech_era', title: rows.get('Tech era')?.source },
    { icon: 'tier', label: 'Tier', value: val('Tier'), fill: 'tier' },
    { icon: 'influence', label: 'Influence', value: firstOf(now('influence')), fill: 'influence', title: now('influence').join(', ') || undefined },
    { icon: 'production', label: 'Production', value: val('Production'), fill: 'production', title: rows.get('Production')?.source ?? (now('production').join(', ') || undefined) },
    { icon: 'luxuries', label: 'Luxuries', value: val('Luxuries'), fill: 'luxuries', title: rows.get('Luxuries')?.source ?? (now('luxuries').join(', ') || undefined) },
    { icon: 'troops', label: 'Troops', value: counted('Troops', / personnel$/), fill: 'standing_troops' },
  ];
}

const ARM_NAMES: Record<Arm, string> = { land: 'Land', cavalry: 'Cavalry', navy: 'Navy', air: 'Air' };
