/**
 * Grand strategy (owner, 24 Dec 2026: "a grand strategy mode with a Hoi-style map and victoria 3/ openfront.io /
 * territorial.io front-style attacking"; docs/MODES.md, "Grand strategy"). The front game of src/hex/conquest.ts,
 * with the land cut into provinces that fall as one: a front works through a province before starting the next, and
 * once it holds two thirds of one the rest gives up. A front can be sent for one province only: it goes home when that
 * has fallen, so conquering is one click and one province at a time (owner: "territorial io discrete easy conquering").
 * Our own rules. No DOM.
 */
import { Campaign, type NationSeed, type Wave } from '../hex/conquest.ts';
import { hexDistance, neighbours } from '../hex/grid.ts';
import type { Board } from '../hex/board-data.ts';

/** Tiles a province has, about. */
export const PROVINCE_TILES = 14;
/** The share of a province an attacker must hold for the rest to fall, and what the rest then costs. */
export const FALLS_AT = 2 / 3, FALL_PRICE = 0.5;

export interface Province { seed: number; name: string; tiles: number[] }

/** Cuts each nation's land into provinces round its towns, spread evenly and grown over its own tiles. */
export function makeProvinces(board: Board, owner: Int32Array, nations: number, towns: { t: number; name: string }[]): { of: Int32Array; list: Province[] } {
  const of = new Int32Array(board.size).fill(-1), list: Province[] = [];
  const land: number[][] = Array.from({ length: nations + 1 }, () => []);
  for (let t = 0; t < board.size; t++) if (owner[t]) land[owner[t]].push(t);
  const named = new Map(towns.map((x) => [x.t, x.name]));
  for (let id = 1; id <= nations; id++) {
    const mine = land[id];
    if (!mine.length) continue;
    const want = Math.max(1, Math.round(mine.length / PROVINCE_TILES)), gap = Math.max(2, Math.floor(Math.sqrt(PROVINCE_TILES)));
    const seeds: number[] = [];
    // Towns first, then a spread of other tiles, never two seeds close together.
    const order = [...mine].sort((a, b) => Number(named.has(b)) - Number(named.has(a)) || ((a * 2654435761) % 100003) - ((b * 2654435761) % 100003));
    for (const t of order) {
      if (seeds.length >= want) break;
      if (seeds.every((s) => hexDistance(board.hexes[s], board.hexes[t]) >= gap)) seeds.push(t);
    }
    const queue: number[] = [];
    const found = (t: number): void => { of[t] = list.length; list.push({ seed: t, name: named.get(t) ?? '', tiles: [] }); queue.push(t); };
    seeds.forEach(found);
    const grow = (): void => {
      for (let q = 0; q < queue.length; q++) neighbours(board.hexes[queue[q]], (j) => {
        const u = board.slot[j];
        if (u >= 0 && owner[u] === id && of[u] < 0) { of[u] = of[queue[q]]; queue.push(u); }
      });
    };
    grow();
    // Islands and cut-off parts become provinces of their own.
    for (const t of mine) if (of[t] < 0) { found(t); grow(); }
  }
  for (let t = 0; t < board.size; t++) if (of[t] >= 0) list[of[t]].tiles.push(t);
  for (const p of list) if (!p.name) p.name = named.get(p.tiles.find((t) => named.has(t)) ?? -1) ?? '';
  return { of, list };
}

export class Grand extends Campaign {
  readonly province: Int32Array;
  readonly provinces: Province[];

  constructor(board: Board, owners: Int32Array, seeds: NationSeed[], people: Float64Array, wealth: Float64Array, towns: { t: number; name: string }[], seed = 1) {
    super(board, owners, seeds, people, wealth, seed);
    const cut = makeProvinces(board, this.owner, this.nations.length, towns);
    this.province = cut.of;
    this.provinces = cut.list;
  }

  /** Name of the province on a tile, for the panel. */
  provinceName(t: number): string {
    const k = this.province[t];
    if (k < 0) return '';
    const p = this.provinces[k];
    return p.name || (this.owner[p.seed] ? `${this.nation(this.owner[p.seed]).name}, province ${k + 1}` : `Province ${k + 1}`);
  }

  /** Troops it takes `att` to bring down the province on tile `t` as things stand. */
  priceOf(att: number, t: number): number {
    const k = this.province[t], def = this.owner[t];
    if (k < 0) return this.cost(att, def, t);
    const tiles = this.provinces[k].tiles.filter((u) => this.owner[u] === def);
    const all = tiles.reduce((sum, u) => sum + this.cost(att, def, u), 0);
    return all * (def ? FALLS_AT + (1 - FALLS_AT) * FALL_PRICE : 1);
  }
  /** Set the front between two nations on one province, or let it run on (goal undefined). */
  setGoal(att: number, def: number, t: number | undefined): void {
    const wave = this.waves.find((w) => w.att === att && w.def === def);
    if (!wave) return;
    const k = t === undefined ? -1 : this.province[t];
    if (k >= 0) wave.goal = k; else delete wave.goal;
  }
  /** Home when the province it was sent for has no enemy tile left. */
  private done(wave: Wave): boolean {
    if (wave.goal === undefined || this.provinces[wave.goal].tiles.some((u) => this.owner[u] === wave.def)) return false;
    this.stop(wave, 1);
    return true;
  }

  /** Finish the province in hand before opening another. */
  protected bias(wave: Wave, t: number): number {
    const k = this.province[t];
    if (k < 0) return 0;
    if (wave.goal !== undefined) return k === wave.goal ? 20 : 0;
    let held = 0;
    for (const u of this.provinces[k].tiles) if (this.owner[u] === wave.att) held++;
    return held ? 2 + (4 * held) / this.provinces[k].tiles.length : 0;
  }
  /** Two thirds taken, and the rest of the province gives up, at half the price a tile. */
  protected after(wave: Wave, t: number): void {
    const k = this.province[t];
    if (this.done(wave) || k < 0 || !wave.def) return;
    const tiles = this.provinces[k].tiles, held = tiles.filter((u) => this.owner[u] === wave.att).length;
    const left = tiles.filter((u) => this.owner[u] === wave.def);
    if (!left.length || held < (held + left.length) * FALLS_AT) return;
    for (const u of left) {
      const price = this.cost(wave.att, wave.def, u) * FALL_PRICE;
      if (wave.troops < price || !this.waves.includes(wave)) return;
      wave.troops -= price; wave.taken++;
      wave.front.delete(u);
      this.take(wave.att, wave.def, u);
    }
    if (this.waves.includes(wave) && !this.done(wave)) wave.scanned = -Infinity;
  }
}
