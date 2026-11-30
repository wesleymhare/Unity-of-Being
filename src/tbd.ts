/**
 * The values still to be filled (owner, 29 Nov 2026). The app writes "TBD" wherever one is missing, tagged
 * `data-tbd="<key>"`. docs/FILL-VALUES.md tells ChatGPT where each one is written; data/test-fill.mjs keeps
 * the two lists the same. No DOM, so it runs under Node.
 */
export const FILL_KEYS = [
  'population', 'gdp_per_person', 'wealth', 'standing_troops', 'tech_era', 'tier', 'production', 'luxuries',
  'tile_troops', 'influence', 'food', 'food_conditions', 'control', 'happiness',
] as const;
export type FillKey = typeof FILL_KEYS[number];

export const TBD = 'TBD';
export const tbdHtml = (key: FillKey): string => `<span class="tbd" data-tbd="${key}">${TBD}</span>`;
