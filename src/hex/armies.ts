/** Troops and tech from the regular polity sheet's own sources, for Tile mode and Conquest. */
import { buildSheet, getCurated } from '../profile';
import { fromRows } from '../game/starting-stats';
import type { PolityRecord } from './board-data.ts';

export interface SheetFigures { troops?: number; tech?: string }
/** What the sheet knows of each polity alive in a year, by Wikidata id. */
export async function sheetFigures(base: string, year: number, records: PolityRecord[]): Promise<Map<string, SheetFigures>> {
  const curated = await getCurated(base), out = new Map<string, SheetFigures>();
  for (const p of records) {
    if (p.g || !p.q || p.s > year || p.e < year || !curated[p.q] || out.has(p.q)) continue;
    const found = fromRows(p.q, year, buildSheet({ year, data: null, wb: null, curated: curated[p.q] }).flatMap((g) => g.rows)).stats[p.q] ?? {};
    const troops = found.army?.[0]?.n, tech = found.tech?.[0]?.v;
    if (troops !== undefined || tech) out.set(p.q, { troops, tech });
  }
  return out;
}
