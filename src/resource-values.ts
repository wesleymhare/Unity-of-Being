import { shortNumber } from './stat-strip.ts';
import { eraAt } from './history-eras.ts';

export type ResourceKind = 'production' | 'food' | 'luxuries';

export interface ResourceReading {
  value: number;
  unit: string;
  year: number;
  from: number;
  to: number;
  detail: string;
}

/** National observations grouped by polity and era. Bounds follow the dated map record. */
type Readings = Partial<Record<ResourceKind, ResourceReading>>;
export type ResourceValues = Record<string, Record<string, Readings>>;

export function resourceAt(resources: ResourceValues | undefined, qid: string | null | undefined, year: number) {
  const era = eraAt(year);
  const entry = qid && era ? resources?.[qid]?.[era.id] : undefined;
  if (!entry) return undefined;
  const active = (reading: ResourceReading | undefined) =>
    reading && reading.from <= year && year <= reading.to ? reading : undefined;
  return { production: active(entry.production), food: active(entry.food), luxuries: active(entry.luxuries) };
}

export function resourceLabel(reading: ResourceReading | undefined): string | null {
  if (!reading) return null;
  return reading.unit === '% of GDP'
    ? `${Number(reading.value.toFixed(1))}%`
    : `${shortNumber(reading.value)} ${reading.unit}`;
}

export function resourceTitle(reading: ResourceReading | undefined, polity: string): string | undefined {
  return reading
    ? `${polity} · National observation, ${reading.year} · ${reading.value.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${reading.unit} · ${reading.detail}`
    : undefined;
}
