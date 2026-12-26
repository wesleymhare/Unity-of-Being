/**
 * What was played in a world, kept as a log so it can be watched back (owner, 25 Dec 2026: "when u play it saves ur
 * gameplay as like edits and u can play it all back", counted apart from the edits). No map or page in here, so
 * data/test-plays.mjs can run it.
 */
import type { Branch, TileEdit } from './edit.ts';

/** Land changing hands in one year: the year, the taker (index in `who`), the hexes. */
export type Taking = [year: number, who: number, hexes: number[]];
export interface Play {
  /** When it was started, in milliseconds: what tells one play from another. */
  id: number;
  /** The nation played. */
  n: string;
  from: number;
  to: number;
  who: { k: string; n: string; c: string }[];
  log: Taking[];
}
/** Seconds of the fronts game that make a year. A turn of the armies game is a year too. */
export const YEAR_SECONDS = 10;
const MAX_PLAYS = 40, MAX_TAKINGS = 20000, MAX_HEXES = 200000;

/** The parts of a game the log needs. */
export interface Played {
  owner: Int32Array;
  board: { hexes: ArrayLike<number> };
  nations: { id: number; key: string; name: string; colour: string }[];
}

/** Follows one game. `see` is called as it goes on; it writes down whatever changed hands since the last time. */
export function recorder(game: Played, nation: string, from: number, id: number) {
  const last = game.owner.slice(), play: Play = { id, n: nation, from, to: from, who: [], log: [] }, index = new Map<number, number>();
  let held = 0;
  return {
    play,
    see(year: number): void {
      play.to = Math.max(play.to, Math.floor(year));
      const taken = new Map<number, number[]>();
      for (let t = 0; t < last.length; t++) {
        const o = game.owner[t];
        if (o === last[t]) continue;
        last[t] = o;
        if (!o) continue;
        const list = taken.get(o);
        if (list) list.push(game.board.hexes[t]); else taken.set(o, [game.board.hexes[t]]);
      }
      for (const [o, hexes] of taken) {
        let w = index.get(o);
        if (w === undefined) { const n = game.nations[o - 1]; w = play.who.push({ k: n.key, n: n.name, c: n.colour }) - 1; index.set(o, w); }
        const tail = play.log[play.log.length - 1];
        if (held >= MAX_HEXES) return;
        held += hexes.length;
        if (tail && tail[0] === play.to && tail[1] === w) tail[2].push(...hexes);
        else if (play.log.length < MAX_TAKINGS) play.log.push([play.to, w, hexes]);
      }
    },
    /** Land edited in another mode while the game waited is no conquest: start watching from how things stand. */
    skip(): void { last.set(game.owner); },
  };
}

/** Years played in a world and the span they cover, or null when nobody played. */
export function yearsPlayed(plays: Play[] | undefined): { years: number; from: number; to: number } | null {
  const real = (plays ?? []).filter((p) => p.to > p.from || p.log.length);
  if (!real.length) return null;
  return { years: real.reduce((sum, p) => sum + Math.max(1, p.to - p.from), 0), from: Math.min(...real.map((p) => p.from)), to: Math.max(...real.map((p) => p.to)) };
}
/** How many of a world's tiles were given by hand: those won in play are not edits. */
export function editedTiles(world: Pick<Branch, 'tiles' | 'plays'>): number {
  const won = new Map<string, string>();
  for (const p of world.plays ?? []) for (const [, w, hexes] of p.log) for (const h of hexes) won.set(String(h), p.who[w].k);
  return Object.entries(world.tiles ?? {} as Record<string, TileEdit>).filter(([h, e]) => won.get(h) !== e.o).length;
}
/** Who holds each hex that ever changed hands, once every taking up to `year` is done. */
export function heldAt(play: Play, year: number): Map<number, number> {
  const out = new Map<number, number>();
  for (const [y, w, hexes] of play.log) { if (y > year) break; for (const h of hexes) out.set(h, w); }
  return out;
}

/** Reads plays from a file, keeping only what is well formed. */
export function cleanPlays(input: unknown): Play[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const whole = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v), text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200;
  const out: Play[] = [];
  for (const raw of input.slice(0, MAX_PLAYS) as Partial<Play>[]) {
    if (!raw || !whole(raw.id) || !text(raw.n) || !whole(raw.from) || !whole(raw.to) || raw.to < raw.from || !Array.isArray(raw.who) || !Array.isArray(raw.log)) continue;
    const who = raw.who.filter((w) => w && text(w.k) && text(w.n) && /^#[0-9a-f]{3,8}$|^(rgb|hsl)a?\([\d\s.,%/a-z]+\)$/i.test(w.c)).map(({ k, n, c }) => ({ k, n, c }));
    if (who.length !== raw.who.length) continue;
    let room = MAX_HEXES;
    const log: Taking[] = [];
    for (const e of raw.log.slice(0, MAX_TAKINGS)) {
      if (!Array.isArray(e) || !whole(e[0]) || !whole(e[1]) || !who[e[1]] || !Array.isArray(e[2]) || !e[2].every((h) => whole(h) && h >= 0)) continue;
      if ((room -= e[2].length) < 0) break;
      log.push([e[0], e[1], [...e[2]]]);
    }
    log.sort((a, b) => a[0] - b[0]);
    out.push({ id: raw.id, n: raw.n, from: raw.from, to: raw.to, who, log });
  }
  return out.length ? out : undefined;
}
/** Puts a play into a world, in place of its own earlier self. */
export function putPlay(world: Pick<Branch, 'plays'>, play: Play): void {
  const others = (world.plays ?? []).filter((p) => p.id !== play.id);
  world.plays = [...others, structuredClone(play)].slice(-MAX_PLAYS);
}
