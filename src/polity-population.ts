/**
 * A polity's people as the sum of its tiles (owner, 30 Nov 2026: "what should we do with pop", then "yeah do
 * that"): the population grid (HYDE 3.x via Stadestér) added up over the tiles the polity holds, baked per grid
 * year by data/build-polity-population.mjs and blended between grid years. An estimate, shown with "≈"; a
 * recorded or researched figure always wins. No DOM.
 */
export interface PolityPopulation {
  /** The population grid years. */
  years: number[];
  /** People per Wikidata id, one entry per grid year (0 where the polity held no tiles that year). */
  q: Record<string, number[]>;
}

/** People on a polity's tiles at a year, or undefined when it holds none in the grid years around it. */
export function polityPeopleAt(data: PolityPopulation | null, qid: string | null, year: number): number | undefined {
  const row = qid ? data?.q[qid] : undefined;
  if (!data || !row) return undefined;
  const { years } = data;
  let i = years.findIndex((y) => y >= year);
  if (i < 0) i = years.length - 1;
  if (years[i] === year || i === 0) return row[i] || undefined;
  const a = row[i - 1], b = row[i], t = (year - years[i - 1]) / (years[i] - years[i - 1]);
  if (a > 0 && b > 0) return a * (b / a) ** t;
  return (t < 0.5 ? a : b) || a || b || undefined;
}

/**
 * The five polity influence tiers (owner, 30 Nov 2026: "make 5 polity tiers of influence"): a polity's share of
 * all the people the grid puts under a polity that year. Game values for Play, not a historical ranking.
 * Bonus is added to influence on all of the polity's tiles (docs/YIELDS.md), capped at 1 there.
 */
export const POLITY_TIERS = [
  { tier: 1, name: 'Minor', from: 0, bonus: 0 },
  { tier: 2, name: 'Regional', from: 0.004, bonus: 0.05 },
  { tier: 3, name: 'Major', from: 0.015, bonus: 0.1 },
  { tier: 4, name: 'Great power', from: 0.04, bonus: 0.15 },
  { tier: 5, name: 'Hegemon', from: 0.12, bonus: 0.2 },
] as const;

export interface PolityTier { tier: 1 | 2 | 3 | 4 | 5; name: string; bonus: number; share: number }

/** The tier of a polity at a year from its share of the world's polity people, or undefined when it holds none. */
export function polityTierAt(data: PolityPopulation | null, qid: string | null, year: number): PolityTier | undefined {
  const mine = polityPeopleAt(data, qid, year);
  if (!data || !mine) return undefined;
  let total = 0;
  for (const id of Object.keys(data.q)) total += polityPeopleAt(data, id, year) ?? 0;
  const share = mine / total;
  let pick: (typeof POLITY_TIERS)[number] = POLITY_TIERS[0];
  for (const t of POLITY_TIERS) if (share >= t.from) pick = t;
  return { tier: pick.tier, name: pick.name, bonus: pick.bonus, share };
}
