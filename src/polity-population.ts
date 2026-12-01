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
