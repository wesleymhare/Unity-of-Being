import { HISTORY_ERAS } from './history-eras.ts';

export interface OriginalEraPage {
  HS_STAGES: Record<string, unknown>[];
  HS_ENV?: unknown[];
  HS_IM?: unknown[];
  HS_PAST?: Record<string, unknown>;
  HS_NOW?: number;
}
/** Adapt only this popup's in-memory data; the original archived page remains untouched. */
export function prepareEraPage(original: OriginalEraPage): void {
  while (original.HS_STAGES[original.HS_STAGES.length - 1]?.fork) {
    const last = original.HS_STAGES.length - 1;
    original.HS_STAGES.pop();
    // Some source arrays omit future entries; never truncate an earlier historical entry.
    if (original.HS_ENV && original.HS_ENV.length > last) original.HS_ENV.splice(last, 1);
    if (original.HS_IM && original.HS_IM.length > last) original.HS_IM.splice(last, 1);
    if (original.HS_PAST) delete original.HS_PAST[String(last)];
  }
  for (const extra of HISTORY_ERAS.filter((e) => e.origin === 'owner')) {
    const before = extra.start === 1918 ? 'Depression and total war' : 'Digital globalization and now';
    const at = original.HS_STAGES.findIndex((stage) => stage.n === before);
    if (at < 0 || original.HS_STAGES.some((stage) => stage.n === extra.stage.n)) continue;
    original.HS_STAGES.splice(at, 0, { ...extra.stage, g: 'soc', ya: 2026 - extra.start });
    original.HS_ENV?.splice(at, 0, extra.environmental ?? ''); original.HS_IM?.splice(at, 0, null);
    if (original.HS_PAST) original.HS_PAST = Object.fromEntries(Object.entries(original.HS_PAST).map(([key, value]) => [Number(key) >= at ? String(Number(key) + 1) : key, value]));
  }
  original.HS_NOW = original.HS_STAGES.findIndex((stage) => stage.now);
}
