/**
 * Happiness (owner, 27 and 29 Nov 2026; docs/TILES.md, "Happiness"): a figure per tile, TBD until one is
 * filled in public/data/hex/happiness.json or set in edit mode (branch field `happiness`). It belongs to tiles
 * only: no polity shows a figure or a bar, in any view or in Play (owner, 30 Nov 2026).
 * Nothing in the game changes it yet. No DOM, so it runs under Node.
 */
import { hexAt } from './grid.ts';
import { tbdHtml } from '../tbd.ts';

/** Where the edit slider starts on a tile that has no figure. */
export const BASE_HAPPINESS = 50;
/** A tile's happiness set in edit mode: `v` per cent, from year `y` on. */
export interface Mood { v: number; y: number }
/** One filled entry of public/data/hex/happiness.json. `from` and `to` are years; without them it always holds. */
export interface FilledMood { lat: number; lng: number; v: number; from?: number | null; to?: number | null; why?: string }
/** Filled entries by hex index. */
export type HappinessIndex = Map<number, FilledMood[]>;

export function indexHappiness(list: unknown): HappinessIndex {
  const out: HappinessIndex = new Map();
  for (const m of Array.isArray(list) ? (list as FilledMood[]) : []) {
    if (![m?.lat, m?.lng, m?.v].every(Number.isFinite) || m.v < 0 || m.v > 100) continue;
    const h = hexAt(m.lng, m.lat);
    if (h < 0) continue;
    const at = out.get(h);
    if (at) at.push(m); else out.set(h, [m]);
  }
  return out;
}

/** A tile's happiness at a year: the edit-mode figure, else the filled one (latest start wins), else null (TBD). */
export function tileHappiness(moods: Record<string, Mood> | undefined, hex: number, year: number, filled?: HappinessIndex): number | null {
  const mood = moods?.[String(hex)];
  if (mood && year >= mood.y) return mood.v;
  let found: FilledMood | undefined;
  for (const m of filled?.get(hex) ?? []) {
    if ((m.from ?? -Infinity) <= year && year <= (m.to ?? Infinity) && (!found || (m.from ?? -Infinity) >= (found.from ?? -Infinity))) found = m;
  }
  return found ? found.v : null;
}

/** The tile card's labelled bar; TBD where there is no figure. */
export function happinessBar(value: number | null): string {
  const label = 'Happiness';
  if (value === null) return `<div class="happy"><div class="happy-head"><span>${label}</span><span>${tbdHtml('happiness')}</span></div></div>`;
  const v = Math.round(Math.max(0, Math.min(100, value)));
  const tone = v < 35 ? 'low' : v > 65 ? 'high' : 'mid';
  return `<div class="happy ${tone}"><div class="happy-head"><span>${label}</span><span>${v}%</span></div><div class="happy-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><i style="width:${v}%"></i></div></div>`;
}
