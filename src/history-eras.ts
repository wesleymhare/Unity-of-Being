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
/** Keep the marker at its real year; give close neighbours separate clickable rows. */
export function markerPositions(min: number, max: number, width: number): { era: HistoryEra; x: number; lane: number }[] {
  const lanes: number[] = [], usableWidth = Math.max(24, width);
  return HISTORY_ERAS.filter((e) => e.end >= min && e.start <= max).map((era) => {
    const x = 9 + ((Math.max(min, era.start) - min) / (max - min)) * (usableWidth - 18);
    let lane = lanes.findIndex((end) => x - end >= 24); if (lane < 0) lane = lanes.length;
    lanes[lane] = x;
    return { era, x, lane };
  });
}
