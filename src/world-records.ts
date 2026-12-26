/**
 * A world's polities, the drawn ones among them, for every mode that works on tiles. A country drawn in the editor
 * (src/borders.ts) joins the list of real records as one more record with a border of its own (`ring`), so Tiles,
 * Strategy and Painted hold it, colour it and play it like any other. On a blank slate the real ones hold no land.
 */
import type { PolityRecord } from './hex/board-data.ts';
import { MAX_YEAR, type Branch, type Land } from './edit.ts';

const real = new WeakMap<PolityRecord[], PolityRecord[]>();
const drawn = new WeakMap<Land[], Map<string, PolityRecord[]>>(), NONE: Land[] = [];
const stamp = new WeakMap<PolityRecord[], number>();
let stamps = 0;

/** Real records, then the world's drawn countries. The same list comes back until something in it changes. */
export function worldRecords(records: PolityRecord[], world: Pick<Branch, 'lands' | 'blank'> | null | undefined): PolityRecord[] {
  const blank = !!world?.blank, lands = world?.lands ?? NONE;
  if (!blank && !lands.some((l) => !l.l)) return records;
  if (!stamp.has(records)) stamp.set(records, ++stamps);
  let kept = drawn.get(lands);
  if (!kept) drawn.set(lands, (kept = new Map()));
  const key = `${stamp.get(records)}${blank}`;
  let out = kept.get(key);
  if (!out) {
    out = blank ? records.map((p) => ({ ...p, off: true })) : records.slice();
    for (const l of lands) {
      if (l.l) continue;
      const k = out.length;
      out.push({ k, n: l.n, q: `drawn:${l.n}`, c: l.c, s: l.y, e: l.e ?? MAX_YEAR, sz: 0, ring: l.r });
    }
    real.set(out, records);
    kept.set(key, out);
  }
  return out;
}
/** The list as history has it. */
export const realRecords = (records: PolityRecord[]): PolityRecord[] => real.get(records) ?? records;
