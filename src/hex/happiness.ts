/**
 * Happiness (owner, 27 and 29 Nov 2026; docs/TILES.md, "Happiness"): a figure per tile, TBD until one is
 * filled in public/data/hex/happiness.json or set in edit mode (branch field `happiness`). A polity has no
 * figure of its own: Play mode shows the average over the tiles it controls, weighted by their people.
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

export interface Average { value: number | null; filled: number; total: number }

/** The average over the tiles that have a figure, weighted by people (plain where nobody lives); TBD with none. */
export function averageHappiness(slots: readonly number[], people: ArrayLike<number> | null, of: (slot: number) => number | null): Average {
  let weighted = 0, weight = 0, plain = 0, filled = 0;
  for (const s of slots) {
    const v = of(s);
    if (v === null) continue;
    const p = people?.[s] ?? 0;
    weighted += v * p; weight += p; plain += v; filled++;
  }
  const value = !filled ? null : weight > 0 ? weighted / weight : plain / filled;
  return { value, filled, total: slots.length };
}

/** The labelled bar of the tile card and the Conquest panel; TBD where there is no figure. */
export function happinessBar(value: number | null, label = 'Happiness'): string {
  if (value === null) return `<div class="happy"><div class="happy-head"><span>${label}</span><span>${tbdHtml('happiness')}</span></div></div>`;
  const v = Math.round(Math.max(0, Math.min(100, value)));
  const tone = v < 35 ? 'low' : v > 65 ? 'high' : 'mid';
  return `<div class="happy ${tone}"><div class="happy-head"><span>${label}</span><span>${v}%</span></div><div class="happy-track" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${v}"><i style="width:${v}%"></i></div></div>`;
}
