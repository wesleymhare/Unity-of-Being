/**
 * Happiness (owner, 27 Nov 2026; docs/TILES.md, "Happiness"): every tile starts at 50%, and a polity's
 * figure is the average over its tiles weighted by their people. Nothing in the game changes it yet;
 * edit mode can set it (branch field `happiness`). No DOM, so it runs under Node.
 */
export const BASE_HAPPINESS = 50;
/** A tile's happiness set in edit mode: `v` per cent, from year `y` on. */
export interface Mood { v: number; y: number }

export function tileHappiness(moods: Record<string, Mood> | undefined, hex: number, year: number): number {
  const mood = moods?.[String(hex)];
  return mood && year >= mood.y ? mood.v : BASE_HAPPINESS;
}

/** The average of `of` over tiles, weighted by people; a plain average where nobody lives. */
export function averageHappiness(slots: readonly number[], people: ArrayLike<number> | null, of: (slot: number) => number): number {
  let weighted = 0, total = 0, plain = 0;
  for (const s of slots) {
    const v = of(s), p = people?.[s] ?? 0;
    weighted += v * p; total += p; plain += v;
  }
  return total > 0 ? weighted / total : slots.length ? plain / slots.length : BASE_HAPPINESS;
}

/** The labelled bar used in the tile, polity and Conquest panels. */
export function happinessBar(value: number, label = 'Happiness'): string {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  const tone = v < 35 ? 'low' : v > 65 ? 'high' : 'mid';
  return `<div class="happy ${tone}"><div class="happy-head"><span>${label}</span><span>${v}%</span></div><div class="happy-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><i style="width:${v}%"></i></div></div>`;
}
