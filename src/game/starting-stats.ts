/** Conquest consumes the exact rows selected by the regular polity sheet. */
import { buildSheet, getCurated, getMaddison, getProfileData, getWorldBank, maddisonCode, type ProfileRow } from '../profile';
import { getInfobox, wikiTitle } from '../wiki';
import { organiseInfobox } from '../infobox-map';
import type { Stats } from './sim';
import { parseEra, BETWEEN_ERAS } from '../history-eras';
import type { Polity } from './scenario';

export interface StartingStats { stats: Stats; rows: ProfileRow[]; missing: string[] }
export function fromRows(key: string, year: number, rows: ProfileRow[]): StartingStats {
  const fields = { population: 'Population', army: 'Standing troops', wealth: 'Wealth', tech: 'Tech era' } as const;
  const values: Stats[string] = {}, missing: string[] = [];
  for (const [field, label] of Object.entries(fields)) {
    const row = rows.find((r) => r.label === label);
    const tech = field === 'tech' ? (row?.value.split('·')[0].trim() === BETWEEN_ERAS ? BETWEEN_ERAS : parseEra(row?.value ?? '')?.label) : undefined;
    // Modern-border population and unverified AI entries are not historical-polity figures.
    const usable = row && !row.far && !/today['’]s borders/.test(row.note ?? '') && (field === 'tech' ? !!tech : row.number !== undefined && Number.isFinite(row.number) && row.number >= 0);
    if (!usable) { missing.push(label); continue; }
    values[field as keyof typeof fields] = [{ y: year, v: field === 'tech' ? tech! : row.value, n: row.number }];
  }
  return { stats: { [key]: values }, rows: rows.filter((r) => Object.values(fields).includes(r.label as typeof fields[keyof typeof fields])), missing };
}
export async function startingStats(base: string, polity: Polity, year: number, signal: AbortSignal): Promise<StartingStats> {
  const [curated, maddison, data, infobox] = await Promise.all([
    getCurated(base), getMaddison(base),
    polity.q ? getProfileData(polity.q, signal).catch(() => null) : Promise.resolve(null),
    polity.w ? getInfobox(wikiTitle(polity.w) ?? polity.w, signal).then(organiseInfobox).catch(() => undefined) : Promise.resolve(undefined),
  ]);
  const wb = await getWorldBank(data?.iso, signal).catch(() => null);
  const code = maddisonCode(polity.q, data?.iso);
  const rows = buildSheet({ year, data, wb, curated: curated[polity.q], maddison: code ? maddison[code] : undefined, infobox }).flatMap((g) => g.rows);
  return fromRows(polity.q || polity.n, year, rows);
}
