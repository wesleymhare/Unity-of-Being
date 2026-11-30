/**
 * The polity panel's values to fill (docs/FILL-VALUES.md): a missing research figure reads TBD, and accepted
 * tile research (public/data/hex/research.json) takes its place. Display only: the game still reads
 * buildSheet's own rows. Happiness is deliberately not here (owner: tiles and Play only). No DOM.
 */
import type { ProfileGroup, ProfileRow } from './profile';
import type { Research } from './hex/research.ts';
import { USD_PER_GOLD } from './hex/board-data.ts';
import { eraAt } from './history-eras.ts';
import { TBD, type FillKey } from './tbd.ts';

export type FillRow = ProfileRow & { tbd?: FillKey };

const number = (v: number): string => Math.round(v).toLocaleString('en-US');

export function fillPolityRows(groups: ProfileGroup[], research: Research | null, qid: string | null, year: number): ProfileGroup[] {
  const era = eraAt(year);
  const entry = qid ? research?.polities[qid] : undefined;
  const slot = era ? entry?.slots[era.id] : undefined;
  const tier = era && qid ? research?.tags[era.id]?.[qid] : undefined;
  const rate = era && tier ? research?.rates[era.id]?.[tier] : undefined;

  const filled = (label: string, key: FillKey, value: string | undefined, note = 'tile research, unverified'): FillRow =>
    value ? { label, value, note } : { label, value: TBD, tbd: key };
  const places = (label: string, key: 'production' | 'luxuries'): FillRow => {
    const now = (entry?.places[key] ?? []).filter((p) => (p.from ?? -Infinity) <= year && year <= (p.to ?? Infinity));
    return filled(label, key, now.map((p) => `${p.what} (${p.size}): ${p.place}`).join('; ') || undefined);
  };

  const gdp = slot?.goldPerPerson !== undefined ? slot.goldPerPerson * USD_PER_GOLD : undefined;
  const standard = rate?.gdp_per_person_2011usd;
  const perHead = gdp !== undefined
    ? filled('GDP per person', 'gdp_per_person', `${number(gdp)} (2011 dollars)`)
    : filled('GDP per person', 'gdp_per_person', standard !== undefined ? `${number(standard)} (2011 dollars)` : undefined, `${tier} tier default`);
  const troops = slot?.population !== undefined && slot.troopsPerPerson
    ? Object.values(slot.troopsPerPerson).reduce((a, v) => a + v * slot.population!, 0) : undefined;
  /** The sheet's own rows that research fills, with what tile research can put in an empty one. */
  const existing: Record<string, [FillKey, string | undefined]> = {
    Population: ['population', slot?.population !== undefined ? number(slot.population) : undefined],
    Wealth: ['wealth', undefined],
    'Standing troops': ['standing_troops', troops !== undefined ? `${number(troops)} personnel` : undefined],
    'Tech era': ['tech_era', slot?.tech],
  };

  return groups.map((group) => {
    const rows: FillRow[] = group.rows.map((row) => {
      const known = existing[row.label];
      return known && row.value === '—' ? filled(row.label, known[0], known[1]) : row;
    });
    if (group.title === 'Government') rows.push(filled('Tier', 'tier', tier));
    if (group.title === 'Land and economy') rows.splice(1, 0, perHead, places('Production resources', 'production'), places('Luxury resources', 'luxuries'));
    return { ...group, rows };
  });
}
