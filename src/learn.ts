import type { Curated, ProfileGroup, ProfileRow } from './profile';
import { shortNumber, type Stat } from './stat-strip.ts';

// Learn shows what the named sources say, with their years. It never shows this project's game values, its
// computed estimates or chat-model fills (owner, 16 Dec 2026: historical only; 22 Dec 2026: "remove all those and
// restore the original data"). A source's own published estimate (Maddison, an infobox) is original data.
const ownFill = /AI-filled|\bunverified|gold.equivalent|tier default|calendar-era|population grid|game value/i;
// Play's resources and scores never appear in Learn, not even as blanks (owner, 18 Dec 2026).
const gameRows = new Set(['Wealth', 'Tech era', 'Tier', 'Influence tier', 'Influence', 'Control', 'Happiness', 'GDP per person',
  'Food', 'Production', 'Luxuries', 'Resources', 'Output']);

/** The curated figures Learn may read. Without the chat-model ones, buildSheet falls back to the original sources. */
export function historicalCurated(entry: Curated[string] | undefined): Curated[string] | undefined {
  if (!entry) return entry;
  return Object.fromEntries(Object.entries(entry).map(([key, list]) => [key,
    Array.isArray(list) ? list.filter(item => item.by !== 'ai' && item.classification !== 'calendar-era-migration') : list])) as Curated[string];
}

export function learnRows(groups: ProfileGroup[]): ProfileGroup[] {
  return groups.map(group => ({
    ...group,
    rows: group.rows.filter(row => !gameRows.has(row.label)).map((row): ProfileRow =>
      row.unverified === true || ownFill.test([row.value, row.note, row.source].join(' '))
        ? { label: row.label, value: '—' }
        : { ...row, alts: row.alts?.filter(alt => !ownFill.test([alt.text, alt.note, alt.source].join(' '))) }),
  }));
}

export function learnStats(groups: ProfileGroup[]): Stat[] {
  const rows = new Map(groups.flatMap(group => group.rows).map(row => [row.label, row]));
  return ([['people', 'Population', 'Population'], ['troops', 'Standing troops', 'Troops']] as const).map(([icon, key, label]) => {
    const row = rows.get(key);
    const known = !!row && row.value !== '—' && row.value !== '…';
    return { icon, label, value: !known ? '—' : row.number !== undefined ? shortNumber(row.number) : row.value, title: known ? row.source : undefined };
  });
}
