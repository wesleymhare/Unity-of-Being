/**
 * Edit mode, phase 1: alt-history branches kept in the browser (docs/PLAN-EDIT-MODE.md).
 *
 * A branch never changes the real data. It is a small list of overrides, one per real polity record,
 * applied on top when drawing: rename, recolour, change the years, or hide. This file holds the
 * data model, validation, import/export and storage; it knows nothing about the map.
 */

import { cleanPlays, type Play } from './plays.ts';
import type { Mood } from './hex/happiness.ts';
import type { Mark } from './painted/marks.ts';

/** Overrides for one real polity or province record. Absent fields mean "as in the real data". */
/** One line of an info box: what it is, and what it says. */
export type Fact = [string, string];
export const MAX_FACTS = 60;
export interface Override {
  name?: string;
  colour?: string;
  from?: number;
  to?: number;
  hide?: boolean;
  /** Polities only: replace the polity with its provinces, each drawn as a polity of its own. */
  split?: boolean;
  /** Polities only: the class it has under Ideologies and Worldviews (a theme id of src/thematic.ts). */
  rule?: string;
  faith?: string;
  /** Lines of its info box that were changed or added (src/facts.ts); an empty one is a line taken out. */
  facts?: Fact[];
  /** What the world's maker wrote about it: its ruler, its capital, its story. */
  lore?: string;
}

export interface Branch {
  id: string;
  name: string;
  created: number;
  updated: number;
  /** The branch this was duplicated from, if any. */
  parent?: string;
  /** Size of the real polity data when the branch was last saved, to warn after a rebuild. */
  baseVersion: string;
  /** Overrides keyed by `recordKey` (polities) or `subKey` (provinces). */
  ops: Record<string, Override>;
  /** Tiles view: painted tiles, keyed by hex index. `o` is the polity identity (`polityId`), `y` the year
   *  painted; the tile belongs to that polity from `y` on, in every year that polity exists. */
  tiles?: Record<string, TileEdit>;
  /** Tiles view: each polity's chosen capital, as the hex index of a city tile, keyed by `polityId`. */
  capitals?: Record<string, number>;
  /** Tiles set to another happiness than the 50% everything starts at, keyed by hex index. */
  happiness?: Record<string, Mood>;
  /** Painted by hand in Painted: country, coasts, towns, landmarks and names, in the order they were made. */
  marks?: Mark[];
  /** Cities built up in Street, keyed by place and year ("Paris, 1900"). */
  towns?: Record<string, StreetTown>;
  /** The part of the earth and the years this world is kept to; everything else is left out. */
  bounds?: Bounds;
  /** Degrees Celsius warmer (+) or colder (-) than the real climate, in every year. */
  warmer?: number;
  /** Countries drawn by hand (src/borders.ts), and whether the real ones are put away. */
  lands?: Land[];
  blank?: boolean;
  /** The Learn lenses other than Polities whose own areas are put away. */
  blanks?: string[];
  /** Lines, pins, names and arrows put on the map (src/desk.ts). */
  notes?: Note[];
  /** Land that changed hands when a border was moved (src/pulls.ts). */
  pulls?: Pull[];
  /** The eras of this world, when they are not history's (src/eras.ts). */
  eras?: Era[];
  /** How many changes its maker made, for the count at the top. */
  did?: number;
  /** Games played in this world, to watch back (src/plays.ts). */
  plays?: Play[];
}

/** A drawn country: name, colour, the years it holds, and its border as [lng, lat] points, not closed. */
export interface Land { n: string; c: string; y: number; e?: number; r: [number, number][]; /** The Learn lens it was drawn in; none for a country. */ l?: string; /** What its maker wrote about it. */ t?: string; /** Its info box. */ f?: Fact[] }
/** An era of a world: its name, first and last year, colour, and what its maker wrote about it. */
export interface Era { n: string; s: number; e: number; c: string; t?: string }
export const MAX_ERAS = 200;
/** From year `y` on, the land inside `r` belongs to `o` (a polity's id, or NOBODY). */
export interface Pull { o: string; y: number; r: [number, number][] }
export const MAX_PULLS = 2000;
export const LAND_LENSES = ['peoples', 'societies', 'ideologies', 'worldviews', 'biomes'], MAX_NOTES = 400, MAX_LORE = 4000;
/** A mark on the map: `p` holds one point for a pin or a name, and the whole way for a line or an arrow. */
export interface Note { k: NoteKind; n: string; c: string; y: number; e?: number; p: [number, number][]; t?: string; f?: Fact[] }
export type NoteKind = 'line' | 'arrow' | 'pin' | 'name';
export const MAX_LANDS = 300, MAX_LAND_POINTS = 600;

/** `area` is a ring of [lng, lat] corners, not closed and not across the 180th meridian. */
export interface Bounds { area?: [number, number][]; from?: number; to?: number }
export const MAX_CORNERS = 400, MAX_WARMER = 8;

/** A city as Street left it: `h` its tile, `y` the year it holds from, `f` its people against the town Street hands out. */
export interface StreetTown { n: string; h: number; y: number; f: number; mood: number; lng: number; lat: number; /** People, for a city founded in Street where the map had none. */ p?: number; /** The style most of it is built in (Street's ages and packs); left out for today's. */ s?: string }
export const TOWN_LEAST = 0.5, TOWN_MOST = 5, MAX_TOWNS = 500;
/** The owner of a tile that a world has taken from everybody. */
export const NOBODY = '-';
export interface TileEdit { o: string; y: number }
/** Identity of a polity across its year-by-year records: its Wikidata id, else its name. */
export const polityId = (p: { q?: string; n: string }): string => p.q || p.n;
export const MAX_TILE_EDITS = 100000;

export const FORMAT = 'unity-of-being-branch';
export const FORMAT_VERSION = 1;
export const MAX_OPS = 5000;
export const MAX_NAME = 80;
export const MIN_YEAR = -3400;
export const MAX_YEAR = 2026;

export interface RecordLike {
  n: string;
  s: number;
  e: number;
}

/** Stable name of a real polity record; it survives rebuilds that keep the record's name and years. */
export const recordKey = (p: RecordLike): string => `${p.n}|${p.s}|${p.e}`;
/** The same for a province (administrative subdivision): parent polity, name and years. */
export const subKey = (p: RecordLike & { p: string }): string => `sub:${p.p}|${p.n}|${p.s}|${p.e}`;

const COLOUR = /^#[0-9a-f]{6}$/i;

export const isEmptyOverride = (o: Override): boolean =>
  o.name === undefined && o.colour === undefined && o.from === undefined && o.to === undefined && !o.hide && !o.split && !o.rule && !o.faith && !o.lore && !o.facts;

/** A clean copy of an override with only valid fields, or null when nothing is left. */
export function cleanOverride(input: unknown, real?: RecordLike & { c?: string }): Override | null {
  if (typeof input !== 'object' || input === null) return null;
  const raw = input as Record<string, unknown>;
  const out: Override = {};
  if (typeof raw.name === 'string') {
    const name = raw.name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    if (name && (!real || name !== real.n)) out.name = name;
  }
  if (typeof raw.colour === 'string' && COLOUR.test(raw.colour) && (!real?.c || raw.colour.toLowerCase() !== real.c.toLowerCase())) out.colour = raw.colour.toLowerCase();
  const year = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(MAX_YEAR, Math.max(MIN_YEAR, Math.round(v))) : undefined;
  const from = year(raw.from);
  const to = year(raw.to);
  if (from !== undefined && (!real || from !== real.s)) out.from = from;
  if (to !== undefined && (!real || to !== real.e)) out.to = to;
  if (raw.hide === true) out.hide = true;
  if (raw.split === true) out.split = true;
  for (const key of ['rule', 'faith'] as const) if (typeof raw[key] === 'string' && /^[a-zA-Z]{1,40}$/.test(raw[key])) out[key] = raw[key];
  if (typeof raw.lore === 'string' && raw.lore.trim()) out.lore = raw.lore.trim().slice(0, MAX_LORE);
  const facts = cleanFacts(raw.facts);
  if (facts) out.facts = facts;
  return isEmptyOverride(out) ? null : out;
}

/** The years a record covers once overrides are applied (swapped if the user entered them backwards). */
export function effectiveYears(real: RecordLike, o: Override | undefined): { s: number; e: number } {
  const s = o?.from ?? real.s;
  const e = o?.to ?? real.e;
  return s <= e ? { s, e } : { s: e, e: s };
}

export function newBranch(name: string, baseVersion: string, parent?: Branch): Branch {
  const now = Date.now();
  return {
    id: `b${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, MAX_NAME) || 'Untitled world',
    created: now,
    updated: now,
    parent: parent?.id,
    baseVersion,
    ops: parent ? structuredClone(parent.ops) : {},
    ...(parent?.tiles ? { tiles: structuredClone(parent.tiles) } : {}),
    ...(parent?.capitals ? { capitals: structuredClone(parent.capitals) } : {}),
    ...(parent?.marks ? { marks: structuredClone(parent.marks) } : {}),
    ...(parent?.happiness ? { happiness: structuredClone(parent.happiness) } : {}),
    ...(parent?.towns ? { towns: structuredClone(parent.towns) } : {}),
    ...(parent?.bounds ? { bounds: structuredClone(parent.bounds) } : {}),
    ...(parent?.lands ? { lands: structuredClone(parent.lands) } : {}),
    ...(parent?.blank ? { blank: true } : {}),
    ...(parent?.blanks ? { blanks: [...parent.blanks] } : {}),
    ...(parent?.pulls ? { pulls: structuredClone(parent.pulls) } : {}),
    ...(parent?.eras ? { eras: structuredClone(parent.eras) } : {}),
    ...(parent?.did ? { did: parent.did } : {}),
    ...(parent?.notes ? { notes: structuredClone(parent.notes) } : {}),
    ...(parent?.plays ? { plays: structuredClone(parent.plays) } : {}),
    ...(parent?.warmer ? { warmer: parent.warmer } : {}),
  };
}

/** A world's area and years from untrusted input, or undefined when nothing is limited. */
export function cleanBounds(input: unknown): Bounds | undefined {
  if (typeof input !== 'object' || input === null) return undefined;
  const raw = input as { area?: unknown; from?: unknown; to?: unknown }, out: Bounds = {};
  if (Array.isArray(raw.area)) {
    const area = raw.area.slice(0, MAX_CORNERS).filter((p): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v)))
      .map(([x, y]): [number, number] => [Math.max(-180, Math.min(180, Math.round(x * 1000) / 1000)), Math.max(-85, Math.min(85, Math.round(y * 1000) / 1000))]);
    if (area.length >= 3) out.area = area;
  }
  const year = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.max(MIN_YEAR, Math.min(MAX_YEAR, Math.round(v))) : undefined);
  const a = year(raw.from) ?? MIN_YEAR, b = year(raw.to) ?? MAX_YEAR, from = Math.min(a, b), to = Math.max(a, b);
  if (from > MIN_YEAR) out.from = from;
  if (to < MAX_YEAR) out.to = to;
  return Object.keys(out).length ? out : undefined;
}
/** Street's cities from untrusted input. */
export function cleanTowns(input: unknown): Record<string, StreetTown> | undefined {
  if (typeof input !== 'object' || input === null) return undefined;
  const out: Record<string, StreetTown> = {}, ok = (v: unknown, a: number, b: number): v is number => typeof v === 'number' && v >= a && v <= b;
  for (const [key, value] of Object.entries(input as Record<string, unknown>).slice(0, MAX_TOWNS)) {
    const t = value as Partial<StreetTown> | null;
    if (!key || key.length > 80 || key === '__proto__' || !t || typeof t.n !== 'string' || !ok(t.h, 0, 9999999) || !ok(t.y, MIN_YEAR, MAX_YEAR) || !ok(t.f, 0, 1e6) || !ok(t.mood, 0, 100) || !ok(t.lng, -180, 180) || !ok(t.lat, -90, 90)) continue;
    out[key] = { n: t.n.slice(0, 60), h: Math.round(t.h), y: Math.round(t.y), f: Math.max(TOWN_LEAST, Math.min(TOWN_MOST, t.f)), mood: Math.round(t.mood), lng: t.lng, lat: t.lat, ...(ok(t.p, 1, 5e7) ? { p: Math.round(t.p) } : {}), ...(typeof t.s === 'string' && /^[a-z]{1,20}$/.test(t.s) ? { s: t.s } : {}) };
  }
  return Object.keys(out).length ? out : undefined;
}
/** Info box lines from untrusted input. */
export function cleanFacts(input: unknown): Fact[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const out = new Map<string, string>();
  for (const f of input.slice(0, MAX_FACTS) as unknown[]) if (Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string' && f[0].trim()) out.set(f[0].trim().slice(0, 40), f[1].slice(0, 400));
  return out.size ? [...out] : undefined;
}
/** Eras from untrusted input: in order, none over another. */
export function cleanEras(input: unknown): Era[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= MIN_YEAR && v <= MAX_YEAR, out: Era[] = [];
  for (const x of (input.slice(0, MAX_ERAS) as Partial<Era>[]).filter((e) => e && ok(e.s) && ok(e.e) && e.s <= e.e && typeof e.n === 'string' && typeof e.c === 'string' && COLOUR.test(e.c)).sort((a, b) => a.s! - b.s!)) if (!out.length || x.s! > out[out.length - 1].e) out.push({ n: x.n!.slice(0, 60), s: x.s!, e: x.e!, c: x.c!, ...(typeof x.t === 'string' && x.t.trim() ? { t: x.t.slice(0, MAX_LORE) } : {}) });
  return out.length ? out : undefined;
}
/** Moved borders from untrusted input. */
export function cleanPulls(input: unknown): Pull[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const out: Pull[] = [];
  for (const raw of input.slice(0, MAX_PULLS) as Partial<Pull>[]) {
    if (!raw || typeof raw.o !== 'string' || !raw.o || raw.o.length > 200 || typeof raw.y !== 'number' || !(raw.y >= MIN_YEAR && raw.y <= MAX_YEAR) || !Array.isArray(raw.r)) continue;
    const r = raw.r.slice(0, MAX_LAND_POINTS).filter((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90).map(([x, y]): [number, number] => [x, y]);
    if (r.length > 2) out.push({ o: raw.o, y: Math.round(raw.y), r });
  }
  return out.length ? out : undefined;
}
/** Drawn countries from untrusted input. */
export function cleanLands(input: unknown): Land[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const year = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= MIN_YEAR && v <= MAX_YEAR, out: Land[] = [];
  for (const raw of input.slice(0, MAX_LANDS) as Partial<Land>[]) {
    if (!raw || typeof raw.n !== 'string' || typeof raw.c !== 'string' || !COLOUR.test(raw.c) || !year(raw.y) || !Array.isArray(raw.r)) continue;
    const r = raw.r.slice(0, MAX_LAND_POINTS).filter((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === 'number' && Number.isFinite(v)) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90).map(([x, y]): [number, number] => [x, y]);
    if (r.length > 2) out.push({ n: raw.n.slice(0, 60), c: raw.c, y: Math.round(raw.y), ...(year(raw.e) && raw.e >= raw.y ? { e: Math.round(raw.e) } : {}), r, ...(typeof raw.l === 'string' && LAND_LENSES.includes(raw.l) ? { l: raw.l } : {}), ...(typeof raw.t === 'string' && raw.t.trim() ? { t: raw.t.slice(0, MAX_LORE) } : {}), ...(cleanFacts(raw.f) ? { f: cleanFacts(raw.f) } : {}) });
  }
  return out.length ? out : undefined;
}
/** Marks on the map from untrusted input. */
export function cleanNotes(input: unknown): Note[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const year = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= MIN_YEAR && v <= MAX_YEAR, out: Note[] = [];
  for (const raw of input.slice(0, MAX_NOTES) as Partial<Note>[]) {
    if (!raw || !['line', 'arrow', 'pin', 'name'].includes(raw.k as string) || typeof raw.n !== 'string' || typeof raw.c !== 'string' || !COLOUR.test(raw.c) || !year(raw.y) || !Array.isArray(raw.p)) continue;
    const p = raw.p.slice(0, MAX_LAND_POINTS).filter((q) => Array.isArray(q) && q.length === 2 && q.every((v) => typeof v === 'number' && Number.isFinite(v)) && Math.abs(q[0]) <= 180 && Math.abs(q[1]) <= 90).map(([x, y]): [number, number] => [x, y]);
    if (p.length < (raw.k === 'pin' || raw.k === 'name' ? 1 : 2)) continue;
    out.push({ k: raw.k!, n: raw.n.slice(0, 60), c: raw.c, y: Math.round(raw.y), ...(year(raw.e) && raw.e >= raw.y ? { e: Math.round(raw.e) } : {}), p, ...(typeof raw.t === 'string' && raw.t.trim() ? { t: raw.t.slice(0, MAX_LORE) } : {}), ...(cleanFacts(raw.f) ? { f: cleanFacts(raw.f) } : {}) });
  }
  return out.length ? out : undefined;
}
export const cleanWarmer = (v: unknown): number | undefined =>
  (typeof v === 'number' && Number.isFinite(v) && Math.round(v * 2) !== 0 ? Math.max(-MAX_WARMER, Math.min(MAX_WARMER, Math.round(v * 2) / 2)) : undefined);

/** Valid tile edits, capitals and happiness from untrusted input (import). */
export function cleanTileEdits(tiles: unknown, capitals: unknown, happiness?: unknown): Pick<Branch, 'tiles' | 'capitals' | 'happiness'> {
  const out: Pick<Branch, 'tiles' | 'capitals' | 'happiness'> = {};
  const isHex = (key: string): boolean => /^\d{1,7}$/.test(key);
  if (happiness && typeof happiness === 'object') {
    const h: Record<string, Mood> = {};
    for (const [key, value] of Object.entries(happiness as Record<string, unknown>).slice(0, MAX_TILE_EDITS)) {
      const m = value as { v?: unknown; y?: unknown } | null;
      if (!isHex(key) || !m || typeof m.v !== 'number' || !Number.isFinite(m.v) || typeof m.y !== 'number' || !Number.isFinite(m.y)) continue;
      h[key] = { v: Math.round(Math.max(0, Math.min(100, m.v))), y: Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, m.y))) };
    }
    if (Object.keys(h).length) out.happiness = h;
  }
  if (tiles && typeof tiles === 'object') {
    const t: Record<string, TileEdit> = {};
    for (const [key, value] of Object.entries(tiles as Record<string, unknown>).slice(0, MAX_TILE_EDITS)) {
      const v = value as { o?: unknown; y?: unknown } | null;
      if (!isHex(key) || !v || typeof v.o !== 'string' || !v.o || v.o.length > 200 || typeof v.y !== 'number' || !Number.isFinite(v.y)) continue;
      t[key] = { o: v.o, y: Math.round(Math.max(MIN_YEAR, Math.min(MAX_YEAR, v.y))) };
    }
    if (Object.keys(t).length) out.tiles = t;
  }
  if (capitals && typeof capitals === 'object') {
    const c: Record<string, number> = {};
    for (const [key, value] of Object.entries(capitals as Record<string, unknown>).slice(0, MAX_OPS)) {
      if (!key || key.length > 200 || key === '__proto__' || typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 9999999) continue;
      c[key] = value;
    }
    if (Object.keys(c).length) out.capitals = c;
  }
  return out;
}

/** How many overrides point at records that no longer exist in the real data. */
export function missingKeys(branch: Branch, known: Set<string>): string[] {
  return Object.keys(branch.ops).filter((key) => !known.has(key));
}

// ---- Export and import ----------------------------------------------------------------------

export function exportBranch(branch: Branch): string {
  return JSON.stringify({ format: FORMAT, version: FORMAT_VERSION, branch }, null, 1);
}

export class ImportError extends Error {}

/** Validate a file's text and return a new branch with a fresh id. Throws ImportError with a plain message. */
export function importBranch(text: string, baseVersion: string, cleanMarks: (input: unknown) => Mark[] = () => []): Branch {
  if (text.length > 5_000_000) throw new ImportError('That file is too large to be a branch.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError('That file is not valid JSON.');
  }
  const file = data as { format?: unknown; version?: unknown; branch?: unknown } | null;
  if (!file || file.format !== FORMAT) throw new ImportError('That is not a Unity of Being branch file.');
  if (typeof file.version !== 'number' || file.version > FORMAT_VERSION) {
    throw new ImportError('That branch was saved by a newer version of the site.');
  }
  const src = file.branch as { name?: unknown; ops?: unknown; baseVersion?: unknown; tiles?: unknown; capitals?: unknown; happiness?: unknown; marks?: unknown; bounds?: unknown; warmer?: unknown; towns?: unknown } | null;
  if (!src || typeof src !== 'object' || typeof src.ops !== 'object' || src.ops === null) {
    throw new ImportError('The branch in that file is damaged.');
  }
  const entries = Object.entries(src.ops as Record<string, unknown>);
  if (entries.length > MAX_OPS) throw new ImportError(`That branch has more than ${MAX_OPS} edits.`);
  const branch = newBranch(typeof src.name === 'string' ? src.name : 'Imported world', baseVersion);
  if (typeof src.baseVersion === 'string') branch.baseVersion = src.baseVersion.slice(0, 40);
  for (const [key, value] of entries) {
    if (typeof key !== 'string' || key.length > 200 || key === '__proto__') continue;
    const clean = cleanOverride(value);
    if (clean) branch.ops[key] = clean;
  }
  Object.assign(branch, cleanTileEdits(src.tiles, src.capitals, src.happiness));
  const marks = cleanMarks(src.marks);
  if (marks.length) branch.marks = marks;
  const bounds = cleanBounds(src.bounds), warmer = cleanWarmer(src.warmer);
  const towns = cleanTowns(src.towns);
  if (towns) branch.towns = towns;
  if (bounds) branch.bounds = bounds;
  if (warmer) branch.warmer = warmer;
  const lands = cleanLands((src as { lands?: unknown }).lands);
  if (lands) branch.lands = lands;
  const plays = cleanPlays((src as { plays?: unknown }).plays);
  if (plays) branch.plays = plays;
  if ((src as { blank?: unknown }).blank === true) branch.blank = true;
  const blanks = (src as { blanks?: unknown }).blanks, notes = cleanNotes((src as { notes?: unknown }).notes);
  if (Array.isArray(blanks)) { const list = LAND_LENSES.filter((l) => blanks.includes(l)); if (list.length) branch.blanks = list; }
  if (notes) branch.notes = notes;
  const pulls = cleanPulls((src as { pulls?: unknown }).pulls);
  if (pulls) branch.pulls = pulls;
  const eras = cleanEras((src as { eras?: unknown }).eras);
  if (eras) branch.eras = eras;
  const did = (src as { did?: unknown }).did;
  if (typeof did === 'number' && did > 0 && did < 1e6) branch.did = Math.round(did);
  return branch;
}

// ---- Storage (IndexedDB, falling back to memory when the browser blocks it) ------------------

const DB_NAME = 'unity-of-being-edit';
const STORE = 'branches';
const CURRENT_KEY = 'uob-edit-current';
const memory = new Map<string, Branch>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function run<T>(db: IDBDatabase, mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = work(db.transaction(STORE, mode).objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** True when branches survive a reload (IndexedDB works); false when they only last this visit. */
export let persistent = true;

export async function listBranches(): Promise<Branch[]> {
  const db = await openDb();
  if (!db) {
    persistent = false;
    return [...memory.values()];
  }
  try {
    return await run<Branch[]>(db, 'readonly', (store) => store.getAll());
  } catch {
    persistent = false;
    return [...memory.values()];
  }
}

export async function saveBranch(branch: Branch): Promise<void> {
  branch.updated = Date.now();
  memory.set(branch.id, branch);
  const db = await openDb();
  if (!db) {
    persistent = false;
    return;
  }
  try {
    await run(db, 'readwrite', (store) => store.put(branch));
  } catch {
    persistent = false;
  }
}

export async function deleteBranch(id: string): Promise<void> {
  memory.delete(id);
  const db = await openDb();
  if (!db) return;
  try {
    await run(db, 'readwrite', (store) => store.delete(id));
  } catch {
    persistent = false;
  }
}

export function getCurrentId(): string | null {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
}

export function setCurrentId(id: string | null): void {
  try {
    if (id) localStorage.setItem(CURRENT_KEY, id);
    else localStorage.removeItem(CURRENT_KEY);
  } catch {
    // storage blocked: the choice just is not remembered
  }
}
