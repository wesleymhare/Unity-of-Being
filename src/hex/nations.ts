/**
 * The nations of a game on the hex board (docs/TILES.md, "Conquest"): the polities alive in the start year, their
 * starting troops and tech, and people and wealth from the board's tiles. Shared by the front game
 * (conquest-ui.ts: Learn, Painted, Grand strategy) and the unit game of Tile mode (march-ui.ts).
 */
import { getMaddison } from '../profile';
import { eraAt, eraLabel } from '../history-eras';
import { type Board, type PolityRecord } from './board-data.ts';
import { tileEconomy } from './research.ts';
import { sheetFigures } from './armies.ts';
import { citiesWith, type EraCity } from './cities.ts';
import { depositsAt, layDeposits } from './deposits.ts';
import { tileYields, type TileYields } from './yields.ts';
import { loadHex, populationFor } from './store.ts';
import { overlords } from './puppets.ts';
import type { NationSeed } from './conquest.ts';
import { realRecords } from '../world-records.ts';
import { boundedBoard, layTiles, layTowns } from '../shared-world.ts';
import type { Branch } from '../edit.ts';

export interface Nations {
  board: Board;
  records: PolityRecord[];
  /** Polity record per listed hex for the start year (-1 none). */
  owners: Int32Array;
  /** The same before the world's own changes. */
  history: Int32Array;
  seeds: NationSeed[];
  people: Float64Array;
  wealth: Float64Array;
  yields: TileYields;
  /** The year's city tiles. */
  cities: EraCity[];
  /** Records grouped into each nation key. */
  recordsOf: Map<string, number[]>;
}

export async function loadNations(base: string, year: number, records: PolityRecord[], branch: Branch | null = null): Promise<Nations> {
  const data = await loadHex(base, () => getMaddison(base));
  const board = boundedBoard(data.board, branch?.bounds);
  const [grid, sheet] = await Promise.all([populationFor(board, year).catch(() => null), sheetFigures(base, year, records)]);
  const economy = tileEconomy(board, year, realRecords(records), data.maddison, data.food, grid, data.research);
  layTowns(board, year, branch?.towns, economy.people, economy.gold);
  // The game sets out from the world being shown: its given-away tiles, inside its own area.
  const history = board.ownersAt(year, records);
  if (branch?.bounds?.area) for (let t = 0; t < board.size; t++) if (!board.isLand(t)) history[t] = -1;
  const owners = layTiles(board, year, records, branch?.tiles, history.slice());
  const groups = new Map<string, { seed: NationSeed; size: number }>();
  for (let t = 0; t < board.size; t++) {
    const k = owners[t];
    if (k < 0) continue;
    const p = records[k], key = p.q || p.n;
    let g = groups.get(key);
    if (!g) { g = { seed: { key, name: p.n, colour: p.c, tech: eraLabel(year), records: [] }, size: -1 }; groups.set(key, g); }
    if (!g.seed.records.includes(k)) g.seed.records.push(k);
    if (p.sz > g.size) { g.size = p.sz; g.seed.name = p.n; g.seed.colour = p.c; }
  }
  // Starting troops and tech from the tile research, where this era has any.
  for (const { seed } of groups.values()) {
    const found = economy.research?.polities.get(seed.key);
    if (!found) continue;
    if ((found.troopsFrom === 'research' || found.troopsFrom === 'tier') && found.troops > 0) seed.troops = found.troops;
    if (found.tech) seed.tech = found.tech;
  }
  // The regular sheet's figures (curated research) come before the tile research where it has them.
  for (const { seed } of groups.values()) {
    const found = sheet.get(seed.key);
    if (found?.troops !== undefined) seed.troops = found.troops;
    if (found?.tech) seed.tech = found.tech;
  }
  // Everyone else starts with Tile mode's own estimate (docs/YIELDS.md), so the board and the game agree.
  const ids = new Map([...groups.keys()].map((key, i) => [key, i + 1])), holder = new Int32Array(board.size), armies = new Map<number, number>();
  for (let t = 0; t < board.size; t++) if (owners[t] >= 0) holder[t] = ids.get(records[owners[t]].q || records[owners[t]].n)!;
  for (const [key, { seed }] of groups) if (seed.troops !== undefined) armies.set(ids.get(key)!, seed.troops);
  const cities = citiesWith(data.cityTiles, year, branch?.towns);
  const yields = tileYields(board, { year, strength: eraAt(year)?.strength ?? 1, people: economy.people, food: data.food, production: data.production, holder, armies,
    cities: cities.map((c) => ({ s: board.slot[c.h], people: economy.people[board.slot[c.h]] ?? 0, great: c.great })),
    deposits: depositsAt(layDeposits(board), year) });
  for (const [key, { seed }] of groups) { const h = yields.holders.get(ids.get(key)!); if (h) seed.troops ??= h.troops; }
  // Puppets wear their overlord's colour.
  for (const [puppet, head] of overlords(year, records)) {
    const p = groups.get(puppet), h = groups.get(head);
    if (p && h) { p.seed.overlord = head; p.seed.colour = h.seed.colour; }
  }
  return { board, records, owners, history, seeds: [...groups.values()].map((g) => g.seed), people: economy.people, wealth: economy.gold, yields, cities,
    recordsOf: new Map([...groups].map(([key, g]) => [key, g.seed.records])) };
}
