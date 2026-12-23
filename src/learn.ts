import type { ProfileGroup, ProfileRow } from './profile';

// Learn shows what the named sources say, with their years. It never shows this project's game values, its
// computed estimates or chat-model fills (owner, 16 Dec 2026: historical only). A source's own published estimate
// is original data. Population and troops are not shown in Learn at all (owner, 22 Dec 2026).
const ownFill = /AI-filled|\bunverified|gold.equivalent|tier default|calendar-era|population grid|game value/i;
// Play's resources and scores never appear in Learn, not even as blanks (owner, 18 Dec 2026).
const gameRows = new Set(['Wealth', 'Tech era', 'Tier', 'Influence tier', 'Influence', 'Control', 'Happiness', 'GDP per person',
  'Food', 'Production', 'Luxuries', 'Resources', 'Output']);
const counted = /population|troops/i;

export function learnRows(groups: ProfileGroup[]): ProfileGroup[] {
  return groups.map(group => ({
    ...group,
    rows: group.rows.filter(row => !gameRows.has(row.label) && !counted.test(row.label)).map((row): ProfileRow =>
      row.unverified === true || ownFill.test([row.value, row.note, row.source].join(' '))
        ? { label: row.label, value: '—' }
        : { ...row, alts: row.alts?.filter(alt => !ownFill.test([alt.text, alt.note, alt.source].join(' '))) }),
  })).filter(group => group.rows.length || group.timeline);
}
