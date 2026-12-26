/**
 * Worlds without a server (owner, 26 Dec 2026: "save, load, share, collab... forks like github"): a world travels as a
 * file or as a link that holds all of it, opens as a copy of one's own, and two copies can be put together again.
 */
import { importBranch, exportBranch, type Branch } from './edit.ts';

/** Past this many characters, chat programs cut a link short. */
export const LINK_MOST = 30_000;
const pump = async (data: Uint8Array, through: { readable: ReadableStream; writable: WritableStream }): Promise<Uint8Array> => new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(through as ReadableWritablePair)).arrayBuffer());

/** The world as text for a link: packed, without the games played in it, which are long and are kept in files. */
export async function pack(world: Branch): Promise<string> {
  const { plays: _, ...rest } = world, raw = await pump(new TextEncoder().encode(exportBranch(rest as Branch).replace(/\n\s*/g, '')), new CompressionStream('deflate-raw'));
  let text = '';
  for (let i = 0; i < raw.length; i += 8192) text += String.fromCharCode(...raw.subarray(i, i + 8192));
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpack(text: string): Promise<string> {
  const raw = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), reader = new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out: Uint8Array[] = [];
  // A small link can unfold into something huge; no world is longer than this.
  for (let size = 0; ;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 5_000_000) { void reader.cancel(); throw new Error('too large'); } out.push(value); }
  return new Blob(out as BlobPart[]).text();
}
/** The packed world in a link or in the page's own address, if it has one. */
export const packed = (text: string): string | null => /[#&]w=([\w-]+)/.exec(text)?.[1] ?? null;
/** A world from a file's text or from a link. */
export async function read(text: string, version: string): Promise<Branch> {
  const inside = packed(text), json = inside ? await unpack(inside) : text;
  const marks = json.includes('"marks"') ? (await import('./painted/marks.ts')).cleanMarks : undefined;
  return importBranch(json, version, marks);
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/** By key: what only one has is kept, and where both have something else, `theirs` decides. */
const byKey = <T>(a: Record<string, T> | undefined, b: Record<string, T> | undefined, theirs: boolean): Record<string, T> | undefined => (a || b ? { ...(theirs ? a : b), ...(theirs ? b : a) } : undefined);
const clashes = (a: object | undefined, b: object | undefined): number => (a && b ? Object.entries(b).filter(([k, v]) => k in a && !same((a as Record<string, unknown>)[k], v)).length : 0);
const lists = <T>(a: T[] | undefined, b: T[] | undefined, most: number): T[] | undefined => { if (!a || !b) return a ?? b; const have = new Set(a.map((x) => JSON.stringify(x))); return [...a, ...b.filter((x) => !have.has(JSON.stringify(x)))].slice(0, most); };

/** How many things both worlds changed, each in its own way. */
export function conflicts(mine: Branch, theirs: Branch): number {
  const ops = Object.entries(theirs.ops).filter(([k, v]) => { const o = mine.ops[k] as Record<string, unknown> | undefined; return !!o && Object.entries(v).some(([f, x]) => f in o && !same(o[f], x)); }).length;
  return ops + clashes(mine.tiles, theirs.tiles) + clashes(mine.capitals, theirs.capitals) + clashes(mine.towns, theirs.towns) + (mine.eras && theirs.eras && !same(mine.eras, theirs.eras) ? 1 : 0) + lands(mine, theirs).clash;
}
/** Drawn countries by name and first year: one that both have is one country. */
function lands(mine: Branch, theirs: Branch): { clash: number; of: (theirsWin: boolean) => Branch['lands'] } {
  const key = (l: { n: string; y: number; l?: string }): string => `${l.l ?? ''}|${l.n}|${l.y}`, a = new Map((mine.lands ?? []).map((l) => [key(l), l])), b = new Map((theirs.lands ?? []).map((l) => [key(l), l]));
  return { clash: [...b].filter(([k, l]) => a.has(k) && !same(a.get(k), l)).length, of: (win) => { const all = win ? new Map([...a, ...b]) : new Map([...a, ...[...b].filter(([k]) => !a.has(k))]); return all.size ? [...all.values()].slice(0, 300) : undefined; } };
}
/** Puts what is in `theirs` into `mine`. */
export function mergeInto(mine: Branch, theirs: Branch, theirsWin: boolean): void {
  for (const [k, o] of Object.entries(theirs.ops)) mine.ops[k] = theirsWin ? { ...mine.ops[k], ...o } : { ...o, ...mine.ops[k] };
  const next: Partial<Branch> = {
    tiles: byKey(mine.tiles, theirs.tiles, theirsWin), capitals: byKey(mine.capitals, theirs.capitals, theirsWin), happiness: byKey(mine.happiness, theirs.happiness, theirsWin), towns: byKey(mine.towns, theirs.towns, theirsWin),
    lands: lands(mine, theirs).of(theirsWin), notes: lists(mine.notes, theirs.notes, 400), marks: lists(mine.marks, theirs.marks, 3000), pulls: lists(mine.pulls, theirs.pulls, 2000),
    eras: theirsWin ? theirs.eras ?? mine.eras : mine.eras ?? theirs.eras, warmer: theirsWin ? theirs.warmer ?? mine.warmer : mine.warmer ?? theirs.warmer, bounds: theirsWin ? theirs.bounds ?? mine.bounds : mine.bounds ?? theirs.bounds,
    blank: mine.blank || theirs.blank || undefined, blanks: mine.blanks || theirs.blanks ? [...new Set([...(mine.blanks ?? []), ...(theirs.blanks ?? [])])] : undefined,
  };
  for (const [k, v] of Object.entries(next)) if (v === undefined) delete (mine as unknown as Record<string, unknown>)[k]; else (mine as unknown as Record<string, unknown>)[k] = v;
}
