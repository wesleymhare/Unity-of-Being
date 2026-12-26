/**
 * The eras a world has (owner, 26 Dec 2026: "make eras editable in edit mode too"). History's own (src/history-eras.ts)
 * stay as they are, and everything that is counted by era, such as research and yields, goes on using them; what a
 * world changes is what its eras are called, when they begin and end, their colour and what is written about them.
 */
import { HISTORY_ERAS } from './history-eras.ts';
import { MAX_YEAR, MIN_YEAR, type Era } from './edit.ts';

const band = (i: number): string => { const h = (i * 47 + 20) % 360, f = (n: number): string => { const k = (n + h / 30) % 12, a = 0.26 * 0.33; return Math.round(255 * (0.33 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
/** History's eras within the years of the map. */
export const REAL: Era[] = HISTORY_ERAS.filter((e) => e.end >= MIN_YEAR && e.start <= MAX_YEAR).map((e, i, all) => ({ n: e.label, s: Math.max(MIN_YEAR, e.start), e: Math.min(MAX_YEAR, all[i + 1] ? all[i + 1].start - 1 : e.end), c: band(i) }));
const at = (list: Era[], year: number): number => list.findIndex((x) => x.s <= year && year <= x.e);
export const eraIndex = at;

/** One era changed: its neighbours give way or follow, so no year is in two eras and none is left between them. */
export function changeEra(list: Era[], i: number, next: Era): Era[] {
  const s = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.min(next.s, next.e))), e = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.max(next.s, next.e))), out: Era[] = [];
  const first = i === 0 ? MIN_YEAR : s, last = i === list.length - 1 ? MAX_YEAR : e;
  list.forEach((x, k) => {
    if (k === i) out.push({ ...next, s: first, e: last });
    else if (k < i) { const end = k === i - 1 ? first - 1 : Math.min(x.e, first - 1); if (x.s <= end) out.push({ ...x, e: end }); } else { const from = k === i + 1 ? last + 1 : Math.max(x.s, last + 1); if (from <= x.e) out.push({ ...x, s: from }); }
  });
  // An era pushed out altogether leaves its years to the one that pushed.
  out.forEach((x, k) => { if (k && out[k - 1].e < x.s - 1) { if (x.n === next.n) x.s = out[k - 1].e + 1; else out[k - 1].e = x.s - 1; } });
  if (out.length) { out[0].s = MIN_YEAR; out[out.length - 1].e = MAX_YEAR; }
  return out;
}
/** Cuts the era in two at a year. */
export function splitEra(list: Era[], year: number): Era[] {
  const i = at(list, year), x = list[i];
  if (!x || year <= x.s) return list;
  const n = parseInt(x.c.slice(1), 16), c = `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.min(255, v + 34).toString(16).padStart(2, '0')).join('')}`;
  return [...list.slice(0, i), { ...x, e: year - 1 }, { n: 'New era', s: year, e: x.e, c }, ...list.slice(i + 1)];
}
/** Takes an era out; the one before it, or after it, has its years. */
export function dropEra(list: Era[], i: number): Era[] {
  if (list.length < 2) return list;
  return list.flatMap((x, k) => (k === i ? [] : k === i - 1 ? [{ ...x, e: list[i].e }] : i === 0 && k === 1 ? [{ ...x, s: list[0].s }] : [x]));
}
