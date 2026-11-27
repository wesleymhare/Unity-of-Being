import history from './data/history-eras.json' with { type: 'json' };

export const HISTORY_ERAS = history.eras;
export type HistoryEra = typeof HISTORY_ERAS[number];
export const BETWEEN_ERAS = 'Between eras';
export function eraAt(year: number): HistoryEra | undefined {
  return HISTORY_ERAS.find((era) => era.start <= year && year <= era.end);
}
export function eraLabel(year: number): string { return eraAt(year)?.label ?? BETWEEN_ERAS; }
export const ERA_STRENGTH: Record<string, number> = Object.fromEntries(HISTORY_ERAS.map((e) => [e.label, e.strength]));
/** Preserve mechanical strength through an editorial gap without inventing another era label. */
export function eraStrength(label: string, year: number): number {
  return ERA_STRENGTH[label] ?? [...HISTORY_ERAS].reverse().find((e) => e.start <= year)?.strength ?? .7;
}
export function parseEra(text: string): HistoryEra | undefined {
  const label = text.split('·')[0].trim();
  return HISTORY_ERAS.find((era) => era.label === label);
}
/** Signed years and optional BC/BCE/AD/CE suffixes; reject impossible/out-of-range input. */
export function parseYearInput(text: string, min: number, max: number): number | null {
  const match = text.trim().replace(/,/g, '').match(/^([+-]?\d+)\s*(BCE|BC|CE|AD)?$/i);
  if (!match) return null;
  let year = Number(match[1]);
  const suffix = match[2]?.toUpperCase();
  if (suffix === 'BC' || suffix === 'BCE') year = -Math.abs(year);
  else if ((suffix === 'AD' || suffix === 'CE') && year < 0) return null;
  return Number.isSafeInteger(year) && year !== 0 && year >= min && year <= max ? year : null;
}
/** Small carets sit directly on the original slider track, without adding rows. */
export function markerPositions(min: number, max: number, width: number): { era: HistoryEra; x: number; lane: number }[] {
  const usableWidth = Math.max(24, width);
  return HISTORY_ERAS.filter((e) => e.end >= min && e.start <= max).map((era) => {
    const x = 9 + ((Math.max(min, era.start) - min) / (max - min)) * (usableWidth - 18);
    return { era, x, lane: 0 };
  });
}
